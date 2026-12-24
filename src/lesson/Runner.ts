import { type Question, Verdict } from "./Question";

export const steps = ["claim", "predict", "test", "break", "prove", "keep", "check", "complete"] as const;
export type Step = (typeof steps)[number];

export interface Attempt
{
    seed: number;
    chosen: number;
    right: boolean;
}

export function PlaceOf(step: Step): number
{
    return steps.indexOf(step);
}

function Fits(question: Question, chosen: number | undefined, needed: boolean): boolean
{
    if (chosen === undefined)
        return !needed;
    return needed && chosen < question.answers.length;
}

function ToAttempt(question: Question, chosen: number | undefined): Attempt | undefined
{
    return chosen === undefined ? undefined : { seed: question.seed, chosen, right: chosen === question.right };
}

const following: Partial<Record<Step, Step>> = { claim: "predict", test: "break", break: "keep", prove: "keep", keep: "check" };

export class Runner
{
    private step: Step = "claim";
    private prediction: Attempt | undefined;
    private check: Attempt | undefined;

    constructor(private readonly predictionQuestion: Question, private readonly checkQuestion: Question)
    {}

    Current(): Step
    {
        return this.step;
    }

    ControlsUnlocked(): boolean
    {
        return PlaceOf(this.step) >= PlaceOf("test") && PlaceOf(this.step) < PlaceOf("check");
    }

    OpenQuestion(): Question | undefined
    {
        if (this.step === "predict")
            return this.predictionQuestion;
        return this.step === "check" ? this.checkQuestion : undefined;
    }

    Prediction(): Attempt | undefined
    {
        return this.prediction;
    }

    Check(): Attempt | undefined
    {
        return this.check;
    }

    LastVerdict(): string
    {
        if (this.check !== undefined)
            return Verdict(this.checkQuestion, this.check.chosen);
        return this.prediction === undefined ? "" : Verdict(this.predictionQuestion, this.prediction.chosen);
    }

    // This and each method below return false, and change nothing, when the current step does not allow them.
    Next(): boolean
    {
        const next = following[this.step];
        if (next === undefined)
            return false;

        this.step = next;
        return true;
    }

    OpenProof(): boolean
    {
        if (this.step !== "break")
            return false;

        this.step = "prove";
        return true;
    }

    Commit(answer: number): boolean
    {
        const question = this.OpenQuestion();
        if (question === undefined || question.answers[answer] === undefined)
            return false;

        const attempt = ToAttempt(question, answer);
        if (this.step === "predict")
        {
            this.prediction = attempt;
            this.step = "test";
        }
        else
        {
            this.check = attempt;
            this.step = "complete";
        }
        return true;
    }

    // Goes to a step with the answers given before it.
    Resume(target: Step, predicted: number | undefined, checked: number | undefined): boolean
    {
        if (!Fits(this.predictionQuestion, predicted, PlaceOf(target) > PlaceOf("predict")) || !Fits(this.checkQuestion, checked, target === "complete"))
            return false;

        this.prediction = ToAttempt(this.predictionQuestion, predicted);
        this.check = ToAttempt(this.checkQuestion, checked);
        this.step = target;
        return true;
    }
}
