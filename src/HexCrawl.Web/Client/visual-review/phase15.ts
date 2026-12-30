// @ts-nocheck
import { ensurePartyResponsiveStyles } from "../src/party-responsive-styles";
import { ensureWorkspaceRedesignStyles } from "../src/workspace-redesign-styles";
import { renderWorldList } from "../src/modules/worlds/world-list-view";
import { ensureStyles } from "../src/styles";
import { renderExpedition } from "../src/modules/expeditions/expedition-view";
import { renderToolHome } from "../src/modules/home/tool-home-view";
import { renderProcedureAuthoringWorkspace } from "../src/modules/procedures/procedure-authoring-view";
import { renderProcedureReference } from "../src/modules/procedures/procedure-reference-view";
import { renderWorldEditor } from "../src/modules/worlds/world-editor-view";
// Captured from CrawlTilingNames.RepresentativePreview, not hand-drawn geometry.
import tilingOptions from "./tilings.json";

const params = new URLSearchParams(window.location.search);
const stateName = params.get("state") || "no-course";
const theme = params.get("theme") === "dark" ? "dark" : "light";
const containerWidth = Number(params.get("containerWidth") || "0");
document.documentElement.dataset.bsTheme = theme;

const root = document.getElementById("tool-root");
if (!(root instanceof HTMLElement)) throw new Error("Missing visual-review root.");
if (Number.isFinite(containerWidth) && containerWidth > 0) {
    root.style.width = containerWidth + "px";
    root.style.maxWidth = containerWidth + "px";
}
ensureStyles();
ensureWorkspaceRedesignStyles();
ensurePartyResponsiveStyles();

const responseJson = value => new Response(JSON.stringify(value), {
    status: 200,
    headers: { "Content-Type": "application/json" }
});

const mile = { kind: "Mile", symbol: "mi", metersPerUnit: 1609.344 };
const distance = value => ({ value, unit: mile });

// Headings derive from authored polygon boundaries, never numbered axial directions.
const visualHeading = interfaceIndex => {
    const boundary = visualInterfaces.find(edge => edge.interfaceIndex === interfaceIndex);
    if (!boundary) throw new Error("Unknown fixture cell interface.");
    return {
        x: (boundary.start.x + boundary.end.x) / 2,
        y: (boundary.start.y + boundary.end.y) / 2
    };
};
const visualCell = (u = 0, v = 0) => ({
    tilingId: "visual-tiling",
    address: { motifCellId: "visual-motif", translation: { u, v } }
});
// Geometry for one authored hexagonal preset, expressed as polygon and interfaces.
// Other periodic motifs use the same runtime contracts, not these fixture values.
const visualPolygon = [
    { x: 1, y: 0 }, { x: .5, y: .8660254 }, { x: -.5, y: .8660254 },
    { x: -1, y: 0 }, { x: -.5, y: -.8660254 }, { x: .5, y: -.8660254 }
];
const visualInterfaces = visualPolygon.map((start, interfaceIndex) => ({
    interfaceIndex, boundarySideIndex: interfaceIndex,
    neighborCell: visualCell(interfaceIndex + 1, 0),
    reciprocalInterfaceIndex: (interfaceIndex + visualPolygon.length / 2) % visualPolygon.length,
    start, end: visualPolygon[(interfaceIndex + 1) % visualPolygon.length]
}));

const visualTiling = {
    id: "visual-tiling",
    revision: 1,
    origin: { x: 0, y: 0 },
    topology: { motifCells: [{ id: "visual-motif" }], quotientDsSymbol: "<1:1,1,1:6,3>" },
    physicalDistancePerWorldUnit: distance(12)
};
const richProcedureParameters = {
    "time.interval": { durationTicks: "144000000000" },
    "party.activities": { assignmentScope: "participant", roleKeys: "navigator;scout", activityBudgetModel: "one-per-watch", activityKeys: "navigate;scout;forage" },
    "movement.budget": { budgetModel: "watch-distance", baseBudget: "6", budgetUnit: "mi", limitingScope: "party", travelModeKeys: "normal;fast;slow" },
    "movement.terrain": { adjustmentModel: "multiplier", terrainAdjustments: "clear=1;rough=0.75;difficult=0.5", routeAdjustmentModel: "route-improves-cost", weatherAdjustmentModel: "symbolic" },
    "movement.resolution": { travelResolution: "continuous-distance", actualDistanceResolution: "fixed" },
    "navigation.check": { usesNavigationChecks: "true", usesPersistentVeer: "true" },
    "navigation.outcome": { checkTriggerModel: "per-watch", failureStateModel: "lost", directionalErrorModel: "persistent-veer", recognitionModel: "procedure-check", reorientationModel: "resolved-check" },
    "encounters.cadence": { cadence: "per-watch" },
    "encounters.schedule": { scheduleModel: "travel-and-camp", travelChecksPerInterval: "1", campCheck: "true", terrainProbabilityModel: "table" },
    "survival.resources": { resourceKinds: "food;water;supplies", inventoryModel: "counted", consumptionModel: "resolved-quantity", consumptionInterval: "travel-day" },
    "exploration.foraging": { timeCost: "1", timeUnit: "watch", movementTradeoff: "half-movement", resolutionModel: "skill-check" },
    "survival.camping": { timeCost: "1", timeUnit: "watch", resolutionModel: "fortify-camp", watchModel: "assigned" },
    "time.forced-travel": { normalTravelLimit: "8", limitUnit: "hours", checkModel: "escalating-constitution-save", failureConsequence: "fatigue" },
    "survival.exposure": { dimensions: "temperature;precipitation", evaluationInterval: "per-watch", evaluationModel: "procedure-check", targetScope: "party", consequenceModel: "fatigue" },
    "effects.expedition": { effectKinds: "fatigue;exhaustion", scope: "participant", accumulationModel: "levels", recoveryModel: "rest" },
    "journey.process": { stageModel: "ordered", stageKeys: "approach;crossing;arrival", progressModel: "accumulated", progressKind: "numeric", progressUnit: "legs", progressFloor: "0", progressCeiling: "6", allowNegativeProgress: "false", roleDriven: "true", roleAssignmentModel: "current-at-resolution", stageTransitionModel: "sequential", completionModel: "stage-completion", intervalIntegrationModel: "none" },
    "journey.events": { triggerModel: "explicit", triggerSources: "process-progress;stage-transition", linkMode: "process-linked", targetingModel: "role-or-party", terrainInfluence: "snapshot", consequenceModel: "expedition-consequence", requiresResolvedTrigger: "false", blocksRelevantTravelWhileResolutionRequired: "true" },
    "procedure.helpers": { "travel.enabled": "true", "travel.diceCount": "2", "travel.dieSides": "6", "travel.modifier": "3", "travel.distanceFactor": "0.1", "navigation.enabled": "true", "navigation.diceCount": "1", "navigation.dieSides": "20", "navigation.modifier": "0", "encounter.enabled": "true", "encounter.diceCount": "1", "encounter.dieSides": "6", "encounter.modifier": "0", "encounter.wanderingResults": "1;2", "encounter.keyedLocationResults": "6", "encounter.timingSlots": "4" }
};

function visualProcedureGroup(moduleKey) {
    if (moduleKey === "procedure.helpers") return "Automation";
    if (moduleKey.startsWith("journey.")) return "Journey & events";
    if (["survival.resources", "exploration.foraging", "survival.camping", "time.forced-travel", "survival.exposure", "effects.expedition"].includes(moduleKey)) return "Survival & resources";
    return "Travel flow";
}

function visualTitle(value) {
    return value.replace(/[._-]+/g, " ").replace(/\b\w/g, match => match.toUpperCase());
}

function composerModule(moduleKey, parameters) {
    const parameterSchema = Object.fromEntries(Object.keys(parameters).map(key => [key, {
        type: key === "durationTicks" ? "duration" : "string",
        required: false,
        description: null,
        defaultValue: null
    }]));
    return {
        moduleKey,
        category: visualProcedureGroup(moduleKey),
        displayName: visualTitle(moduleKey),
        purpose: "Representative visual-review configuration for " + visualTitle(moduleKey) + ".",
        executionStage: visualProcedureGroup(moduleKey),
        reads: [],
        produces: [moduleKey],
        requiredDependencies: [],
        optionalDependencies: [],
        presentationMetadata: {},
        mechanic: {
            key: moduleKey + ".visual",
            displayName: visualTitle(moduleKey),
            description: "Representative pinned behavior for rendered readability review.",
            version: 1,
            executionHandler: "visual-review",
            automationLevel: "Assisted",
            executionSupport: "Native",
            inputs: [],
            outputs: [moduleKey],
            parameterSchema,
            compatibilityTags: []
        },
        alternatives: [],
        configurationSchema: parameterSchema,
        parameters,
        requiredInputs: [],
        outputs: [moduleKey],
        dependencyIssues: [],
        isModified: false,
        modificationCount: 0,
        validationIssues: []
    };
}

function composerFixture() {
    return {
        procedureId: "visual-procedure",
        revision: 3,
        key: "visual-procedure",
        name: "Shattered Marches Procedure",
        schemaVersion: "1.1",
        tilingDsSymbol: "<1:1,1,1:6,3>",
        isExecutable: true,
        modificationCount: 0,
        modifiedModuleCount: 0,
        origin: null,
        modules: Object.entries(richProcedureParameters).map(([moduleKey, parameters]) => composerModule(moduleKey, parameters)),
        dependencies: { hasErrors: false, issues: [] },
        dependencyFixes: [],
        overrides: []
    };
}

function referenceFixture() {
    const groups = ["Travel flow", "Survival & resources", "Journey & events", "Automation"];
    const modules = composerFixture().modules.map(module => ({
        moduleKey: module.moduleKey,
        category: module.category,
        section: visualProcedureGroup(module.moduleKey),
        displayName: visualTitle(module.moduleKey),
        purpose: module.purpose,
        executionStage: module.executionStage,
        presentationMetadata: {},
        mechanic: {
            key: module.mechanic.key,
            displayName: module.mechanic.displayName,
            description: module.mechanic.description,
            version: 1,
            executionHandler: "visual-review",
            automationLevel: "Assisted",
            executionSupport: "Native",
            executionStatus: "Native visual-review fixture",
            compatibilityTags: []
        },
        parameters: Object.entries(module.parameters).map(([key, rawValue]) => ({
            key,
            displayName: visualTitle(key),
            type: "string",
            description: null,
            rawValue,
            displayValue: rawValue,
            isUnknown: false,
            listValues: [],
            mapEntries: [],
            technicalDetail: null
        })),
        requiredInputs: [],
        outputs: [],
        diagnostics: [],
        isModified: false,
        modificationCount: 0,
        modificationNotes: []
    }));
    return {
        procedureId: "visual-procedure",
        revision: 3,
        key: "visual-procedure",
        name: "Shattered Marches Procedure",
        schemaVersion: "1.1",
        tilingDsSymbol: "<1:1,1,1:6,3>",
        isExecutable: true,
        modificationCount: 0,
        modifiedModuleCount: 0,
        origin: null,
        dependencies: { hasErrors: false, issues: [] },
        sections: groups.map(name => ({ name, modules: modules.filter(module => module.section === name) }))
    };
}

function visualPreset() {
    const moduleKeys = [
        "time.interval",
        "movement.budget",
        "movement.resolution",
        "navigation.check",
        "navigation.outcome",
        "encounters.cadence"
    ];
    return {
        presetKey: "visual-guided-travel",
        displayName: "Classic exploration travel",
        description: "A representative spatial travel procedure with movement, navigation, and encounter checks.",
        category: "Familiar procedures",
        presetRevision: 1,
        procedure: {
            procedureId: "visual-guided-travel",
            revision: 1,
            key: "visual-guided-travel",
            name: "Classic exploration travel",
            schemaVersion: "1.1",
            tilingDsSymbol: "<1:1,1,1:6,3>",
            isExecutable: true,
            runtime: {
                intervalHours: 4,
                travelResolution: "ContinuousDistance",
                actualDistanceResolution: "Fixed",
                encounterCadence: "PerWatch",
                usesNavigationChecks: true,
                usesPersistentVeer: true,
                resolutionHelpers: null
            },
            focusedIntervalPolicy: {
                support: "Supported",
                intervalHours: 4,
                mechanicKey: "time.interval",
                mechanicVersion: 1,
                executionHandler: "visual-review",
                unsupportedReason: null
            },
            modules: moduleKeys.map(moduleKey => ({
                moduleKey,
                moduleName: visualTitle(moduleKey),
                mechanicKey: moduleKey + ".visual",
                mechanicVersion: 1,
                executionHandler: "visual-review",
                automationLevel: "Assisted",
                parameters: richProcedureParameters[moduleKey]
            }))
        },
        attribution: null,
        disclaimer: null
    };
}

