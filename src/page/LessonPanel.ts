import type { Lesson } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { Question } from "../lesson/Question";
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

function WordsOf(lesson: Lesson): StepWords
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
        this.answers.addEventListener("change", () => this.Enable(true));
    }

    ShowStep(lesson: Lesson, words = WordsOf(lesson)): void
    {
        const { track, place, title } = lesson.text;
        const question = lesson.Runner().OpenQuestion();
        this.place.textContent = `${track} ${place} · ${title}`;
        this.step.textContent = words.title;
        this.primary.textContent = words.primary;
        this.secondary.textContent = words.secondary;
        this.secondary.hidden = words.secondary === "";
        this.ShowParagraphs(lesson, words);
        this.ShowAnswers(question);
        this.Pause(question === undefined);
    }

    ShowParagraphs(lesson: Lesson, words = WordsOf(lesson)): void
    {
        const paragraphs = words.paragraphs.filter((paragraph) => paragraph.text !== "").map(MakeParagraph);
        const extras = lesson.Runner().Current() === "keep" ? this.MakeExtras(lesson) : [];
        this.paragraphs.replaceChildren(...paragraphs, ...extras);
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

    private MakeExtras(lesson: Lesson): HTMLElement[]
    {
        const { code, page } = lesson.text.keep;
        const extras: HTMLElement[] = [Make("details", {}, Make("summary", { textContent: "Show the code" }), Make("pre", { tabIndex: 0 }, Make("code", { textContent: code })))];
        if (page !== undefined)
            extras.push(Make("p", {}, Make("a", { href: page.address, target: "_blank", rel: "noopener", textContent: `Read the algorithm page: ${page.title}` })));
        return extras;
    }

    private ShowAnswers(question: Question | undefined): void
    {
        this.answers.hidden = question === undefined;
        const rows = question?.answers.map((answer, i) => Make("label", {}, Make("input", { type: "radio", name: "answer", id: `answer${i}`, value: String(i) }), Make("span", { textContent: KeepProducts(answer.text) })));
        this.answers.replaceChildren(this.answers.firstElementChild!, ...(rows ?? []));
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
