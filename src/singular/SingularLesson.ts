import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { Size } from "../shapes/Arrows";
import { entryNames, identity, ToRows } from "../shapes/Matrix";
import { InWords } from "../shapes/Place";
import { AngleBetween, ArePerpendicular, FittingTurn, FromState, ImagesOf, pairs, type State, ToState, Turned } from "./Frame";
import { largestEntry, PoseCheck, PosePrediction, startState } from "./Questions";
import { arrowNames, BuildScene, startView } from "./Scene";
import { text } from "./Text";

const quarter = 90;

function InDegrees(angle: number): string
{
    return `${FormatDigits(angle, 1)}°`;
}

function AngleOfFirst(state: State): number
{
    const [a, b] = ImagesOf(state.matrix, Turned(state));
    return AngleBetween(a, b);
}

function Fits(state: State): boolean
{
    const [a, b] = ImagesOf(state.matrix, Turned(state));
    return ArePerpendicular(a, b);
}

// The hypothesis is "you choose the arrows". While it is off, nobody chose them for the matrix.
export class SingularLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, FromState({ ...startState, turn: FittingTurn(startState) }), seed);
    }

    override Controls(): ControlGroup[]
    {
        const isTurning = this.ShowsResult() && this.Runner().Current() !== "complete";
        return [
            { title: "Turn of u and v, in degrees", names: ["turn"], minimum: 0, maximum: quarter, step: 2.5, matrix: false, visible: isTurning },
            { title: "Matrix A", names: entryNames, minimum: -largestEntry, maximum: largestEntry, step: 0.25, matrix: true, visible: false },
            { title: "Arrows before the turn", names: entryNames, minimum: -1, maximum: 1, step: 0.5, matrix: true, visible: false }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Images: hidden", strong: true }];

        const state = ToState(shown);
        const arrows = Turned(state);
        const images = ImagesOf(state.matrix, arrows);
        return [
            ...pairs.map(([i, j]) => ({ text: `A ${arrowNames[i]} and A ${arrowNames[j]}: ${ArePerpendicular(images[i], images[j]) ? "perpendicular" : InDegrees(AngleBetween(images[i], images[j]))}`, strong: true })),
            ...images.map((image, i) => ({ text: `A ${arrowNames[i]} ${InWords(image)}, length × ${FormatNumber(Size(image) / Size(arrows[i]!))}`, strong: false })),
            ...ToRows(state.matrix).map((row, i) => ({ text: `Row ${i + 1} of A ${InWords(row)}`, strong: false }))
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        return BuildScene(ToState(shown), { images: this.ShowsResult(), counterexample: !this.HypothesisHolds() });
    }

    override RestValues(): readonly number[]
    {
        // Each image starts at its arrow, and the ball starts round.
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

    // In the test step, the learner looks for the turn, so the switch must not give it.
    protected override ValuesFor(holds: boolean): number[]
    {
        const state = ToState(this.Values());
        return this.Runner().Current() === "test" ? [...this.Values()] : FromState({ ...state, turn: holds ? FittingTurn(state) : 0 });
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "task", text: "Turn u and v until A u and A v are perpendicular." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        const state = ToState(this.Values());
        const fitting = InDegrees(FittingTurn(state));
        const angle = InDegrees(AngleOfFirst(state));
        if (this.HypothesisHolds())
        {
            const choice = Fits(state) ? `You choose the turn ${fitting}. It fits this matrix: the three images are perpendicular.`
                : `The turn ${InDegrees(state.turn)} does not fit: the angle between A u and A v is ${angle}. You may choose another one, and ${fitting} fits.`;
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: choice }];
        }
        if (Fits(state))
            return [
                { style: "task", text: `Turn u and v away from ${fitting}.` },
                { style: "body", text: "These arrows stay perpendicular. One example does not prove that every three do." }
            ];

        return [
            { style: "verdict", text: `The arrows u and v are perpendicular, but the angle between A u and A v is ${angle}.` },
            { style: "body", text: "These arrows do not fit the matrix, so the claim promises nothing for them. " +
                `The theorem is still true: some three perpendicular arrows stay perpendicular, here at the turn ${fitting}.` },
            { style: "body", text: "These three are a counterexample to another claim: “For every matrix, every three perpendicular arrows stay perpendicular.”" },
            { style: "body", text: "Some matrices keep every right angle. A turn does, because it stretches nothing." }
        ];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “you choose the arrows” on. This step tests the claim.";

        const state = ToState(this.Values());
        if (!Fits(state))
            return `The angle between A u and A v is ${InDegrees(AngleOfFirst(state))}. The ball shows the way: the arrows fit when their images lie on its axes.`;
        const [first, second, third] = ImagesOf(state.matrix, Turned(state)).map((image) => FormatNumber(Size(image)));
        return `At ${InDegrees(state.turn)}, the three images are perpendicular. So A is a turn, a stretch and a turn: ` +
            `turn u, v and w to the axes x, y and z, stretch the axes by ${first}, ${second} and ${third}, and turn the result to the images.`;
    }
}
