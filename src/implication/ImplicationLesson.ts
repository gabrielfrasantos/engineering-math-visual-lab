import { FormatNumber } from "../lesson/Format";
import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { Locate, type Place, ToPoint, wall } from "../shapes/Place";
import { PoseCheck } from "./Checks";
import { PosePrediction } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { Judge } from "./Statements";
import { text } from "./Text";

const pointLimit = 1.5;
const smallestRadius = 0.5;
const smallestLooseRadius = 1.1;
// Smaller than the distance to a corner of the box, so the ball never covers the box.
const largestRadius = 1.6;

const startValues = [0.3, 0.2, 0.4, wall] as const;
const failingValues = [1.2, 0, 0, 1.3] as const;

function ToPlace(values: readonly number[]): Place
{
    return Locate(ToPoint(values), values[3]!);
}

function YesOrNo(value: boolean): string
{
    return value ? "yes" : "no";
}

function BrokenOrNot(unbroken: boolean): string
{
    return unbroken ? "not broken here" : "broken here";
}

// The values are x, y and z of the point, then the radius of the ball. The hypothesis is "the ball fits".
export class ImplicationLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, startValues, seed);
    }

    override Controls(): ControlGroup[]
    {
        const fits = this.HypothesisHolds();
        return [
            { title: "Point", names: ["x", "y", "z"], minimum: -pointLimit, maximum: pointLimit, step: 0.1, matrix: false, visible: this.ShowsResult() },
            { title: "Ball", names: ["radius"], minimum: fits ? smallestRadius : smallestLooseRadius, maximum: fits ? wall : largestRadius, step: 0.1, matrix: false, visible: true }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Point: hidden", strong: true }];

        const place = ToPlace(shown);
        const statements = Judge(place);
        return [
            { text: "In the ball: " + YesOrNo(place.inBall), strong: true },
            { text: `Distance ${FormatNumber(place.distance)}. Radius ${FormatNumber(shown[3]!)}.`, strong: false },
            { text: "In the box: " + YesOrNo(place.inBox), strong: true },
            { text: `Largest size ${FormatNumber(place.reach)}. Walls at ${FormatNumber(wall)}.`, strong: false },
            { text: "Ball ⇒ box: " + BrokenOrNot(statements.claim), strong: false },
            { text: "Converse: " + BrokenOrNot(statements.converse), strong: false },
            { text: "Inverse: " + BrokenOrNot(statements.inverse), strong: false },
            { text: "Contrapositive: " + BrokenOrNot(statements.contrapositive), strong: false }
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        return BuildScene(ToPoint(shown), shown[3]!, this.ShowsResult());
    }

    override RestValues(): readonly number[]
    {
        // The learner sees the ball while the point is hidden, so only the point moves.
        return [...startValues.slice(0, 3), this.Values()[3]!];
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
        return holds ? [...this.Values().slice(0, 3), wall] : [...failingValues];
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "heading", text: "Three neighbours of the claim" },
            { style: "body", text: "Converse: if a point is in the box, it is in the ball." },
            { style: "body", text: "Inverse: if a point is not in the ball, it is not in the box." },
            { style: "body", text: "Contrapositive: if a point is not in the box, it is not in the ball." },
            { style: "task", text: "Move the point out of the box. Read “In the ball”." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While the ball fits, no point is in the ball and outside the box." }];

        const place = ToPlace(this.Values());
        if (Judge(place).claim)
            return [
                { style: "task", text: "Put the point in the ball and outside the box." },
                { style: "body", text: "This point does not break “ball ⇒ box”. The claim still promises nothing. One point that obeys is not a proof." }
            ];

        const inBall = `The point is in the ball: its distance is ${FormatNumber(place.distance)} and the radius is ${FormatNumber(this.Values()[3]!)}. `;
        return [
            { style: "verdict", text: inBall + "It is outside the box: the walls are at 1." },
            { style: "body", text: "The claim no longer promises this. The proposition is still true: this ball does not fit." },
            { style: "body", text: "The point is a counterexample to another claim: “If a point is in a ball of any size, it is in the box.”" }
        ];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “the ball fits” on. This step tests the claim.";

        const place = ToPlace(this.Values());
        if (!place.inBox)
            return "The point left the box, so it is outside the ball. The contrapositive says the same as the claim, in other words.";
        if (!place.inBall)
            return "The claim says nothing about a point outside the ball, so this point does not break it. It breaks the converse and the inverse.";
        return "The point is in both. No statement breaks here.";
    }
}
