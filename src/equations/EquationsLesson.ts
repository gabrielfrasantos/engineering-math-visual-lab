import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import { FormatNumber } from "../lesson/Format";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { SamePoint } from "../shapes/Arrows";
import { entryNames } from "../shapes/Matrix";
import { InWords as PointInWords } from "../shapes/Place";
import { DeterminantOf, FromState, type Plane3, type Shared, SharedBy, type Three, ToPlanes, ToState } from "./Planes";
import { farthestRight, fixedStates, PoseCheck, PosePrediction, target } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { text } from "./Text";
import { FitInWords, InWords, JoinInWords } from "./Words";

const sharedInWords: Record<Shared["kind"], string> = { point: "one", none: "none", line: "a whole line" };

// The hypothesis is "determinant not zero".
export class EquationsLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, FromState(fixedStates.point), seed);
    }

    override Controls(): ControlGroup[]
    {
        return [
            // Another left side could make the determinant 0 while the hypothesis is on, or the reverse.
            { title: "Left sides", names: entryNames, minimum: -2, maximum: 2, step: 1, matrix: true, visible: false },
            { title: "Right-hand sides", names: ["Plane 1", "Plane 2", "Plane 3"], minimum: -farthestRight, maximum: farthestRight, step: 0.5, matrix: false, visible: this.ShowsResult() },
            { title: "Plane 3 with the determinant 0", names: ["Times plane 1", "Times plane 2"], minimum: -1, maximum: 1, step: 1, matrix: false, visible: false }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Common points: hidden", strong: true }];

        const planes = this.Planes(shown);
        return [
            { text: `Determinant: ${FormatNumber(DeterminantOf(planes))}`, strong: true },
            { text: `Common points: ${sharedInWords[SharedBy(planes).kind]}`, strong: true },
            ...planes.map((plane, i) => ({ text: `Plane ${i + 1}: ${InWords(plane)}`, strong: false }))
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        return BuildScene({ ...ToState(shown), broken: !this.HypothesisHolds(), complete: this.ShowsResult() });
    }

    override RestValues(): readonly number[]
    {
        // The planes move from the origin to their places.
        return FromState({ ...ToState(this.Values()), right: [0, 0, 0] });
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
            { style: "task", text: `Move the common point to ${PointInWords(target)}. Change the right-hand sides only.` },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        const planes = this.Planes(this.Values());
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: `While the determinant is ${FormatNumber(DeterminantOf(planes))}, the planes meet in exactly one point for every right-hand side.` }];

        const state = ToState(this.Values());
        const isLine = SharedBy(planes).kind === "line";
        return [
            { style: "verdict", text: isLine ? "The planes share a whole line, not exactly one point." : "The planes share no point." },
            { style: "body", text: `The left side of plane 3 is now ${JoinInWords(state.recipe, "the left side of plane 1", "the left side of plane 2")}, so the determinant is ${FormatNumber(DeterminantOf(planes))}.` },
            { style: "body", text: `${FitInWords(state)}, so ${isLine ? "each point that planes 1 and 2 share is also on plane 3" : "no point that planes 1 and 2 share is on plane 3"}.` },
            ...(isLine ? [] : [{ style: "body" as const, text: "Turn the scene until you look along the thin lines. Each two planes share one of them, and the three lines are parallel." }]),
            { style: "task", text: `Now change the right-hand sides until the planes share ${isLine ? "no point" : "a whole line"}.` },
            { style: "body", text: "The claim no longer promises exactly one point. The theorem is still true: its hypothesis does not hold here." },
            { style: "body", text: "These planes are a counterexample to another claim: “Three planes always meet in exactly one point.”" }
        ];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “determinant not zero” on. This step tests the claim.";

        const shared = SharedBy(this.Planes(this.Values()));
        if (shared.kind !== "point")
            return "";
        if (SamePoint(shared.at, target))
            return `The planes meet in ${PointInWords(target)} and in no other point. Each point of space has its own three right-hand sides.`;
        return `The planes meet in ${PointInWords(shared.at)}. Put the numbers of ${PointInWords(target)} into a left side: the result is the right-hand side that this plane needs.`;
    }

    private Planes(values: readonly number[]): Three<Plane3>
    {
        return ToPlanes(ToState(values), !this.HypothesisHolds());
    }
}
