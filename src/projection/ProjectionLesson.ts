import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import { FormatNumber } from "../lesson/Format";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { Dot, SamePoint } from "../shapes/Arrows";
import { Between, Distance, FromState, IsCloser, LandingOf, type Points, PointsOf, ToState } from "./Drop";
import { farthestRecipe, PoseCheck, PosePrediction, startState } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { text } from "./Text";

const placeNames = ["p", "u", "v"].flatMap((name) => ["x", "y", "z"].map((axis) => `${name} ${axis}`));

// The hypothesis is "the error is perpendicular".
export class ProjectionLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, FromState(startState), seed);
    }

    override Controls(): ControlGroup[]
    {
        const range = { minimum: -farthestRecipe, maximum: farthestRecipe, matrix: false };
        return [
            { ...range, title: "Point r of the plane", names: ["Times u", "Times v"], step: 0.1, visible: this.ShowsResult() },
            { title: "Point p and the plane", names: placeNames, minimum: -3, maximum: 3, step: 1, matrix: false, visible: false },
            { ...range, title: "Where the slanted drop lands", names: ["Landing, times u", "Landing, times v"], step: 1, visible: false }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Distance from p to q: hidden", strong: true }];

        const state = ToState(shown);
        const { p, q, r } = this.Points(shown);
        const error = Between(q, p);
        return [
            { text: `Distance from p to q: ${FormatNumber(Distance(p, q))}`, strong: true },
            { text: `Distance from p to r: ${FormatNumber(Distance(p, r))}`, strong: true },
            { text: `(p − q) · u: ${FormatNumber(Dot(error, state.u))}`, strong: false },
            { text: `(p − q) · v: ${FormatNumber(Dot(error, state.v))}`, strong: false }
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        const step = this.Runner().Current();
        // After a check, the scene shows a case and no claim.
        return BuildScene({ ...ToState(shown), slanted: !this.HypothesisHolds(), complete: this.ShowsResult(), counterexample: step !== "complete" });
    }

    override RestValues(): readonly number[]
    {
        // r starts at q and moves away from it.
        const state = ToState(this.Values());
        return FromState({ ...state, r: LandingOf(state, !this.HypothesisHolds()) });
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
            { style: "task", text: "Look for a point r of the plane that is closer to p than q. Move r with the controls." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While the error is perpendicular, the ball around p through q touches the plane at q only. Every other point of the plane is outside." }];

        const { p, q, r } = this.Points(this.Values());
        const start: Paragraph[] = [
            { style: "body", text: "The drop from p is now slanted. The error p − q is not perpendicular to the plane." },
            { style: "body", text: "The ball around p through q now cuts the plane. Every point of the plane inside the ball is closer to p than q." }
        ];
        if (!IsCloser(r, q, p))
            return [...start, { style: "task", text: "Move r into the ball. Read the two distances." }];

        return [
            { style: "verdict", text: `r is ${FormatNumber(Distance(p, r))} from p, and q is ${FormatNumber(Distance(p, q))}. So q is not the closest point.` },
            ...start,
            { style: "body", text: "The claim no longer promises that q is the closest point. The theorem is still true: this error is not perpendicular." },
            { style: "body", text: "This drop is a counterexample to another claim: “Every drop from p lands at the closest point.”" },
            { style: "body", text: "Here the hypothesis is also necessary. A drop that is not perpendicular always misses the closest point: the foot of the perpendicular is closer." }
        ];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “the error is perpendicular” on. This step tests the claim.";

        const { p, q, r } = this.Points(this.Values());
        if (SamePoint(q, r))
            return "r is now at q. Every move away from q makes the distance from p longer.";
        const [pq, qr, pr] = [Distance(p, q), Distance(q, r), Distance(p, r)].map((distance) => FormatNumber(distance ** 2));
        return `r is farther from p than q is. Square the distances: p to q gives ${pq}, and q to r gives ${qr}. Their sum is ${pr}, the square of p to r.`;
    }

    private Points(values: readonly number[]): Points
    {
        return PointsOf(ToState(values), !this.HypothesisHolds());
    }
}
