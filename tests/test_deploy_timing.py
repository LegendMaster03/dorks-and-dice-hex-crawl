"""Exercise timing against real shell exits and unavailable diagnostic storage."""
import json
import os
import re
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

HELPER = Path(__file__).resolve().parents[1] / ".github/scripts/measure-action.py"


class DeploymentTimingTests(unittest.TestCase):
    def run_step(self, directory, command, **overrides):
        script = Path(directory) / "step.sh"
        script.write_text(command)
        env = dict(os.environ, RUNNER_TEMP=directory,
                   GITHUB_STEP_SUMMARY=str(Path(directory) / "summary.md"))
        env.update(overrides)
        return subprocess.run([sys.executable, str(HELPER), "test step", str(script)],
                              env=env, capture_output=True, text=True)

    def test_success_records_duration_and_streams_output(self):
        with tempfile.TemporaryDirectory() as directory:
            result = self.run_step(directory, "echo visible-output")
            self.assertEqual(0, result.returncode)
            self.assertIn("visible-output", result.stdout)
            record = json.loads((Path(directory) / "hex-crawl-deploy-timing.jsonl").read_text())
            self.assertEqual(0, record["exit_code"])
            self.assertGreaterEqual(record["duration_seconds"], 0)
            self.assertIn("host_after", record)
            self.assertIn("Deployment timing", (Path(directory) / "summary.md").read_text())

    def test_pipeline_failure_is_preserved(self):
        with tempfile.TemporaryDirectory() as directory:
            result = self.run_step(directory, "false | true\necho should-not-run")
            self.assertEqual(1, result.returncode)
            self.assertNotIn("should-not-run", result.stdout)
            record = json.loads((Path(directory) / "hex-crawl-deploy-timing.jsonl").read_text())
            self.assertEqual(1, record["exit_code"])
            self.assertEqual(23, self.run_step(directory, "exit 23").returncode)

    def test_diagnostic_write_failure_does_not_change_step_result(self):
        with tempfile.TemporaryDirectory() as directory:
            unavailable = str(Path(directory) / "missing" / "directory")
            self.assertEqual(0, self.run_step(directory, "true", RUNNER_TEMP=unavailable).returncode)
            self.assertEqual(23, self.run_step(directory, "exit 23", RUNNER_TEMP=unavailable).returncode)

    def test_image_build_timeout_allows_layer_export_without_exhausting_job_budget(self):
        workflow = (Path(__file__).resolve().parents[1] / ".github/workflows/deploy.yml").read_text()
        job_header = workflow.split("jobs:\n  deploy:", 1)[1].split("\n    steps:", 1)[0]
        build_step = workflow.split("      - name: Build image\n", 1)[1].split("      - name:", 1)[0]
        job_timeout = int(re.search(r"(?m)^    timeout-minutes: (\d+)$", job_header).group(1))
        build_timeout = int(re.search(r"(?m)^        timeout-minutes: (\d+)$", build_step).group(1))
        self.assertGreaterEqual(build_timeout, 20)
        self.assertGreaterEqual(job_timeout, build_timeout + 25)
        self.assertIn('measure-action.py "Build image"', build_step)
        build_command = next(line for line in build_step.splitlines() if "docker build " in line)
        self.assertIn("--progress=plain", build_command.split())
        self.assertIn("--pull", build_command.split())


if __name__ == "__main__":
    unittest.main()
