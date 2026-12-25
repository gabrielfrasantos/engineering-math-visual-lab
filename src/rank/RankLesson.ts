import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import { origin, type Scene, type View } from "../lesson/Scene";
import { Add, SamePoint, Scale } from "../shapes/Arrows";
import { entryNames, identity } from "../shapes/Matrix";
import { InWords } from "../shapes/Place";
import { Apply, FromState, ImageSpan, Mirrored, NullSpan, ToState } from "./Flat";
import { PoseCheck, PosePrediction, startState } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { text } from "./Text";

const limit = 2;

// The values are the nine entries of the matrix row by row, and the arrow p. The hypothesis is "linear".
export class RankLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, FromState(startState), seed);
    }

    override Controls(): ControlGroup[]
    {
        const visible = this.ShowsResult();
        return [
            // The fold fits this one matrix only: with many other ones, the two numbers still add to 3.
            { title: "Matrix", names: entryNames, minimum: -limit, maximum: limit, step: 0.5, matrix: true, visible: visible && this.HypothesisHolds() },
            { title: "Arrow p", names: ["x", "y", "z"], minimum: -limit, maximum: limit, step: 0.5, matrix: false, visible }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Dimensions lost: hidden", strong: true }];

        const { matrix, arrow } = ToState(shown);
        const { kept, lost } = this.Count(shown);
        return [
            { text: `Dimensions kept: ${kept}`, strong: true },
            { text: `Dimensions lost: ${lost}`, strong: true },
            { text: `p ${InWords(arrow)}`, strong: false },
            { text: `f(p) ${InWords(Apply(matrix, !this.HypothesisHolds(), arrow))}`, strong: false }
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        return BuildScene({ ...ToState(shown), folded: !this.HypothesisHolds(), showImage: this.ShowsResult() });
    }

    override RestValues(): readonly number[]
    {
        // The dots move from their places, or from their places after the fold, to their images.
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

    protected override ValuesFor(holds: boolean): number[]
    {
        return holds ? [...this.Values()] : FromState({ ...ToState(this.Values()), matrix: startState.matrix });
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "task", text: "Move p to an arrow that the map sends to the origin. Do not use (0, 0, 0)." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While the map is linear, the two numbers add to 3 for every matrix." }];

        const { kept, lost } = this.Count(this.Values());
        return [
            { style: "verdict", text: `The map keeps ${kept} dimensions and loses ${lost}. Together, this is ${kept + lost} and not 3.` },
            { style: "body", text: "The map now takes the minus signs from y and z first. It sends (x, y, z) to (x + |z|, |y| + |z|, 0). |z| is z without its minus sign." },
            ...this.SharedImage(),
            { style: "body", text: "The claim no longer promises the sum 3. The theorem is still true: this map is not linear." },
            { style: "body", text: "This map is a counterexample to another claim: “For every map, the dimensions kept and lost add to 3.”" }
        ];
    }

    private SharedImage(): Paragraph[]
    {
        const { matrix, arrow } = ToState(this.Values());
        const other = Mirrored(arrow);
        if (SamePoint(arrow, other))
            return [{ style: "task", text: "Move p away from the x axis." }];

        const difference = Add(arrow, Scale(-1, other));
        return [{
            style: "body",
            text: `p ${InWords(arrow)} and q ${InWords(other)} share one image. Under a linear map, their difference p − q would then go to the origin. ` +
                `This map sends it to ${InWords(Apply(matrix, true, difference))}.`
        }];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “linear” on. This step tests the claim.";

        const { matrix, arrow } = ToState(this.Values());
        if (this.Count(this.Values()).lost === 0)
            return "Only (0, 0, 0) goes to the origin. The map loses 0 dimensions and keeps 3.";
        if (SamePoint(arrow, origin))
            return "Every linear map sends (0, 0, 0) to the origin. Find another arrow.";
        if (SamePoint(Apply(matrix, false, arrow), origin))
            return "The map sends p to the origin, and also each multiple of p. Now change the matrix until only (0, 0, 0) goes to the origin.";
        return "The map does not send p to the origin.";
    }

    private Count(values: readonly number[]): { kept: number; lost: number }
    {
        const { matrix } = ToState(values);
        return { kept: ImageSpan(matrix).length, lost: NullSpan(matrix, !this.HypothesisHolds()).length };
    }
}
