// Libraries and setup use the same accessible search and choice controls.
// The native select remains the canonical form value; list items never invent IDs.
export function searchField(placeholder: string, onSearch: (query: string) => void): HTMLInputElement {
    const field = document.createElement("input");
    field.type = "search";
    field.className = "hc-library-search";
    field.placeholder = placeholder;
    field.setAttribute("aria-label", placeholder);
    field.addEventListener("input", () => onSearch(field.value.trim().toLocaleLowerCase()));
    return field;
}

export function filterLibrary(host: HTMLElement, selector: string, query: string): number {
    let matches = 0;
    for (const item of host.querySelectorAll<HTMLElement>(selector)) {
        const text = (item.dataset.searchText ?? item.textContent ?? "").toLocaleLowerCase();
        item.hidden = !text.includes(query);
        if (!item.hidden) matches++;
    }
    return matches;
}

export function mountChoiceList(select: HTMLSelectElement, host: HTMLElement, placeholder: string): () => void {
    const choices = document.createElement("div");
    choices.className = "hc-choice-list";
    const empty = document.createElement("p");
    empty.className = "hc-hint";
    empty.setAttribute("role", "status");
    const search = searchField(placeholder, () => refresh());
    host.replaceChildren(search, choices, empty);
    // Label the original control rather than replacing its semantics. It is a
    // keyboard-accessible alternative to the searchable visual selection list.
    const refresh = (): void => {
        const query = search.value.trim().toLocaleLowerCase();
        choices.replaceChildren();
        let matches = 0;
        const groups = [...select.children];
        const renderOption = (option: HTMLOptionElement, parent: HTMLElement): void => {
            if (!option.value || option.disabled || !option.textContent?.toLocaleLowerCase().includes(query)) return;
            const control = document.createElement("button");
            control.type = "button";
            control.className = "hc-choice-row";
            control.dataset.choiceValue = option.value;
            control.setAttribute("aria-pressed", String(select.value === option.value));
            control.textContent = option.textContent;
            control.addEventListener("click", () => {
                select.value = option.value;
                select.dispatchEvent(new Event("change", { bubbles: true }));
                // Retain the focused DOM node rather than rebuilding the list.
                for (const choice of choices.querySelectorAll<HTMLButtonElement>("button")) {
                    choice.setAttribute("aria-pressed", String(choice === control));
                }
            });
            parent.append(control);
            matches++;
        };
        for (const element of groups) {
            if (element instanceof HTMLOptGroupElement) {
                const group = document.createElement("section");
                group.className = "hc-choice-group";
                for (const entry of Array.from(element.children)) {
                    if (entry instanceof HTMLOptionElement) renderOption(entry, group);
                }
                if (group.childElementCount) {
                    const title = document.createElement("h4");
                    title.textContent = element.label;
                    group.prepend(title);
                    choices.append(group);
                }
            } else if (element instanceof HTMLOptionElement) renderOption(element, choices);
        }
        empty.hidden = matches > 0;
        empty.textContent = query ? "No matching choices." : "No options available.";
    };
    select.addEventListener("change", () => {
        // Match the exact canonical choice, even when display names repeat.
        for (const control of choices.querySelectorAll<HTMLButtonElement>("button")) {
            control.setAttribute("aria-pressed", String(control.dataset.choiceValue === select.value));
        }
    });
    return refresh;
}
