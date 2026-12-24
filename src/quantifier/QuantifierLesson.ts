import { FormatNumber } from "../lesson/Format";
import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, Vector3, View } from "../lesson/Scene";
import { CornerDistance, FromPoint, InWords, Locate, ToPoint, wall } from "../shapes/Place";
import { type CornerQuestion, PoseCheck, PosePrediction, reachingRadius, shortRadius } from "./Questions";
import { CountInBall, DrawPoints } from "./Sample";
import { BuildScene, counterexample, example, startView } from "./Scene";
import { text } from "./Text";

const smallestRadius = 1;
const largestRadius = 2;
const startPoint: Vector3 = { x: 0.3, y: 0.2, z: 0.4 };
const startValues = [...FromPoint(startPoint), reachingRadius, 100, 1] as const;

// What the scene shows for one set of values.
function Read(values: readonly number[])
{
    const point = ToPoint(values);
    const radius = values[3]!;
    const randomPoints = DrawPoints(values[5]!, values[4]!);
    const place = Locate(point, radius);
    const randomInBall = CountInBall(randomPoints, radius);
    return { point, radius, randomPoints, place, randomInBall, broken: !place.inBall || randomInBall < randomPoints.length };
}

function ToPosed(posed: CornerQuestion, point: Vector3): PosedQuestion
{
    const { radius, count, drawing } = posed.numbers;
    return { values: [...FromPoint(point), radius, count, drawing], question: posed.question, breaks: radius < CornerDistance() };
}

// The values are x, y and z of the point, the radius, the count of random points and the number of their drawing.
export class QuantifierLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, startValues, seed);
    }

    override Controls(): ControlGroup[]
    {
        const reaches = this.HypothesisHolds();
        const visible = this.ShowsResult();
        return [
            { title: "Point", names: ["x", "y", "z"], minimum: -wall, maximum: wall, step: 0.1, matrix: false, visible },
            { title: "Ball", names: ["radius"], minimum: reaches ? reachingRadius : smallestRadius, maximum: reaches ? largestRadius : shortRadius, step: 0.1, matrix: false, visible: this.ShowsBall() },
            { title: "Random points", names: ["how many"], minimum: 10, maximum: 200, step: 10, matrix: false, visible },
            { title: "New random points", names: ["drawing"], minimum: 1, maximum: 99, step: 1, matrix: false, visible }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Points: hidden", strong: true }];

        const { place, radius, randomInBall, randomPoints, broken } = Read(shown);
        const readOuts = [
            { text: `Random: ${randomInBall} of ${randomPoints.length} in the ball`, strong: true },
            { text: "Point in the ball: " + (place.inBall ? "yes" : "no"), strong: true },
            { text: `Distance ${FormatNumber(place.distance)}. Radius ${FormatNumber(radius)}.`, strong: false }
        ];
        // The verdict of the check already judges the claim.
        if (this.Runner().Current() === "complete")
            return readOuts;

        return [...readOuts,
            { text: "“Every point is in the ball”: " + (broken ? "broken here" : "not broken here"), strong: false },
            { text: "“Some point is outside the ball”: " + (broken ? "shown here" : "not shown here"), strong: false }];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        const { point, radius, randomPoints } = Read(shown);
        return BuildScene(point, radius, randomPoints, this.ShowsResult(), this.ShowsBall(), this.AsksSome() ? example : counterexample);
    }

    override RestValues(): readonly number[]
    {
        return [...FromPoint(startPoint), ...this.Values().slice(3)];
    }

    protected override PosePrediction(seed: number): PosedQuestion
    {
        // The learner looks for the corner, so the point starts elsewhere.
        return ToPosed(PosePrediction(seed), startPoint);
    }

    protected override PoseCheck(seed: number): PosedQuestion
    {
        const posed = PoseCheck(seed);
        return ToPosed(posed, posed.numbers.corner);
    }

    protected override ValuesFor(holds: boolean): number[]
    {
        const [x, y, z, , count, drawing] = this.Values();
        return holds ? [x!, y!, z!, reachingRadius, count!, drawing!] : [wall, wall, wall, shortRadius, count!, drawing!];
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "heading", text: "What proves a claim, and what ends it" },
            { style: "body", text: "“Every point is in the ball” needs all points. One point outside ends it." },
            { style: "body", text: "“Some point is outside the ball” needs one point outside. Only an argument that every point is inside ends it." },
            { style: "body", text: "The opposite of “every point is in” is “some point is out”, not “no point is in”." },
            { style: "task", text: "Move the point as far from the centre as the box allows." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While the ball reaches the corners, no point of the box is outside the ball." }];

        const { point, radius, place, randomPoints, randomInBall, broken } = Read(this.Values());
        if (!broken)
            return [
                { style: "task", text: "Put the point outside the ball." },
                { style: "body", text: "Every point that you see is in the ball. The corners are still outside, so “every point is in the ball” is still false." }
            ];

        const all = randomPoints.length;
        const corner = `${randomInBall} of ${all} random points are in the ball. The point ${InWords(point)} is outside: ` +
            `its distance is ${FormatNumber(place.distance)} and the radius is ${FormatNumber(radius)}.`;
        return [
            { style: "verdict", text: place.inBall ? `Random points outside the ball: ${all - randomInBall} of ${all}. One is enough.` : corner },
            { style: "body", text: "The claim no longer promises this. The proposition is still true: this ball does not reach the corners." },
            { style: "body", text: "One point outside is a counterexample to another claim: “For every radius, every point of the box is in the ball.”" }
        ];
    }

    private AsksSome(): boolean
    {
        return this.Runner().Current() === "complete" && PoseCheck(this.Mark().check.seed).asksSome === true;
    }

    // The ball of a check would show whether it reaches the corners.
    private ShowsBall(): boolean
    {
        return this.Runner().Current() !== "check";
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “the ball reaches the corners” on. This step tests the claim.";

        const { place, radius } = Read(this.Values());
        const distance = FormatNumber(place.distance) + " from the centre. ";
        if (place.distance < CornerDistance())
            return `The point is ${distance}Another point of the box is farther.`;
        return `The point is at a corner, ${distance}No point of the box is farther. The ball reaches ${FormatNumber(radius)}, so this one point decides for all.`;
    }
}
