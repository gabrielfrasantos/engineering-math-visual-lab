import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { InWords } from "../shapes/Place";
import { CompareSides, type Comparison, LengthOf, type Numbers, TheoremHolds } from "./Product";
import { PoseCheck, PosePrediction, startValues } from "./Questions";
import { BuildScene, startView, ToTriangle, type Triangle } from "./Scene";
import { text } from "./Text";

const arrowLimit = 1;
const noGap = 1e-9;
const fewestDigits = 3;
const mostDigits = 9;

// The arrows move in tenths, so four digits show each square exactly.
function Square(value: number): string
{
    return FormatDigits(value, 4);
}

function Sides({ uv, uu, vv }: Numbers): [string, string]
{
    return [Square(uv * uv), Square(uu * vv)];
}

// The names and squares of the arrows that have no length.
function WithoutLength({ uu, vv, sum }: Numbers): [string, number][]
{
    const squares: [string, number][] = [["u", uu], ["v", vv], ["u + v", sum]];
    return squares.filter(([, square]) => LengthOf(square) === undefined);
}

function MeasureTheorem(numbers: Numbers): ReadOut[]
{
    const [left, right] = Sides(numbers);
    return [
        { text: `Theorem: ${left} ${TheoremHolds(numbers) ? "≤" : ">"} ${right}`, strong: true },
        { text: `u · v = ${FormatNumber(numbers.uv)}. u · u = ${FormatNumber(numbers.uu)}. v · v = ${FormatNumber(numbers.vv)}.`, strong: false }
    ];
}

// Two different lengths never look equal.
function ToDigits({ length, others }: Comparison): (value: number) => string
{
    const gap = Math.abs(others - length);
    let digits = fewestDigits;
    while (gap > noGap && digits < mostDigits && (FormatDigits(gap, digits) === "0" || FormatDigits(length, digits) === FormatDigits(others, digits)))
        ++digits;
    return (value) => FormatDigits(value, digits);
}

function MeasureCorollary(numbers: Numbers): ReadOut[]
{
    const comparison = CompareSides(numbers);
    if (comparison === undefined)
    {
        const names = WithoutLength(numbers).map(([name]) => `|${name}|`);
        return [{ text: "Corollary: nothing to compare", strong: true }, { text: `No length: ${names.join(", ")}.`, strong: false }];
    }

    const Show = ToDigits(comparison);
    const [a, b, both] = [numbers.uu, numbers.vv, numbers.sum].map((square) => Show(LengthOf(square)!));
    return [
        { text: `Corollary: ${Show(comparison.length)} ${comparison.holds ? "≤" : ">"} ${Show(comparison.others)}`, strong: true },
        { text: `|u| = ${a}. |v| = ${b}. |u + v| = ${both}.`, strong: false }
    ];
}

// For arrows that break the theorem. With three lengths, one side then breaks the rule too.
function CorollaryResult(numbers: Numbers): string
{
    const comparison = CompareSides(numbers);
    if (comparison === undefined)
    {
        const [name, square] = WithoutLength(numbers)[0]!;
        const product = name === "u + v" ? "(u + v) · (u + v)" : `${name} · ${name}`;
        return `${product} is ${FormatNumber(square)}, below 0, so ${name} has no length. The corollary has nothing to compare.`;
    }

    const Show = ToDigits(comparison);
    return `The side ${comparison.side} has length ${Show(comparison.length)}. The other two sides together have length ${Show(comparison.others)}. This breaks the corollary too.`;
}

// The values are x, y and z of u, then x, y and z of v.
export class CorollaryLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, startValues, seed);
    }

    override Controls(): ControlGroup[]
    {
        const arrow = { names: ["x", "y", "z"], minimum: -arrowLimit, maximum: arrowLimit, step: 0.1, matrix: false, visible: this.ShowsResult() };
        return [{ ...arrow, title: "Arrow u" }, { ...arrow, title: "Arrow v" }];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "u + v: hidden", strong: true }];

        const { numbers } = this.TriangleOf(shown);
        return [...MeasureTheorem(numbers), ...MeasureCorollary(numbers)];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        return BuildScene(this.TriangleOf(shown), this.ShowsResult());
    }

    override RestValues(): readonly number[]
    {
        // The learner sees u and v before the answer, so nothing moves.
        return this.Values();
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
            { style: "heading", text: "Theorem and corollary" },
            { style: "body", text: "Theorem: a main result. You prove it from definitions, axioms and earlier results." },
            { style: "body", text: "Corollary: a result that follows from a theorem in a few steps. It is as certain as the theorem." },
            ...this.ReachParagraphs(),
            { style: "task", text: "Move v until u + v is exactly as long as u and v together." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While every axis counts as positive, both statements hold for every two arrows." }];

        const { numbers } = this.TriangleOf(this.Values());
        return [
            { style: "body", text: "The z part now counts as negative. To get u · v, add the x product and the y product, then subtract the z product." },
            ...(TheoremHolds(numbers) ? this.StillHolds(numbers) : this.Fails(numbers)),
            { style: "body", text: "The picture still shows ordinary lengths. Only the numbers count z as negative." }
        ];
    }

    private ReachParagraphs(): Paragraph[]
    {
        const ball = this.BuildScene(this.Values()).spheres.some((sphere) => sphere.look === "ball");
        return ball ? [{ style: "body", text: "The surface of the ball shows every place where u + v can end while v turns and keeps its length." }] : [];
    }

    private Fails(numbers: Numbers): Paragraph[]
    {
        const [left, right] = Sides(numbers);
        return [
            { style: "verdict", text: `(u · v)² is ${left}, but (u · u)(v · v) is only ${right}. The theorem fails for these arrows.` },
            { style: "body", text: CorollaryResult(numbers) },
            { style: "body", text: "The claim no longer promises this. The theorem is still true: here one axis counts as negative." }
        ];
    }

    private StillHolds(numbers: Numbers): Paragraph[]
    {
        const { u, v } = this.TriangleOf(startValues);
        const both = CompareSides(numbers) !== undefined;
        const example = `u = ${InWords(u)} and v = ${InWords(v)}`;
        return [{
            style: "verdict",
            text: both ? `These arrows still obey both statements. The claim does not promise it: ${example} break both.`
                : `These arrows still obey the theorem. The claim does not promise it: ${example} break it.`
        }];
    }

    private TriangleOf(values: readonly number[]): Triangle
    {
        return ToTriangle(values, this.HypothesisHolds());
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “every axis counts as positive” on. This step tests the claim.";

        const { numbers } = this.TriangleOf(this.Values());
        if (Math.min(numbers.uu, numbers.vv) < noGap)
            return "An arrow of length 0 makes no triangle. Give u and v a length.";

        // With positive axes, u + v is the side of the comparison.
        const comparison = CompareSides(numbers)!;
        const gap = comparison.others - comparison.length;
        if (gap < noGap)
            return "There is no gap: v points the same way as u. Every other direction leaves a gap. (u · v)² and (u · u)(v · v) are equal here. They are also equal when v points the opposite way.";

        const Show = ToDigits(comparison);
        return `u + v has length ${Show(comparison.length)}. u and v together have length ${Show(comparison.others)}. The gap is about ${Show(gap)}.`;
    }
}