// Representative snapshots copied from current built-in catalog semantics for readability review.
// These do not replace the catalog or claim to be an API-backed real campaign.
function representativeCatalogPresets() {
    const base = visualPreset();
    const item = (moduleKey, parameters, automationLevel) => ({
        moduleKey,
        moduleName: visualTitle(moduleKey),
        mechanicKey: moduleKey + ".catalog-snapshot",
        mechanicVersion: 1,
        executionHandler: "visual-review",
        automationLevel,
        parameters
    });
    const preset = (presetKey, displayName, description, modules, isExecutable, category = "Familiar procedures") => ({
        ...base,
        presetKey,
        displayName,
        description,
        category,
        procedure: {
            ...base.procedure,
            procedureId: presetKey,
            key: presetKey,
            name: displayName,
            isExecutable,
            runtime: isExecutable ? { ...base.procedure.runtime, usesNavigationChecks: false, encounterCadence: "None" } : null,
            modules
        },
        attribution: "Representative snapshot of the built-in catalog.",
        disclaimer: isExecutable ? null : "Some table results remain DM-assisted or manual."
    });

    const bxModules = [
        item("time.interval", { durationTicks: "864000000000" }, "Automatic"),
        item("encounters.cadence", { cadence: "PerDay" }, "Automatic"),
        item("movement.budget", { budgetModel: "fixed-per-day", baseBudget: "1", budgetUnit: "travel-day", limitingScope: "party-limiting" }, "Assisted"),
        item("movement.terrain", { adjustmentModel: "multiplier", terrainAdjustments: "clear=1;broken=0.75;difficult=0.5" }, "Assisted"),
        item("navigation.outcome", { checkTriggerModel: "daily-terrain-or-context", failureStateModel: "lost-until-recognized" }, "Assisted"),
        item("encounters.schedule", { scheduleModel: "daily-terrain-sensitive", travelChecksPerInterval: "1" }, "Assisted"),
        item("survival.resources", { resourceKinds: "food;water", consumptionModel: "fixed-per-person" }, "Manual"),
        item("exploration.foraging", { resolutionModel: "procedure-check" }, "Assisted")
    ];
    const bxDescription = "Daily wilderness travel where terrain, getting lost, encounters, foraging, and supplies matter.";
    const simpleModules = [
        item("time.interval", { durationTicks: "144000000000" }, "Automatic"),
        item("movement.resolution", { travelResolution: "ContinuousDistance", actualDistanceResolution: "Fixed" }, "Automatic"),
        item("navigation.check", { usesNavigationChecks: "false", usesPersistentVeer: "false" }, "Automatic"),
        item("encounters.cadence", { cadence: "None" }, "Automatic")
    ];
    return [
        preset("bx-wilderness", "B/X", bxDescription, bxModules, false),
        preset("ose-classic-fantasy", "Old-School Essentials Classic Fantasy",
            "Uses the same wilderness-travel behavior as B/X while preserving Old-School Essentials as its own source identity.",
            bxModules.map(module => ({ ...module, parameters: { ...module.parameters } })), false),
        preset("simple-fixed-distance", "Simple Fixed Distance",
            "Four-hour fixed-distance travel with partial cell progress and no navigation or encounter checks.",
            simpleModules, true, "Generic starting points"),
        preset("adnd2e-wilderness", "AD&D 2e",
            "Daily overland travel with terrain movement costs and getting lost; encounter scheduling remains manual where source detail is uncertain.",
            [
                item("time.interval", { durationTicks: "864000000000" }, "Automatic"),
                item("movement.budget", { budgetModel: "movement-points", baseBudget: "1" }, "Assisted"),
                item("movement.terrain", { adjustmentModel: "movement-points-per-distance" }, "Assisted"),
                item("navigation.outcome", { checkTriggerModel: "daily-terrain-or-context" }, "Assisted"),
                item("encounters.schedule", { scheduleModel: "manual-contextual" }, "Assisted")
            ], false),
        preset("one-ring-2e-journey", "The One Ring 2e",
            "Role-driven journeys with route planning, Guide progress, journey events, terrain influence, and fatigue.",
            [
                item("movement.budget", { budgetModel: "journey-progress" }, "Assisted"),
                item("party.activities", { activityBudgetModel: "journey-role", roleKeys: "guide;hunter;lookout;scout" }, "Manual"),
                item("journey.process", { stageModel: "route-then-events-then-arrival", progressModel: "guide-marching-progress", completionModel: "arrival" }, "Manual"),
                item("journey.events", { triggerModel: "journey-events" }, "Manual")
            ], false)
    ];
}

const savedProcedure = {
    procedureId: "visual-procedure",
    revision: 3,
    key: "visual-procedure",
    name: "Shattered Marches Procedure",
    campaignId: null,
    originPresetKey: null,
    originPresetDisplayName: null,
    isExecutable: true,
    moduleCount: Object.keys(richProcedureParameters).length,
    createdAt: "2026-10-06T04:00:00Z"
};

function installProcedureFetch() {
    const original = window.fetch.bind(window);
    window.fetch = async (input, init) => {
        const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
        const body = init?.body ? JSON.parse(String(init.body)) : {};
        if (url.endsWith("/api/procedures/tilings")) return responseJson(tilingOptions);
        if (url.endsWith("/api/procedures")) return responseJson([savedProcedure]);
        if (url.endsWith("/api/procedures/visual-procedure/revisions")) {
            return responseJson([{
                procedureId: "visual-procedure",
                revision: 3,
                name: "Shattered Marches Procedure",
                modificationCount: 0,
                createdAt: "2026-10-06T04:00:00Z"
            }]);
        }
        if (url.includes("/api/procedures/composer/canonical/draft")) {
            return responseJson({
                procedureId: "visual-procedure",
                revision: 3,
                canonicalJson: JSON.stringify({
                    procedureId: "visual-procedure",
                    revision: 3,
                    schemaVersion: "1.1",
                    tilingDsSymbol: body.tilingDsSymbol ?? "<1:1,1,1:6,3>",
                    name: "Shattered Marches Procedure",
                    modules: Object.entries(richProcedureParameters).map(([moduleKey, parameters]) => ({ moduleKey, parameters }))
                }, null, 2)
            });
        }
        if (url.endsWith("/api/procedures/composer/canonical/validate")) {
            return responseJson({ isValid: true });
        }
        if (url.includes("/api/procedures/visual-procedure/revisions/3/reference")) {
            return responseJson(referenceFixture());
        }
        if (url.includes("/api/procedures/composer/draft") || url.includes("/api/procedures/visual-procedure")) {
            return responseJson({ ...composerFixture(), tilingDsSymbol: body.tilingDsSymbol ?? "<1:1,1,1:6,3>" });
        }
        return new Response(JSON.stringify({ detail: "visual-review procedure stub" }), {
            status: 404,
            headers: { "Content-Type": "application/json" }
        });
    };
    return () => { window.fetch = original; };
}

function emitSpecialMetrics(surface) {
    const buttons = Array.from(root.querySelectorAll("button"));
    const text = root.textContent || "";
    const metrics = {
        state: stateName,
        surface,
        theme,
        viewportWidth: window.innerWidth,
        viewportHeight: window.innerHeight,
        reviewWidth: Math.round(root.getBoundingClientRect().width),
        reviewScrollWidth: root.scrollWidth,
        scrollWidth: document.documentElement.scrollWidth,
        scrollHeight: document.documentElement.scrollHeight,
        pageTitle: root.querySelector("h1")?.textContent?.trim() || null,
        openExpeditionButtons: buttons.filter(button => button.textContent?.trim() === "Open expedition").length,
        startExpeditionVisible: text.includes("Start expedition"),
        manageRulesetsVisible: buttons.some(button => button.textContent?.trim() === "Rulesets"),
        manageWorldsVisible: buttons.some(button => button.textContent?.trim() === "Worlds / maps"),
        gmUtilitiesVisible: text.includes("GM utilities"),
        compactVisible: Boolean(root.querySelector(".hc-compact-procedure")),
        advancedVisible: Boolean(root.querySelector(".hc-advanced-layout")),
        jsonVisible: Boolean(root.querySelector(".hc-json-editor")),
        procedureHomeVisible: text.includes("Saved rulesets") && text.includes("New custom ruleset"),
        expectedProcedureModuleCount: Object.keys(richProcedureParameters).length,
        procedureModuleCards: root.querySelectorAll(".hc-rule-card").length,
        procedureFactGroups: root.querySelectorAll(".hc-rule-fact-group").length,
        referenceVisible: Boolean(root.querySelector(".hc-procedure-reference")),
        referenceModuleCount: root.querySelectorAll(".hc-reference-module").length,
        referenceFactGroups: root.querySelectorAll(".hc-reference-rule-group").length,
        exactParameterDisclosures: Array.from(root.querySelectorAll("summary")).filter(summary => summary.textContent?.trim() === "Exact parameter detail").length,
        technicalModeLabels: ["Compact", "Advanced", "JSON"].filter(label => text.includes(label)).length,
        guidedSetupVisible: text.includes("Set up the expedition you want to run."),
        directoryVisible: Boolean(root.querySelector("[data-expedition-directory]:not([hidden])")),
        setupVisible: Boolean(root.querySelector("[data-expedition-create]:not([hidden])")),
        setupMapVisible: Boolean(root.querySelector("[data-start-map] canvas")),
        visualChoiceCount: root.querySelectorAll(".hc-choice-row").length,
        presetSearchWorks: root.dataset.presetSearchWorks === "true",
        presetTabsWork: root.dataset.presetTabsWork === "true",
        advancedSearchWorks: root.dataset.advancedSearchWorks === "true",
        worldSearchWorks: root.dataset.worldSearchWorks === "true",
        worldCreateVisible: Boolean(root.querySelector("[data-world-create]:not([hidden])")),
        guidanceToggleVisible: buttons.some(button => ["Hide beginner help", "Show beginner help"].includes(button.textContent?.trim() || "")),
        guidedFieldHelpCount: root.querySelectorAll("[data-guided-help]").length,
        presetDecisionFactGroups: root.querySelectorAll(".hc-preset-decision-facts").length,
        presetCautionCount: root.querySelectorAll(".hc-preset-caution").length,
        representativePresetTitles: Array.from(root.querySelectorAll(".hc-preset-card h3")).map(node => node.textContent?.trim()),
        presetViewDetailsButtons: buttons.filter(button => button.textContent?.trim() === "View details").length,
        guidedSetupStepCount: root.querySelectorAll("[data-setup-step]").length,
        visibleGuidedSetupSteps: Array.from(root.querySelectorAll("[data-setup-step]")).filter(step => !step.hidden).length,
        guidedSetupPreservesInputs: root.dataset.guidedSetupPreservesInputs === "true",
        guidedSetupAllContexts: root.dataset.guidedSetupAllContexts === "true",
        guidedSetupTransitioned: root.dataset.guidedSetupTransitioned === "true",
        guidedSetupDirectShowsAll: root.dataset.guidedSetupDirectShowsAll === "true",
        guidedSetupReenablePreservesStep: root.dataset.guidedSetupReenablePreservesStep === "true",
        guidedSetupCreateCalls: Number(root.dataset.guidedSetupCreateCalls || "0"),
        mapScaleFieldCount: root.querySelectorAll(".hc-map-scale-field").length,
        guidedActionGuideVisible: Boolean(root.querySelector(".hc-guided-action-guide")),
        compactGuidanceVisible: text.includes("How to use Compact"),
        guidedRuleWhyCount: Array.from(root.querySelectorAll("summary")).filter(summary => summary.textContent?.trim() === "Why?").length,
        guidedNextActionWhyVisible: Array.from(root.querySelectorAll("summary")).some(summary => summary.textContent?.trim() === "Why is this next?"),
        selectedCellSummary: root.querySelector(".hc-selected-cell-panel p:not(.hc-hint)")?.textContent?.trim() || null,
        selectedCellTerrain: root.querySelector(".hc-selected-cell-panel input[name=terrain]")?.value || null,
        selectedCellHiddenPoiVisible: text.includes("Ruined Watchtower · Ruin"),
        selectedCellRoadVisible: text.includes("Old King's Road · road"),
        selectedCellRouteBehaviorVisible: text.includes("SpatialFeature: route · good-road"),
        selectedCellAdvancedOpen: Boolean(root.querySelector(".hc-selected-cell-panel details.hc-stack[open]")),
        mapHeight: Math.round(root.querySelector("[data-map]")?.getBoundingClientRect().height || 0)
    };
    document.getElementById("review-metrics").textContent = JSON.stringify(metrics);
    document.documentElement.dataset.visualReviewReady = "true";
}

