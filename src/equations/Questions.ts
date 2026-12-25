import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatNumber, SumInWords, ToFactor } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer, Shuffle } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { origin, type Vector3 } from "../lesson/Scene";
import { Combine, Dot, SamePoint, Size } from "../shapes/Arrows";
import { FromPoint, InWords as PointInWords } from "../shapes/Place";
import { DeterminantOf, Fitting, FromRows, FromState, LinesOf, type Plane3, RightSides, type Shared, SharedBy, type State, type Three, ToPlanes } from "./Planes";
import { FitInWords, InWords, JoinInWords } from "./Words";

// Farther planes and points are at the edge of the start view.
const farthestPlane = 1.5;
const farthestPoint = 2.3;

// The limit of the controls for the right-hand sides.
export const farthestRight = 2;

// The point that the learner aims for in the test step.
export const target: Vector3 = { x: 1, y: 1, z: 0 };

const fixedRows: Three<Vector3> = [{ x: 1, y: 1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 1, y: 0, z: 1 }];

// For the first question, and for the rare seed that draws no fitting set.
export const fixedStates: Record<Shared["kind"], State> = {
    point: { matrix: FromRows(fixedRows), right: [1, -1, 1], recipe: [1, 1] },
    none: { matrix: FromRows(fixedRows), right: [1, -1, 1], recipe: [1, 1] },
    line: { matrix: FromRows(fixedRows), right: [1, 1, 2], recipe: [1, 1] }
};

function PointOf(state: State): Vector3 | undefined
{
    const shared = SharedBy(ToPlanes(state, false));
    return shared.kind === "point" ? shared.at : undefined;
}

function DrawPoint(random: Random): Vector3
{
    const number = () => random.Below(3) - 1;
    return { x: number(), y: number(), z: number() };
}

// The third row is the sum or the difference of the other two, with one sign changed. A change that also changes the count of odd numbers would show itself.
function DrawState(random: Random): State
{
    const [first, second] = [DrawPoint(random), DrawPoint(random)];
    const recipe = Pick<State["recipe"]>(random, [[1, 1], [1, -1], [-1, 1]]);
    const sum = Combine(recipe, first, second);
    const axis = Pick(random, ["x", "y", "z"] as const);
    const right = () => random.Below(5) - 2;
    return { matrix: FromRows([first, second, { ...sum, [axis]: 0 - sum[axis] }]), right: [right(), right(), right()], recipe };
}

// A text shows such a point without rounding.
function IsNeat(point: Vector3): boolean
{
    return FromPoint(point).every((number) => Number.isInteger(2 * number));
}

// The matrix has a determinant other than 0 in both cases, so that the learner can switch the hypothesis on again.
function IsClear(state: State, broken: boolean): boolean
{
    const planes = ToPlanes(state, broken);
    const shared = SharedBy(planes);
    return PointOf(state) !== undefined && planes.every(({ factors, right }) => Math.abs(right) <= Math.min(farthestRight, farthestPlane * Size(factors)))
        && (shared.kind === "none" ? LinesOf(planes).every(({ at }) => Size(at) <= farthestPoint) : IsNeat(shared.at) && Size(shared.at) <= farthestPoint);
}

// The learner can move the common point to the target with the controls.
function IsPrediction(state: State): boolean
{
    const at = PointOf(state);
    return IsClear(state, false) && !SamePoint(at!, origin) && !SamePoint(at!, target)
        && RightSides(state.matrix, target).every((right) => Math.abs(right) <= farthestRight);
}

function ToPosed(state: State, seed: number, prompt: string, answers: Answer[], fact: string, breaks = false): PosedQuestion
{
    return { values: FromState(state), question: { seed, prompt, answers, right: RightAnswer(answers), fact }, breaks };
}

// Such as "1, −1 and 1", for numbers or for equations.
function ListInWords([first, second, third]: readonly string[]): string
{
    return `${first}, ${second} and ${third}`;
}

