import { FormatNumber } from "../lesson/Format";
import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import type { Scene, Vector3, View } from "../lesson/Scene";
import { InWords } from "../shapes/Place";
import { HeightAt, IsOn, Miss, type Plane } from "../shapes/Plane";
import { PoseCheck, PosePrediction, startValues } from "./Questions";
import { BuildScene, startView, ToArrows } from "./Scene";
import { text } from "./Text";

const arrowLimit = 1;
const steepestClimb = 0.5;
const smallestHeight = 0.1;
const brokenHeight = 0.5;
const largestHeight = 1;
// The arrows move in tenths.
const atOriginLimit = 0.05;

function Measure(name: string, plane: Plane, end: Vector3): ReadOut[]
{
    const place = IsOn(plane, end) ? "on the plane" : "misses the plane by " + FormatNumber(Math.abs(Miss(plane, end)));
    return [
        { text: `${name}: ${place}`, strong: true },
        { text: `Height ${FormatNumber(end.z)}. The plane there: ${FormatNumber(HeightAt(plane, end.x, end.y))}.`, strong: false }
    ];
}

// The values are x and y of u, x and y of v, the number c, the two climbs of the plane and its height at the origin.
export class AxiomsLesson extends Lesson
{
    constructor(seed: number)
    {
        super(text, startValues, seed);
    }

    override Controls(): ControlGroup[]
    {
        const holds = this.HypothesisHolds();
        // The question gives every number that it needs.
        const visible = this.ShowsResult();
        const arrow = { names: ["x", "y"], minimum: -arrowLimit, maximum: arrowLimit, step: 0.1, matrix: false, visible };
        return [
            { ...arrow, title: "Arrow u" },
            { ...arrow, title: "Arrow v" },
            { title: "Number", names: ["c"], minimum: -2, maximum: 2, step: 0.1, matrix: false, visible },
            { title: "Climb of the plane along", names: ["x", "y"], minimum: -steepestClimb, maximum: steepestClimb, step: 0.1, matrix: false, visible },
            { title: "Height of the plane at the origin", names: ["z"], minimum: holds ? 0 : smallestHeight, maximum: holds ? 0 : largestHeight, step: 0.1, matrix: false, visible: visible && !holds }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "u + v and c · u: hidden", strong: true }];

        const { plane, sum, multiple } = ToArrows(shown);
        return [...Measure("u + v", plane, sum), ...Measure("c · u", plane, multiple)];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        // The plane of a check would show whether it contains the origin.
        return BuildScene(ToArrows(shown), this.ShowsResult(), this.Runner().Current() !== "check");
    }

    override RestValues(): readonly number[]
    {
        // The learner sees the plane, u and v before the answer, so nothing moves.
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
        return [...this.Values().slice(0, -1), holds ? 0 : brokenHeight];
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "heading", text: "Three kinds of statement" },
            { style: "body", text: "Definition: it fixes what a word means. You do not prove it. You check your case against it." },
            { style: "body", text: "Axiom: a rule that the theory starts from. The definition of a vector space lists eight." },
            { style: "body", text: "Proposition: it follows from definitions and axioms. It needs a proof." },
            { style: "task", text: "Move v until u + v ends at the origin." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While the plane contains the origin, each sum and each multiple ends on the plane." }];

        const { plane, sum } = ToArrows(this.Values());
        const height = FormatNumber(plane.atOrigin);
        return [
            {
                style: "verdict",
                text: `u + v ends at height ${FormatNumber(sum.z)}. The plane is at height ${FormatNumber(HeightAt(plane, sum.x, sum.y))} there. The sum misses it by ${FormatNumber(Miss(plane, sum))}.`
            },
            { style: "body", text: `u brings the height ${height} from the origin, and v brings it again. The plane has it once.` },
            { style: "body", text: "The claim no longer promises this. The proposition is still true: this plane misses the origin." },
            { style: "body", text: "This plane is a counterexample to another claim: “Every plane is a vector space of its own.”" }
        ];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “the plane contains the origin” on. This step tests the claim.";

        const { sum } = ToArrows(this.Values());
        if (Math.hypot(sum.x, sum.y) > atOriginLimit)
            return `u + v ends at ${InWords(sum)}. This is on the plane, but not at the origin.`;
        return "u + v ends at the origin, because v is the opposite of u. A vector space holds the opposite of each arrow and every sum. So it must contain the origin.";
    }
}
