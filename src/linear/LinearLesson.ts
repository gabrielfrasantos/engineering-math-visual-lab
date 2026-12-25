import { type ControlGroup, Lesson, type ReadOut } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";
import type { PosedQuestion } from "../lesson/Question";
import { origin, type Scene, type View } from "../lesson/Scene";
import { SamePoint } from "../shapes/Arrows";
import { entryNames, identity, type Matrix } from "../shapes/Matrix";
import { InWords } from "../shapes/Place";
import { Apply, FromState, Predict, ToState } from "./Map";
import { PoseCheck, PosePrediction, startValues } from "./Questions";
import { BuildScene, startView } from "./Scene";
import { text } from "./Text";

const arrowLimit = 2;
const entryLimit = 2;
const startLift = 0.5;
// Without a lift, the map is linear again.
const smallestLift = 0.1;
const largestLift = 1;

const quarterTurn: Matrix = [0, -1, 0, 1, 0, 0, 0, 0, 1];
const otherWay: Matrix = [0, 1, 0, -1, 0, 0, 0, 0, 1];

function IsEqual(a: Matrix, b: Matrix): boolean
{
    return a.every((entry, i) => entry === b[i]);
}

// The values are the arrow, the nine entries of the matrix row by row, and the lift of the origin. The hypothesis is "linear".
export class LinearLesson extends Lesson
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
            { title: "Arrow p", names: ["x", "y", "z"], minimum: -arrowLimit, maximum: arrowLimit, step: 0.5, matrix: false, visible },
            { title: "Matrix: column n is the image of basis arrow n", names: entryNames, minimum: -entryLimit, maximum: entryLimit, step: 0.5, matrix: true, visible },
            { title: "Lift of the origin", names: ["lift"], minimum: holds ? 0 : smallestLift, maximum: holds ? 0 : largestLift, step: 0.1, matrix: false, visible: visible && !holds }
        ];
    }

    override ReadOuts(shown: readonly number[]): ReadOut[]
    {
        if (!this.ShowsResult())
            return [{ text: "Image of p: hidden", strong: true }];

        const { arrow, map } = ToState(shown);
        return [
            { text: `p ${InWords(arrow)}`, strong: true },
            { text: `Image of p ${InWords(Apply(map, arrow))}`, strong: true },
            { text: `The columns predict ${InWords(Predict(map, arrow))}`, strong: false },
            { text: `Image of the origin ${InWords(Apply(map, origin))}`, strong: false }
        ];
    }

    override StartView(): View
    {
        return startView;
    }

    override BuildScene(shown: readonly number[]): Scene
    {
        // After a check, the scene shows a case and no claim.
        return BuildScene({ ...ToState(shown), showImage: this.ShowsResult(), counterexample: this.Runner().Current() !== "complete" });
    }

    override RestValues(): readonly number[]
    {
        // The grid moves from its place on the floor to its image.
        return FromState({ arrow: ToState(this.Values()).arrow, map: { matrix: identity, lift: 0 } });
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
        const { arrow, map } = ToState(this.Values());
        return FromState({ arrow, map: { ...map, lift: holds ? 0 : startLift } });
    }

    protected override TestParagraphs(): Paragraph[]
    {
        return [
            { style: "body", text: "A matrix is the list of three images. Column 1 is the image of e₁, column 2 of e₂ and column 3 of e₃." },
            { style: "task", text: "Build the quarter turn about the z axis that sends the x axis to the y axis. Write the image of each basis arrow into its column." },
            { style: "body", text: this.TaskResult() }
        ];
    }

    protected override BreakParagraphs(): Paragraph[]
    {
        if (this.HypothesisHolds())
            return [{ style: "task", text: text.breaking.task }, { style: "body", text: "While the map is linear, the image of p is the point that the columns predict." }];

        const { arrow, map } = ToState(this.Values());
        const [image, predicted, lifted] = [Apply(map, arrow), Predict(map, arrow), Apply(map, origin)];
        const change: Paragraph = { style: "body", text: `The map now lifts the origin to ${InWords(lifted)}. The lift does not move the images of e₁, e₂ and e₃.` };
        if (SamePoint(image, predicted))
            return [change, { style: "body", text: "The numbers of this arrow add to 1, so the columns still predict its image. The claim does not promise this." }, { style: "task", text: "Change the arrow." }];

        return [
            { style: "verdict", text: `The columns predict ${InWords(predicted)}. The image of p is ${InWords(image)}.` },
            change,
            { style: "body", text: "The claim no longer promises this. The theorem is still true: this map is not linear." },
            { style: "body", text: "This map is a counterexample to another claim: “For every map, the images of the three basis arrows decide the image of every arrow.” The linear map with the same three images sends p to another point." }
        ];
    }

    private TaskResult(): string
    {
        if (!this.HypothesisHolds())
            return "Switch “linear” on. No matrix holds a map that lifts the origin.";

        const { matrix } = ToState(this.Values()).map;
        if (IsEqual(matrix, quarterTurn))
            return "This is the quarter turn. Column 1 is the image of e₁: (0, 1, 0). Column 2 is the image of e₂: (−1, 0, 0). e₃ stays.";
        if (IsEqual(matrix, otherWay))
            return "This turns the other way: it sends e₁ to (0, −1, 0). Column 1 is the image of e₁, and the task asks for (0, 1, 0).";
        return "";
    }
}
