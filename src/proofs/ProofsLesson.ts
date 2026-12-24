import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { InWords } from "../shapes/Place";
import { lifted, PoseCheck, PosePrediction, startValues } from "./Questions";
import { IsZero, Reach, ToRoutes } from "./Recipes";
import { BuildScene, startView } from "./Scene";
import { text } from "./Text";

const recipeLimit = 2;
const buildLimit = 1;
// Smaller steps give loops that the steps of the first recipe miss.
const buildStep = 1;
const smallestSwap = 0.5;
const largestSwap = 2;
// Without a lift, the hypothesis is true again.
const smallestLift = 0.1;
const largestLift = 1.2;

// The values are the first recipe, how much of w to swap, the numbers that build w, and the lift of w.
export class ProofsLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, startValues, seed);
    }

    override Controls(): ControlGroup[]
    {
        const holds = this.HypothesisHolds();
        const visible = this.ShowsResult();
        return [
            { title: "First recipe", names: ["u", "v", "w"], minimum: -recipeLimit, maximum: recipeLimit, step: 0.5, matrix: false, visible },
            { title: "Second recipe: swap w for u and v", names: ["swap"], minimum: this.SmallestSwap(), maximum: largestSwap, step: 0.5, matrix: false, visible },
            { title: "Build w from", names: ["u", "v"], minimum: -buildLimit, maximum: buildLimit, step: buildStep, matrix: false, visible },
            { title: "Lift w out of the plane", names: ["lift"], minimum: holds ? 0 : smallestLift, maximum: holds ? 0 : largestLift, step: 0.1, matrix: false, visible: visible && !holds }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Recipes: hidden", strong: true }];

        const { arrows, first, second, loop } = ToRoutes(shown);
        const end = Reach(arrows, loop);
        return [
            { text: `First ${InWords(first)}`, strong: true },
            { text: `It reaches ${InWords(Reach(arrows, first))}.`, strong: false },
            { text: `Second ${InWords(second)}`, strong: true },
            { text: `It reaches ${InWords(Reach(arrows, second))}.`, strong: false },
            { text: `Second − first ${InWords(loop)}`, strong: true },
            { text: IsZero(end) ? "It reaches the origin." : `It reaches ${InWords(end)}, not the origin.`, strong: false }
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        const step = this.Runner().Current();
        // A lifted w would tell the answer of a check. After a check, the scene shows a case and no claim.
        return BuildScene(ToRoutes(shown), { w: step !== "check", routes: this.ShowsResult(), counterexample: step !== "complete" });
    }

    override RestValues(): readonly number[]
    {
        // The learner sees the arrows before the answer, so nothing moves.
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

    protected override ValuesFor(holds: boolean): number[]
    {
        const [x, y, z, swap, alongU, alongV] = this.Values() as [number, number, number, number, number, number];
        return [x, y, z, Math.max(swap, smallestSwap), alongU, alongV, holds ? 0 : lifted];
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "heading", text: "Three ways to prove one claim" },
            { style: "body", text: "The “if” part: two different recipes reach the same point. The “then” part: a recipe that is not all zero reaches the origin." },
            { style: "body", text: "Directly: suppose the “if” part. Reach the “then” part." },
            { style: "body", text: "By contrapositive: suppose that the “then” part is false. Reach that the “if” part is false." },
            { style: "body", text: "By contradiction: suppose that the “if” part is true and the “then” part is false. Reach something impossible." },
            { style: "task", text: "Change the first recipe until the second one is (0, 0, 0)." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While two different recipes reach the same point, the loop closes at the origin." }];

        const { arrows, loop } = ToRoutes(this.Values());
        const open = `The loop ${InWords(loop)} ends at ${InWords(Reach(arrows, loop))}. It stays open: the two recipes reach different points.`;
        return [
            { style: "verdict", text: IsZero(loop) ? "The two recipes are equal, so the loop is only (0, 0, 0)." : open },
            { style: "body", text: "w leaves the plane of u and v. Now only (0, 0, 0) reaches the origin." },
            { style: "body", text: "The claim no longer promises another recipe. The lemma is still true: here, no two different recipes reach the same point." },
            { style: "body", text: "These arrows are a counterexample to another claim: “For every three arrows, a recipe that is not all zero reaches the origin.”" }
        ];
    }

    // A check also swaps u and v for w. Its controls are locked.
    private SmallestSwap(): number
    {
        if (this.Runner().Current() === "complete")
            return -largestSwap;
        return this.HypothesisHolds() ? smallestSwap : 0;
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “two different recipes reach the same point” on. This step tests the claim.";

        const { first, second } = ToRoutes(this.Values());
        if (IsZero(second))
            return `The first recipe ${InWords(first)} is not all zero, and it reaches the origin. It is the loop, walked the other way.`;
        return `The second recipe is ${InWords(second)}. The loop does not depend on the first recipe.`;
    }
}
