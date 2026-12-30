/**
 * Presentation for the expedition and world libraries, setup and rules editor.
 * All tool surfaces share the application's theme tokens. Map geometry and
 * the current-cell navigator are owned by their existing components.
 */
export function ensureWorkspaceRedesignStyles(): void {
    if (document.getElementById("hc-workspace-redesign-styles")) return;
    const style = document.createElement("style");
    style.id = "hc-workspace-redesign-styles";
    style.textContent = `
        #tool-root.hex-crawl-app {
            container:hc-tool / inline-size;
            --hc-page-bg:#eff2f5; --hc-surface:#fff; --hc-text:#1f2e3c;
            --hc-text-strong:#182633; --hc-muted:#5b6d7b;
            --hc-surface-elevated:#f5f7fa; --hc-surface-soft:#e9eef3;
            --hc-border:#c9d3dd; --hc-input-bg:#fff; --hc-input-text:#182633;
            --hc-secondary:#e9eef3; --hc-secondary-hover:#dce5ed;
            --hc-button-border:#c9d3dd; --hc-button-hover-border:#8fa2b5;
            --hc-primary:var(--bs-primary,#1768bf); --hc-primary-hover:color-mix(in srgb,var(--hc-primary) 85%,black); --hc-focus:#216cbb;
        }
        html[data-bs-theme="dark"] #tool-root.hex-crawl-app {
            --hc-page-bg:#14191f; --hc-surface:#202830; --hc-text:#e9eef2;
            --hc-text-strong:#f3f7fa; --hc-muted:#a0aebb;
            --hc-surface-elevated:#252f39; --hc-surface-soft:#29333e;
            --hc-border:#394552; --hc-input-bg:#182129; --hc-input-text:#e9eef2;
            --hc-secondary:#29333e; --hc-secondary-hover:#344351;
            --hc-button-border:#445462; --hc-button-hover-border:#6d879d;
            --hc-primary:var(--bs-primary,#276cc2); --hc-primary-hover:color-mix(in srgb,var(--hc-primary) 85%,white); --hc-focus:#73b1ff;
        }
        @media(prefers-color-scheme: dark) {
            html:not([data-bs-theme]) #tool-root.hex-crawl-app {
                --hc-page-bg:#14191f; --hc-surface:#202830; --hc-text:#e9eef2;
                --hc-text-strong:#f3f7fa; --hc-muted:#a0aebb;
                --hc-surface-elevated:#252f39; --hc-surface-soft:#29333e;
                --hc-border:#394552; --hc-input-bg:#182129; --hc-input-text:#e9eef2;
                --hc-secondary:#29333e; --hc-secondary-hover:#344351;
                --hc-button-border:#445462; --hc-button-hover-border:#6d879d;
                --hc-primary:var(--bs-primary,#276cc2); --hc-primary-hover:color-mix(in srgb,var(--hc-primary) 85%,white); --hc-focus:#73b1ff;
            }
        }
        #tool-root .hc-page { padding:clamp(.65rem,1.3vw,1.15rem); }
        #tool-root .hc-page-header { align-items:center; margin-bottom:.8rem; }
        #tool-root .hc-page-header h1 { font-size:clamp(1.3rem,1.9vw,1.65rem); }
        #tool-root .hc-page-header p { font-size:.85rem; line-height:1.35; }
        #tool-root .hc-panel { border-radius:.45rem; box-shadow:none; min-width:0; }
        #tool-root .hc-panel h2 { font-size:1.05rem; line-height:1.25; }
        #tool-root .hc-panel h3 { font-size:.95rem; line-height:1.3; }
        #tool-root .hc-library-search {
            width:min(100%,30rem); min-width:0; padding:.55rem .7rem;
            border:1px solid var(--hc-border); border-radius:.4rem;
            color:var(--hc-input-text); background:var(--hc-input-bg);
            font:inherit;
        }
        #tool-root .hc-library-search:focus-visible { outline:2px solid var(--hc-focus); outline-offset:2px; }
        #tool-root .hc-directory-layout { display:grid; gap:1rem; }
        #tool-root .hc-expedition-library { display:grid; grid-template-columns:minmax(0,1fr) minmax(15rem,.43fr); gap:.85rem; align-items:start; }
        #tool-root .hc-expedition-detail { position:sticky; top:.5rem; display:grid; gap:.6rem; }
        #tool-root .hc-expedition-detail h2 { margin:0; overflow-wrap:anywhere; }
        #tool-root .hc-expedition-detail dl { margin:0; display:grid; gap:.2rem; }
        #tool-root .hc-expedition-detail dt { color:var(--hc-muted); font-size:.78rem; }
        #tool-root .hc-expedition-detail dd { margin:0 0 .35rem; overflow-wrap:anywhere; }
        #tool-root .hc-expedition-directory .hc-expedition-card.is-selected { background:color-mix(in srgb,var(--hc-primary) 9%,var(--hc-surface)); border-inline-start:2px solid var(--hc-focus); padding-inline-start:.5rem; }
        #tool-root .hc-setup-intro { padding:.55rem .8rem; margin-bottom:.6rem; }
        #tool-root .hc-setup-intro h2 { font-size:1.05rem; margin:.15rem 0; }
        #tool-root .hc-setup-intro p { font-size:.82rem; margin:0; }
        #tool-root .hc-guided-action-guide > summary, #tool-root .hc-guided-help > summary { color:var(--hc-focus); }
        #tool-root.hex-crawl-app button.hc-primary:not(:disabled) { background:var(--hc-primary); border-color:var(--hc-primary); color:white; font-weight:650; }
        #tool-root.hex-crawl-app button.hc-primary:hover:not(:disabled) { background:var(--hc-primary-hover); }
        #tool-root .hc-revision-picker { display:flex; align-items:center; gap:.4rem; flex-wrap:wrap; }
        #tool-root .hc-revision-picker select { padding:.35rem; border:1px solid var(--hc-border); border-radius:.35rem; color:var(--hc-input-text); background:var(--hc-input-bg); font:inherit; }

        #tool-root .hc-directory-panel { display:grid; gap:.4rem; }
        #tool-root .hc-expedition-directory .hc-expedition-list,
        #tool-root .hc-world-directory .hc-world-list { gap:0; }
        #tool-root .hc-expedition-directory .hc-expedition-card,
        #tool-root .hc-world-directory .hc-world-card {
            display:grid; grid-template-columns:minmax(0,1fr) auto; gap:1rem;
            align-items:center; border:0; border-bottom:1px solid var(--hc-border);
            border-radius:0; padding:.7rem .25rem; background:transparent;
        }
        #tool-root .hc-directory-panel .hc-expedition-card:last-child,
        #tool-root .hc-directory-panel .hc-world-card:last-child { border-bottom:0; }
        #tool-root .hc-directory-panel .hc-expedition-card h3 { margin-bottom:.15rem; overflow-wrap:anywhere; }
        #tool-root .hc-directory-panel .hc-world-card-title { white-space:normal; overflow-wrap:anywhere; }
        #tool-root .hc-directory-panel .hc-button-row button { font-size:.8rem; }
        #tool-root .hc-home-optional-tools { margin-top:1rem; }
        #tool-root .hc-home-optional-tools .hc-mode-card { background:var(--hc-surface-elevated); }
        #tool-root .hc-setup-layout { display:grid; grid-template-columns:minmax(10rem,.55fr) minmax(0,1.8fr) minmax(13rem,.85fr); gap:1rem; align-items:start; }
        #tool-root .hc-guidance-off .hc-setup-layout,
        #tool-root.hc-guidance-off .hc-setup-layout { grid-template-columns:minmax(0,1.8fr) minmax(13rem,.85fr); }
        #tool-root .hc-setup-progress { display:grid; gap:.45rem; }
        #tool-root .hc-setup-progress button { display:grid; gap:.18rem; text-align:left; padding:.7rem; background:var(--hc-surface-elevated); }
        #tool-root .hc-setup-progress button span { font-size:.75rem; color:var(--hc-muted); }
        #tool-root .hc-setup-progress button[aria-current="step"],
        #tool-root button.hc-choice-row[aria-pressed="true"] { border-color:var(--hc-focus); background:color-mix(in srgb,var(--hc-primary) 16%,var(--hc-surface)); }
        #tool-root .hc-setup-summary { min-width:0; border:1px solid var(--hc-border); background:var(--hc-surface-elevated); border-radius:.45rem; padding:.8rem; }
        #tool-root .hc-setup-summary h3 { margin:.35rem 0; overflow-wrap:anywhere; }
        #tool-root .hc-setup-summary dl { margin:.4rem 0; }
        #tool-root .hc-setup-summary dt { font-size:.75rem; color:var(--hc-muted); margin-top:.6rem; }
        #tool-root .hc-setup-summary dd { margin:0; font-size:.88rem; overflow-wrap:anywhere; }
        #tool-root .hc-setup-workspace .hc-setup-step { padding:0; }
        #tool-root:not(.hc-guidance-off) .hc-setup-workspace .hc-native-choice { display:none; }
        #tool-root.hc-guidance-off .hc-setup-workspace .hc-select-gallery { display:none; }
        #tool-root .hc-choice-list { display:grid; gap:.45rem; max-height:23rem; overflow:auto; margin:.4rem 0; padding:.15rem; }
        #tool-root .hc-choice-group { display:grid; gap:.3rem; }
        #tool-root .hc-choice-group h4 { margin:.4rem 0 0; font-size:.72rem; letter-spacing:.04em; text-transform:uppercase; color:var(--hc-muted); }
        #tool-root button.hc-choice-row {
            display:grid; grid-template-columns:.85rem minmax(0,1fr); gap:.55rem; align-items:center;
            white-space:normal; text-align:left; padding:.55rem .65rem; min-width:0; overflow-wrap:anywhere; background:var(--hc-surface);
        }
        #tool-root button.hc-choice-row::before { content:""; border:1px solid var(--hc-muted); width:.8rem; height:.8rem; border-radius:50%; }
        #tool-root button.hc-choice-row[aria-pressed="true"]::before { border:2px solid var(--hc-focus); box-shadow:inset 0 0 0 2px var(--hc-surface); background:var(--hc-focus); }
        #tool-root .hc-start-map { min-height:0; height:clamp(12rem,23vh,17rem); }
        #tool-root .hc-start-map canvas { height:100%; min-height:0; }
        #tool-root .hc-world-create .hc-form { max-width:64rem; margin:auto; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:start; }
        #tool-root .hc-world-create .hc-world-tiling-field { grid-column:1; grid-row:span 3; }
        #tool-root .hc-world-create .hc-form > .hc-hint,
        #tool-root .hc-world-create .hc-form > button { grid-column:2; }
        #tool-root .hc-tiling-choice-content { display:grid; gap:.35rem; min-width:0; }
        #tool-root .hc-rules-browser { display:grid; grid-template-columns:minmax(0,1fr) minmax(17rem,.65fr); gap:.85rem; align-items:start; }
        #tool-root .hc-library-filter-bar { display:flex; flex-wrap:wrap; align-items:end; gap:.65rem; }
        #tool-root .hc-library-filter-bar .hc-library-search { flex:1 1 12rem; }
        #tool-root .hc-library-filter-bar label { flex:1 1 12rem; }
        #tool-root .hc-rules-browser .hc-preset-grid { grid-template-columns:repeat(auto-fit,minmax(min(100%,17rem),1fr)); gap:.55rem; }
        #tool-root .hc-preset-results > h3 { margin:.7rem 0 .35rem; }
        #tool-root .hc-preset-card { padding:.65rem; gap:.5rem; }
        #tool-root .hc-preset-card.is-selected { border-color:var(--hc-focus); background:color-mix(in srgb,var(--hc-primary) 10%,var(--hc-surface)); }
        #tool-root .hc-preset-detail-pane { display:grid; gap:.6rem; position:sticky; top:.5rem; max-height:80vh; overflow:auto; }
        #tool-root .hc-preset-detail { display:grid; gap:.65rem; min-width:0; }
        #tool-root .hc-preset-detail > button { justify-self:end; }
        #tool-root .hc-preset-detail p { overflow-wrap:anywhere; }
        #tool-root .hc-compact-outline { display:flex; flex-wrap:wrap; gap:.35rem; }
        #tool-root .hc-compact-outline button[aria-pressed="true"] {
            border-color:var(--hc-focus); color:var(--hc-text-strong);
            background:color-mix(in srgb,var(--hc-primary) 15%,var(--hc-surface));
        }
        #tool-root .hc-rule-builder .hc-procedure-step-list { grid-template-columns:repeat(auto-fit,minmax(min(100%,20rem),1fr)); }
        #tool-root .hc-rule-builder .hc-compact-procedure > p { margin:0; }
        #tool-root .hc-rule-builder .hc-compact-procedure > .hc-guided-callout { padding:.65rem .8rem; }
        #tool-root .hc-rule-builder .hc-compact-procedure > .hc-guided-callout h2 { font-size:1rem; }
        #tool-root .hc-rule-builder-layout { display:grid; grid-template-columns:minmax(0,1fr) minmax(15rem,.34fr); align-items:start; gap:.8rem; }
        #tool-root .hc-rule-builder-metadata { display:grid; gap:.65rem; min-width:0; }
        #tool-root .hc-rule-builder-metadata .hc-procedure-identity { grid-template-columns:minmax(0,1fr); }
        #tool-root .hc-rule-builder .hc-procedure-summary-strip { grid-template-columns:repeat(4,minmax(0,1fr)); gap:.45rem; }
        #tool-root .hc-rule-builder .hc-summary-metric { padding:.45rem .65rem; border-radius:.4rem; }
        #tool-root .hc-rule-builder .hc-advanced-layout { grid-template-columns:minmax(12rem,.85fr) minmax(0,1.7fr); gap:.65rem; }
        #tool-root .hc-rule-builder .hc-advanced-index { top:.5rem; }
        #tool-root .hc-rule-builder .hc-advanced-module-select { overflow-wrap:anywhere; white-space:normal; }
        #tool-root .hc-rule-builder .hc-advanced-index .hc-library-search { width:100%; }
        #tool-root .hc-rule-builder .hc-advanced-parameter-grid { grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr)); }
        #tool-root .hc-rule-builder .hc-advanced-contracts { grid-template-columns:repeat(auto-fit,minmax(min(100%,12rem),1fr)); }
        #tool-root .hc-map-tool-toolbar { gap:.32rem; padding:.4rem; }
        #tool-root .hc-map-tool-toolbar button { font-size:.78rem; }
        #tool-root .hc-phase15-expedition { gap:.65rem; }
        #tool-root .hc-phase15-expedition .hc-page-header { margin-bottom:0; }
        #tool-root .hc-phase15-expedition .hc-stat-action { min-width:0; }
        #tool-root .hc-periodic-expedition.hc-map-tool-workspace.hc-page > .hc-workspace-grid {
            display:grid; grid-template-columns:minmax(0,1fr) minmax(16rem,.42fr); gap:.75rem; align-items:start;
        }
        #tool-root .hc-expedition-rail { display:grid; gap:.65rem; min-width:0; }
        #tool-root .hc-expedition-rail .hc-stat-action-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
        #tool-root .hc-expedition-rail .hc-current-action { display:grid; grid-template-columns:minmax(0,1fr); padding:.75rem; gap:.55rem; }
        #tool-root .hc-expedition-rail .hc-current-action > * { grid-row:auto; grid-column:1; align-self:auto; }
        #tool-root .hc-expedition-rail .hc-current-action header { display:flex; }
        #tool-root .hc-expedition-rail .hc-current-action > .hc-button-row { justify-content:stretch; }
        #tool-root .hc-expedition-rail .hc-current-action > .hc-button-row > button { width:100%; }
        #tool-root .hc-expedition-rail [data-map-tool-sidebar]:empty { display:none; }
        #tool-root .hc-expedition-rail:has([data-map-tool-sidebar] > section) > :not([data-map-tool-sidebar]) { display:none; }
        #tool-root .hc-expedition-rail [data-map-tool-sidebar] .hc-map-tool-panel.hc-focus-workspace {
            position:static; width:100%; height:auto; max-height:min(74vh,50rem); min-height:18rem;
            border-radius:.45rem; box-shadow:none; z-index:auto;
        }
        #tool-root .hc-expedition-rail [data-map-tool-sidebar] .hc-focus-workspace-header,
        #tool-root .hc-expedition-rail [data-map-tool-sidebar] .hc-focus-workspace-body { padding:.75rem; }
        @container hc-tool (max-width:1100px) {
            #tool-root .hc-setup-layout { grid-template-columns:minmax(9rem,.5fr) minmax(0,1.5fr); }
            #tool-root .hc-setup-summary { grid-column:1/-1; }
            #tool-root .hc-rule-builder-layout { grid-template-columns:minmax(0,1fr); }
            #tool-root .hc-rule-builder-metadata { grid-template-columns:minmax(0,1fr); }
            #tool-root .hc-rule-builder-metadata .hc-procedure-identity { grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
        @container hc-tool (max-width:760px) {
            #tool-root .hc-periodic-expedition.hc-map-tool-workspace.hc-page > .hc-workspace-grid { grid-template-columns:minmax(0,1fr); }
            #tool-root .hc-expedition-rail [data-map-tool-sidebar] .hc-map-tool-panel.hc-focus-workspace { max-height:none; }
            #tool-root .hc-page-header { align-items:start; flex-wrap:wrap; }
            #tool-root .hc-page-header nav { justify-content:flex-start; }
            #tool-root .hc-expedition-library,
            #tool-root .hc-expedition-directory .hc-expedition-card,
            #tool-root .hc-world-directory .hc-world-card,
            #tool-root .hc-setup-layout, #tool-root.hc-guidance-off .hc-setup-layout,
            #tool-root .hc-world-create .hc-form, #tool-root .hc-rules-browser,
            #tool-root .hc-rule-builder .hc-advanced-layout,
            #tool-root .hc-rule-builder-metadata .hc-procedure-identity { grid-template-columns:minmax(0,1fr); }
            #tool-root .hc-setup-progress { grid-template-columns:repeat(3,minmax(0,1fr)); }
            #tool-root .hc-setup-progress button { padding:.45rem; font-size:.8rem; }
            #tool-root .hc-setup-progress button span { display:none; }
            #tool-root .hc-world-create .hc-form > *,
            #tool-root .hc-world-create .hc-form > .hc-hint,
            #tool-root .hc-world-create .hc-form > button,
            #tool-root .hc-world-create .hc-form > .hc-world-tiling-field { grid-column:1; grid-row:auto; min-width:0; }
            #tool-root .hc-preset-detail-pane { display:none; }
            #tool-root .hc-expedition-detail,
            #tool-root .hc-rule-builder .hc-advanced-index { position:static; max-height:none; }
            #tool-root .hc-expedition-directory .hc-setup-progress button[aria-current="step"] { color:var(--hc-text-strong); }
            #tool-root .hc-expedition-directory .hc-setup-progress button:disabled { background:var(--hc-surface-soft); border-color:var(--hc-border); }
            #tool-root .hc-periodic-expedition.hc-map-tool-workspace .hc-map-host { height:clamp(19rem,47vh,26rem); }
            #tool-root .hc-rule-builder .hc-procedure-summary-strip { grid-template-columns:repeat(2,minmax(0,1fr)); }
        }
    `;
    document.head.append(style);
}
