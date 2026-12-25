import { KeepProducts, Make, MakeButton } from "./Elements";

// Two buttons move a line. They work with touch, mouse, keyboard and screen reader, and dragging does not.
interface Row
{
    element: HTMLElement;
    text: HTMLElement;
    up: HTMLButtonElement;
    down: HTMLButtonElement;
}

// The lines of a proof, which the learner puts in order.
export class OrderList
{
    readonly element: HTMLElement;
    private readonly rows: Row[];
    private readonly status = Make("p", { className: "unseen", role: "status" });

    // The move returns the new order, or undefined when the line cannot move there.
    constructor(private readonly lines: readonly string[], order: readonly number[], private readonly move: (from: number, direction: 1 | -1) => readonly number[] | undefined)
    {
        this.rows = lines.map((_, place) => this.MakeRow(place));
        this.element = Make("div", {}, Make("ol", { className: "order" }, ...this.rows.map((row) => row.element)), this.status);
        this.Show(order);
    }

    private MakeRow(place: number): Row
    {
        const text = Make("span");
        const up = MakeButton("↑", () => this.Move(place, -1));
        const down = MakeButton("↓", () => this.Move(place, 1));
        // A disabled button loses the focus, so a button at the end only says that it is off.
        up.ariaDisabled = String(place === 0);
        down.ariaDisabled = String(place === this.lines.length - 1);
        return { element: Make("li", {}, text, up, down), text, up, down };
    }

    private Show(order: readonly number[]): void
    {
        this.rows.forEach(({ text, up, down }, place) =>
        {
            const line = this.lines[order[place]!]!;
            text.textContent = KeepProducts(line);
            up.ariaLabel = `Up: ${line}`;
            down.ariaLabel = `Down: ${line}`;
        });
    }

    // The focus stays on the line that moved, so that the learner can move it on.
    private Move(place: number, direction: 1 | -1): void
    {
        const order = this.move(place, direction);
        if (order === undefined)
            return;

        this.Show(order);
        const row = this.rows[place + direction]!;
        (direction < 0 ? row.up : row.down).focus();
        this.status.textContent = `Line ${place + direction + 1} of ${this.lines.length}`;
    }
}
