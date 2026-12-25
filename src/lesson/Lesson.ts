import { fixedNumbers } from "./Draw";
import type { LessonText, Paragraph } from "./LessonText";
import { Fingerprint, type PosedQuestion } from "./Question";
import { type Attempt, Runner, type Step } from "./Runner";
import type { Scene, View } from "./Scene";

export interface ControlGroup
{
    title: string;
    names: string[];
    minimum: number;
    maximum: number;
    // With a step of 1 or more, a value jumps to its new number.
    step: number;
    // A matrix shows its values as a grid of three columns.
    matrix: boolean;
    // False while the values would give the answer away.
    visible: boolean;
}

export interface ReadOut
{
    text: string;
    strong: boolean;
}

export interface BookmarkedQuestion
{
    seed: number;
    // Tells whether the seed still gives the question that the learner saw.
    fingerprint: number;
    chosen?: number;
}

// What a lesson needs to go on after a new start of the page.
export interface Bookmark
{
    step: Step;
    completed: boolean;
    prediction: BookmarkedQuestion;
    check: BookmarkedQuestion;
}

function SameNumbers(a: PosedQuestion, b: PosedQuestion): boolean
{
    return a.question.prompt === b.question.prompt && a.values.every((value, i) => value === b.values[i]);
}

function PoseAnother(pose: (seed: number) => PosedQuestion, seed: number, previous: PosedQuestion): PosedQuestion
{
    const following = (current: number) => (current + 1) >>> 0;
    let next = seed === fixedNumbers ? following(seed) : seed;
    let posed = pose(next);
    while (SameNumbers(posed, previous))
    {
        next = following(next);
        posed = pose(next);
    }
    return posed;
}

function MarkQuestion(posed: PosedQuestion, attempt: Attempt | undefined): BookmarkedQuestion
{
    const marked = { seed: posed.question.seed, fingerprint: Fingerprint(posed) };
    return attempt === undefined ? marked : { ...marked, chosen: attempt.chosen };
}

// What all lessons share: the steps, the locks and the text of the common steps.
export abstract class Lesson
{
    private prediction: PosedQuestion;
    private check: PosedQuestion;
    private runner: Runner;
    private values: number[];
    private hypothesisHolds = true;
    private completed = false;

    // The first prediction uses the fixed numbers of the lesson. The seed drives the check question.
    protected constructor(readonly text: LessonText, private readonly neutral: readonly number[], seed: number)
    {
        this.prediction = this.PosePrediction(fixedNumbers);
        this.check = this.PoseCheck(seed);
        this.runner = new Runner(this.prediction.question, this.check.question);
        this.values = [...neutral];
    }

    // The limits can depend on the hypothesis. The names and their number cannot.
    abstract Controls(): ControlGroup[];
    abstract ReadOuts(shown: readonly number[]): ReadOut[];
    abstract StartView(): View;
    abstract BuildScene(shown: readonly number[]): Scene;

    protected abstract PosePrediction(seed: number): PosedQuestion;
    protected abstract PoseCheck(seed: number): PosedQuestion;
    protected abstract TestParagraphs(): Paragraph[];
    protected abstract BreakParagraphs(): Paragraph[];

    Runner(): Runner
    {
        return this.runner;
    }

    Values(): readonly number[]
    {
        return this.values;
    }

    HypothesisHolds(): boolean
    {
        return this.hypothesisHolds;
    }

    // Stays true when the learner repeats the lesson.
    Completed(): boolean
    {
        return this.completed;
    }

    // False while a question is open: the scene and the numbers would show the answer.
    ShowsResult(): boolean
    {
        return this.runner.Current() !== "claim" && this.runner.OpenQuestion() === undefined;
    }

    Banner(): string
    {
        if (this.hypothesisHolds || this.runner.OpenQuestion() !== undefined)
            return "";
        return "“" + this.text.breaking.hypothesis + "” is off. The claim of the lesson promises nothing here.";
    }

    // Where a move starts when the result was hidden before.
    RestValues(): readonly number[]
    {
        return this.neutral;
    }

    // A move from other values to the values of the lesson. Large steps jump: a whole number has no way between.
    Between(from: readonly number[], progress: number): number[]
    {
        const steps = this.Controls().flatMap((group) => group.names.map(() => group.step));
        return this.values.map((value, i) => (steps[i]! < 1 ? from[i]! * (1 - progress) + value * progress : value));
    }

    // This and each method below return false, and change nothing, when the current step does not allow them.
    Next(): boolean
    {
        const moved = this.runner.Next();
        if (moved)
            this.EnterStep();
        return moved;
    }

    OpenProof(): boolean
    {
        return this.runner.OpenProof();
    }

    Commit(answer: number): boolean
    {
        const committed = this.runner.Commit(answer);
        this.completed ||= this.runner.Current() === "complete";
        return committed;
    }

    SetValue(index: number, value: number): boolean
    {
        if (!this.runner.ControlsUnlocked() || !this.Allows(index, value))
            return false;

        this.values[index] = value;
        return true;
    }

    SetHypothesis(holds: boolean): boolean
    {
        if (!this.runner.ControlsUnlocked())
            return false;

        if (holds !== this.hypothesisHolds)
            this.values = this.ValuesFor(holds);
        this.hypothesisHolds = holds;
        return true;
    }

