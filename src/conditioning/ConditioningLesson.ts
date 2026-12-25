import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import { origin, type Scene, type View } from "../lesson/Scene";
import { Size } from "../shapes/Arrows";
import { entryNames, ToRows } from "../shapes/Matrix";
import { InWords } from "../shapes/Place";
import { FactorsOf } from "../shapes/Stretching";
import { ConditionOf, Flattened, FromState, GrowthOf, MatrixOf, OtherSolution, type State, ToState } from "./Errors";
import { largestError, PoseCheck, PosePrediction, startState } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { text } from "./Text";

const smallFactor = 0.01;

function InPercent(part: number): string
{
    return `${FormatDigits(100 * part, 1)} %`;
}

// The condition number as a division, such as "1.5 / 0.25 = 6". Without the division when its rounded numbers give another result.
function Division(state: State): string
{
    const [largest, smallest] = FactorsOf(state).map(FormatNumber);
    const condition = FormatNumber(ConditionOf(state));
    return FormatNumber(Number(largest) / Number(smallest)) === condition ? `${largest} / ${smallest} = ${condition}` : condition;
}

// How far q is from p, as a part of the length of p.
function Distance({ step, arrows }: State): number
{
    return Math.abs(step) * Size(arrows[1]) / Size(arrows[0]);
}

function RowsOf(state: State): ReadOut[]
{
    return ToRows(MatrixOf(state)).map((row, i) => ({ text: `Row ${i + 1} of A ${InWords(row)}`, strong: false }));
}

// The hypothesis is "A has an inverse". Without it, the matrix flattens one direction to zero.
export class ConditioningLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, FromState(startState), seed);
    }

    override Controls(): ControlGroup[]
    {
        const holds = this.HypothesisHolds();
        const step = this.Runner().Current();
        const visible = this.ShowsResult() && step !== "complete";
        // A check has its own error, and no control moves it.
        const limit = step === "check" || step === "complete" ? 0.5 : largestError;
        return [
            { title: "Error e of the measurement", names: ["x", "y", "z"], minimum: -limit, maximum: limit, step: 0.05, matrix: false, visible: visible && holds },
            { title: "Place of q on the line", names: ["q"], minimum: -1.5, maximum: 1.5, step: 0.25, matrix: false, visible: visible && !holds },
            { title: "Arrows", names: entryNames, minimum: -2, maximum: 2, step: 0.5, matrix: true, visible: false },
            { title: "Images", names: entryNames, minimum: -3, maximum: 3, step: 0.25, matrix: true, visible: false }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Error of the solution: hidden", strong: true }];

        const state = ToState(shown);
        if (!this.HypothesisHolds())
            return [
                { text: "Error of b: 0 %", strong: true },
                { text: `Error of the solution: ${InPercent(Distance(state))}`, strong: true },
                { text: "Condition number: none, the smallest factor is 0", strong: false },
                { text: `q ${InWords(OtherSolution(state))}`, strong: false },
                ...RowsOf(Flattened(state))
            ];

        const { moved, before, after } = GrowthOf(state);
        return [
            { text: `Error of b: ${InPercent(before)}`, strong: true },
            { text: `Error of the solution: ${InPercent(after)}`, strong: true },
            { text: before === 0 ? "Growth: none, there is no error" : `Growth: ${FormatNumber(after / before)}`, strong: true },
            { text: `Condition number: ${Division(state)}`, strong: false },
            { text: `e ${InWords(state.error)}`, strong: false },
            { text: `d ${InWords(moved)}`, strong: false },
            ...RowsOf(state)
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        return BuildScene(ToState(shown), { arrows: this.Runner().Current() !== "check", errors: this.ShowsResult(), hasInverse: this.HypothesisHolds() });
    }

    override RestValues(): readonly number[]
    {
        // Both errors grow from zero.
        return FromState({ ...ToState(this.Values()), error: origin });
    }

    protected override PosePrediction(seed: number): PosedQuestion
    {
        return PosePrediction(seed);
    }

    protected override PoseCheck(seed: number): PosedQuestion
    {
        return PoseCheck(seed);
    }

    protected override ValuesFor(holds: boolean): number[]
    {
        return FromState({ ...ToState(this.Values()), step: holds ? 0 : 1 });
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "task", text: "Change e until the relative error grows as much as it can." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        const state = ToState(this.Values());
        const [largest] = FactorsOf(state);
        if (this.HypothesisHolds())
            return [
                { style: "task", text: text.breaking.task },
                { style: "body", text: `While A has an inverse, the limit is ${Division(state)}. If the smallest factor goes down, the limit goes up: with ${smallFactor}, it is ${FormatNumber(largest)} / ${smallFactor} = ${FormatNumber(largest / smallFactor)}.` }
            ];

        const change: Paragraph = { style: "body", text: `A now sends ${InWords(state.arrows[1])} to zero. Its smallest factor is 0, and nobody can divide by 0.` };
        if (state.step === 0)
            return [change, { style: "task", text: "Move q away from p, along the line." }];

        return [
            { style: "verdict", text: `A q is b, the same as A p. So an error of 0 % in b leaves an error of ${InPercent(Distance(state))} in the solution.` },
            change,
            { style: "body", text: "No number times 0 % gives this error, so no limit exists. The theorem is still true: this matrix has no inverse." },
            { style: "body", text: "This is a counterexample to another claim: “Every matrix has a limit on the growth of an error.”" },
            { style: "body", text: "Here the hypothesis is also necessary. Every matrix without an inverse sends a whole line to zero, so it has no limit." }
        ];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “A has an inverse” on. This step tests the claim.";

        const state = ToState(this.Values());
        const { before, after } = GrowthOf(state);
        if (before === 0)
            return "The error is zero, so nothing grows. Change e.";
        const condition = ConditionOf(state);
        const result = `The relative error goes from ${InPercent(before)} to ${InPercent(after)}, by the factor ${FormatNumber(after / before)}.`;
        if (condition - after / before > 1e-9)
            return `${result} The limit is ${FormatNumber(condition)}. The stretched ball around p shows where all errors of this size lead. Look for its longest axis, and put d along it.`;
        return `${result} This is the condition number, ${Division(state)}. No other error grows more, and for another p the same error can only grow less or equally.`;
    }
}