if (stateName === "home" || stateName === "home-setup") {
    const restoreFetch = installProcedureFetch();
    let createCalls = 0;
    const api = {
        listExpeditions: async () => [{
            id: "visual-expedition",
            context: { kind: "WorldBound", name: "The Shattered Marches", overworldId: "visual-world" },
            name: "Crossing the Shattered Marches",
            procedureName: "Shattered Marches Procedure",
            version: 42,
            createdAt: "2026-10-05T12:00:00Z",
            updatedAt: "2026-10-06T04:00:00Z"
        }],
        listOverworlds: async () => [{
            id: "visual-world",
            name: "The Shattered Marches",
            version: 8,
            createdAt: "2026-10-01T12:00:00Z",
            updatedAt: "2026-10-06T04:00:00Z"
        }],
        getProcedurePresets: async () => [visualPreset()],
        assessCellProcedure: async () => ({status:"ready", explanation:"Compatible fixture"}),
        getOverworld: async () => ({id: "visual-world", name: "The Shattered Marches", version: 8,
            tiling: visualTiling, features: [], locations: [], sourceMaps: []}),
        listVisibleCells: async () => [{id: visualCell(), center: {x:0,y:0}, polygon: visualPolygon}],
        lookupWorldCell: async () => ({status: "Unique", candidates: [visualCell(2,3)]}),
        resolveWorldCell: async () => ({id: visualCell(2,3), center: {x:0,y:0}, polygon: visualPolygon}),
        startStandaloneSession: async () => { createCalls += 1; throw new Error("visual review must not create"); },
        startStandaloneCellSession: async () => { createCalls += 1; throw new Error("visual review must not create"); },
        startCellExpedition: async () => { createCalls += 1; throw new Error("visual review must not create"); }
    };
    await renderToolHome(root, api, () => {});

    root.querySelector("[data-new-expedition]")?.click();
    const setup = root.querySelector("[data-start-mapless]");
    const context = setup?.querySelector('select[name="context"]');
    const nextContext = setup?.querySelector('[data-setup-next="1"]');
    const nextRules = setup?.querySelector('[data-setup-next="2"]');
    const backRules = setup?.querySelector('[data-setup-back="1"]');
    const backContext = setup?.querySelector('[data-setup-back="0"]');
    const name = setup?.querySelector('input[name="name"]');
    const scale = setup?.querySelector('input[name="scale"]');
    const unit = setup?.querySelector('select[name="unit"]');
    const guidanceToggle = root.querySelector(".hc-guidance-toggle");
    if (context && nextContext && nextRules && backRules && backContext && name && scale && unit && guidanceToggle) {
        context.value = "__abstract__";
        context.dispatchEvent(new Event("change", { bubbles: true }));
        const atStep = number => {
            const active = Array.from(root.querySelectorAll("[data-setup-step]")).filter(step => !step.hidden);
            return active.length === 1 && Number(active[0].dataset.setupStep) === number;
        };
        const couldAdvanceContext = !nextContext.disabled;
        nextContext.click();
        await new Promise(resolve => setTimeout(resolve, 30));
        const reachedRules = atStep(1) && !nextRules.disabled;
        nextRules.click();
        const reachedDetails = atStep(2);
        root.dataset.guidedSetupTransitioned = String(couldAdvanceContext && reachedRules && reachedDetails);
        const abstractShown = !setup.querySelector("[data-abstract-context]").hidden
            && setup.querySelector("[data-nonspatial-context]").hidden;
        name.value = "Preserved expedition";
        scale.value = "6";
        unit.value = "Mile";
        unit.dispatchEvent(new Event("change", { bubbles: true }));
        backRules.click();

        guidanceToggle.click();
        const setupSteps = Array.from(root.querySelectorAll("[data-setup-step]"));
        root.dataset.guidedSetupDirectShowsAll = String(setupSteps.every(step => !step.hidden));
        guidanceToggle.click();
        const ruleStep = root.querySelector('[data-setup-step="1"]');
        root.dataset.guidedSetupReenablePreservesStep = String(
            Boolean(ruleStep && !ruleStep.hidden && setupSteps.filter(step => !step.hidden).length === 1));

        nextRules.click();
        root.dataset.guidedSetupPreservesInputs = String(
            name.value === "Preserved expedition" && scale.value === "6" && unit.value === "Mile");
        backRules.click();
        backContext.click();
        context.value = "visual-world";
        context.dispatchEvent(new Event("change", { bubbles: true }));
        await new Promise(resolve => setTimeout(resolve, 30));
        nextContext.click();
        nextRules.click();
        const worldShown = setup.querySelector("[data-abstract-context]").hidden
            && setup.querySelector("[data-nonspatial-context]").hidden;
        backRules.click();
        backContext.click();
        context.value = "__nonspatial__";
        context.dispatchEvent(new Event("change", { bubbles: true }));
        const rules = setup.querySelector('select[name="procedure"]');
        rules.value = "preset:" + visualPreset().presetKey;
        rules.dispatchEvent(new Event("change", {bubbles:true}));
        nextContext.click();
        nextRules.click();
        const nonspatialShown = setup.querySelector("[data-abstract-context]").hidden
            && !setup.querySelector("[data-nonspatial-context]").hidden;
        root.dataset.guidedSetupAllContexts = String(abstractShown && worldShown && nonspatialShown);
        backRules.click();
        backContext.click();
        context.value = "__abstract__";
        context.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (stateName === "home") root.querySelector("[data-cancel-setup]")?.click();
    root.dataset.guidedSetupCreateCalls = String(createCalls);
    document.activeElement?.blur?.();
    window.scrollTo(0, 0);
    emitSpecialMetrics("home");
    window.addEventListener("pagehide", restoreFetch, { once: true });
} else if (stateName === "world-list" || stateName === "world-create") {
    const restoreFetch = installProcedureFetch();
    await renderWorldList(root, {
        listOverworlds: async () => [
            { id:"visual-world", name:"The Shattered Marches", updatedAt:"2026-10-06T04:00:00Z", version:8 },
            { id:"another-world", name:"Woodland Coast", updatedAt:"2026-10-06T04:00:00Z", version:1 }
        ]
    }, () => {});
    const search = root.querySelector('[aria-label="Search worlds"]');
    search.value = "woodland";
    search.dispatchEvent(new Event("input", { bubbles:true }));
    root.dataset.worldSearchWorks = String(root.querySelectorAll(".hc-world-card:not([hidden])").length === 1);
    search.value = "";
    search.dispatchEvent(new Event("input", { bubbles:true }));
    if (stateName === "world-create") root.querySelector("[data-new-world]").click();
    emitSpecialMetrics("world-library");
    window.addEventListener("pagehide", restoreFetch, { once: true });
} else if (stateName.startsWith("procedure-")) {
    const restoreFetch = installProcedureFetch();
    const api = { getProcedurePresets: async () => [visualPreset(), ...representativeCatalogPresets()] };
    if (stateName === "procedure-home" || stateName === "procedure-catalog") {
        localStorage.removeItem("hex-crawl.procedure-authoring.mode");
        await renderProcedureAuthoringWorkspace(root, api, null, () => {});
        if (stateName === "procedure-catalog") {
            Array.from(root.querySelectorAll("button"))
                .find(button => button.textContent?.trim() === "Browse all presets")?.click();
            const search = root.querySelector('[aria-label="Search presets"]');
            search.value = "Old-School";
            search.dispatchEvent(new Event("input", {bubbles:true}));
            root.dataset.presetSearchWorks = String(root.querySelectorAll(".hc-preset-card").length === 1);
            const detail = root.querySelector(".hc-preset-detail-pane");
            const rules = Array.from(detail.querySelectorAll("button")).find(button => button.textContent === "Rules");
            rules.click();
            root.dataset.presetTabsWork = String(!detail.querySelector(".hc-inspect-rules").hidden);
            search.value = "";
            search.dispatchEvent(new Event("input", {bubbles:true}));
        }
    } else if (stateName === "procedure-reference") {
        await renderProcedureReference(root, "visual-procedure", 3, () => {});
    } else {
        const mode = stateName.replace("procedure-", "");
        localStorage.setItem("hex-crawl.procedure-authoring.mode", mode);
        await renderProcedureAuthoringWorkspace(root, api, "visual-procedure", () => {});
        if (mode === "advanced") {
            const search = root.querySelector('[aria-label="Find a rule"]');
            search.value = "navigation";
            search.dispatchEvent(new Event("input",{bubbles:true}));
            const visible = Array.from(root.querySelectorAll(".hc-advanced-module-row:not([hidden])"));
            root.dataset.advancedSearchWorks = String(visible.length > 0 && visible.every(row => row.textContent.toLowerCase().includes("navigation")));
            search.value = "";
            search.dispatchEvent(new Event("input",{bubbles:true}));
        }
    }
    emitSpecialMetrics("procedure");
    // Keep the isolated fixture active for interactive review after initial rendering.
    window.addEventListener("pagehide", restoreFetch, { once: true });
} else if (stateName === "world-selected-cell") {
    const restoreFetch = installProcedureFetch();
    const worldFixture = {
        id: "visual-world",
        name: "The Shattered Marches",
        version: 12,
        createdAt: "2026-10-01T12:00:00Z",
        updatedAt: "2026-10-07T05:00:00Z",
        tiling: visualTiling,
        features: [{
            id: "road-1",
            name: "Old King's Road",
            category: "road",
            kind: "Line",
            position: null,
            path: [{ x: -2.5, y: -0.8 }, { x: 0, y: 0 }, { x: 2.5, y: 0.8 }],
            boundary: null
        }, {
            id: "forest-region",
            name: "Blackwood Forest",
            category: "forest",
            kind: "Region",
            position: null,
            path: null,
            boundary: [{ x: -0.8, y: -0.8 }, { x: 1.1, y: -0.6 }, { x: 0.9, y: 1.0 }, { x: -0.9, y: 0.8 }]
        }],
        locations: [{
            id: "tower-1",
            name: "Ruined Watchtower",
            category: "Ruin",
            position: { x: 0, y: 0 },
            discoverability: "Hidden"
        }],
        sourceMaps: []
    };
    const environmentFixture = {
        overworldId: worldFixture.id,
        version: worldFixture.version,
        annotations: [{
            id: "cell-environment",
            scope: { kind: "Cell", cell: { tilingId: "visual-tiling", address: { motifCellId: "visual-motif", translation: { u: 0, v: 0 } } }, featureId: null },
            facts: [{
                id: "terrain-1",
                dimension: "terrain",
                valueKind: "Tag",
                tag: "forest",
                measurement: null,
                provenance: "visual-review",
                note: null
            }, {
                id: "visibility-1",
                dimension: "visibility",
                valueKind: "Tag",
                tag: "dense",
                measurement: null,
                provenance: "visual-review",
                note: null
            }]
        }, {
            id: "road-environment",
            scope: { kind: "SpatialFeature", cell: null, featureId: "road-1" },
            facts: [{
                id: "route-1",
                dimension: "route",
                valueKind: "Tag",
                tag: "good-road",
                measurement: null,
                provenance: "visual-review",
                note: null
            }]
        }]
    };
    const cellPolygon = [
        { x: 1, y: 0 }, { x: .5, y: .8660254 }, { x: -.5, y: .8660254 },
        { x: -1, y: 0 }, { x: -.5, y: -.8660254 }, { x: .5, y: -.8660254 }
    ];
    const cellGeometry = {
        id: visualCell(), center: { x: 0, y: 0 }, polygon: cellPolygon
    };
    const api = {
        getOverworld: async () => worldFixture,
        getWorldEnvironment: async () => environmentFixture,
        getProcedurePresets: async () => [],
        getPresentationProfiles: async () => [{
            key: "exploration-map", name: "Exploration map",
            automationMode: "DmControlled", playerGrid: "None",
            terrainMode: "Hidden", markEnteredCellKnown: false
        }],
        listExpeditions: async () => [],
        listSourceMaps: async () => ({ overworldVersion: worldFixture.version, sourceMaps: [] }),
        listVisibleCells: async () => [cellGeometry],
        lookupWorldCell: async () => ({ status: "Unique", candidates: [cellGeometry.id] }),
        resolveWorldCell: async () => cellGeometry
    };
    await renderWorldEditor(root, api, worldFixture.id, () => {});
    const canvas = root.querySelector(".hc-map-canvas");
    if (!(canvas instanceof HTMLCanvasElement))
        throw new Error("The generalized map selection canvas did not mount.");
    canvas.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    for (let attempt = 0; attempt < 20; attempt++) {
        if (root.querySelector(".hc-selected-cell-panel input[name=terrain]")) break;
        await new Promise(resolve => setTimeout(resolve, 25));
    }
    if (!root.querySelector(".hc-selected-cell-panel input[name=terrain]"))
        throw new Error("Qualified polygon selection did not render its world authoring panel.");
    emitSpecialMetrics("world");
    restoreFetch();
} else {
const world = {
    id: "visual-world",
    name: "The Shattered Marches",
    version: 8,
    createdAt: "2026-10-01T12:00:00Z",
    updatedAt: "2026-10-06T04:00:00Z",
    tiling: visualTiling,
    features: [{
        id: "feature-ridge",
        name: "Ashen Ridge",
        category: "ridge",
        kind: "Point",
        position: { x: 1.5, y: 0.866 },
        path: null,
        boundary: null
    }],
    locations: [{
        id: "location-tower",
        name: "Old Signal Tower",
        category: "landmark",
        position: { x: -1.5, y: 0.866 },
        discoverability: "Obvious"
    }],
    sourceMaps: []
};

function moduleDef(moduleKey) {
    return {
        moduleKey,
        moduleName: moduleKey,
        mechanicKey: moduleKey,
        mechanicVersion: 1,
        executionHandler: "visual-review",
        automationLevel: "Assisted",
        parameters: moduleKey === "effects.expedition"
            ? { effectKinds: "fatigue;exhaustion" }
            : {}
    };
}

function procedure() {
    return {
        procedureId: "visual-procedure",
        revision: 15,
        key: "phase15-visual",
        name: "Expedition Procedure",
        schemaVersion: "1.1",
        tilingDsSymbol: "<1:1,1,1:6,3>",
        isExecutable: true,
        runtime: {
            intervalHours: 4,
            travelResolution: "ContinuousDistance",
            actualDistanceResolution: "Fixed",
            encounterCadence: "None",
            usesNavigationChecks: false,
            usesPersistentVeer: true,
            resolutionHelpers: null
        },
        focusedIntervalPolicy: {
            support: "Supported",
            intervalHours: 4,
            mechanicKey: "time.interval",
            mechanicVersion: 1,
            executionHandler: "visual-review",
            unsupportedReason: null
        },
        modules: [
            "time.interval",
            "movement.resolution",
            "navigation.check",
            "encounters.cadence",
            "party.activities",
            "survival.resources",
            "time.forced-travel",
            "effects.expedition",
            "journey.process"
        ].map(moduleDef)
    };
}

function party() {
    const members = ["Ari", "Brann", "Cora", "Dain", "Eli"].map((name, index) => ({
        id: "member-" + (index + 1),
        name,
        externalCharacterId: null,
        countsTowardPartyMovement: true
    }));
    return {
        members,
        marchingOrder: members.map((member, index) => ({ memberId: member.id, rank: index + 1, file: 1 })),
        watchList: [{ slot: 1, memberIds: ["member-2", "member-4"], label: "First watch" }],
        standingOrders: [{ id: "order-1", text: "Keep the lantern hooded near settlements.", enabled: true }],
        activityAssignments: [
            { id: "assignment-1", scope: "Participant", participantId: "member-1", activityKey: "navigate", roleKey: "navigator", note: null },
            { id: "assignment-2", scope: "Participant", participantId: "member-3", activityKey: "scout", roleKey: "scout", note: null }
        ],
        movementContributors: [],
        baseMovement: {
            perHour: distance(1.5),
            perWatch: distance(6),
            perMarch: distance(24),
            limitingMemberId: null,
            note: "Party overland pace"
        }
    };
}

function movement(resolved, travelModeKeys = ["normal", "fast", "slow"]) {
    return {
        policy: {
            support: "Supported",
            budgetModel: "watch-distance",
            baseBudget: 6,
            budgetUnit: "mi",
            limitingScope: "Party",
            travelModeKeys,
            terrainSupport: "Supported",
            terrainAdjustmentModel: "multiplier",
            terrainAdjustments: {},
            routeAdjustmentModel: "symbolic",
            weatherAdjustmentModel: "symbolic",
            mechanicKey: "movement.resolution",
            mechanicVersion: 1,
            executionHandler: "visual-review",
            unsupportedReason: null
        },
        status: resolved ? "Resolved" : "InputRequired",
        effectiveValue: resolved ? 6 : null,
        effectiveUnit: resolved ? "mi" : null,
        effectivePerUnit: resolved ? "watch" : null,
        effectiveDistanceUnit: resolved ? mile : null,
        limitingContributorKey: null,
        limitingParticipantId: null,
        preOverrideValue: resolved ? 6 : null,
        contributors: [],
        provenance: resolved ? ["party:base"] : [],
        missingInputs: resolved ? [] : ["party base movement"],
        diagnostics: [],
        referenceUse: resolved ? "AuthoritativeBase" : "None",
        suggestedExpectedDistance: resolved ? distance(6) : null
    };
}

function runtimeFixture() {
    return {
        id: "visual-" + stateName,
        overworldId: world.id,
        context: {
            kind: "WorldBound",
            name: "The Shattered Marches",
            overworldId: world.id,
            tiling: world.tiling
        },
        name: "Crossing the Shattered Marches",
        version: 42,
        createdAt: "2026-10-05T12:00:00Z",
        updatedAt: "2026-10-06T04:00:00Z",
        procedure: procedure(),
        presentation: null,
        pauseReason: null,
        remainingWatchHours: 0,
        expedition: {
            id: "visual-" + stateName,
            isSpatial: true,
            currentCell: visualCell(),
            cellTraversal: {
                currentCell: visualCell(),
                position: { x: 0, y: 0 },
                enteredFrom: null,
                entryInterfaceIndex: null,
                travelHeading: null,
                selectedExitInterfaceIndex: null
            },
            position: { x: 0, y: 0 },
            positionPrecision: "Exact",
            intendedHeading: null,
            actualHeading: null,
            isLost: false,
            veerDegrees: 0,
            distanceTraveled: distance(18),
            elapsedTravelHours: 12,
            currentDay: 1,
            completedWatches: 3,
            activeWatchNumber: null,
            activeWatchTotalHours: null,
            activeWatchElapsedHours: null,
            activeWatchRemainingHours: null,
            activeWatchPendingDecision: null,
            activePaceKey: null,
            activeActivityAssignments: [],
            activeNavigationAidKey: null,
            activeSuppressesNavigationCheck: false,
            activeResetsVeerAtBoundary: false,
            activeDeliberateDoubleBack: false,
            activeContinueAcrossBoundaries: false,
            activeEncounterKind: null,
            activeEncounterHour: null,
            activeEncounterHandled: null,
            pendingEncounter: null
        },
        party: party(),
        participantActivityPolicy: {
            support: "Supported",
            assignmentScope: "Participant",
            activityBudgetModel: "one-primary",
            activityKeys: ["navigate", "scout", "forage"],
            roleKeys: ["navigator", "scout", "lookout"],
            mechanicKey: "party.activities",
            mechanicVersion: 1,
            executionHandler: "visual-review",
            unsupportedReason: null
        },
        movementComposition: movement(true),
        knowledge: [],
        history: [{
            sequence: 1,
            watchNumber: 1,
            kind: "WatchCompleted",
            expeditionElapsedHours: 4,
            message: "First travel watch completed.",
            distanceValue: 6,
            distanceUnit: "mi",
            subjectId: null,
            subjectType: null
        }]
    };
}

function nonSpatialRuntimeFixture() {
    const value = runtimeFixture();
    value.overworldId = null;
    value.context = {
        kind: "NonSpatial",
        name: "The Shattered Marches journey"
    };
    value.procedure = {
        ...procedure(),
        name: "Journey Procedure",
        runtime: null,
        focusedIntervalPolicy: {
            support: "None",
            intervalHours: null,
            mechanicKey: null,
            mechanicVersion: null,
            executionHandler: null,
            unsupportedReason: null
        },
        modules: [
            "party.activities",
            "journey.process",
            "journey.events",
            "effects.expedition"
        ].map(moduleDef)
    };
    value.expedition = {
        id: "visual-" + stateName,
        isSpatial: false,
        elapsedTravelHours: 18,
        currentDay: 3,
        completedWatches: 0,
        activeWatchNumber: null,
        activeWatchTotalHours: null,
        activeWatchElapsedHours: null,
        activeWatchRemainingHours: null,
        activeWatchPendingDecision: null,
        activePaceKey: null,
        activeActivityAssignments: [],
        pendingEncounter: null
    };
    value.movementComposition = {
        policy: {
            support: "None",
            budgetModel: null,
            baseBudget: null,
            budgetUnit: null,
            limitingScope: null,
            travelModeKeys: [],
            terrainSupport: "None",
            terrainAdjustmentModel: null,
            terrainAdjustments: {},
            routeAdjustmentModel: null,
            weatherAdjustmentModel: null,
            mechanicKey: null,
            mechanicVersion: null,
            executionHandler: null,
            unsupportedReason: null
        },
        status: "NotApplicable",
        effectiveValue: null,
        effectiveUnit: null,
        effectivePerUnit: null,
        effectiveDistanceUnit: null,
        limitingContributorKey: null,
        limitingParticipantId: null,
        preOverrideValue: null,
        contributors: [],
        provenance: [],
        missingInputs: [],
        diagnostics: [],
        referenceUse: "None",
        suggestedExpectedDistance: null
    };
    value.knowledge = [];
    return value;
}

function maplessRuntimeFixture() {
    const value = runtimeFixture();
    value.overworldId = null;
    value.context = {
        kind: "MaplessSpatial",
        name: "Unmapped route",
        tiling: world.tiling
    };
    return value;
}

function survivalFixture(forced) {
    const unsupported = {
        support: "None",
        mechanicKey: null,
        mechanicVersion: null,
        executionHandler: null,
        unsupportedReason: null
    };
    return {
        expeditionVersion: 42,
        resourcePolicy: {
            support: "Supported",
            resourceKinds: ["food", "water"],
            inventoryModel: "Counted",
            consumptionModel: "resolved-quantity",
            consumptionInterval: "travel-day",
            mechanicKey: "survival.resources",
            mechanicVersion: 1,
            executionHandler: "visual-review",
            unsupportedReason: null
        },
        foragingPolicy: {
            ...unsupported,
            resolutionModel: null,
            timeCost: null,
            timeUnit: null,
            movementTradeoff: null,
            activityBacked: false
        },
        campingPolicy: {
            ...unsupported,
            resolutionModel: null,
            timeCost: null,
            timeUnit: null,
            watchModel: null,
            activityBacked: false
        },
        forcedTravelPolicy: {
            support: "Supported",
            normalTravelLimit: 8,
            limitUnit: "Hours",
            checkModel: "resolved-check",
            failureConsequence: "fatigue",
            failureTargetScope: "Participant",
            mechanicKey: "time.forced-travel",
            mechanicVersion: 1,
            executionHandler: "visual-review",
            unsupportedReason: null
        },
        exposurePolicy: {
            ...unsupported,
            dimensions: [],
            evaluationModel: null,
            evaluationInterval: null,
            targetScope: null,
            consequenceModel: null
        },
        resources: [
            {
                id: "food",
                resourceKey: "food",
                target: { scope: "Party", targetId: null },
                inventoryModel: "Counted",
                quantity: 8,
                unit: "ration",
                symbolicState: null,
                supplyDieSides: null,
                isDepleted: false,
                note: null
            },
            {
                id: "water",
                resourceKey: "water",
                target: { scope: "Party", targetId: null },
                inventoryModel: "Counted",
                quantity: 10,
                unit: "waterskin",
                symbolicState: null,
                supplyDieSides: null,
                isDepleted: false,
                note: null
            }
        ],
        forcedTravel: {
            amountSinceReset: forced ? 10 : 4,
            unit: "Hours",
            normalLimit: 8,
            thresholdReached: forced,
            forcedTravelBegun: forced,
            checkDue: forced,
            pendingCheckId: forced ? "forced-check" : null,
            pendingConsequenceId: null,
            lastResolution: null
        },
        exposure: [{
            id: "cold",
            exposureKey: "cold",
            target: { scope: "Party", targetId: null },
            amount: 1,
            unit: "step",
            sourceOccurrenceIds: ["visual-exposure"]
        }],
        camp: null,
        environmentFacts: [],
        pendingResourceConsequences: []
    };
}

function journeySurvivalFixture() {
    const state = survivalFixture(false);
    state.resourcePolicy = {
        ...state.resourcePolicy,
        support: "None",
        resourceKinds: [],
        mechanicKey: null,
        mechanicVersion: null,
        executionHandler: null
    };
    state.forcedTravelPolicy = {
        ...state.forcedTravelPolicy,
        support: "None",
        normalTravelLimit: null,
        limitUnit: null,
        checkModel: null,
        failureConsequence: null,
        failureTargetScope: null,
        mechanicKey: null,
        mechanicVersion: null,
        executionHandler: null
    };
    state.resources = [];
    state.exposure = [];
    state.pendingResourceConsequences = [];
    state.forcedTravel = {
        amountSinceReset: 0,
        unit: null,
        normalLimit: null,
        thresholdReached: false,
        forcedTravelBegun: false,
        checkDue: false,
        pendingCheckId: null,
        pendingConsequenceId: null,
        lastResolution: null
    };
    return state;
}

function effectsFixture(active = false) {
    return {
        policy: {
            support: "Supported",
            effectKinds: ["fatigue", "exhaustion"],
            accumulationModel: "levels",
            recoveryModel: "rest",
            scope: "Participant",
            mechanicKey: "effects.expedition",
            mechanicVersion: 1,
            executionHandler: "visual-review",
            unsupportedReason: null
        },
        activeEffects: active ? [{
            id: "effect-fatigue",
            effectKey: "fatigue",
            target: { scope: "Participant", targetId: "member-1" },
            mergeKey: "fatigue:member-1",
            level: 2,
            magnitude: null,
            unit: null,
            state: null,
            movementComponents: [],
            sourceConsequenceIds: ["consequence-fatigue"],
            provenance: [{
                sourceKind: "ForcedTravelResult",
                sourceKey: "forced-travel-check",
                sourceReference: null,
                providerName: null,
                note: "Failed forced-travel check"
            }],
            recoveryModel: "rest"
        }] : [],
        appliedConsequences: [],
        pendingConsequences: [],
        history: active ? [{
            id: "effect-audit-1",
            effectId: "effect-fatigue",
            effectKey: "fatigue",
            operation: "adjust-level",
            beforeLevel: 1,
            afterLevel: 2,
            beforeMagnitude: null,
            afterMagnitude: null,
            consequenceId: "consequence-fatigue",
            provenance: {
                sourceKind: "ForcedTravelResult",
                sourceKey: "forced-travel-check",
                sourceReference: null,
                providerName: null,
                note: "Failed forced-travel check"
            }
        }] : []
    };
}

function journeyFixture() {
    return {
        expeditionVersion: 42,
        processPolicy: {
            support: "Supported",
            stageModel: "Ordered",
            stageKeys: ["approach", "pass", "arrival"],
            stageTransitionModel: "Sequential",
            progressModel: "Accumulated",
            progressKind: "Numeric",
            progressUnit: "legs",
            allowNegativeProgress: false,
            progressFloor: 0,
            progressCeiling: 6,
            completionModel: "StageCompletion",
            roleDriven: true,
            roleAssignmentModel: "CurrentAtResolution",
            intervalIntegrationModel: "None",
            blocksRelevantTravelWhileResolutionRequired: true,
            mechanicKey: "journey.process",
            mechanicVersion: 1,
            executionHandler: "visual-review",
            unsupportedReason: null
        },
        eventPolicy: {
            support: "Supported",
            triggerModel: "Explicit",
            triggerSources: ["ProcessProgress", "StageTransition"],
            linkMode: "ProcessLinked",
            targetingModel: "RoleOrParty",
            terrainInfluence: "Snapshot",
            consequenceModel: "ExpeditionConsequence",
            requiresResolvedTrigger: false,
            blocksRelevantTravelWhileResolutionRequired: true,
            mechanicKey: "journey.events",
            mechanicVersion: 1,
            executionHandler: "visual-review",
            unsupportedReason: null
        },
        activeProcesses: [{
            id: "journey-1",
            processKey: "ashen-pass",
            status: "Active",
            definition: {
                processKey: "ashen-pass",
                displayName: "Cross the Ashen Pass",
                description: "Guide the company through the flooded pass and into the high country.",
                initialStageKey: "approach",
                stageOrder: ["approach", "pass", "arrival"],
                destinationReference: "High country",
                routeReference: "Ashen Pass",
                locationReference: null,
                note: null,
                stages: [{
                    stageKey: "approach",
                    displayName: "Reach the pass",
                    description: "Find the safe approach and establish the route.",
                    completionModel: "ProgressThreshold",
                    progressTarget: 2,
                    successTarget: null,
                    failureLimit: null,
                    complicationLimit: null,
                    failProcessAtFailureLimit: false,
                    failProcessAtComplicationLimit: false,
                    initialProgressState: null,
                    explicitNextStageKey: null,
                    outcomeTransitions: [],
                    approaches: [{
                        approachKey: "scout",
                        displayName: "Scout the approach",
                        capabilityReference: null,
                        note: null
                    }],
                    roleKeys: ["navigator", "scout"]
                }, {
                    stageKey: "pass",
                    displayName: "Cross the pass",
                    description: "Make progress through the broken highland route.",
                    completionModel: "ProgressThreshold",
                    progressTarget: 6,
                    successTarget: null,
                    failureLimit: null,
                    complicationLimit: null,
                    failProcessAtFailureLimit: false,
                    failProcessAtComplicationLimit: false,
                    initialProgressState: null,
                    explicitNextStageKey: null,
                    outcomeTransitions: [],
                    approaches: [{
                        approachKey: "steady",
                        displayName: "Steady progress",
                        capabilityReference: null,
                        note: null
                    }],
                    roleKeys: ["navigator", "scout"]
                }, {
                    stageKey: "arrival",
                    displayName: "Reach the high country",
                    description: "Finish the crossing and secure the destination.",
                    completionModel: "ProgressThreshold",
                    progressTarget: 1,
                    successTarget: null,
                    failureLimit: null,
                    complicationLimit: null,
                    failProcessAtFailureLimit: false,
                    failProcessAtComplicationLimit: false,
                    initialProgressState: null,
                    explicitNextStageKey: null,
                    outcomeTransitions: [],
                    approaches: [{
                        approachKey: "finish",
                        displayName: "Complete the crossing",
                        capabilityReference: null,
                        note: null
                    }],
                    roleKeys: ["navigator", "scout"]
                }]
            },
            execution: {
                stageModel: "Ordered",
                stageTransitionModel: "Sequential",
                progressModel: "Accumulated",
                progressKind: "Numeric",
                progressUnit: "legs",
                allowNegativeProgress: false,
                progressFloor: 0,
                progressCeiling: 6,
                completionModel: "StageCompletion",
                roleDriven: true,
                roleAssignmentModel: "CurrentAtResolution",
                intervalIntegrationModel: "None",
                blocksRelevantTravelWhileResolutionRequired: true,
                mechanicKey: "journey.process",
                mechanicVersion: 1,
                executionHandler: "visual-review"
            },
            currentStageKey: "pass",
            stageStates: [{
                stageKey: "approach",
                numericProgress: 2,
                explicitState: null,
                successes: 1,
                failures: 0,
                complications: 0,
                completed: true
            }, {
                stageKey: "pass",
                numericProgress: 3,
                explicitState: null,
                successes: 2,
                failures: 0,
                complications: 0,
                completed: false
            }, {
                stageKey: "arrival",
                numericProgress: 0,
                explicitState: null,
                successes: 0,
                failures: 0,
                complications: 0,
                completed: false
            }],
            pendingActions: [],
            startedAtExpeditionTime: "PT0H",
            startedAfterCompletedWatches: 0,
            endedAtExpeditionTime: null,
            endedAfterCompletedWatches: null,
            endReason: null,
            provenance: {
                sourceKind: "Dm",
                sourceKey: "visual-journey-start",
                sourceReference: null,
                providerName: null,
                note: null
            },
            isTerminal: false
        }],
        closedProcesses: [],
        eventOccurrences: [],
        resolutions: [],
        history: []
    };
}

function journeyFixtureWithShuffledDefinitions() {
    const state = journeyFixture();
    const process = state.activeProcesses[0];
    const byKey = new Map(process.definition.stages.map(stage => [stage.stageKey, stage]));
    process.definition.stages = ["arrival", "approach", "pass"].map(stageKey => byKey.get(stageKey));
    return state;
}

function pendingJourneyConsequence(id, suffix = "") {
    return {
        consequence: {
            id,
            consequenceKey: `journey-fatigue${suffix}`,
            category: "PersistentEffectChange",
            target: { scope: "Participant", targetId: "member-1" },
            components: [],
            provenance: {
                sourceKind: "JourneyEvent",
                sourceKey: "journey-event-consequence",
                sourceReference: "event-1",
                providerName: null,
                note: `event-1:8ac00000-0000-0000-0000-00000000000${suffix || "1"}`
            },
            sourceReference: "event-1",
            note: null
        },
        status: "RequiresAdjudication",
        reason: "Journey consequence requires resolution.",
        requiredAction: "Resolve consequence.",
        unresolvedComponents: []
    };
}

let runtime = runtimeFixture();
let survival = survivalFixture(false);
let effects = effectsFixture(false);
let journey = journeyFixtureWithShuffledDefinitions();

switch (stateName) {
    case "selected-edge":
    case "focus-return":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        break;
    case "fixed-pace":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        runtime.movementComposition = movement(true, []);
        break;
    case "empty-party":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        runtime.party = {
            ...runtime.party,
            members: [],
            marchingOrder: [],
            watchList: [],
            activityAssignments: [],
            baseMovement: null
        };
        break;
    case "persisted-course":
        runtime.expedition.intendedHeading = visualHeading(2);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 2;
        runtime.expedition.actualHeading = visualHeading(2);
        break;
    case "course-change-reload":
        runtime.expedition.currentCell = visualCell(1, -1);
        runtime.expedition.cellTraversal.currentCell = runtime.expedition.currentCell;
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        runtime.expedition.cellTraversal.position = { x: 0, y: 0 };
        runtime.expedition.position = runtime.expedition.cellTraversal.position;
        runtime.expedition.completedWatches = 2;
        runtime.expedition.activeWatchNumber = 3;
        runtime.expedition.activeWatchPendingDecision = "CellCourseAdjudicationRequired";
        runtime.pauseReason = "CellCourseAdjudicationRequired";
        runtime.remainingWatchHours = 1;
        runtime.procedure.runtime.usesNavigationChecks = true;
        break;
    case "course-clear-reload":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        break;
    case "partial-progress":
        runtime.expedition.intendedHeading = visualHeading(2);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 2;
        runtime.expedition.actualHeading = visualHeading(2);
        runtime.expedition.cellTraversal.position = { x: Number(4.5), y: 0 };
        runtime.expedition.position = runtime.expedition.cellTraversal.position;
        runtime.expedition.activeWatchNumber = 4;
        runtime.expedition.activeWatchTotalHours = 4;
        runtime.expedition.activeWatchElapsedHours = 1.5;
        runtime.expedition.activeWatchRemainingHours = 2.5;
        runtime.expedition.activePaceKey = "careful";
        runtime.remainingWatchHours = 2.5;
        break;
    case "navigation-pending":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.procedure.runtime.usesNavigationChecks = true;
        break;
    case "boundary-pending":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(2);
        runtime.expedition.isLost = true;
        runtime.pauseReason = "LostRecognitionRequired";
        break;
    case "movement-input-pending":
    case "movement-validation-retry":
        runtime.expedition.intendedHeading = visualHeading(3);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 3;
        runtime.movementComposition = movement(false);
        if (stateName === "movement-validation-retry") {
            runtime.procedure.runtime.usesNavigationChecks = false;
            runtime.procedure.runtime.encounterCadence = "None";
        }
        break;
    case "movement-composition":
        runtime.expedition.intendedHeading = visualHeading(3);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 3;
        runtime.expedition.actualHeading = visualHeading(3);
        runtime.movementComposition = movement(true);
        runtime.movementComposition.effectiveValue = 4.5;
        runtime.movementComposition.preOverrideValue = 4;
        runtime.movementComposition.limitingParticipantId = "member-2";
        runtime.movementComposition.referenceUse = "AuthoritativeBase";
        runtime.movementComposition.contributors = [
            { id: "participant", kind: "Participant", key: "Brann speed", operation: "Base", applied: true, value: 6, symbolicValue: null, unit: "mi", perUnit: "watch", participantId: "member-2", movementUnitKey: null, provenance: "party sheet", detail: "Slowest traveler" },
            { id: "mount", kind: "Mount", key: "Pack mule", operation: "Replace", applied: false, value: 7, symbolicValue: null, unit: "mi", perUnit: "watch", participantId: null, movementUnitKey: "pack-mule", provenance: "party sheet", detail: "Retained mount option" },
            { id: "vehicle", kind: "Vehicle", key: "River skiff", operation: "Replace", applied: false, value: 8, symbolicValue: null, unit: "mi", perUnit: "watch", participantId: null, movementUnitKey: "skiff", provenance: "party sheet", detail: null },
            { id: "load", kind: "Load", key: "Heavy cargo", operation: "Multiply", applied: true, value: 0.8, symbolicValue: null, unit: null, perUnit: null, participantId: null, movementUnitKey: null, provenance: "load", detail: null },
            { id: "mode", kind: "TravelMode", key: "careful", operation: "Multiply", applied: true, value: 0.9, symbolicValue: null, unit: null, perUnit: null, participantId: null, movementUnitKey: null, provenance: "travel mode", detail: null },
            { id: "terrain", kind: "TerrainRoute", key: "broken ground", operation: "Multiply", applied: true, value: 0.75, symbolicValue: null, unit: null, perUnit: null, participantId: null, movementUnitKey: null, provenance: "current cell", detail: null },
            { id: "environment", kind: "Environment", key: "driving rain", operation: "SymbolicLimit", applied: false, value: null, symbolicValue: "manual review", unit: null, perUnit: null, participantId: null, movementUnitKey: null, provenance: "environment", detail: "Retained pending adjudication" },
            { id: "effect", kind: "PersistentEffect", key: "fatigue", operation: "Cap", applied: true, value: 4, symbolicValue: null, unit: "mi", perUnit: "watch", participantId: "member-2", movementUnitKey: null, provenance: "effect engine", detail: null },
            { id: "override", kind: "DmOverride", key: "clear route ruling", operation: "Replace", applied: true, value: 4.5, symbolicValue: null, unit: "mi", perUnit: "watch", participantId: null, movementUnitKey: null, provenance: "DM", detail: "Table ruling" }
        ];
        break;
    case "encounter-pending":
        runtime.pauseReason = "EncounterTriggered";
        runtime.remainingWatchHours = 2.5;
        runtime.expedition.intendedHeading = visualHeading(0);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 0;
        runtime.expedition.actualHeading = visualHeading(0);
        runtime.expedition.activeWatchNumber = 4;
        runtime.expedition.activeWatchTotalHours = 4;
        runtime.expedition.activeWatchElapsedHours = 1.5;
        runtime.expedition.activeWatchRemainingHours = 2.5;
        runtime.expedition.activePaceKey = "normal";
        runtime.expedition.activeEncounterKind = "WanderingEncounter";
        runtime.expedition.activeEncounterHour = 1.5;
        runtime.expedition.activeEncounterHandled = true;
        runtime.expedition.activeWatchPendingDecision = "EncounterTriggered";
        runtime.expedition.pendingEncounter = {
            id: "encounter-occurrence-1",
            triggerSequence: 2,
            watchNumber: 4,
            outcome: "WanderingEncounter",
            expeditionElapsedHours: 13.5,
            locationId: null,
            note: "A wandering encounter interrupts the expedition."
        };
        runtime.history.push({
            sequence: 2,
            watchNumber: 4,
            kind: "EncounterTriggered",
            expeditionElapsedHours: 13.5,
            message: "A wandering encounter interrupts the expedition.",
            distanceValue: null,
            distanceUnit: null,
            subjectId: null,
            subjectType: null,
            encounterOutcome: "WanderingEncounter",
            encounterNote: "A wandering encounter interrupts the expedition.",
            encounterOccurrenceId: "encounter-occurrence-1"
        });
        break;
    case "abstract-spatial-course":
        runtime = maplessRuntimeFixture();
        runtime.expedition.intendedHeading = visualHeading(2);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 2;
        runtime.expedition.actualHeading = visualHeading(2);
        runtime.procedure.runtime.usesNavigationChecks = true;
        break;
    case "forced-travel-pending":
        runtime.expedition.intendedHeading = visualHeading(4);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 4;
        survival = survivalFixture(true);
        effects = effectsFixture(true);
        break;
    case "forced-travel-one-participant":
        runtime.expedition.intendedHeading = visualHeading(4);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 4;
        runtime.party = {
            ...runtime.party,
            members: [runtime.party.members[0]],
            marchingOrder: runtime.party.marchingOrder.filter(value => value.memberId === "member-1"),
            watchList: [],
            activityAssignments: runtime.party.activityAssignments.filter(value => value.participantId === "member-1")
        };
        survival = survivalFixture(true);
        effects = effectsFixture(false);
        break;
    case "forced-travel-zero-participants":
        runtime.expedition.intendedHeading = visualHeading(4);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 4;
        runtime.party = {
            ...runtime.party,
            members: [],
            marchingOrder: [],
            watchList: [],
            activityAssignments: []
        };
        survival = survivalFixture(true);
        effects = effectsFixture(false);
        break;
    case "forced-travel-party-scope":
        runtime.expedition.intendedHeading = visualHeading(4);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 4;
        survival = survivalFixture(true);
        survival.forcedTravelPolicy.failureTargetScope = "Party";
        effects = effectsFixture(false);
        break;
    case "forced-travel-mount":
        runtime.expedition.intendedHeading = visualHeading(4);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 4;
        runtime.party = {
            ...runtime.party,
            movementContributors: [{
                id: "mount-1",
                kind: "Mount",
                key: "Pack mule",
                operation: "Base",
                scope: "MovementUnit",
                value: 6,
                unit: "mi",
                perUnit: "watch",
                distanceUnit: mile,
                symbolicValue: null,
                participantId: null,
                movementUnitKey: "pack-mule",
                replacesParticipantIds: [],
                provenance: "DM",
                note: null,
                enabled: true
            }]
        };
        survival = survivalFixture(true);
        survival.forcedTravelPolicy.failureTargetScope = "Mount";
        effects = effectsFixture(false);
        break;
    case "forced-travel-vehicle":
        runtime.expedition.intendedHeading = visualHeading(4);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 4;
        runtime.party = {
            ...runtime.party,
            movementContributors: [{
                id: "vehicle-1",
                kind: "Vehicle",
                key: "River skiff",
                operation: "Base",
                scope: "MovementUnit",
                value: 6,
                unit: "mi",
                perUnit: "watch",
                distanceUnit: mile,
                symbolicValue: null,
                participantId: null,
                movementUnitKey: "river-skiff",
                replacesParticipantIds: [],
                provenance: "DM",
                note: null,
                enabled: true
            }]
        };
        survival = survivalFixture(true);
        survival.forcedTravelPolicy.failureTargetScope = "Vehicle";
        effects = effectsFixture(false);
        break;
    case "effects-workspace":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        effects = effectsFixture(true);
        break;
    case "readability-workspace":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        runtime.party.members.find(member => member.id === "member-3").name = "Cora Longriver";
        survival = survivalFixture(false);
        survival.foragingPolicy = {
            support: "Supported", resolutionModel: "skill-check", timeCost: 1, timeUnit: "watch",
            movementTradeoff: "half-movement", activityBacked: true,
            mechanicKey: "exploration.foraging", mechanicVersion: 1, executionHandler: "visual-review", unsupportedReason: null
        };
        survival.campingPolicy = {
            support: "Supported", resolutionModel: "fortify-camp", timeCost: 1, timeUnit: "watch",
            watchModel: "assigned", activityBacked: true,
            mechanicKey: "survival.camping", mechanicVersion: 1, executionHandler: "visual-review", unsupportedReason: null
        };
        survival.exposurePolicy = {
            support: "Supported", dimensions: ["temperature", "precipitation"],
            evaluationModel: "procedure-check", evaluationInterval: "per-watch", targetScope: "Party",
            consequenceModel: "fatigue", mechanicKey: "survival.exposure", mechanicVersion: 1,
            executionHandler: "visual-review", unsupportedReason: null
        };
        survival.resources.push(
            { id: "morale", resourceKey: "morale", target: { scope: "Party", targetId: null }, inventoryModel: "Abstract", quantity: null, unit: null, symbolicState: "steady", supplyDieSides: null, isDepleted: false, note: null },
            { id: "supplies", resourceKey: "supplies", target: { scope: "Party", targetId: null }, inventoryModel: "SupplyDie", quantity: null, unit: null, symbolicState: null, supplyDieSides: 8, isDepleted: false, note: null },
            { id: "special-stock", resourceKey: "special-stock", target: { scope: "Expedition", targetId: null }, inventoryModel: "ExternalManual", quantity: null, unit: null, symbolicState: null, supplyDieSides: null, isDepleted: false, note: "Tracked by the table" });
        survival.environmentFacts = [
            { id: "heat", dimension: "temperature", valueKind: "Measurement", value: "96 °F", effective: true, sourceKind: "Cell" },
            { id: "rain", dimension: "precipitation", valueKind: "Tag", value: "heavy rain", effective: true, sourceKind: "Weather" }
        ];
        survival.camp = {
            resolutionId: "camp-1", established: true, activityAssignmentIds: ["assignment-2"],
            resolutionModel: "fortify-camp", restTriggerKey: "long-rest", restSafe: true, restProlonged: false
        };
        effects = effectsFixture(true);
        effects.activeEffects.push({
            id: "effect-exhaustion", effectKey: "exhaustion",
            target: { scope: "Participant", targetId: "member-3" }, mergeKey: "exhaustion:member-3",
            level: 1, magnitude: null, unit: null, state: null, movementComponents: [],
            sourceConsequenceIds: ["consequence-exposure"],
            provenance: [{ sourceKind: "Exposure", sourceKey: "heat", sourceReference: null, providerName: null, note: "Resolved heat exposure" }],
            recoveryModel: "rest"
        });
        break;
    case "encounter-schedule":
        runtime.expedition.intendedHeading = visualHeading(0);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 0;
        runtime.expedition.actualHeading = visualHeading(0);
        runtime.procedure.runtime.encounterCadence = "PerWatch";
        runtime.expedition.completedWatches = 3;
        runtime.expedition.activeWatchNumber = 4;
        runtime.expedition.activeWatchTotalHours = 4;
        runtime.expedition.activeWatchElapsedHours = 2;
        runtime.expedition.activeWatchRemainingHours = 2;
        break;
    case "encounter-schedule-day":
        runtime.expedition.intendedHeading = visualHeading(0);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 0;
        runtime.expedition.actualHeading = visualHeading(0);
        runtime.procedure.runtime.encounterCadence = "PerDay";
        runtime.expedition.completedWatches = 3;
        break;
    case "encounter-contextual-schedule":
        runtime.expedition.intendedHeading = visualHeading(0);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 0;
        runtime.expedition.actualHeading = visualHeading(0);
        runtime.procedure.runtime.encounterCadence = "None";
        runtime.procedure.modules = [
            ...runtime.procedure.modules.filter(module => module.moduleKey !== "encounters.cadence" && module.moduleKey !== "encounters.schedule"),
            {
                ...moduleDef("encounters.schedule"),
                automationLevel: "Manual",
                parameters: {
                    scheduleModel: "travel-and-camp",
                    travelChecksPerInterval: "1",
                    campCheck: "true",
                    terrainProbabilityModel: "terrain-tagged"
                }
            }
        ];
        break;
    case "nonspatial-movement-composition":
        runtime = nonSpatialRuntimeFixture();
        runtime.procedure = {
            ...runtime.procedure,
            modules: [...runtime.procedure.modules, moduleDef("movement.budget"), moduleDef("movement.resolution")]
        };
        runtime.movementComposition = movement(true);
        runtime.movementComposition.effectiveValue = 5;
        runtime.movementComposition.effectiveUnit = "mi";
        runtime.movementComposition.effectivePerUnit = "watch";
        runtime.movementComposition.referenceUse = "AuthoritativeBase";
        runtime.movementComposition.contributors = [
            { id: "party-base", kind: "Participant", key: "party pace", operation: "Base", applied: true, value: 6, symbolicValue: null, unit: "mi", perUnit: "watch", participantId: "member-1", movementUnitKey: null, provenance: "party sheet", detail: null },
            { id: "journey-progress", kind: "PersistentEffect", key: "journey progress budget", operation: "Cap", applied: true, value: 5, symbolicValue: null, unit: "mi", perUnit: "watch", participantId: null, movementUnitKey: null, provenance: "procedure", detail: "Nonspatial activity budget" }
        ];
        survival = journeySurvivalFixture();
        effects = effectsFixture(false);
        journey = journeyFixtureWithShuffledDefinitions();
        break;
    case "guided-pending-consequence":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        effects = effectsFixture(true);
        effects.pendingConsequences = [pendingJourneyConsequence("pending-guided-consequence")];
        break;
    case "effects-journey-source":
        runtime.expedition.intendedHeading = visualHeading(1);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 1;
        runtime.expedition.actualHeading = visualHeading(1);
        effects = effectsFixture(true);
        effects.activeEffects[0].provenance = [{
            sourceKind: "JourneyEvent",
            sourceKey: "journey-event-consequence",
            sourceReference: "event-1",
            providerName: null,
            note: "event-1:8ac00000-0000-0000-0000-000000000001"
        }];
        effects.appliedConsequences = [{
            consequenceId: "8ac00000-0000-0000-0000-000000000001",
            consequenceKey: "journey-fatigue",
            status: "Applied",
            effectIds: ["effect-fatigue"],
            provenance: {
                sourceKind: "JourneyEvent",
                sourceKey: "journey-event-consequence",
                sourceReference: "event-1",
                providerName: null,
                note: "event-1:8ac00000-0000-0000-0000-000000000001"
            },
            detail: "Applied journey consequence '8ac00000-0000-0000-0000-000000000001'.",
            resolutionProvenance: null
        }];
        break;
    case "history-workspace":
        runtime = nonSpatialRuntimeFixture();
        survival = journeySurvivalFixture();
        effects = effectsFixture(true);
        journey = journeyFixtureWithShuffledDefinitions();
        journey.history = [{
            id: "journey-history-1",
            kind: "ResolutionRecorded",
            processId: "journey-1",
            stageKey: "pass",
            resolutionId: "8ac00000-0000-0000-0000-000000000001",
            eventOccurrenceId: null,
            detail: "Recorded resolution '8ac00000-0000-0000-0000-000000000001' for journey stage 'pass'.",
            completedWatches: 0,
            provenance: {
                sourceKind: "Dm",
                sourceKey: "journey-resolution",
                sourceReference: null,
                providerName: null,
                note: null
            }
        }, {
            id: "journey-history-2",
            kind: "ProcessCompleted",
            processId: "journey-1",
            stageKey: "pass",
            resolutionId: null,
            eventOccurrenceId: null,
            detail: "Completed process 'journey-1' after resolution '8ac00000-0000-0000-0000-000000000001'.",
            completedWatches: 0,
            provenance: {
                sourceKind: "Dm",
                sourceKey: "journey-process-complete",
                sourceReference: "journey-1",
                providerName: null,
                note: null
            }
        }];
        break;
    case "more-options-open":
        runtime.expedition.intendedHeading = visualHeading(5);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 5;
        runtime.expedition.actualHeading = visualHeading(5);
        break;
    case "rail-realistic":
        runtime.expedition.intendedHeading = visualHeading(0);
        if (runtime.expedition.cellTraversal)
            runtime.expedition.cellTraversal.selectedExitInterfaceIndex = 0;
        runtime.expedition.actualHeading = visualHeading(0);
        break;
    case "map-selected":
    case "map-nonadjacent":
    case "teleport-workspace":
    case "no-course":
        break;
    case "journey-normal":
        runtime = nonSpatialRuntimeFixture();
        survival = journeySurvivalFixture();
        journey = journeyFixtureWithShuffledDefinitions();
        break;
    case "journey-pending":
        runtime = nonSpatialRuntimeFixture();
        survival = journeySurvivalFixture();
        journey = journeyFixtureWithShuffledDefinitions();
        journey.activeProcesses[0].status = "ResolutionRequired";
        journey.eventOccurrences = [{
            id: "event-1",
            processId: "journey-1",
            stageKey: "pass",
            trigger: "ProcessProgress",
            triggerReference: "journey-1:pass:progress",
            status: "ResolutionRequired",
            targetKind: "Role",
            targetRoleKey: "navigator",
            targetId: null,
            participantSnapshot: null,
            eventKey: null,
            eventType: null,
            environment: [],
            consequenceIds: [],
            provenance: {
                sourceKind: "Procedure",
                sourceKey: "journey-event-opportunity",
                sourceReference: null,
                providerName: null,
                note: null
            },
            note: null
        }];
        break;
    case "journey-consequence":
        runtime = nonSpatialRuntimeFixture();
        survival = journeySurvivalFixture();
        journey = journeyFixtureWithShuffledDefinitions();
        effects = effectsFixture(false);
        effects.pendingConsequences = [pendingJourneyConsequence("pending-journey-consequence")];
        journey.activeProcesses[0].stageStates[1].failures = 1;
        journey.activeProcesses[0].stageStates[1].complications = 2;
        break;
    case "journey-consequence-multiple":
        runtime = nonSpatialRuntimeFixture();
        survival = journeySurvivalFixture();
        journey = journeyFixtureWithShuffledDefinitions();
        effects = effectsFixture(false);
        effects.pendingConsequences = [
            pendingJourneyConsequence("pending-journey-consequence-1", "1"),
            pendingJourneyConsequence("pending-journey-consequence-2", "2")
        ];
        break;
    case "journey-consequence-resolved":
        runtime = nonSpatialRuntimeFixture();
        survival = journeySurvivalFixture();
        journey = journeyFixtureWithShuffledDefinitions();
        effects = effectsFixture(false);
        effects.appliedConsequences = [{
            consequenceId: "8ac00000-0000-0000-0000-000000000001",
            consequenceKey: "journey-fatigue",
            status: "Applied",
            effectIds: [],
            provenance: {
                sourceKind: "JourneyEvent",
                sourceKey: "journey-event-consequence",
                sourceReference: "event-1",
                providerName: null,
                note: null
            },
            detail: "Journey consequence resolved.",
            resolutionProvenance: null
        }];
        journey.activeProcesses[0].stageStates[1].failures = 1;
        journey.activeProcesses[0].stageStates[1].complications = 2;
        break;
    default:
        throw new Error("Unknown visual state: " + stateName);
}

const originalFetch = window.fetch.bind(window);
window.fetch = async input => {
    const url = typeof input === "string" ? input : input instanceof Request ? input.url : String(input);
    if (url.includes("/api/expeditions/" + runtime.id + "/survival")) return responseJson(survival);
    if (url.includes("/api/expeditions/" + runtime.id + "/effects")) return responseJson(effects);
    if (url.includes("/api/expeditions/" + runtime.id + "/journeys")) return responseJson(journey);
    return new Response(JSON.stringify({ detail: "visual-review stub" }), {
        status: 404,
        headers: { "Content-Type": "application/json" }
    });
};

let movementRetryCalls = 0;
const api = new Proxy({
    getExpedition: async () => runtime,
    advanceCellWatch: async () => {
        movementRetryCalls += 1;
        runtime = {
            ...runtime,
            version: runtime.version + 1,
            expedition: {
                ...runtime.expedition,
                completedWatches: runtime.expedition.completedWatches + 1
            }
        };
        return runtime;
    },
    getOverworld: async () => world,
    getWorldEnvironment: async () => ({overworldId:world.id,version:world.version,annotations:[]}),
    getCellTopology: async () => ({
        formatVersion: 1,
        currentCell: runtime.expedition.currentCell,
        position: runtime.expedition.position,
        center: { x: 0, y: 0 },
        polygon: visualPolygon,
        heading: runtime.expedition.intendedHeading,
        enteredFrom: runtime.expedition.cellTraversal?.enteredFrom ?? null,
        entryInterfaceIndex: runtime.expedition.cellTraversal?.entryInterfaceIndex ?? null,
        selectedExitInterfaceIndex: runtime.expedition.cellTraversal?.selectedExitInterfaceIndex ?? null,
        hasPhysicalCalibration: true,
        interfaces: visualInterfaces
    }),
    listVisibleCells: async () => [{
        id: runtime.expedition.currentCell,
        polygon: visualPolygon,
        center: { x: 0, y: 0 }
    }],
    lookupWorldCell: async () => ({
        status: "Unique",
        candidates: [["map-nonadjacent", "teleport-workspace"].includes(stateName)
            ? visualCell(20, 0) : runtime.expedition.currentCell]
    }),
    resolveWorldCell: async () => {
        const distant = ["map-nonadjacent", "teleport-workspace"].includes(stateName);
        return distant
            ? {
                id: visualCell(20, 0), center: { x: 20, y: 0 },
                polygon: visualPolygon.map(point => ({ x: point.x + 20, y: point.y }))
            }
            : {
                id: runtime.expedition.currentCell,
                polygon: visualPolygon,
                center: { x: 0, y: 0 }
            };
    },
    resolveCellCourse: async (_expeditionId, input) => {
        if (input.expectedVersion !== runtime.version)
            throw new Error("Visual review stale course mutation.");
        const heading = input.decision.intendedHeading;
        runtime = {
            ...runtime,
            version: runtime.version + 1,
            pauseReason: null,
            remainingWatchHours: 1,
            expedition: {
                ...runtime.expedition,
                intendedHeading: heading,
                activeWatchPendingDecision: null,
                cellTraversal: {
                    ...runtime.expedition.cellTraversal,
                    travelHeading: heading,
                    selectedExitInterfaceIndex: input.decision.selectedExitInterfaceIndex
                }
            }
        };
        return runtime;
    },
    getTravelEnvironmentCatalog: async () => ({
        availability: "unavailable",
        provider: null,
        catalog: null,
        detail: "Visual review fixture intentionally uses explicit procedure inputs."
    })
}, {
    get(target, property) {
        if (property in target) return target[property];
        return async () => runtime;
    }
});

let disposeExpedition = await renderExpedition(root, api, runtime.id, () => {}, undefined, null);

function findButton(label) {
    return Array.from(root.querySelectorAll("button")).find(button => button.textContent?.trim() === label) || null;
}

function findButtonContaining(label) {
    return Array.from(root.querySelectorAll("button")).find(button => button.textContent?.includes(label)) || null;
}

function findStatAction(label) {
    return Array.from(root.querySelectorAll(".hc-stat-action")).find(button =>
        button.querySelector(".hc-stat-action-label")?.textContent?.trim() === label) || null;
}

async function waitForRootText(text, attempts = 20) {
    for (let index = 0; index < attempts; index += 1) {
        if ((root.textContent || "").includes(text)) return;
        await new Promise(resolve => setTimeout(resolve, 0));
    }
    throw new Error(`Timed out waiting for rendered review text: ${text}`);
}

async function waitForCondition(predicate, label, attempts = 30) {
    for (let index = 0; index < attempts; index += 1) {
        if (predicate()) return;
        await new Promise(resolve => setTimeout(resolve, 0));
    }
    throw new Error(`Timed out waiting for visual review condition: ${label}`);
}

await new Promise(resolve => setTimeout(resolve, 0));

let focusReturnVerified = false;
let movementValidationVerified = false;
let movementRetryVerified = false;

if (stateName === "course-change-reload") {
    const changedEdge = root.querySelector('[data-adjacency-interface-id$=":5"]');
    if (!changedEdge) throw new Error("Missing qualified exit interface 5.");
    changedEdge.click();
    await waitForCondition(
        () => root.querySelector('[data-adjacency-interface-id$=":5"]')?.getAttribute("aria-pressed") === "true"
            && runtime.expedition.cellTraversal?.selectedExitInterfaceIndex === 1,
        "draft atomic exit selected without changing saved course");
    findButton("Resolve travel / watch")?.click();
    const confirmCourse = root.querySelector('[data-phase15-drawer] [data-confirm-course]');
    if (!confirmCourse || confirmCourse.disabled)
        throw new Error("Adjudication pause did not expose an enabled atomic course resolution.");
    confirmCourse.click();
    await waitForCondition(
        () => runtime.expedition.cellTraversal?.selectedExitInterfaceIndex === 5
            && root.querySelector('[data-adjacency-interface-id$=":5"]')?.getAttribute("aria-pressed") === "true",
        "server-authoritative adjudicated course");

    disposeExpedition();
    root.replaceChildren();
    disposeExpedition = await renderExpedition(root, api, runtime.id, () => {}, undefined, null);
    await waitForCondition(
        () => root.querySelector('[data-adjacency-interface-id$=":5"]')?.getAttribute("aria-pressed") === "true",
        "fresh client restored changed course");

    findButton("Resolve travel / watch")?.click();
    await waitForCondition(
        () => Boolean(root.querySelector('[data-phase15-drawer] input[name="headingX"]'))
            && Boolean(root.querySelector('[data-phase15-drawer] input[name="headingY"]')),
        "fresh client exposed the unified physical course form");
} else if (stateName === "course-clear-reload") {
    const selectedEdge = root.querySelector('[data-adjacency-interface-id$=":1"]');
    if (!selectedEdge) throw new Error("Missing initially selected atomic interface.");
    selectedEdge.click();
    await waitForCondition(
        () => runtime.expedition.cellTraversal?.selectedExitInterfaceIndex === 1
            && root.querySelectorAll('[data-adjacency-interface-id][aria-pressed="true"]').length === 0,
        "cleared draft does not mutate saved course");

    disposeExpedition();
    root.replaceChildren();
    disposeExpedition = await renderExpedition(root, api, runtime.id, () => {}, undefined, null);
    await waitForCondition(
        () => root.querySelector('[data-adjacency-interface-id$=":1"]')?.getAttribute("aria-pressed") === "true",
        "fresh client restored saved course rather than uncommitted draft");
    await waitForCondition(
        () => root.querySelector('[data-current-action-label]')?.textContent === "Continue travel",
        "fresh client loaded gameplay requirements before choosing its next action");
} else if (stateName === "map-selected" || stateName === "map-nonadjacent") {
    const canvas = root.querySelector("canvas");
    if (canvas) {
        const rect = canvas.getBoundingClientRect();
        canvas.dispatchEvent(new MouseEvent("click", {
            bubbles: true,
            button: 0,
            clientX: rect.left + rect.width / 2 + (stateName === "map-nonadjacent" ? 280 : 90),
            clientY: rect.top + rect.height / 2
        }));
        if (stateName === "map-nonadjacent")
            await waitForCondition(
                () => [...root.querySelectorAll("button")].some(button =>
                    button.textContent?.trim() === "Teleport party here" && !button.disabled),
                "distant qualified cell inspection resolved");
    }
} else if (stateName === "navigation-pending" || stateName === "abstract-spatial-course") {
    findButton("Resolve travel / watch")?.click();
} else if (stateName === "movement-input-pending" || stateName === "movement-validation-retry") {
    findButton("Continue travel")?.click();
    await waitForCondition(() => Boolean(root.querySelector('[data-phase15-drawer] [data-advance]')), "rendered movement form");
    if (stateName === "movement-validation-retry") {
        const form = root.querySelector('[data-phase15-drawer] [data-travel-form]');
        const actual = form?.querySelector('[name="actual"]');
        const expected = form?.querySelector('[name="expected"]');
        const unitLabel = root.querySelector('[data-phase15-drawer] [data-distance-unit]')?.textContent || "";
        if (!form || !actual || !expected || !unitLabel.includes("Distance is entered in mi"))
            throw new Error("Unified travel/watch form lost physical travel inputs or their unit.");
        if (!expected.value) expected.value = "2";
        actual.value = "";
        form.requestSubmit();
        await waitForCondition(
            () => (root.querySelector('[data-error]')?.textContent || "").includes("Enter a valid finite actual value."),
            "blank resolved-distance validation");
        movementValidationVerified = movementRetryCalls === 0;
        if (!movementValidationVerified)
            throw new Error("Invalid resolved distance incorrectly advanced the spatial watch.");
        actual.value = "2";
        form.requestSubmit();
        await waitForCondition(() => movementRetryCalls === 1, "corrected watch reached authoritative advance");
        movementRetryVerified = !(root.querySelector('[data-error]')?.textContent || "").trim();
        if (!movementRetryVerified)
            throw new Error("Corrected watch retained its previous validation error.");
    }
} else if (stateName === "movement-composition" || stateName === "nonspatial-movement-composition") {
    if (stateName === "movement-composition") {
        root.querySelector("[data-gm-overview]")?.click();
        const disclosure = root.querySelector("[data-movement]")?.closest("details");
        if (disclosure) disclosure.open = true;
    } else {
        (findStatAction("Movement") ?? findStatAction("Party"))?.click();
    }
    await waitForRootText("Movement composition contributors");
} else if (["encounter-schedule", "encounter-schedule-day", "encounter-contextual-schedule"].includes(stateName)) {
    findButton("Resolve travel / watch")?.click();
    const details = root.querySelector("[data-encounter-cadence]")?.closest("details");
    if (details) details.open = true;
    await waitForRootText("Encounter check schedule");
} else if (stateName === "encounter-pending") {
    findButton("Resolve encounter")?.click();
} else if (stateName === "forced-travel-pending"
    || stateName === "forced-travel-one-participant"
    || stateName === "forced-travel-zero-participants"
    || stateName === "forced-travel-party-scope"
    || stateName === "forced-travel-mount"
    || stateName === "forced-travel-vehicle") {
    root.querySelector("[data-gm-survival]")?.click();
    const gameplay = root.querySelector("[data-gameplay-disclosure]");
    if (gameplay) gameplay.open = true;
    await waitForRootText("Current requirement");
    const checkbox = Array.from(root.querySelectorAll("label"))
        .find(label => label.textContent?.includes("Check succeeded"))
        ?.querySelector('input[type="checkbox"]');
    if (checkbox) {
        checkbox.checked = false;
        checkbox.dispatchEvent(new Event("change", { bubbles: true }));
    }
} else if (stateName === "boundary-pending") {
    findButton("Resolve lost-party boundary decision")?.click();
}

if (stateName === "more-options-open") {
    const gm = root.querySelector(".hc-gm-tools details");
    if (gm) gm.open = true;
} else if (stateName === "teleport-workspace") {
    const gm = root.querySelector(".hc-gm-tools details");
    if (gm) gm.open = true;
    const canvas = root.querySelector("canvas");
    if (canvas) {
        const rect = canvas.getBoundingClientRect();
        canvas.dispatchEvent(new MouseEvent("click", {
            bubbles: true, button: 0,
            clientX: rect.left + rect.width / 2,
            clientY: rect.top + rect.height / 2
        }));
    }
    await waitForCondition(
        () => !root.querySelector("[data-gm-reposition]")?.disabled,
        "inspected cell enables explicit GM reposition");
    root.querySelector("[data-gm-reposition]")?.click();
} else if (stateName === "journey-pending") {
    findButton("Resolve journey event")?.click();
    await waitForRootText("Pending journey event");
} else if (stateName === "effects-workspace" || stateName === "effects-journey-source" || stateName === "readability-workspace" || stateName === "guided-pending-consequence") {
    root.querySelector("[data-gm-effects]")?.click();
    const gameplay = root.querySelector("[data-gameplay-disclosure]");
    if (gameplay) gameplay.open = true;
    else findButtonContaining("Resources & effects")?.click();
    await waitForRootText("Active effects");
} else if (stateName === "history-workspace") {
    findStatAction("Time")?.click();
    await waitForRootText("Effects / consequences");
} else if (stateName === "focus-return") {
    const opener = findStatAction("Time");
    opener?.focus();
    opener?.click();
    await waitForRootText("Expedition history");
    findButton("Close")?.click();
    focusReturnVerified = document.activeElement === opener;
}

if (stateName === "selected-edge") {
    root.querySelector('[data-adjacency-interface-id][aria-pressed="true"]')?.focus({ preventScroll: true });
}

// Synchronous interactions settle immediately. Async focused panels wait for a
// concrete rendered condition above rather than using an arbitrary sleep.
await Promise.resolve();

const isVisible = element => Boolean(element && !element.hidden && element.getClientRects().length);
const buttons = Array.from(root.querySelectorAll("button"));
const mapHost = root.querySelector(".hc-map-host");
const mapContext = root.querySelector("[data-map-context]");
const rail = root.querySelector(".hc-table-rail");
const currentTravel = root.querySelector(".hc-current-travel");
const rootText = root.textContent || "";
const journeyPrimaryText = root.querySelector(".hc-journey-primary")?.textContent || "";
const isNormalPresentationElement = element => {
    if (!isVisible(element)) return false;
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        if (parent instanceof HTMLDetailsElement && !parent.open) return false;
    }
    return true;
};
const normalHistoryText = Array.from(root.querySelectorAll("[data-phase15-drawer] .hc-history li"))
    .filter(isNormalPresentationElement)
    .map(item => item.textContent || "")
    .join(" ");
const normalJourneyText = Array.from(root.querySelectorAll("[data-journey-panel] h3, [data-journey-panel] h4, [data-journey-panel] p, [data-journey-panel] li"))
    .filter(isNormalPresentationElement)
    .map(item => item.textContent || "")
    .join(" ");
const normalEffectText = Array.from(root.querySelectorAll("[data-effects-panel] h3, [data-effects-panel] h4, [data-effects-panel] p, [data-effects-panel] li, [data-effects-panel] caption, [data-effects-panel] th, [data-effects-panel] td"))
    .filter(isNormalPresentationElement)
    .map(item => item.textContent || "")
    .join(" ");
const textLineCount = element => {
    if (!element) return 0;
    const range = document.createRange();
    range.selectNodeContents(element);
    const tops = Array.from(range.getClientRects())
        .filter(rect => rect.width > 0 && rect.height > 0)
        .map(rect => Math.round(rect.top));
    return new Set(tops).size;
};
const shortReadableLedgerCells = Array.from(root.querySelectorAll(".hc-readable-table th, .hc-readable-table td"))
    .filter(cell => ["Effect", "Target", "Fatigue", "Exhaustion"].includes(cell.textContent?.trim() || ""));
const forcedTravelTarget = root.querySelector("[data-forced-travel-target]");
const forcedTravelResolve = Array.from(root.querySelectorAll("button"))
    .find(button => button.textContent?.trim() === "Record forced-travel result");
const reviewBoundary = root.getBoundingClientRect();
const overflowingElements = Array.from(root.querySelectorAll("*")).flatMap(element => {
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.right <= reviewBoundary.right + 2) return [];
    return [{
        element: element.tagName.toLowerCase()
            + [...element.classList].slice(0, 3).map(name => "." + name).join("")
            + [...Object.keys(element.dataset)].slice(0, 2).map(name => "[" + name + "]").join(""),
        right: Math.round(rect.right - reviewBoundary.left),
        width: Math.round(rect.width),
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
        text: (element.textContent || "").trim().slice(0, 48)
    }];
}).sort((a, b) => b.right - a.right).slice(0, 12);
const metrics = {
    state: stateName,
    surface: "expedition",
    overflowingElements,
    theme,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    reviewWidth: Math.round(root.getBoundingClientRect().width),
    reviewScrollWidth: root.scrollWidth,
    scrollWidth: document.documentElement.scrollWidth,
    scrollHeight: document.documentElement.scrollHeight,
    navigatorButtons: root.querySelectorAll("[data-adjacency-interface-id]").length,
    compassInMapFrame: Boolean(root.querySelector(".hc-map-frame > [data-cell-navigator] > .hc-adjacency-navigator")),
    compassInSidebar: Boolean(root.querySelector(".hc-table-rail [data-cell-navigator]")),
    compassOffset: (() => {
        const frame = root.querySelector(".hc-map-frame");
        const navigator = root.querySelector("[data-cell-navigator] .hc-adjacency-navigator");
        if (!frame || !navigator) return null;
        const mapBounds = frame.getBoundingClientRect();
        const compassBounds = navigator.getBoundingClientRect();
        return {
            left: Math.round(compassBounds.left - mapBounds.left),
            top: Math.round(compassBounds.top - mapBounds.top)
        };
    })(),
    selectedEdges: root.querySelectorAll('[data-adjacency-interface-id][aria-pressed="true"]').length,
    selectedInterfaceIndex: root.querySelector('[data-adjacency-interface-id][aria-pressed="true"]')?.dataset.adjacencyInterfaceId?.replace("adjacency-", "") ?? null,
    runtimeIntendedHeading: runtime.expedition.isSpatial ? runtime.expedition.intendedHeading : null,
    runtimeActualHeading: runtime.expedition.isSpatial ? runtime.expedition.actualHeading : null,
    currentTravelCourseText: root.querySelector(".hc-current-travel [data-course]")?.textContent?.trim() ?? null,
    navigationStatText: Array.from(root.querySelectorAll(".hc-stat-action")).find(item =>
        item.querySelector(".hc-stat-action-label")?.textContent?.trim() === "Navigation")?.textContent?.replace(/\s+/g, " ").trim() ?? null,
    focusedNavigationText: root.querySelector("[data-phase15-drawer]")?.textContent?.replace(/\s+/g, " ").trim() ?? null,
    continueButtons: buttons.filter(button => isVisible(button) && button.textContent?.trim() === "Continue travel").length,
    travelControlsButtons: buttons.filter(button => isVisible(button) && button.textContent?.trim() === "Travel controls").length,
    drawerCount: root.querySelectorAll("[data-phase15-drawer]").length,
    mapHeight: mapHost ? Math.round(mapHost.getBoundingClientRect().height) : 0,
    mapTop: mapHost ? Math.round(mapHost.getBoundingClientRect().top) : null,
    mapContextVisible: isVisible(mapContext),
    railVisible: isVisible(rail),
    currentTravelVisible: isVisible(currentTravel),
    currentTravelTop: currentTravel ? Math.round(currentTravel.getBoundingClientRect().top) : null,
    currentTravelInRail: Boolean(currentTravel?.closest(".hc-table-rail")),
    currentTravelCount: root.querySelectorAll(".hc-current-travel").length,
    changePaceButtons: buttons.filter(button => isVisible(button) && button.textContent?.trim() === "Change pace").length,
    paceTextInputs: root.querySelectorAll('input[name="pace"][type="text"]').length,
    paceSelects: root.querySelectorAll(".hc-current-travel-pace-editor select").length,
    paceOptionCount: root.querySelectorAll('[data-travel-form] select[name="pace"] option').length,
    gmToolsOpen: Boolean(root.querySelector(".hc-gm-tools details[open]"))
        || isVisible(root.querySelector('[aria-label="GM map tools"]')),
    partyActivitiesRailButtons: buttons.filter(button => isVisible(button) && button.textContent?.includes("Party & activities")).length,
    partySetupVisible: rootText.includes("No party members assigned.")
        && (Boolean(root.querySelector("[data-gameplay-disclosure]"))
            || isVisible(root.querySelector("[data-gm-party]"))),
    primaryAction: root.querySelector(".hc-current-action-primary")?.textContent?.trim() || null,
    guidedNextActionWhyVisible: Array.from(root.querySelectorAll("summary"))
        .some(summary => summary.textContent?.trim() === "Why is this next?"),
    guidedActionGuideVisible: Boolean(root.querySelector(".hc-guided-action-guide")),
    guidedConsequenceHelpCount: Array.from(root.querySelectorAll("summary"))
        .filter(summary => summary.textContent?.trim() === "Why is this pending?").length,
    focusedTitle: root.querySelector("[data-phase15-drawer] h2")?.textContent?.trim() || null,
    focusedEdge: document.activeElement?.matches?.("[data-adjacency-interface-id]") ?? false,
    journeyVisible: rootText.includes("Current stage") && rootText.includes("Progress") && rootText.includes("Roles") && rootText.includes("Pending"),
    journeyStageCount: root.querySelectorAll(".hc-stage-step").length,
    journeyStageLabels: Array.from(root.querySelectorAll(".hc-stage-step .hc-stage-content strong")).map(value => value.textContent?.trim() || ""),
    movementStatusVisible: Array.from(root.querySelectorAll(".hc-stat-action-label")).some(label => label.textContent?.trim() === "Movement"),
    movementLedgerVisible: isVisible(root.querySelector("[data-movement-composition-ledger]")),
    movementContributorRows: root.querySelectorAll(".hc-movement-ledger-table tbody tr").length,
    resourceLedgerRows: root.querySelectorAll("[data-resource-ledger] tbody tr").length,
    effectLedgerRows: root.querySelectorAll("[data-effect-ledger] tbody tr").length,
    readableEnvironmentVisible: rootText.includes("Effective environment") && rootText.includes("heavy rain"),
    exposureLedgerVisible: rootText.includes("Exposure progress"),
    foragingSummaryVisible: rootText.includes("Foraging") && rootText.includes("Travel tradeoff"),
    campingSummaryVisible: rootText.includes("Camping") && rootText.includes("Watch model") && rootText.includes("Preparation"),
    encounterScheduleVisible: rootText.includes("Encounter check schedule"),
    encounterPerWatchVisible: rootText.includes("Automatic cadence") && rootText.includes("Every watch"),
    encounterPerDayVisible: rootText.includes("Automatic cadence") && rootText.includes("Every day"),
    contextualEncounterScheduleVisible: rootText.includes("Contextual schedule")
        && rootText.includes("Travel And Camp")
        && rootText.includes("1 per interval")
        && rootText.includes("Camp check")
        && rootText.includes("Yes")
        && rootText.includes("Terrain Tagged")
        && rootText.includes("does not imply an automatic encounter cadence"),
    readableLedgerShortCellsSingleLine: shortReadableLedgerCells.length >= 4
        && shortReadableLedgerCells.every(cell => textLineCount(cell) === 1),
    longReadableTargetVisible: rootText.includes("Cora Longriver"),
    fakeSpatialStateVisible: !runtime.expedition.isSpatial && (
        rootText.includes("Current travel")
        || rootText.includes("Pace / travel mode")
        || rootText.includes("Current cell")
        || rootText.includes("Intra-cell progress")
        || rootText.includes("Teleport party")
        || rootText.includes("Party & travel order")),
    teleportContextVisible: Array.from(root.querySelectorAll("button")).some(button => isVisible(button) && button.textContent?.trim() === "Teleport party here"),
    journeyConsequenceVisible: rootText.includes("1 failure") && rootText.includes("2 complications"),
    journeyPendingConsequenceVisible: journeyPrimaryText.includes("1 consequence needs resolution"),
    journeyMultiplePendingConsequenceVisible: journeyPrimaryText.includes("2 consequences need resolution"),
    journeyStageStateVisible: journeyPrimaryText.includes("Stage: 1 failure, 2 complications"),
    journeyNoPendingConsequencesVisible: journeyPrimaryText.includes("No pending consequences"),
    journeyPendingRawInternalsVisible: stateName === "journey-pending"
        && /ProcessProgress|journey-event-opportunity|event-1:pass:progress/.test(normalJourneyText),
    movementUnitVisible: rootText.includes("Distance is entered in mi"),
    movementValidationVerified,
    movementRetryVerified,
    movementRetryCalls,
    navigationCourseReadOnly: !["navigation-pending", "abstract-spatial-course"].includes(stateName) || (
        Boolean(root.querySelector('[data-phase15-drawer] input[name="headingX"]'))
        && !root.querySelector('[data-phase15-drawer] select[name="direction"]')
    ),
    abstractSpatialCourseReused: stateName !== "abstract-spatial-course" || (
        runtime.context.kind === "MaplessSpatial"
        && runtime.expedition.cellTraversal?.selectedExitInterfaceIndex === 2
        && Boolean(root.querySelector('[data-phase15-drawer] input[name="headingX"]'))
        && !root.querySelector('[data-phase15-drawer] select[name="direction"]')
    ),
    forcedTravelPrimaryDomainFacing: rootText.includes("Current requirement") && rootText.includes("Failure consequence:"),
    forcedTravelNamedTargetVisible: !stateName.startsWith("forced-travel-") || (
        rootText.includes("Affected scope: Participant")
        && rootText.includes("Affected character")
        && isVisible(forcedTravelTarget)
        && !rootText.includes("Participant, mount, or vehicle ID when required")
    ),
    forcedTravelTargetOptionCount: forcedTravelTarget?.querySelectorAll("option").length ?? 0,
    forcedTravelTargetLabels: Array.from(forcedTravelTarget?.querySelectorAll("option") ?? []).map(option => option.textContent?.trim() || ""),
    forcedTravelTargetValue: forcedTravelTarget?.value ?? null,
    forcedTravelTargetRequired: forcedTravelTarget?.required ?? false,
    forcedTravelTargetVisible: isVisible(forcedTravelTarget),
    forcedTravelMissingTargetBlocked: stateName !== "forced-travel-zero-participants" || (
        rootText.includes("no party members configured")
        && forcedTravelResolve?.disabled === true
    ),
    forcedTravelTechnicalExpanded: Array.from(root.querySelectorAll("details[open] > summary")).some(summary => summary.textContent?.trim() === "Advanced consequence details"),
    normalHistoryRawInternalsVisible: stateName === "history-workspace"
        && /8ac00000-0000-0000-0000-000000000001|ResolutionRecorded|ProcessCompleted|journey-resolution|journey-process-complete|adjust-level/.test(normalHistoryText),
    technicalHistoryRetained: stateName !== "history-workspace"
        || (
            rootText.includes("8ac00000-0000-0000-0000-000000000001")
            && rootText.includes("ResolutionRecorded")
            && rootText.includes("ProcessCompleted")
        ),
    journeyEffectSourceHumanized: stateName !== "effects-journey-source"
        || (
            normalEffectText.includes("Journey event")
            && !normalEffectText.includes("8ac00000-0000-0000-0000-000000000001")
            && !normalEffectText.includes("journey-event-consequence")
        ),
    journeyEffectTechnicalRetained: stateName !== "effects-journey-source"
        || (
            rootText.includes("8ac00000-0000-0000-0000-000000000001")
            && rootText.includes("journey-event-consequence")
        ),
    activeEffectVisible: rootText.includes("Fatigue") && rootText.includes("Level 2") && rootText.includes("Clear effect"),
    effectRecoveryVisible: rootText.includes("Reduce 1 level") && rootText.includes("Recovery:"),
    unifiedHistoryVisible: rootText.includes("Journey") && rootText.includes("Travel / runtime") && rootText.includes("Effects / consequences"),
    partialWatchPositionVisible: rootText.includes("Travel period in progress")
        && Boolean(root.querySelector("[data-cell-navigator]"))
        && rootText.includes("Position"),
    focusReturnedToOpener: focusReturnVerified,
    encounterResolutionVisible: rootText.includes("Mark encounter resolved")
        && !rootText.includes("Encounter resolved — continue travel")
};
document.getElementById("review-metrics").textContent = JSON.stringify(metrics);
document.documentElement.dataset.visualReviewReady = "true";
window.fetch = originalFetch;

}
