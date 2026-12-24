import { FormatNumber } from "../lesson/Format";
import type { ControlGroup, Lesson } from "../lesson/Lesson";
import { Find, KeepProducts, Make, MakeButton } from "./Elements";

// One slider with a button on each side, for one value of a lesson.
class Slider
{
    readonly element: HTMLElement;
    private readonly name = Make("span");
    private readonly range = Make("input", { type: "range" });
    private readonly output = Make("output");
    private readonly less = MakeButton("−", () => this.Step(-1));
    private readonly more = MakeButton("+", () => this.Step(1));

    constructor(id: string, private readonly change: (value: number) => void)
    {
        this.range.id = id;
        this.output.setAttribute("for", id);
        this.range.addEventListener("input", () => change(Number(this.range.value)));
        this.element = Make("div", { className: "slider" }, this.name, this.less, this.range, this.more, this.output);
    }

    Show(name: string, shownName: string, group: ControlGroup, value: number, unlocked: boolean): void
    {
        this.name.textContent = shownName;
        this.element.classList.toggle("wide", shownName.length !== 1);
        this.range.min = String(group.minimum);
        this.range.max = String(group.maximum);
        this.range.step = String(group.step);
        this.range.value = String(value);
        this.range.disabled = !unlocked;
        this.range.setAttribute("aria-label", name);
        this.output.textContent = FormatNumber(value);
        this.less.disabled = this.more.disabled = !unlocked;
        // A disabled button loses the focus, so a button at its limit only says that it is off.
        this.less.ariaDisabled = String(value <= group.minimum);
        this.more.ariaDisabled = String(value >= group.maximum);
        this.less.setAttribute("aria-label", `Less: ${name}`);
        this.more.setAttribute("aria-label", `More: ${name}`);
    }

    private Step(direction: 1 | -1): void
    {
        if (direction > 0)
            this.range.stepUp();
        else
            this.range.stepDown();
        this.change(Number(this.range.value));
    }
}

// Nine sliders are too many for a phone: the learner picks an entry and one slider changes it.
class MatrixGrid
{
    readonly elements: HTMLElement[];
    private readonly cells: HTMLButtonElement[];
    private readonly slider: Slider;
    private picked = 0;
    private refresh = (): void => undefined;

    constructor(group: ControlGroup, first: number, change: (index: number, value: number) => void)
    {
        this.slider = new Slider(`value${first}`, (value) => change(first + this.picked, value));
        this.cells = group.names.map((_, i) => Make("button", { type: "button", className: "cell", id: `entry${first + i}`, role: "radio", onclick: () => this.Pick(i) }));
        const grid = Make("div", { className: "matrix", role: "radiogroup", ariaLabel: group.title }, ...this.cells);
        grid.addEventListener("keydown", (event) => this.PressKey(event));
        this.elements = [grid, this.slider.element];
    }

    Show(group: ControlGroup, values: readonly number[], unlocked: boolean): void
    {
        this.refresh = () => this.Show(group, values, unlocked);
        this.cells.forEach((cell, i) =>
        {
            cell.textContent = FormatNumber(values[i]!);
            cell.disabled = !unlocked;
            cell.tabIndex = i === this.picked ? 0 : -1;
            cell.ariaChecked = String(i === this.picked);
            cell.ariaLabel = `${group.names[i]!}: ${FormatNumber(values[i]!)}`;
        });
        this.slider.element.hidden = !unlocked;
        this.slider.Show(group.names[this.picked]!, "", group, values[this.picked]!, unlocked);
    }

    private Pick(index: number): void
    {
        this.picked = index;
        this.refresh();
    }

    private PressKey(event: KeyboardEvent): void
    {
        const move = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[event.key];
        const cell = move === undefined ? undefined : this.cells[this.picked + move];
        if (cell === undefined)
            return;

        event.preventDefault();
        this.Pick(this.cells.indexOf(cell));
        cell.focus();
    }
}

type ShowGroup = (group: ControlGroup, values: readonly number[], unlocked: boolean) => void;

// The controls of one lesson, its hypothesis and its live numbers.
export class ControlPanel
{
    private readonly lock = Find("#lock");
    private readonly groupList = Find("#groups");
    private readonly hypothesis = Find<HTMLInputElement>("#hypothesis input");
    private readonly numbers = Find("#numbers");
    private groups: { element: HTMLElement; show: ShowGroup }[] = [];

    constructor(private readonly changeValue: (index: number, value: number) => void, changeHypothesis: (holds: boolean) => void)
    {
        this.hypothesis.addEventListener("change", () => changeHypothesis(this.hypothesis.checked));
    }

    UseLesson(lesson: Lesson): void
    {
        let first = 0;
        this.groups = lesson.Controls().map((group) =>
        {
            const show = group.matrix ? this.MakeMatrix(group, first) : this.MakeSliders(group, first);
            first += group.names.length;
            return { element: Make("div", { className: "group" }, Make("h3", { textContent: group.title }), ...show.elements), show: show.show };
        });
        this.groupList.replaceChildren(...this.groups.map((group) => group.element));
        Find("#hypothesis span").textContent = "Hypothesis: " + lesson.text.breaking.hypothesis;
    }

    Show(lesson: Lesson): void
    {
        const unlocked = lesson.Runner().ControlsUnlocked();
        const complete = lesson.Runner().Current() === "complete";
        this.lock.textContent = unlocked ? "The controls are unlocked." : complete ? "The controls are locked." : "Locked. Commit an answer first.";
        this.groupList.classList.toggle("locked", !unlocked);
        let first = 0;
        lesson.Controls().forEach((group, i) =>
        {
            const { element, show } = this.groups[i]!;
            element.hidden = !group.visible;
            show(group, lesson.Values().slice(first, first + group.names.length), unlocked);
            first += group.names.length;
        });
        this.hypothesis.checked = lesson.HypothesisHolds();
        this.hypothesis.disabled = !unlocked;
    }

    ShowNumbers(lesson: Lesson, shown: readonly number[]): void
    {
        this.numbers.replaceChildren(...lesson.ReadOuts(shown).map(({ text, strong }) => Make("li", { textContent: KeepProducts(text), className: strong ? "strong" : "" })));
    }

    private MakeSliders(group: ControlGroup, first: number): { elements: HTMLElement[]; show: ShowGroup }
    {
        const sliders = group.names.map((_, i) => new Slider(`value${first + i}`, (value) => this.changeValue(first + i, value)));
        const show: ShowGroup = (current, values, unlocked) =>
            sliders.forEach((slider, i) => slider.Show(`${current.title}: ${current.names[i]!}`, current.names[i]!, current, values[i]!, unlocked));
        return { elements: sliders.map((slider) => slider.element), show };
    }

    private MakeMatrix(group: ControlGroup, first: number): { elements: HTMLElement[]; show: ShowGroup }
    {
        const grid = new MatrixGrid(group, first, this.changeValue);
        return { elements: grid.elements, show: (current, values, unlocked) => grid.Show(current, values, unlocked) };
    }
}
