import type { HexCrawlApi } from "../../api";
import { MapSurface } from "../../map-surface";
import { filterLibrary, mountChoiceList, searchField } from "../../ui/library-controls";
import { ProcedureComposerApi } from "../../procedure-composer-api";
import { customUnitFieldsVisible } from "../worlds/world-form";
import type { DistanceUnitKind } from "../worlds/world-form";
import type { ExpeditionSummary, Overworld, OverworldSummary, ProcedurePreset, StartStandaloneCrawlSessionInput } from "../../types";
import { clearUiError, showUiError } from "../../ui-error";
import { campaignProcedureSummary, renderProcedureMechanicList } from "../../campaign-procedure-view";
import { input, integer, numeric, option, required, select } from "../../ui/dom";
import { applyGuidedExperience, attachFieldHelp, guidedExperienceEnabled, guidancePreferenceButton } from "../../ui/guidance";
import {
    applyStandaloneProcedureChoice,
    applyCellProcedureChoice,
    populateProcedureStartChoices,
    readProcedureStartChoice,
    startChoiceSummary
} from "../expeditions/procedure-start-selection";

const ABSTRACT_CONTEXT = "__abstract__";
const NON_SPATIAL_CONTEXT = "__nonspatial__";

export async function renderToolHome(
    root: HTMLElement,
    api: HexCrawlApi,
    navigate: (route: string, replace?: boolean) => void): Promise<() => void> {
    let disposed = false;
    let startPending = false;
    applyGuidedExperience(root);
    root.innerHTML = `
        <section class="hc-page hc-expedition-directory">
            <header class="hc-page-header">
                <div>
                    <h1>Hex Crawl</h1>
                    <p>Run expeditions with campaign-owned exploration rules, maps when needed, and focused GM utilities.</p>
                </div>
                <nav class="hc-button-row"><button type="button" data-procedures>Rulesets</button><button type="button" data-worlds>Worlds / maps</button><span data-guidance-controls></span><button type="button" class="hc-primary-action" data-new-expedition>New expedition</button></nav>
            </header>
            <div class="hc-error" data-error hidden role="alert"></div>
            <section class="hc-guided-callout hc-guided-only hc-setup-intro" data-setup-intro hidden aria-labelledby="hc-guided-start-title">
                <div>
                    <span class="hc-sheet-kicker">Guided setup</span>
                    <h2 id="hc-guided-start-title">Set up the expedition you want to run.</h2>
                    <p>Choose a map or journey, select the rules, then confirm the expedition details. Hide beginner help to view all fields.</p>
                </div>
            </section>
            <div class="hc-directory-layout">
                <div class="hc-expedition-library" data-expedition-directory>
                <section class="hc-panel hc-directory-panel">
                    <div class="hc-panel-heading">
                        <div><h2>Expeditions</h2><p class="hc-muted">Open or resume the expedition you are running at the table.</p></div>
                        <span class="hc-muted" data-expedition-count></span>
                    </div>
                    <div data-expedition-filter></div><div class="hc-expedition-list" data-expedition-list></div>
                </section>
                <aside class="hc-panel hc-expedition-detail" data-expedition-detail aria-label="Selected expedition"></aside>
                </div>
                <section class="hc-panel hc-setup-workspace" data-expedition-create hidden>
                    <div class="hc-panel-heading"><h2>New expedition</h2><button type="button" data-cancel-setup>Back to expeditions</button></div>
                    <div class="hc-setup-layout">
                    <nav class="hc-setup-progress hc-guided-only" aria-label="Expedition setup">
                        <button type="button" data-setup-jump="0"><strong>1. Map or journey</strong><span>Where will the party travel?</span></button>
                        <button type="button" data-setup-jump="1"><strong>2. Exploration rules</strong><span>How will travel work?</span></button>
                        <button type="button" data-setup-jump="2"><strong>3. Details</strong><span>Name and starting position</span></button>
                    </nav>
                    <form class="hc-form hc-expedition-setup" data-start-mapless>
                        <p class="hc-guided-setup-status hc-guided-only" data-setup-status role="status"></p>

                        <section class="hc-setup-step" data-setup-step="0">
                            <h3>1. What do you want to run?</h3>
                            <label class="hc-native-choice">Map or travel setup <select name="context" required></select></label>
                            <div data-context-choices class="hc-select-gallery"></div><p class="hc-hint" data-context-summary></p>
                            <div class="hc-button-row hc-guided-only">
                                <button type="button" class="hc-primary-action" data-setup-next="1" disabled>Next: choose rules</button>
                            </div>
                        </section>

                        <section class="hc-setup-step" data-setup-step="1">
                            <h3>2. Choose exploration rules</h3>
                            <label class="hc-native-choice">Exploration ruleset <select name="procedure"></select></label>
                            <div data-rule-choices class="hc-select-gallery"></div><p class="hc-hint" data-procedure-summary></p>
                            <details class="hc-optional-reference"><summary>View ruleset details</summary><ul data-procedure-mechanics></ul></details>
                            <div class="hc-button-row hc-guided-only">
                                <button type="button" data-setup-back="0">Back</button>
                                <button type="button" class="hc-primary-action" data-setup-next="2" disabled>Next: expedition details</button>
                            </div>
                        </section>

                        <section class="hc-setup-step" data-setup-step="2">
                            <h3>3. Expedition details</h3>
                            <label>Expedition name <input name="name" required value="Expedition" autocomplete="off"></label>
                            <div class="hc-form" data-abstract-context hidden>
                                <label>Setup name <input name="contextName" value="Mapless exploration" autocomplete="off"></label>
                                <fieldset class="hc-field-group hc-map-scale-field">
                                    <legend>Map scale</legend>
                                    <div class="hc-inline">
                                        <label>Distance <input name="scale" type="number" min="0.001" step="any" placeholder="Optional for cell steps"></label>
                                        <label>Unit <select name="unit"><option value="">Select unit</option><option value="Mile">Miles</option><option value="Kilometer">Kilometers</option><option value="Custom">Custom</option></select></label>
                                    </div>
                                    <p class="hc-hint" data-calibration-hint>Optional for cell-step exploration. Distance-based rules require a positive physical scale and unit.</p>
                                </fieldset>
                                <div class="hc-form" data-custom-unit hidden>
                                    <label>Custom symbol <input name="symbol" autocomplete="off"></label>
                                    <label>Custom meters per unit <input name="meters" type="number" min="0.001" step="any"></label>
                                </div>
                                <p class="hc-hint">There is no authored map, but spatial positions and adjacent-cell travel are still tracked.</p>
                            </div>
                            <div data-periodic-start hidden class="hc-form">
                                <div class="hc-start-map hc-map-host" data-start-map></div>
                                <p class="hc-hint">Click inside a map cell to choose its precise starting address, or enter the coordinates below.</p>
                                <label>Starting cell type <select name="motifCellId"></select></label>
                                <div class="hc-inline">
                                    <label>East/west repeat <input name="u" type="number" step="1" value="0"></label>
                                    <label>North/south repeat <input name="v" type="number" step="1" value="0"></label>
                                </div>
                                <p class="hc-hint">Choose an authoritative motif cell and repeat position. The world and ruleset determine the cell topology.</p>
                            </div>
                            <div data-nonspatial-context hidden>
                                <label>Setup name <input name="nonSpatialName" value="Journey" autocomplete="off"></label>
                                <p class="hc-hint">No grid, coordinates, map scale, or travel direction are created. The selected ruleset and journey state remain available.</p>
                            </div>
                            <p class="hc-hint">Saved rulesets use the selected revision. A preset saves an editable campaign copy when play begins.</p>
                            <div class="hc-button-row">
                                <button type="button" class="hc-guided-only" data-setup-back="1">Back</button>
                                <button type="submit" class="hc-primary-action" data-start-button>Start expedition</button>
                            </div>
                        </section>
                    </form>
                    <aside class="hc-setup-summary" aria-label="Expedition summary">
                        <span class="hc-sheet-kicker">Expedition summary</span>
                        <h3 data-summary-name>Expedition</h3>
                        <dl><dt>Context</dt><dd data-summary-context>Not selected</dd><dt>Ruleset</dt><dd data-summary-rules>Not selected</dd><dt>Starting position</dt><dd data-summary-start>Not selected</dd></dl>
                        <p class="hc-hint">Your expedition uses its own saved ruleset revision and independent history.</p>
                    </aside>
                    </div>
                </section>
            </div>
            <details class="hc-panel hc-home-optional-tools" data-home-tools>
                <summary id="hc-assistants-title">GM utilities</summary>
                <p class="hc-muted">Focused utilities are secondary tools for a specific table task. Normal expedition play starts by opening the expedition.</p>
                <div class="hc-mode-grid hc-home-three-column-grid">
                    <article class="hc-mode-card">
                        <h3>Travel / time</h3>
                        <p>Use focused travel or interval bookkeeping independently of the full expedition workspace.</p>
                        <button type="button" data-assistant-travel>Open travel / time utility</button>
                    </article>
                    <article class="hc-mode-card">
                        <h3>Navigation</h3>
                        <p>Resolve a focused spatial navigation task without treating navigation as a separate product mode.</p>
                        <button type="button" data-assistant-navigation>Open navigation utility</button>
                    </article>
                    <article class="hc-mode-card">
                        <h3>Encounter cadence</h3>
                        <p>Resolve focused encounter cadence when that is the only table task you need.</p>
                        <button type="button" data-assistant-encounters>Open encounter utility</button>
                    </article>
                </div>
            </details>
        </section>`;

    required<HTMLButtonElement>(root, "[data-procedures]").addEventListener("click", () => navigate("/procedures"));
    required<HTMLButtonElement>(root, "[data-worlds]").addEventListener("click", () => navigate("/worlds"));
    required<HTMLButtonElement>(root, "[data-assistant-travel]").addEventListener("click", () => navigate("/assistants/travel"));
    required<HTMLButtonElement>(root, "[data-assistant-navigation]").addEventListener("click", () => navigate("/assistants/navigation"));
    required<HTMLButtonElement>(root, "[data-assistant-encounters]").addEventListener("click", () => navigate("/assistants/encounters"));
    const error = required<HTMLElement>(root, "[data-error]");
    const list = required<HTMLElement>(root, "[data-expedition-list]");
    const count = required<HTMLElement>(root, "[data-expedition-count]");
    const form = required<HTMLFormElement>(root, "[data-start-mapless]");
    const context = select(form, "context");
    const procedure = select(form, "procedure");
    const unit = select(form, "unit");
    const abstractContext = required<HTMLElement>(form, "[data-abstract-context]");
    const nonSpatialContext = required<HTMLElement>(form, "[data-nonspatial-context]");
    const customUnit = required<HTMLElement>(form, "[data-custom-unit]");
    const startButton = required<HTMLButtonElement>(form, "[data-start-button]");
    const setupStatus = required<HTMLElement>(form, "[data-setup-status]");
    const setupSteps = Array.from(form.querySelectorAll<HTMLElement>("[data-setup-step]"));
    const contextNext = required<HTMLButtonElement>(form, '[data-setup-next="1"]');
    const rulesNext = required<HTMLButtonElement>(form, '[data-setup-next="2"]');
    let guidedStep = 0;
    let furthestStep = 0;
    let setupOpen = false;
    let startMap: MapSurface | null = null;
    const refreshContextChoices = mountChoiceList(context, required(root, "[data-context-choices]"), "Find a world or travel setup");
    const refreshRuleChoices = mountChoiceList(procedure, required(root, "[data-rule-choices]"), "Find exploration rules");
    const filterHost = required<HTMLElement>(root, "[data-expedition-filter]");
    const filterStatus = document.createElement("p");
    filterStatus.className = "hc-hint";
    filterStatus.setAttribute("role", "status");
    filterHost.append(searchField("Search expeditions", query => {
        const matches = filterLibrary(list, ".hc-expedition-card", query);
        filterStatus.textContent = query ? `${matches} matching expeditions` : "";
    }), filterStatus);
    const syncSummary = (): void => {
        required<HTMLElement>(root, "[data-summary-name]").textContent = input(form, "name").value || "Expedition";
        required<HTMLElement>(root, "[data-summary-context]").textContent = context.selectedOptions[0]?.textContent || "Not selected";
        required<HTMLElement>(root, "[data-summary-rules]").textContent = procedure.selectedOptions[0]?.textContent || "Not selected";
        required<HTMLElement>(root, "[data-summary-start]").textContent = selectedWorld
            ? `${select(form, "motifCellId").selectedOptions[0]?.textContent ?? "Cell"} · (${input(form, "u").value}, ${input(form, "v").value})`
            : context.value === NON_SPATIAL_CONTEXT ? "No grid" : context.value === ABSTRACT_CONTEXT ? "Mapless origin" : "Not selected";
    };
    form.addEventListener("input", syncSummary);
    form.addEventListener("change", syncSummary);
    const showSetup = (open: boolean): void => {
        setupOpen = open;
        required<HTMLElement>(root, "[data-expedition-directory]").hidden = open;
        required<HTMLElement>(root, "[data-expedition-create]").hidden = !open;
        required<HTMLElement>(root, "[data-setup-intro]").hidden = !open;
        required<HTMLButtonElement>(root, "[data-new-expedition]").hidden = open;
        for (const element of root.querySelectorAll<HTMLElement>("[data-home-tools]")) element.hidden = open;
        if (open) {
            syncGuidedSetup();
            syncSummary();
            startMap?.requestRender();
        }
    };
    required<HTMLButtonElement>(root, "[data-new-expedition]").addEventListener("click", () => showSetup(true));
    required<HTMLButtonElement>(root, "[data-cancel-setup]").addEventListener("click", () => showSetup(false));


    const syncGuidedSetup = (): void => {
        const guided = guidedExperienceEnabled();
        setupStatus.hidden = !guided;
        setupStatus.textContent = guided ? `Step ${guidedStep + 1} of 3` : "";
        for (const step of setupSteps) {
            step.hidden = guided && Number(step.dataset.setupStep) !== guidedStep;
        }
        for (const control of root.querySelectorAll<HTMLButtonElement>("[data-setup-jump]")) {
            const step = Number(control.dataset.setupJump);
            control.disabled = step > furthestStep;
            if (step === guidedStep) control.setAttribute("aria-current", "step");
            else control.removeAttribute("aria-current");
        }
        if (setupOpen && (!guided || guidedStep === 2)) startMap?.requestRender();
    };
    const goToGuidedStep = (step: number): void => {
        guidedStep = Math.max(0, Math.min(2, step));
        furthestStep = Math.max(furthestStep, guidedStep);
        syncGuidedSetup();
        const target = setupSteps.find(value => Number(value.dataset.setupStep) === guidedStep);
        (target?.querySelector<HTMLElement>('input[type="search"]')
            ?? target?.querySelector<HTMLElement>("input, button:not([disabled])"))?.focus({ preventScroll: true });
    };
    for (const control of root.querySelectorAll<HTMLButtonElement>("[data-setup-jump]")) {
        control.addEventListener("click", () => goToGuidedStep(Number(control.dataset.setupJump)));
    }
    for (const control of form.querySelectorAll<HTMLButtonElement>("[data-setup-next]")) {
        control.addEventListener("click", () => goToGuidedStep(Number(control.dataset.setupNext)));
    }
    for (const control of form.querySelectorAll<HTMLButtonElement>("[data-setup-back]")) {
        control.addEventListener("click", () => goToGuidedStep(Number(control.dataset.setupBack)));
    }
    required<HTMLElement>(root, "[data-guidance-controls]").append(
        guidancePreferenceButton(root, () => syncGuidedSetup()));
    syncGuidedSetup();

    attachFieldHelp(
        procedure,
        "Exploration ruleset",
        "The exploration ruleset decides which travel, navigation, encounter, survival, and journey steps exist.",
        "If you are new to hex crawling, start from a preset; you can edit the saved campaign copy later.");
    attachFieldHelp(
        context,
        "Map or travel setup",
        "Choose an authored map, mapless spatial exploration, or a journey that does not use a grid.");
    attachFieldHelp(
        input(form, "scale"),
        "Map scale",
        "This is the physical distance represented by one geometry unit of the selected ruleset.",
        "Leave both fields empty for uncalibrated cell-step exploration. Distance-based rulesets require both fields.");
    attachFieldHelp(
        unit,
        "Map scale unit",
        "This is the unit used by the map scale and spatial travel calculations.");
    attachFieldHelp(
        input(form, "meters"),
        "Custom meters per unit",
        "For a custom distance unit, this conversion tells Hex Crawl how large one custom unit is in meters. Leave it alone unless you selected Custom.");
    let presets: ProcedurePreset[] = [];
    let savedProcedures = await Promise.resolve([] as Awaited<ReturnType<ProcedureComposerApi["listProcedures"]>>);
    let selectedWorld: Overworld | null = null;
    let worldSelectionGeneration = 0;
    const composerApi = await ProcedureComposerApi.create(root);

    const periodicStart = required<HTMLElement>(form, "[data-periodic-start]");
    let calibrationRequired = false;
    let procedureSelectionGeneration = 0;
    let readyProcedureValue: string | null = null;
    const syncCalibration = (): void => {
        const requiredScale = context.value === ABSTRACT_CONTEXT && calibrationRequired;
        input(form, "scale").required = requiredScale;
        unit.required = requiredScale;
        required<HTMLElement>(form, "[data-calibration-hint]").textContent = calibrationRequired
            ? "This distance-based ruleset requires physical distance and unit."
            : "Physical scale is optional for cell-step exploration. Leave both fields empty to run uncalibrated.";
    };
    const syncContext = (): void => {
        const abstract = context.value === ABSTRACT_CONTEXT;
        const nonSpatial = context.value === NON_SPATIAL_CONTEXT;
        abstractContext.hidden = !abstract;
        nonSpatialContext.hidden = !nonSpatial;
        const spatial = Boolean(context.value) && !nonSpatial;
        periodicStart.hidden = !(spatial && selectedWorld !== null);
        input(form, "contextName").required = abstract;
        syncCalibration();
        select(form, "motifCellId").required = !periodicStart.hidden;
        input(form, "u").required = !periodicStart.hidden;
        input(form, "v").required = !periodicStart.hidden;
        input(form, "nonSpatialName").required = nonSpatial;
        contextNext.disabled = !context.value || (!abstract && !nonSpatial && !selectedWorld);
        required<HTMLElement>(form, "[data-context-summary]").textContent = nonSpatial
            ? "Journey without a grid creates no coordinates, map scale, or travel direction. Choose a ruleset that can run without spatial travel."
            : abstract
                ? "Explore without a map. Spatial positions and adjacent destinations are still tracked, and the selected ruleset decides which travel mechanics apply."
                : context.value
                    ? "Use an authored map. The selected ruleset still decides which travel, navigation, and journey mechanics apply."
                    : "Choose how this expedition relates to a map.";
        syncUnit();
        syncSummary();
    };
    const syncSelectedWorld = async (): Promise<void> => {
        const generation = ++worldSelectionGeneration;
        clearUiError(error);
        selectedWorld = null;
        startMap?.dispose();
        startMap = null;
        required<HTMLElement>(form, "[data-start-map]").replaceChildren();
        furthestStep = 0;
        guidedStep = 0;
        syncGuidedSetup();
        syncContext();
        refreshAvailableProcedures();
        if (!context.value || context.value === ABSTRACT_CONTEXT
            || context.value === NON_SPATIAL_CONTEXT) return;
        try {
            const loaded = await api.getOverworld(context.value);
            if (disposed || generation !== worldSelectionGeneration || context.value !== loaded.id) return;
            if (!loaded.tiling) throw new Error("The selected world has no accepted cell topology.");
            selectedWorld = loaded;
            input(form, "u").value = "0";
            input(form, "v").value = "0";
            const motif = select(form, "motifCellId");
            motif.replaceChildren();
            loaded.tiling.topology.motifCells.forEach((cell, index) =>
                motif.append(option(cell.id, `Cell shape ${index + 1}`)));
            syncContext();
            startMap = new MapSurface(required(form, "[data-start-map]"), () => selectedWorld, undefined, api);
            startMap.setCellSelectionHandler(cell => {
                if (!cell || cell.id.tilingId !== selectedWorld?.tiling?.id) return;
                select(form, "motifCellId").value = cell.id.address.motifCellId;
                input(form, "u").value = String(cell.id.address.translation.u);
                input(form, "v").value = String(cell.id.address.translation.v);
                syncSummary();
            });
            refreshAvailableProcedures();
        } catch (failure) {
            if (!disposed && generation === worldSelectionGeneration)
                showUiError(error, failure);
        }
    };
    const syncUnit = (): void => {
        const custom = context.value === ABSTRACT_CONTEXT && customUnitFieldsVisible(unit.value as DistanceUnitKind);
        customUnit.hidden = !custom;
        input(form, "symbol").required = custom;
        input(form, "meters").required = custom;
    };
    const syncProcedure = async (): Promise<void> => {
        const generation = ++procedureSelectionGeneration;
        const mechanics = required<HTMLElement>(form, "[data-procedure-mechanics]");
        mechanics.replaceChildren();
        syncSummary();
        rulesNext.disabled = true;
        startButton.disabled = true;
        readyProcedureValue = null;
        if (!procedure.value) {
            calibrationRequired = false;
            syncCalibration();
            startButton.disabled = true;
            required<HTMLElement>(form, "[data-procedure-summary]").textContent = "No runnable exploration ruleset is available.";
            return;
        }
        const selectedValue = procedure.value;
        const choice = readProcedureStartChoice(selectedValue);
        required<HTMLElement>(form, "[data-procedure-summary]").textContent =
            startChoiceSummary(choice, savedProcedures, presets);
        if (choice.kind === "preset") {
            const preset = presets.find(candidate => candidate.presetKey === choice.presetKey);
            calibrationRequired = preset?.procedure.runtime?.travelResolution === "ContinuousDistance";
            syncCalibration();
            readyProcedureValue = preset ? selectedValue : null;
            rulesNext.disabled = !readyProcedureValue;
            startButton.disabled = startPending || !readyProcedureValue;
            if (preset) {
                required<HTMLElement>(form, "[data-procedure-summary]").textContent =
                    `${preset.description} · ${campaignProcedureSummary(preset.procedure)} · saves an editable campaign copy when play begins`;
                renderProcedureMechanicList(mechanics, preset.procedure);
            }
            return;
        }
        // Do not permit a saved-revision start before its movement policy is loaded.
        startButton.disabled = true;
        const saved = await composerApi.getProcedure(choice.procedureId, choice.revision);
        if (disposed || generation !== procedureSelectionGeneration || procedure.value !== selectedValue) return;
        if (selectedWorld) {
            const compatibility = await api.assessCellProcedure(selectedWorld.id, choice.procedureId, choice.revision);
            if (disposed || generation !== procedureSelectionGeneration || procedure.value !== selectedValue) return;
            if (compatibility.status !== "ready") {
                required<HTMLElement>(form, "[data-procedure-summary]").textContent += ` · ${compatibility.explanation}`;
                return;
            }
        }
        calibrationRequired = saved.modules.some(module => module.moduleKey === "movement.resolution"
            && module.parameters.travelResolution === "ContinuousDistance");
        syncCalibration();
        readyProcedureValue = selectedValue;
        rulesNext.disabled = false;
        startButton.disabled = startPending;
        for (const module of saved.modules) {
            const item = document.createElement("li");
            item.textContent = `${module.displayName}: ${module.mechanic.displayName}`;
            mechanics.append(item);
        }
    };

    const refreshAvailableProcedures = (): void => {
        const previous = procedure.value;
        const geometric = presets.filter(value =>
            value.procedure.isExecutable
            && value.procedure.supportsSpatialExecution === true);
        const available = context.value === NON_SPATIAL_CONTEXT
            ? presets
            : selectedWorld
                ? geometric.filter(value =>
                    value.procedure.tilingDsSymbol === selectedWorld!.tiling?.topology.quotientDsSymbol
                    && (selectedWorld!.tiling?.physicalDistancePerWorldUnit !== null
                        || value.procedure.runtime?.travelResolution !== "ContinuousDistance"))
                : geometric;
        populateProcedureStartChoices(procedure, savedProcedures, available);
        if ([...procedure.options].some(option => option.value === previous))
            procedure.value = previous;
        else if (available.length > 0 && context.value !== NON_SPATIAL_CONTEXT)
            procedure.value = `preset:${available[0].presetKey}`;
        refreshRuleChoices();
        void syncProcedure().catch(failure => {
            if (!disposed) showUiError(error, failure);
        });
    };

    try {
        const [expeditions, worlds, procedurePresets, procedures] = await Promise.all([
            api.listExpeditions(),
            api.listOverworlds(),
            api.getProcedurePresets(),
            composerApi.listProcedures()
        ]);
        if (disposed) return () => {};

        presets = procedurePresets;
        savedProcedures = procedures;
        refreshAvailableProcedures();
        context.append(option("", "Choose map or travel setup"));
        for (const world of worlds) context.append(option(world.id, `Use map: ${world.name}`));
        context.append(
            option(ABSTRACT_CONTEXT, "Explore without a map"),
            option(NON_SPATIAL_CONTEXT, "Journey without a grid")
        );
        context.value = "";
        refreshContextChoices();
        syncSummary();

        syncExpeditionCount(count, expeditions.length);
        renderExpeditions(list, required(root, "[data-expedition-detail]"), expeditions, worlds, api, error, count, navigate);
        syncContext();
        await syncProcedure();
        syncGuidedSetup();
        startButton.disabled = !readyProcedureValue;
    } catch (value) {
        if (!disposed) showUiError(error, value);
    }

    context.addEventListener("change", () => void syncSelectedWorld());
    unit.addEventListener("change", syncUnit);
    procedure.addEventListener("change", () => {
        furthestStep = Math.min(furthestStep, 1);
        if (guidedStep > furthestStep) guidedStep = furthestStep;
        syncGuidedSetup();
        void syncProcedure().catch(failure => { if (!disposed) showUiError(error, failure); });
    });

    form.addEventListener("submit", event => {
        event.preventDefault();
        if (startPending || !setupOpen || (guidedExperienceEnabled() && guidedStep !== 2)
            || !readyProcedureValue || readyProcedureValue !== procedure.value) return;
        void (async () => {
            clearUiError(error);
            startPending = true;
            startButton.disabled = true;
            startButton.textContent = "Starting…";
            try {
                const choice = readProcedureStartChoice(procedure.value);
                const name = input(form, "name").value.trim();
                let expedition;
                if (context.value === ABSTRACT_CONTEXT) {
                    const scaleText = input(form, "scale").value.trim();
                    const unitKind = unit.value as DistanceUnitKind;
                    if (Boolean(scaleText) !== Boolean(unitKind))
                        throw new Error("Provide both physical map scale distance and unit, or leave both empty.");
                    const calibration = scaleText
                        ? {
                            physicalDistancePerWorldUnit: numeric(input(form, "scale")),
                            distanceUnit: distanceUnit(unitKind, form)
                        }
                        : {};
                    const base: Omit<StartStandaloneCrawlSessionInput, "procedureKey"> = {
                        name,
                        context: {
                            kind: "MaplessSpatial",
                            name: input(form, "contextName").value.trim(),
                            ...calibration
                        }
                    };
                    expedition = await api.startStandaloneCellSession(applyStandaloneProcedureChoice(base, choice));
                } else if (context.value === NON_SPATIAL_CONTEXT) {
                    expedition = await api.startStandaloneSession(applyStandaloneProcedureChoice({
                        name,
                        context: {
                            kind: "NonSpatial",
                            name: input(form, "nonSpatialName").value.trim()
                        }
                    }, choice));
                } else {
                    if (!context.value) throw new Error("A map or travel setup is required.");
                    const world = selectedWorld;
                    if (!world || world.id !== context.value)
                        throw new Error("The selected world topology is not loaded. Select it again.");
                    const startCell = {
                        motifCellId: select(form, "motifCellId").value,
                        translation: {
                            u: integer(input(form, "u")), v: integer(input(form, "v"))
                        }
                    };
                    if (choice.kind === "saved") {
                        const compatibility = await api.assessCellProcedure(
                            world.id, choice.procedureId, choice.revision);
                        if (compatibility.status !== "ready")
                            throw new Error(compatibility.explanation);
                    }
                    expedition = await api.startCellExpedition(world.id, applyCellProcedureChoice({
                        name, presentationKey: "dm-controlled", startCell
                    }, choice));
                }
                if (!disposed) navigate(`/expeditions/${expedition.id}`);
            } catch (value) {
                if (!disposed) showUiError(error, value);
            } finally {
                startPending = false;
                if (!disposed) {
                    startButton.disabled = !procedure.value;
                    startButton.textContent = "Start expedition";
                }
            }
        })();
    });

    return () => { disposed = true; worldSelectionGeneration++; startMap?.dispose(); };
}