export function PosePrediction(seed: number): PosedQuestion
{
    const state = DrawNumbers(seed, (random) => DrawTrial(random, -1).state, IsPrediction, fixedStates.point);
    const determinant = FormatNumber(DeterminantOf(ToPlanes(state, false)));
    const answers = Shuffle([
        { text: "Exactly one point.", misconception: "" },
        { text: "No point.", misconception: "You let a move of the planes end the meeting. A move ends it only if the determinant is 0." },
        { text: "A whole line.", misconception: "Three planes share a whole line only if the determinant is 0." }
    ], seed);
    answers.push({ text: "Nobody can tell from these numbers.", misconception: "You asked for more than you need. The determinant decides it." });
    return ToPosed(state, seed, `The equations of three planes have the determinant ${determinant}. While all right-hand sides are 0, the planes meet in the origin only. The right-hand sides become ${ListInWords(state.right.map(FormatNumber))}. What do the planes share now?`,
        answers, `The determinant is ${determinant}, so every right-hand side gives exactly one point: here ${PointInWords(PointOf(state)!)}.`);
}

type Kind = Shared["kind"];

function DrawKind(random: Random, wanted: Kind): State
{
    const state = DrawState(random);
    const fits = wanted === "line" || (wanted === "point" && random.Below(2) === 0);
    return fits ? { ...state, right: [state.right[0], state.right[1], Fitting(state)] } : state;
}

function DrawShared(seed: number, wanted: Kind): State
{
    const broken = wanted !== "point";
    return DrawNumbers(seed, (random) => DrawKind(random, wanted), (state) => IsClear(state, broken) && SharedBy(ToPlanes(state, broken)).kind === wanted, fixedStates[wanted]);
}

function SharedInWords(state: State, wanted: Kind): string
{
    const planes = ToPlanes(state, wanted !== "point");
    const determinant = FormatNumber(DeterminantOf(planes));
    if (wanted === "point")
        return `The determinant is ${determinant}, not 0, so the planes share exactly one point: ${PointInWords(PointOf(state)!)}.`;

    return `The left side of plane 3 is ${JoinInWords(state.recipe, "the left side of plane 1", "the left side of plane 2")}, so the determinant is 0. ${FitInWords(state)}, so the planes share ${wanted === "line" ? "a whole line" : "no point"}.`;
}

const missedSum = "You missed that the left side of plane 3 comes from the other two.";

const countMisconceptions: Record<Kind, readonly [string, string, string]> = {
    point: ["", "The planes miss each other only if the determinant is 0.", "The planes share a whole line only if the determinant is 0."],
    none: [missedSum, "", "You compared the left sides only. The right-hand sides do not fit."],
    line: [missedSum, "You compared the left sides only. The right-hand sides fit too.", ""]
};

function AskCount(seed: number, random: Random): PosedQuestion
{
    const wanted = Pick<Kind>(random, ["point", "none", "line"]);
    const state = DrawShared(seed, wanted);
    const planes = ToPlanes(state, wanted !== "point").map(InWords);
    const answers = ["Exactly one point.", "No point.", "A whole line."].map((text, i) => ({ text, misconception: countMisconceptions[wanted][i]! }));
    return ToPosed(state, seed, `Plane 1 is ${planes[0]}. Plane 2 is ${planes[1]}. Plane 3 is ${planes[2]}. What do the three planes share?`, answers, SharedInWords(state, wanted), wanted !== "point");
}

const needsOther = "The planes share exactly one point only if the determinant is not 0.";
const needsZero = "Only the determinant 0 allows this.";

// In the order of the answers: exactly one, more than one, none, not decided. Known: the planes share a given point.
function DeterminantMisconceptions(isZero: boolean, known: boolean): readonly string[]
{
    if (!isZero)
        return ["", needsZero, needsZero, "You asked for more than you need. A determinant other than 0 decides it."];
    if (known)
        return [needsOther, "", "You missed the point that the planes share.", "The known point rules out “no point”, and the determinant 0 rules out “exactly one”."];
    return [needsOther, "You missed that the right-hand sides can fail to fit.", "You missed that the right-hand sides can fit.", ""];
}

