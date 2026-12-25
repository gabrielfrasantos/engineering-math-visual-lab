import type { Lesson } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { Step } from "../lesson/Runner";
import { Find, KeepProducts, Make } from "./Elements";

export const stepNames: Record<Step, { title: string; primary: string }> = {
    claim: { title: "Step 1 of 7: Claim", primary: "Predict" },
    predict: { title: "Step 2 of 7: Predict", primary: "Commit" },
    test: { title: "Step 3 of 7: Test", primary: "Break the claim" },
    break: { title: "Step 4 of 7: Break", primary: "Keep the result" },
    prove: { title: "Step 5 of 7: Prove", primary: "Keep the result" },
    keep: { title: "Step 6 of 7: Keep", primary: "Check" },
    check: { title: "Step 7 of 7: Check", primary: "Commit" },
    complete: { title: "Complete", primary: "Repeat with new numbers" }
};

// What the panel shows around the question of a step.
export interface StepWords
{
    title: string;
    primary: string;
    // Empty when the step has one button only.
    secondary: string;
    paragraphs: Paragraph[];
}

export interface PanelView extends StepWords
{
    place: string;
    // What stands after the paragraphs.
    extras: HTMLElement[];
    // The answers to pick from, or another way to answer. Undefined when no question is open.
    answers?: readonly string[] | HTMLElement;
}

export function WordsOf(lesson: Lesson): StepWords
{
    const step = lesson.Runner().Current();
    return { ...stepNames[step], secondary: step === "break" ? "Show the proof" : "", paragraphs: lesson.Paragraphs() };
}

// A double tap must not skip the verdict of the next step.
const pauseMilliseconds = 450;

function MakeParagraph({ style, text }: Paragraph): HTMLElement
{
    const textContent = KeepProducts(text);
    return style === "heading" ? Make("h3", { textContent }) : Make("p", { textContent, className: style });
}

function MakeExtras({ text }: Lesson): HTMLElement[]
{
    const { code, page } = text.keep;
    const extras: HTMLElement[] = [Make("details", {}, Make("summary", { textContent: "Show the code" }), Make("pre", { tabIndex: 0 }, Make("code", { textContent: code })))];
    if (page !== undefined)
        extras.push(Make("p", {}, Make("a", { href: page.address, target: "_blank", rel: "noopener", textContent: `Read the algorithm page: ${page.title}` })));
    return extras;
}

export function ViewOf(lesson: Lesson, words: StepWords): PanelView
{
    const { track, place, title } = lesson.text;
    const question = lesson.Runner().OpenQuestion();
    const answers = question?.answers.map((answer) => answer.text);
    return { ...words, place: `${track} ${place} · ${title}`, extras: lesson.Runner().Current() === "keep" ? MakeExtras(lesson) : [], ...(answers && { answers }) };
}

function MakeRadio(text: string, index: number): HTMLElement
{
    return Make("label", {}, Make("input", { type: "radio", name: "answer", id: `answer${index}`, value: String(index) }), Make("span", { textContent: KeepProducts(text) }));
}

// The text of the step, its answers and the buttons that lead on.
export class LessonPanel
{
    private readonly panel = Find("#lesson");
    private readonly controls = Find("#controls");
    private readonly place = Find("#place");
    private readonly step = Find("#step");
    private readonly paragraphs = Find("#paragraphs");
    private readonly answers = Find("#answers");
    private readonly primary = Find<HTMLButtonElement>("#primary");
    private readonly secondary = Find<HTMLButtonElement>("#secondary");
    private pause = 0;

    constructor(advance: () => void, leave: () => void)
    {
        this.primary.addEventListener("click", advance);
        this.secondary.addEventListener("click", leave);
        this.answers.addEventListener("change", () => this.AllowCommit());
    }

    Show(view: PanelView): void
    {
        this.place.textContent = view.place;
        this.step.textContent = view.title;
        this.primary.textContent = view.primary;
        this.secondary.textContent = view.secondary;
        this.secondary.hidden = view.secondary === "";
        this.ShowParagraphs(view);
        this.ShowAnswers(view.answers);
        this.Pause(view.answers === undefined);
    }

    ShowParagraphs({ paragraphs, extras }: PanelView): void
    {
        this.paragraphs.replaceChildren(...paragraphs.filter((paragraph) => paragraph.text !== "").map(MakeParagraph), ...extras);
    }

    // The learner gave an answer.
    AllowCommit(): void
    {
        this.Enable(true);
    }

    // Brings the start of the step into view and tells a screen reader about it.
    FocusStep(): void
    {
        this.step.focus({ preventScroll: true });
        this.panel.scrollTop = 0;
        // On a narrow screen the numbers of a question stand before its text.
        const numbersFirst = getComputedStyle(this.controls).order < getComputedStyle(this.panel).order;
        (numbersFirst ? this.controls : this.panel).scrollIntoView({ block: "start" });
    }

    ChosenAnswer(): number | undefined
    {
        const chosen = this.answers.querySelector<HTMLInputElement>("input:checked");
        return chosen === null ? undefined : Number(chosen.value);
    }

    private ShowAnswers(answers: PanelView["answers"]): void
    {
        const rows = answers instanceof HTMLElement ? [answers] : answers?.map(MakeRadio) ?? [];
        this.answers.hidden = rows.length === 0;
        this.answers.replaceChildren(this.answers.firstElementChild!, ...rows);
    }

    private Pause(leadsOn: boolean): void
    {
        clearTimeout(this.pause);
        this.Enable(false);
        this.primary.classList.toggle("main", leadsOn);
        if (leadsOn)
            this.pause = window.setTimeout(() => this.Enable(true), pauseMilliseconds);
    }

    private Enable(enabled: boolean): void
    {
        this.primary.disabled = !enabled;
        this.secondary.disabled = !enabled;
        this.primary.classList.toggle("main", enabled || this.primary.classList.contains("main"));
    }
}