    // Starts again with a prediction and a check that differ from the previous ones.
    Repeat(seed: number): void
    {
        this.prediction = PoseAnother((drawn) => this.PosePrediction(drawn), seed, this.prediction);
        this.check = this.AnotherCheck(seed);
        this.runner = new Runner(this.prediction.question, this.check.question);
        this.EnterStep();
    }

    // Opens a check question that differs from the question of an earlier seed. Only for a copy of the lesson that runs reviews.
    StartReview(seed: number, earlier: number): void
    {
        this.check = PoseAnother((drawn) => this.PoseCheck(drawn), seed, this.PoseCheck(earlier));
        this.runner = new Runner(this.prediction.question, this.check.question);
        this.runner.Resume("check", this.prediction.question.right, undefined);
        this.UseValuesOfStep();
    }

    // Forgets every answer and the completion. The seed drives a new check question.
    StartOver(seed: number): void
    {
        this.prediction = this.PosePrediction(fixedNumbers);
        this.check = this.AnotherCheck(seed);
        this.runner = new Runner(this.prediction.question, this.check.question);
        this.completed = false;
        this.UseValuesOfStep();
    }

    Mark(): Bookmark
    {
        return {
            step: this.runner.Current(),
            completed: this.completed,
            prediction: MarkQuestion(this.prediction, this.runner.Prediction()),
            check: MarkQuestion(this.check, this.runner.Check())
        };
    }

    // Starts again when a question changed since the bookmark. Returns false when that ends an open round.
    Resume(mark: Bookmark): boolean
    {
        const prediction = this.PosePrediction(mark.prediction.seed);
        const check = this.PoseCheck(mark.check.seed);
        const runner = new Runner(prediction.question, check.question);
        const same = Fingerprint(prediction) === mark.prediction.fingerprint && Fingerprint(check) === mark.check.fingerprint;
        if (!same || !runner.Resume(mark.step, mark.prediction.chosen, mark.check.chosen))
        {
            this.StartOver(this.check.question.seed);
            this.completed = mark.completed;
            return mark.step === "claim" || mark.step === "complete";
        }

        this.prediction = prediction;
        this.check = check;
        this.runner = runner;
        this.completed = mark.completed || mark.step === "complete";
        this.UseValuesOfStep();
        return true;
    }

    Paragraphs(): Paragraph[]
    {
        switch (this.runner.Current())
        {
            case "claim":
                return this.ClaimParagraphs();
            case "predict":
            case "check":
                return [{ style: "body", text: this.runner.OpenQuestion()!.prompt }, { style: "note", text: "Guess. A wrong guess is useful. Your answer is final." }];
            case "test":
                return [{ style: "verdict", text: this.runner.LastVerdict() }, ...this.TestParagraphs(),
                    { style: "note", text: "Examples do not prove an “every” claim. The proof does." }];
            case "break":
                return this.BreakParagraphs();
            case "prove":
                return this.ProofParagraphs();
            case "keep":
                return this.KeepParagraphs();
            case "complete":
                return [{ style: "verdict", text: this.runner.LastVerdict() }, { style: "body", text: "The lesson is complete. A repeat uses new numbers." }];
        }
    }

    // The values after the learner switches the hypothesis.
    protected ValuesFor(_holds: boolean): number[]
    {
        return this.values;
    }

    private AnotherCheck(seed: number): PosedQuestion
    {
        return PoseAnother((drawn) => this.PoseCheck(drawn), seed, this.check);
    }

    private EnterStep(): void
    {
        // The learner keeps the scene of the break step while reading the proof and the takeaway.
        if (this.runner.Current() !== "keep")
            this.UseValuesOfStep();
    }

    private UseValuesOfStep(): void
    {
        const step = this.runner.Current();
        this.hypothesisHolds = true;
        if (step === "predict" || step === "test")
            this.values = [...this.prediction.values];
        else if (step === "check" || step === "complete")
        {
            this.values = [...this.check.values];
            this.hypothesisHolds = this.check.breaks !== true;
        }
        else
            this.values = [...this.neutral];
    }

    private Allows(index: number, value: number): boolean
    {
        const group = this.Controls().flatMap((each) => each.names.map(() => each))[index];
        return group !== undefined && value >= group.minimum && value <= group.maximum;
    }

    private ClaimParagraphs(): Paragraph[]
    {
        const claim = this.text.claim;
        return [
            { style: "heading", text: claim.kind },
            { style: "body", text: claim.sentence },
            { style: "heading", text: "You assume" },
            ...claim.hypotheses.map((text): Paragraph => ({ style: "body", text })),
            { style: "heading", text: "You get" },
            { style: "body", text: claim.conclusion },
            { style: "formula", text: claim.symbols },
            { style: "note", text: claim.legend.join("\n") }
        ];
    }

    private ProofParagraphs(): Paragraph[]
    {
        const lines = this.text.proof.flatMap((line, i): Paragraph[] =>
            [...(line.heading === undefined ? [] : [{ style: "heading" as const, text: line.heading }]), { style: "body", text: `${i + 1}. ${line.text}` }, { style: "note", text: "Why: " + line.reason }]);
        return [{ style: "heading", text: "Sketch of the proof" }, ...lines, { style: "note", text: this.text.proofGap }];
    }

    private KeepParagraphs(): Paragraph[]
    {
        const keep = this.text.keep;
        return [{ style: "body", text: keep.sentence }, { style: "heading", text: "In embedded software" }, { style: "body", text: keep.embeddedUse }, { style: "note", text: keep.scope }];
    }
}
