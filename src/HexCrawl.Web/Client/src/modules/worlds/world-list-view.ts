import type { HexCrawlApi } from "../../api";
import { filterLibrary, searchField } from "../../ui/library-controls";
import { ProcedureComposerApi } from "../../procedure-composer-api";
import type { TilingCatalogEntry } from "../../procedure-composer-types";
import { tilingPreview } from "../procedures/tiling-preview";
import { tilingCategoryChoices } from "../procedures/tiling-category-choices";
import { clearUiError, showUiError } from "../../ui-error";
import { canonicalDistanceUnit } from "./world-form";
import type { DistanceUnitKind } from "./world-form";
import { applyGuidedExperience, guidancePreferenceButton } from "../../ui/guidance";

export async function renderWorldList(
    root: HTMLElement,
    api: HexCrawlApi,
    navigate: (route: string, replace?: boolean) => void): Promise<() => void> {
    applyGuidedExperience(root);
    root.innerHTML = `
        <section class="hc-page hc-world-directory">
            <header class="hc-page-header">
                <div><span class="hc-sheet-kicker">Map preparation</span><h1>Worlds / maps</h1><p>Create and manage the authored maps used by expeditions.</p></div>
                <nav class="hc-button-row"><button type="button" data-home>Expeditions</button><span data-guidance-controls></span><button type="button" class="hc-primary-action" data-new-world>New world</button></nav>
            </header>
            <div class="hc-error" data-error hidden role="alert"></div>
            <div class="hc-directory-layout">
                <section class="hc-panel hc-directory-panel" data-world-directory>
                    <div class="hc-panel-heading"><h2>Your worlds / maps</h2><p class="hc-muted" data-world-count></p></div>
                    <div data-world-filter></div><div class="hc-world-list" data-world-list role="list"></div>
                </section>
                <section class="hc-panel hc-world-create" data-world-create hidden>
                    <div class="hc-panel-heading"><h2>New world / map</h2><button type="button" data-cancel-world>Back to worlds</button></div>

                    <form data-create-world class="hc-form">
                        <div class="hc-world-tiling-field">
                            <span>Map tiling</span>
                            <input type="hidden" name="tilingDsSymbol" value="<1:1,1,1:6,3>">
                            <div data-world-tiling-choices></div>
                        </div>
                        <label>Name <input name="name" required value="New overworld" autocomplete="off"></label>
                        <fieldset class="hc-field-group hc-map-scale-field">
                            <legend>Physical map scale</legend>
                            <label>Distance per world geometry unit <input name="physicalScale" type="number" min="0.000001" step="any" placeholder="Optional for cell steps"></label>
                            <label>Distance unit <select name="periodicUnit">
                                <option value="">Select unit (optional)</option>
                                <option value="Mile">Miles</option>
                                <option value="Kilometer">Kilometers</option>
                            </select></label>
                        </fieldset>
                        <fieldset class="hc-field-group">
                            <legend>Optional map bounds</legend>
                            <label>Width (periods) <input name="mapWidth" type="number" min="1" step="1" placeholder="Unbounded"></label>
                            <label>Height (periods) <input name="mapHeight" type="number" min="1" step="1" placeholder="Unbounded"></label>
                            <label>Minimum U (optional) <input name="minU" type="number" step="1" placeholder="Centered"></label>
                            <label>Minimum V (optional) <input name="minV" type="number" step="1" placeholder="Centered"></label>
                            <p class="hc-hint">Leave width and height blank for an unbounded world. Finite maps are centered on the periodic origin by default, so a 5×5 map spans −2 to +2 and a 9×9 map spans −4 to +4. Enter minimum U/V to offset the map. A period may contain multiple cells.</p>
                        </fieldset>
                        <p class="hc-hint">Leave both calibration fields blank for cell-step worlds. Distance-based travel rules require physical calibration.</p>
                        <p class="hc-hint">The same optional world bounds apply to any selected tiling.</p>
                        <button type="submit" class="hc-primary-action" data-create-button>Create world</button>
                    </form>
                </section>
            </div>
        </section>`;

    required<HTMLButtonElement>(root, "[data-home]").addEventListener("click", () => navigate("/"));
    required<HTMLElement>(root, "[data-guidance-controls]").append(guidancePreferenceButton(root));
    const error = required<HTMLElement>(root, "[data-error]");
    const list = required<HTMLElement>(root, "[data-world-list]");
    const count = required<HTMLElement>(root, "[data-world-count]");
    const form = required<HTMLFormElement>(root, "[data-create-world]");
    const createButton = required<HTMLButtonElement>(form, "[data-create-button]");
    const newWorld = required<HTMLButtonElement>(root, "[data-new-world]");
    const showCreate = (open: boolean): void => {
        required<HTMLElement>(root, "[data-world-directory]").hidden = open;
        required<HTMLElement>(root, "[data-world-create]").hidden = !open;
        newWorld.hidden = open;
    };
    newWorld.addEventListener("click", () => showCreate(true));
    required<HTMLButtonElement>(root, "[data-cancel-world]").addEventListener("click", () => showCreate(false));
    const filterHost = required<HTMLElement>(root, "[data-world-filter]");
    const searchStatus = document.createElement("p");
    searchStatus.className = "hc-hint";
    searchStatus.setAttribute("role", "status");
    filterHost.append(searchField("Search worlds", query => {
        const matches = filterLibrary(list, ".hc-world-card", query);
        searchStatus.textContent = query ? `${matches} matching worlds` : "";
    }), searchStatus);
    let disposed = false;
    let busy = false;
    let worldCount = 0;
    let selectedTiling: TilingCatalogEntry | null = null;
    try {
        const catalog = await (await ProcedureComposerApi.create(root)).listTilings();
        if (!disposed) {
            const field = input(form, "tilingDsSymbol");
            const host = required<HTMLElement>(form, "[data-world-tiling-choices]");
            const available = catalog.filter(item =>
                item.showInRulesetSelector && item.realization !== null);
            const renderChoices = (): void => {
                const selected = selectedTiling ?? available.find(item => item.dsSymbol === field.value);
                selectedTiling = selected ?? null;
                const current = document.createElement("div");
                current.className = "hc-procedure-tiling-selected";
                const label = document.createElement("span");
                label.textContent = selected?.displayName ?? "Custom tiling";
                current.append(label, tilingPreview(selected));
                const choices = document.createElement("details");
                const summary = document.createElement("summary");
                summary.textContent = "Change tiling";
                choices.append(summary, tilingCategoryChoices(
                    available, field.value,
                    tiling => {
                        selectedTiling = tiling;
                        field.value = tiling.dsSymbol;
                        // Update only the selected preview. Replacing the full
                        // category tree would collapse folders and discard the
                        // focused choice, preventing keyboard comparison.
                        label.textContent = tiling.displayName;
                        current.replaceChildren(label, tilingPreview(tiling));
                    }, false, selected?.presetId ?? null));
                host.replaceChildren(current, choices);
            };
            renderChoices();
        }
    } catch (catalogError) {
        if (!disposed) showUiError(error, catalogError);
    }

    const syncWorldCount = (): void => {
        count.textContent = worldCount === 1 ? "1 world" : `${worldCount} worlds`;
    };
    const renderEmptyState = (): void => {
        if (list.querySelector(".hc-empty-state")) return;
        const empty = document.createElement("div");
        empty.className = "hc-empty-state";
        empty.innerHTML = "<strong>No worlds / maps yet.</strong><span>Select New world to create your first map.</span>";
        list.append(empty);
    };

    try {
        const worlds = await api.listOverworlds();
        if (disposed) return () => {};
        worldCount = worlds.length;
        syncWorldCount();
        if (worlds.length === 0) {
            renderEmptyState();
        } else {
            for (const world of worlds) {
                const row = document.createElement("article");
                row.className = "hc-world-card";
                row.setAttribute("role", "listitem");
                const copy = document.createElement("div");
                copy.className = "hc-world-card-copy";
                const title = document.createElement("strong");
                title.className = "hc-world-card-title";
                title.textContent = world.name;
                const meta = document.createElement("span");
                meta.className = "hc-world-card-meta";
                meta.textContent = `Updated ${formatTimestamp(world.updatedAt)}`;
                copy.append(title, meta);

                const actions = document.createElement("div");
                actions.className = "hc-button-row";
                const editButton = document.createElement("button");
                editButton.type = "button";
                editButton.textContent = "Edit map";
                editButton.setAttribute("aria-label", `Edit map for ${world.name}`);
                editButton.addEventListener("click", () => navigate(`/worlds/${world.id}/edit`));

                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "hc-danger-action";
                deleteButton.textContent = "Delete";
                deleteButton.setAttribute("aria-label", `Delete overworld ${world.name}`);
                let deleting = false;
                deleteButton.addEventListener("click", () => {
                    if (deleting) return;
                    const confirmed = window.confirm(
                        `Delete “${world.name}”?\n\nThis permanently deletes the overworld and its uploaded map files. Overworlds with saved expeditions can not be deleted.`);
                    if (!confirmed) return;
                    void (async () => {
                        clearUiError(error);
                        deleting = true;
                        editButton.disabled = true;
                        deleteButton.disabled = true;
                        deleteButton.textContent = "Deleting…";
                        try {
                            await api.deleteOverworld(world.id, world.version);
                            if (disposed) return;
                            row.remove();
                            worldCount = Math.max(0, worldCount - 1);
                            syncWorldCount();
                            if (worldCount === 0) renderEmptyState();
                        } catch (value) {
                            if (!disposed) showUiError(error, value);
                            deleting = false;
                            if (!disposed) {
                                editButton.disabled = false;
                                deleteButton.disabled = false;
                                deleteButton.textContent = "Delete";
                            }
                        }
                    })();
                });

                actions.append(editButton, deleteButton);
                row.append(copy, actions);
                list.append(row);
            }
        }
    } catch (value) {
        if (!disposed) showUiError(error, value);
    }

    form.addEventListener("submit", event => {
        event.preventDefault();
        if (busy) return;
        void (async () => {
            clearUiError(error);
            busy = true;
            createButton.disabled = true;
            createButton.textContent = "Creating…";
            try {
                const scaleText = input(form, "physicalScale").value.trim();
                const unit = select(form, "periodicUnit").value as DistanceUnitKind;
                if (Boolean(scaleText) !== Boolean(unit))
                    throw new Error("Provide both physical map scale distance and unit, or leave both empty.");
                const distance = scaleText ? numeric(input(form, "physicalScale")) : null;
                if (distance !== null && distance <= 0) throw new Error("Physical map scale must be positive.");
                const widthText = input(form, "mapWidth").value.trim();
                const heightText = input(form, "mapHeight").value.trim();
                if (Boolean(widthText) !== Boolean(heightText))
                    throw new Error("Provide both map dimensions, or leave both blank for an unbounded world.");
                const width = widthText ? numeric(input(form, "mapWidth")) : null;
                const height = heightText ? numeric(input(form, "mapHeight")) : null;
                if ((width !== null && (!Number.isSafeInteger(width) || width <= 0))
                    || (height !== null && (!Number.isSafeInteger(height) || height <= 0)))
                    throw new Error("Map dimensions must be positive whole numbers of periodic tiling units.");
                const minUText = input(form, "minU").value.trim();
                const minVText = input(form, "minV").value.trim();
                if (width === null && (minUText || minVText))
                    throw new Error("Map offset requires a finite width and height.");
                const minU = width === null ? null
                    : minUText ? Number(minUText) : -Math.floor(width / 2);
                const minV = height === null ? null
                    : minVText ? Number(minVText) : -Math.floor(height / 2);
                if ((minU !== null && (!Number.isSafeInteger(minU)
                    || !Number.isSafeInteger(minU + width!)))
                    || (minV !== null && (!Number.isSafeInteger(minV)
                    || !Number.isSafeInteger(minV + height!))))
                    throw new Error("Map offsets and their complete finite ranges must be safe whole numbers.");
                const world = await api.createPeriodicOverworld({
                    name: input(form, "name").value.trim(),
                    tilingDsSymbol: input(form, "tilingDsSymbol").value,
                    worldUnitsPerAbstractPeriod: 1,
                    origin: { x: 0, y: 0 },
                    rotationDegrees: 0,
                    // Reuse the existing explicit world-geometry admission path
                    // for catalog fixtures that include a proved metric witness.
                    ...(selectedTiling?.topologyWitness && selectedTiling.realization ? {
                        topologyWitness: selectedTiling.topologyWitness,
                        metricRealization: selectedTiling.realization
                    } : {}),
                    ...(width === null || height === null ? {} : {
                        playableBounds: { width, height, minU: minU!, minV: minV! }
                    }),
                    ...(distance === null ? {} : {
                        physicalDistancePerWorldUnit: {
                            value: distance,
                            unit: canonicalDistanceUnit(unit)
                        }
                    })
                });
                if (!disposed) navigate(`/worlds/${world.id}/edit`);
            } catch (value) {
                if (!disposed) showUiError(error, value);
            } finally {
                busy = false;
                if (!disposed) {
                    createButton.disabled = false;
                    createButton.textContent = "Create overworld";
                }
            }
        })();
    });

    return () => { disposed = true; };
}

function required<T extends Element>(root: ParentNode, selector: string): T {
    const value = root.querySelector<T>(selector);
    if (!value) throw new Error(`Missing ${selector}`);
    return value;
}

function input(root: ParentNode, name: string): HTMLInputElement {
    const value = root.querySelector<HTMLInputElement>(`input[name="${name}"]`);
    if (!value) throw new Error(`Missing input ${name}`);
    return value;
}

function select(root: ParentNode, name: string): HTMLSelectElement {
    const value = root.querySelector<HTMLSelectElement>(`select[name="${name}"]`);
    if (!value) throw new Error(`Missing select ${name}`);
    return value;
}

function numeric(element: HTMLInputElement): number {
    const value = Number(element.value);
    if (!Number.isFinite(value)) throw new Error(`${element.name} must be a finite number.`);
    return value;
}

function formatTimestamp(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.valueOf())) return value;
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}
