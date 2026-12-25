import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { InDegrees, PoseCheck, PosePrediction, startState } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { text } from "./Text";
import { bothTurns, FromState, IsFullTurn, OrdersAgree, OrdersApart, ToState } from "./Turns";

const turnLimit = 360;
const turnStep = 15;
const brokenApart = 90;
const arrowLimit = 2;
const arrowNames = ["axis", "towards"].flatMap((arrow) => ["x", "y", "z"].map((name) => `${arrow} ${name}`));

// The values are the two turns, the angle between the axes, the progress, and two arrows that place the axes.
export class OrderLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, FromState(startState), seed);
    }

    override Controls(): ControlGroup[]
    {
        const holds = this.HypothesisHolds();
        const visible = this.ShowsResult();
        return [
            { title: "Turns, in degrees", names: ["first", "second"], minimum: -turnLimit, maximum: turnLimit, step: turnStep, matrix: false, visible },
            { title: "Angle between the axes, in degrees", names: ["angle"], minimum: holds ? 0 : turnStep, maximum: holds ? 0 : 180 - turnStep, step: turnStep, matrix: false, visible: visible && !holds },
            { title: "Replay: 0 is the start, 2 is the end", names: ["replay"], minimum: 0, maximum: bothTurns, step: 0.1, matrix: false, visible },
            { title: "Axes", names: arrowNames, minimum: -arrowLimit, maximum: arrowLimit, step: 1, matrix: false, visible: false }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Angle between the boxes: hidden", strong: true }];

        const state = ToState(shown);
        const apart: ReadOut = { text: `Angle between the boxes at the end: ${InDegrees(OrdersApart(state))}`, strong: true };
        if (state.apart === 0)
            return [apart, { text: `Both turns together: ${InDegrees(state.first + state.second)}`, strong: false }];
        return [apart, { text: `Angle between the axes: ${InDegrees(state.apart)}`, strong: false }];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        const step = this.Runner().Current();
        // The axes would tell the answer of a check. After a check, the scene shows a case and no claim.
        return BuildScene(ToState(shown), { axes: step !== "check", results: this.ShowsResult(), counterexample: step !== "complete" });
    }

    override RestValues(): readonly number[]
    {
        return FromState({ ...ToState(this.Values()), progress: 0 });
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
        return FromState({ ...ToState(this.Values()), apart: holds ? 0 : brokenApart, progress: bothTurns });
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "task", text: "Find two turns that bring the box back to its start. Do not use a turn by 0° or by a full turn." },
            { style: "note", text: "A positive turn goes against the clock, seen from the tip of the axis." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While both turns have the same axis, the two boxes end in the same position." }];

        const state = ToState(this.Values());
        if (OrdersAgree(state))
            return this.Agree(IsFullTurn(state.first) || IsFullTurn(state.second));

        return [
            { style: "verdict", text: `The two boxes end ${InDegrees(OrdersApart(state))} apart.` },
            { style: "body", text: "One turn by this angle brings one box onto the other one." },
            { style: "body", text: "The turns now have two axes. The claim no longer promises this. The proposition is still true." },
            { style: "body", text: "These turns are a counterexample to another claim: “Every two turns give the same result in either order.”" },
            { style: "task", text: "Now set both turns to 180° and the axes 90° apart." }
        ];
    }

    private Agree(oneMovesNothing: boolean): Paragraph[]
    {
        if (oneMovesNothing)
            return [{ style: "body", text: "One of the turns moves nothing, so its place in the order does not matter. The claim does not promise this." }, { style: "task", text: "Change the turns." }];

        return [
            { style: "verdict", text: "Both orders give the same result, and the axes are different." },
            { style: "body", text: "Two half turns about perpendicular axes agree in both orders. The claim does not promise this." },
            { style: "body", text: "“The same axis” is sufficient: it always gives the same result. It is not necessary: this pair does without it." }
        ];
    }

    private TaskResult(): string
    {
        const { first, second, apart } = ToState(this.Values());
        if (apart !== 0)
            return "Switch “the same axis” on. This step tests the claim.";
        if (!IsFullTurn(first + second))
            return `The two turns add to ${InDegrees(first + second)}.`;
        if (IsFullTurn(first))
            return "The box is back at its start, but each of these turns alone moves nothing. Use other turns.";
        return `The two turns add to ${InDegrees(first + second)}. The box is back at its start, in both orders.`;
    }
}