function renderExpeditions(
    host: HTMLElement,
    detail: HTMLElement,
    expeditions: ExpeditionSummary[],
    worlds: OverworldSummary[],
    api: HexCrawlApi,
    error: HTMLElement,
    count: HTMLElement,
    navigate: (route: string, replace?: boolean) => void): void {
    host.replaceChildren();
    detail.replaceChildren();
    const worldNames = new Map(worlds.map(world => [world.id, world.name]));
    if (expeditions.length === 0) {
        renderEmptyExpeditions(host);
        detail.textContent = "Create an expedition to see its details here.";
        return;
    }

    for (const expedition of expeditions) {
        const card = document.createElement("article");
        card.className = "hc-expedition-card";

        const copy = document.createElement("div");
        const title = document.createElement("h3");
        title.textContent = expedition.name;
        const meta = document.createElement("p");
        meta.className = "hc-muted";
        const contextName = expedition.context.kind === "WorldBound" && expedition.context.overworldId
            ? worldNames.get(expedition.context.overworldId) ?? expedition.context.name
            : expedition.context.name;
        meta.textContent = `${expedition.procedureName} · ${contextLabel(expedition.context.kind)}: ${contextName} · updated ${formatTimestamp(expedition.updatedAt)}`;
        copy.append(title, meta);

        const actions = document.createElement("div");
        actions.className = "hc-button-row";
        const open = () => navigate(`/expeditions/${expedition.id}`);
        const inspect = action("Details", () => showDetail(true));
        inspect.dataset.expDetails = "";
        inspect.setAttribute("aria-label", `Details for ${expedition.name}`);
        actions.append(inspect, action("Open expedition", open, true));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "hc-danger-action";
        deleteButton.textContent = "Delete expedition";
        deleteButton.setAttribute("aria-label", `Delete expedition ${expedition.name}`);
        deleteButton.addEventListener("click", () => {
            const confirmed = window.confirm(
                `Delete expedition “${expedition.name}”?\n\nThis permanently deletes the saved expedition, including its history and expedition state. The overworld itself will not be deleted.`);
            if (!confirmed) return;
            void (async () => {
                clearUiError(error);
                deleteButton.disabled = true;
                deleteButton.textContent = "Deleting…";
                try {
                    await api.deleteExpedition(expedition.id, expedition.version);
                    card.remove();
                    const remaining = host.querySelectorAll(".hc-expedition-card").length;
                    syncExpeditionCount(count, remaining);
                    if (remaining === 0) {
                        renderEmptyExpeditions(host);
                        detail.textContent = "Create an expedition to see its details here.";
                    } else host.querySelector<HTMLButtonElement>("[data-exp-details]")?.click();
                } catch (value) {
                    showUiError(error, value);
                    deleteButton.disabled = false;
                    deleteButton.textContent = "Delete expedition";
                }
            })();
        });
        const showDetail = (scroll: boolean): void => {
            for (const item of host.querySelectorAll<HTMLElement>(".hc-expedition-card")) {
                item.classList.toggle("is-selected", item === card);
                item.querySelector("[data-exp-details]")?.setAttribute("aria-pressed", String(item === card));
            }
            const heading = document.createElement("h2");
            heading.textContent = expedition.name;
            const description = document.createElement("dl");
            for (const [label, value] of [["Ruleset", expedition.procedureName], ["Context", contextLabel(expedition.context.kind)], ["World or setup", contextName], ["Last played", formatTimestamp(expedition.updatedAt)]]) {
                const term = document.createElement("dt"); term.textContent = label;
                const text = document.createElement("dd"); text.textContent = value;
                description.append(term, text);
            }
            const footer = document.createElement("div");
            footer.className = "hc-button-row";
            footer.append(action("Resume expedition", open, true), deleteButton);
            detail.replaceChildren(heading, description, footer);
            if (scroll && detail.parentElement && detail.parentElement.clientWidth < 760)
                detail.scrollIntoView({ block: "nearest" });
        };
        card.append(copy, actions);
        host.append(card);
        if (host.childElementCount === 1) showDetail(false);
    }
}

