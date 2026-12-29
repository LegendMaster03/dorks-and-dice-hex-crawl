"""Fail closed unless the image contains the current stable .NET 10 servicing release."""
import argparse
import json
import re
import subprocess
import sys
import urllib.request

URL = "https://builds.dotnet.microsoft.com/dotnet/release-metadata/10.0/releases.json"
CHANNEL = "10.0"
FRAMEWORKS = ("Microsoft.NETCore.App", "Microsoft.AspNetCore.App")


def expected_versions(metadata):
    if metadata["channel-version"] != CHANNEL or metadata["support-phase"] not in ("active", "maintenance"):
        raise ValueError("Unexpected or unsupported .NET channel")
    latest = metadata["latest-release"]
    release, = [r for r in metadata["releases"] if r["release-version"] == latest]
    versions = {
        FRAMEWORKS[0]: release["runtime"]["version"],
        FRAMEWORKS[1]: release["aspnetcore-runtime"]["version"],
    }
    sdk = metadata["latest-sdk"]
    if (not all(re.fullmatch(r"10\.0\.[0-9]+", v) for v in (*versions.values(), sdk, latest))
            or metadata["latest-runtime"] != versions[FRAMEWORKS[0]]
            or sdk not in {r["version"] for r in release["sdks"]}
            or any(int(v.split(".")[2]) < 16 for v in versions.values())):
        raise ValueError("Invalid, inconsistent, or pre-December-2026 release metadata")
    return versions, sdk


def verify_runtimes(output, expected):
    for name, version in expected.items():
        installed = [line.split()[1] for line in output.splitlines()
                     if len(line.split()) >= 2 and line.split()[0] == name]
        if installed != [version]:
            raise ValueError(f"{name}: expected only {version}, found {installed}")
        print(f"{name}: {version} verified", flush=True)


def docker_dotnet(image, argument):
    return subprocess.check_output(
        ["docker", "run", "--rm", "--pull=never", "--entrypoint", "dotnet", image, argument],
        text=True, timeout=120,
    )


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("image")
    parser.add_argument("--sdk", action="store_true")
    args = parser.parse_args()
    request = urllib.request.Request(URL, headers={"Cache-Control": "no-cache"})
    with urllib.request.urlopen(request, timeout=30) as response:
        metadata = json.load(response)
    runtimes, sdk = expected_versions(metadata)
    verify_runtimes(docker_dotnet(args.image, "--list-runtimes"), runtimes)
    if args.sdk:
        installed = [line.split()[0] for line in docker_dotnet(args.image, "--list-sdks").splitlines()
                     if line.strip()]
        if installed != [sdk]:
            raise ValueError(f"SDK: expected only {sdk}, found {installed}")
        print(f"SDK: {sdk} verified", flush=True)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError, TypeError, subprocess.SubprocessError) as error:
        sys.exit(f".NET servicing verification failed: {error}")
