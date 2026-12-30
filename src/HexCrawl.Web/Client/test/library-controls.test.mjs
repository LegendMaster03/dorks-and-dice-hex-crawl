import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { filterLibrary, mountChoiceList } from "../.test-dist/ui/library-controls.js";

test("searchable choices retain exact saved revision values even with duplicate names", t => {
    const dom = new JSDOM('<body><select><optgroup label="Saved"><option value="saved:a:2">Same name</option><option value="saved:b:3">Same name</option></optgroup><optgroup label="Presets"><option value="preset:c">Classic travel</option></optgroup></select><div id="choices"></div></body>');
    const keys = ["document", "window", "HTMLOptionElement", "HTMLOptGroupElement", "Event"];
    const before = Object.fromEntries(keys.map(key => [key, globalThis[key]]));
    for (const key of keys) globalThis[key] = key === "window" ? dom.window : dom.window[key];
    t.after(() => { Object.assign(globalThis, before); dom.window.close(); });
    const select = document.querySelector("select");
    const host = document.querySelector("#choices");
    const refresh = mountChoiceList(select, host, "Find rules");
    refresh();
    const controls = host.querySelectorAll("button");
    controls[1].focus();
    controls[1].click();
    assert.equal(select.value, "saved:b:3");
    assert.equal(controls[0].getAttribute("aria-pressed"), "false");
    assert.equal(controls[1].getAttribute("aria-pressed"), "true");
    assert.equal(document.activeElement, controls[1]);
    const search = host.querySelector("input");
    search.value = "classic";
    search.dispatchEvent(new Event("input"));
    assert.equal(host.querySelectorAll("button").length, 1);
    assert.equal(select.value, "saved:b:3", "filtering must not change the selected revision");
    host.querySelector("button").click();
    assert.equal(select.value, "preset:c");
});

test("library search hides nonmatching rows without removing their controls", () => {
    const dom = new JSDOM("<div><article>River crossing</article><article>Mountain trek</article></div>");
    const host = dom.window.document.querySelector("div");
    assert.equal(filterLibrary(host, "article", "river"), 1);
    assert.equal(host.children[0].hidden, false);
    assert.equal(host.children[1].hidden, true);
    assert.equal(filterLibrary(host, "article", ""), 2);
    dom.window.close();
});