function AskDeterminant(seed: number, random: Random): PosedQuestion
{
    const isZero = random.Below(2) === 0;
    const known = random.Below(2) === 0;
    const wanted: Kind = !isZero ? "point" : known ? "line" : Pick(random, ["none", "line"]);
    const state = DrawShared(seed, wanted);
    const planes = ToPlanes(state, isZero);
    const determinant = FormatNumber(DeterminantOf(planes));
    const shared = SharedBy(planes);
    const start = `The equations of three planes have the determinant ${determinant}.`;
    const prompt = known && shared.kind !== "none" ? `${start} They share the point ${PointInWords(shared.at)}. How many points do they share?` : `${start} You do not know more. How many points do they share?`;
    const misconceptions = DeterminantMisconceptions(isZero, known);
    const answers = ["Exactly one.", "More than one.", "None.", "These numbers do not decide it."].map((text, i) => ({ text, misconception: misconceptions[i]! }));
    const zeroFact = known ? "With the determinant 0, three planes share no point or at least a whole line. They share a point here, so they share more than one."
        : "With the determinant 0, the right-hand sides decide between no point and at least a whole line. The scene shows one such case.";
    return ToPosed(state, seed, prompt, answers, isZero ? zeroFact : `The determinant is not 0, so every right-hand side gives exactly one point: here ${PointInWords(PointOf(state)!)}.`, isZero);
}

const ordinals: Three<string> = ["first", "second", "third"];

interface Trial
{
    state: State;
    point: Vector3;
    // The plane that the point misses. −1 for none.
    missed: number;
}

function DrawTrial(random: Random, missed: number): Trial
{
    const state = DrawState(random);
    const point = DrawPoint(random);
    const right = [...RightSides(state.matrix, point)];
    if (missed >= 0)
        right[missed]! += Pick(random, [-2, -1, 1, 2]);
    return { state: { ...state, right: right as unknown as Three<number> }, point, missed };
}

// For the rare seed that draws no fitting set.
export function FixedTrial(missed: number): Trial
{
    const { matrix, recipe } = fixedStates.point;
    const point = { x: 0, y: 1, z: 1 };
    const right = RightSides(matrix, point).map((value, i) => (i === missed ? value + 1 : value));
    return { state: { matrix, recipe, right: right as unknown as Three<number> }, point, missed };
}

function LeftSide({ factors }: Plane3, point: Vector3): string
{
    return `${SumInWords(FromPoint(factors), FromPoint(point).map(ToFactor))} = ${FormatNumber(Dot(factors, point))}`;
}

function AskPoint(seed: number, random: Random): PosedQuestion
{
    const missed = random.Below(4) - 1;
    const { state, point } = DrawNumbers(seed, (drawn) => DrawTrial(drawn, missed), (drawn) => IsClear(drawn.state, false) && !SamePoint(drawn.point, origin), FixedTrial(missed));
    const planes = ToPlanes(state, false);
    const answers = [
        { text: "Yes.", misconception: missed < 0 ? "" : "You did not test each plane." },
        ...ordinals.map((name, i) => ({ text: `No. It misses the ${name} plane.`, misconception: i === missed ? "" : `The point is on the ${name} plane.` }))
    ];
    const tests = ListInWords(planes.map((plane) => LeftSide(plane, point)));
    const fact = missed < 0 ? "All three fit. The determinant is not 0, so no other point fits."
        : `Plane ${missed + 1} needs ${FormatNumber(planes[missed]!.right)}. The common point is ${PointInWords(PointOf(state)!)}.`;
    return ToPosed(state, seed, `Plane 1 is ${InWords(planes[0])}. Plane 2 is ${InWords(planes[1])}. Plane 3 is ${InWords(planes[2])}. Do all three share the point ${PointInWords(point)}?`, answers,
        `Put the point into the left sides: ${tests}. ${fact}`);
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskCount, AskDeterminant, AskPoint])(seed, random);
}
