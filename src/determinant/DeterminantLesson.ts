import { FormatNumber } from "../lesson/Format";
import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { CubesDiffer, Determinant, identity, IsFlat, type Matrix, Measure } from "./Maps";
import { PoseCheck, PosePrediction } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { text } from "./Text";

export const entryLimit = 3;

const names = [1, 2, 3].flatMap((row) => [1, 2, 3].map((column) => `Row ${row}, column ${column}`));

function ToMap(values: readonly number[]): Matrix
{
    return values as unknown as Matrix;
}

function ZeroOnDiagonal(map: Matrix): boolean
{
    return map[0] === 0 || map[4] === 0 || map[8] === 0;
}

// The values are the nine entries of the matrix, row by row. The hypothesis is "linear".
export class DeterminantLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, identity, seed);
    }

    override Controls(): ControlGroup[]
    {
        return [{ title: "Matrix", names, minimum: -entryLimit, maximum: entryLimit, step: 0.1, matrix: true, visible: true }];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Determinant: hidden", strong: true }];

        const { determinant, cubeA, cubeB } = Measure(ToMap(shown), this.HypothesisHolds());
        const readOuts = [{ text: "Determinant: " + (determinant === undefined ? "none" : FormatNumber(determinant)), strong: true }];
        if (!this.TwoCubes())
            return readOuts;
        return [...readOuts, { text: "Cube A: × " + FormatNumber(cubeA), strong: false }, { text: "Cube B: × " + FormatNumber(cubeB), strong: false }];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        return BuildScene({ map: ToMap(shown), linear: this.HypothesisHolds(), twoCubes: this.TwoCubes(), showOutput: this.ShowsResult() });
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
            { style: "task", text: "Make the box flat without a zero on the diagonal. Read the determinant when it is flat." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "Cube A and cube B have equal size. A linear map gives them the same factor." }];

        const numbers = Measure(ToMap(this.Values()), false);
        const change: Paragraph = { style: "body", text: "The map now stretches z by a factor that grows with x." };
        if (!CubesDiffer(numbers))
            return [change, { style: "verdict", text: "This matrix makes both cubes too small to compare. Change it." }];

        return [
            change,
            { style: "verdict", text: `Cube A: ${FormatNumber(numbers.cubeA)}. Cube B: ${FormatNumber(numbers.cubeB)}. No single number describes this map.` },
            { style: "body", text: "The claim no longer promises this. The theorem is still true: this map is not linear." },
            { style: "body", text: "The two cubes are a counterexample to another claim: “Every map gives every solid the same factor.”" }
        ];
    }

    private TaskResult(): string
    {
        const map = ToMap(this.Values());
        if (!this.HypothesisHolds())
            return "Switch “linear” on. The determinant describes linear maps only.";
        if (!IsFlat(Determinant(map)))
            return "";
        if (ZeroOnDiagonal(map))
            return "The box is flat, but the matrix has a zero on the diagonal. Find a matrix without it.";
        return "The box is flat. The determinant is 0. The map destroyed a dimension.";
    }

    private TwoCubes(): boolean
    {
        return ["break", "prove", "keep"].includes(this.Runner().Current());
    }
}
