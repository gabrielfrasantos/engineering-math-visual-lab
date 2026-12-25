import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, Vector3, View } from "../lesson/Scene";
import { Size } from "../shapes/Arrows";
import { entryNames, identity, type Matrix, Multiply, ToRows } from "../shapes/Matrix";
import { InWords } from "../shapes/Place";
import { largestEntry, PoseCheck, PosePrediction, startState } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { AngleOff, type Direction, DirectionsOf, FactorOf, FromState, IsSymmetric, quarterTurn, ToState, turnAxis } from "./Stretch";
import { text } from "./Text";

function ImageInWords(matrix: Matrix, p: Vector3): string
{
    const factor = FactorOf(matrix, p);
    return factor === undefined ? `A p is ${FormatDigits(AngleOff(matrix, p), 1)}° off the line of p` : `A p is ${FormatNumber(factor)} · p`;
}

// The hypothesis is "symmetric".
export class EigenvectorsLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, FromState(startState), seed);
    }

    override Controls(): ControlGroup[]
    {
        return [
            { title: "Arrow p", names: ["x", "y", "z"], minimum: -1, maximum: 1, step: 0.5, matrix: false, visible: this.ShowsResult() },
            { title: "Matrix A", names: entryNames, minimum: -largestEntry, maximum: largestEntry, step: 0.25, matrix: true, visible: false }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "A p: hidden", strong: true }];

        const { p } = ToState(shown);
        const matrix = this.MatrixIn(shown);
        return [
            { text: `p ${InWords(p)}`, strong: true },
            { text: `A p ${InWords(Multiply(matrix, p))}`, strong: true },
            { text: Size(p) === 0 ? "p has no direction" : ImageInWords(matrix, p), strong: false },
            ...ToRows(matrix).map((row, i) => ({ text: `Row ${i + 1} of A ${InWords(row)}`, strong: false }))
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        const { p } = ToState(shown);
        const matrix = this.MatrixIn(this.Values());
        const isBreak = this.Runner().Current() !== "complete" && !this.HypothesisHolds();
        return BuildScene({
            p, matrix: this.MatrixIn(shown), showImage: this.ShowsResult(), directions: this.Directions(matrix),
            stretched: FactorOf(matrix, p) !== undefined, counterexample: isBreak && Size(p) > 0 && FactorOf(matrix, p) === undefined
        });
    }

    override RestValues(): readonly number[]
    {
        // The ball starts round.
        return FromState({ ...ToState(this.Values()), matrix: identity });
    }

    protected override PosePrediction(seed: number): PosedQuestion
    {
        return PosePrediction(seed);
    }

    protected override PoseCheck(seed: number): PosedQuestion
    {
        return PoseCheck(seed);
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "task", text: "Move p until A p lies on the line of p. Find all three directions." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        const { p, matrix } = ToState(this.Values());
        if (this.HypothesisHolds())
        {
            const [first, second, third] = DirectionsOf(matrix).map(({ factor }) => factor).sort((a, b) => b - a).map(FormatNumber);
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: `While A is symmetric, it keeps three perpendicular lines. The factors are ${first}, ${second} and ${third}.` }];
        }

        const change: Paragraph = { style: "body", text: "The matrix is now a quarter turn about the z axis. Row 1, column 2 is −1, but row 2, column 1 is 1." };
        const search: Paragraph = { style: "task", text: "Look for a second line that the turn keeps. Move p off the axis." };
        if (Size(p) === 0)
            return [change, { style: "body", text: "The zero arrow has no direction." }, search];
        if (FactorOf(quarterTurn, p) !== undefined)
            return [change, { style: "body", text: "p lies on the axis. The turn keeps this line, with the factor 1." }, search];

        return [
            { style: "verdict", text: `${ImageInWords(quarterTurn, p)}. Seen from above, the turn moves every arrow off the axis by 90°. So it keeps no line but its axis.` },
            change,
            { style: "body", text: "The claim no longer promises three directions. The theorem is still true: this matrix is not symmetric." },
            { style: "body", text: "This turn is a counterexample to another claim: “Every matrix has three perpendicular directions that it only stretches.”" },
            { style: "body", text: "Here the hypothesis is also necessary. A matrix with three such directions is always symmetric." }
        ];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “symmetric” on. This step tests the claim.";

        const { p, matrix } = ToState(this.Values());
        if (Size(p) === 0)
            return "The zero arrow has no direction. Change p.";
        const factor = FactorOf(matrix, p);
        if (factor === undefined)
            return `${ImageInWords(matrix, p)}. The ball shows the way: the matrix stretches it along the three directions.`;
        const round = factor < 0 ? " The minus sign turns p round, but the line stays." : "";
        return `${ImageInWords(matrix, p)}. So p is an eigenvector of A, and the factor ${FormatNumber(factor)} is its eigenvalue.${round} The other two directions are perpendicular to p.`;
    }

    // While the hypothesis is off, a turn takes the place of a symmetric matrix. The matrix of a check stays.
    private MatrixIn(values: readonly number[]): Matrix
    {
        const { matrix } = ToState(values);
        return !this.HypothesisHolds() && this.Runner().Current() !== "complete" ? quarterTurn : matrix;
    }

    // The test step names no line: the learner looks for them.
    private Directions(matrix: Matrix): readonly Direction[]
    {
        if (this.Runner().Current() === "test")
            return [];
        if (this.Runner().Current() !== "complete" && !this.HypothesisHolds())
            return [turnAxis];
        return IsSymmetric(matrix) ? DirectionsOf(matrix) : [];
    }
}
