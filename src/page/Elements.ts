export function Find<T extends HTMLElement>(selector: string, root: ParentNode = document): T
{
    const element = root.querySelector<T>(selector);
    if (element === null)
        throw new Error(`The page has no ${selector}`);
    return element;
}

export function Make<K extends keyof HTMLElementTagNameMap>(tag: K, properties: Partial<HTMLElementTagNameMap[K]> = {}, ...children: (Node | string)[]): HTMLElementTagNameMap[K]
{
    const element = Object.assign(document.createElement(tag), properties);
    element.append(...children);
    return element;
}

export function MakeButton(text: string, press: () => void): HTMLButtonElement
{
    return Make("button", { type: "button", textContent: text, onclick: press });
}

// A product, such as u · v or c u, an image, such as A u, or a part, such as 5 %, does not break at the end of a line.
export function KeepProducts(text: string): string
{
    return text.replaceAll(" · ", "\u00a0·\u00a0").replaceAll(" %", "\u00a0%").replace(/\b([Aabcdk]) (?=[a-z]\b)/g, "$1\u00a0");
}