function renderEmptyExpeditions(host: HTMLElement): void {
    const empty = document.createElement("div");
    empty.className = "hc-empty-state";
    empty.innerHTML = "<strong>No expeditions yet.</strong><span>Start an expedition here, with or without an authored world.</span>";
    host.append(empty);
}

function syncExpeditionCount(count: HTMLElement, value: number): void {
    count.textContent = value === 1 ? "1 expedition" : `${value} expeditions`;
}

function distanceUnit(kind: DistanceUnitKind, form: HTMLFormElement) {
    if (kind === "Mile") return { kind, symbol: "mi", metersPerUnit: 1609.344 };
    if (kind === "Kilometer") return { kind, symbol: "km", metersPerUnit: 1000 };
    return {
        kind,
        symbol: input(form, "symbol").value.trim(),
        metersPerUnit: numeric(input(form, "meters"))
    };
}

function contextLabel(kind: ExpeditionSummary["context"]["kind"]): string {
    if (kind === "WorldBound") return "Map";
    if (kind === "MaplessSpatial") return "Mapless spatial";
    return "Journey / no grid";
}

function action(label: string, onClick: () => void, primary = false): HTMLButtonElement {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    if (primary) button.classList.add("hc-primary-action");
    button.addEventListener("click", onClick);
    return button;
}

function formatTimestamp(value: string): string {
    const date = new Date(value);
    if (Number.isNaN(date.valueOf())) return value;
    return new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" }).format(date);
}
