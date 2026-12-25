import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer, Shuffle } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { Scale } from "../shapes/Arrows";
import { InWords } from "../shapes/Place";
import { AngleBetween, bothTurns, Dot, FromState, IsHalfTurn, OrdersApart, type State } from "./Turns";

export function InDegrees(degrees: number): string
{
    return FormatDigits(degrees, 1) + "°";
}

// One arrow along each line through the origin with the numbers −1, 0 and 1.
const directions: readonly [Vector3, ...Vector3[]] = [
    { x: 0, y: 0, z: 1 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 1 }, { x: 1, y: 0, z: 1 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: -1 }, { x: 1, y: 0, z: -1 }, { x: 1, y: -1, z: 0 },
    { x: 1, y: 1, z: 1 }, { x: 1, y: 1, z: -1 }, { x: 1, y: -1, z: 1 }, { x: -1, y: 1, z: 1 }
];

// Any arrow off the line of the axis, for the learner who then moves the second axis away.
function Beside(axis: Vector3): Vector3
{
    return axis.y === 0 && axis.z === 0 ? { x: 0, y: 0, z: 1 } : { x: 1, y: 0, z: 0 };
}

function OneAxis(first: number, second: number, axis: Vector3): State
{
    return { first, second, apart: 0, progress: bothTurns, axis, towards: Beside(axis) };
}

export const startState: State = OneAxis(90, 30, { x: 0, y: 0, z: 1 });

function ToPosed(state: State, seed: number, prompt: string, answers: Answer[], fact: string): PosedQuestion
{
    return { values: FromState(state), question: { seed, prompt, answers, right: RightAnswer(answers), fact }, breaks: state.apart !== 0 };
}

function SumInWords(first: number, second: number): string
{
    const other = second < 0 ? `(${InDegrees(second)})` : InDegrees(second);
    return `${InDegrees(first)} + ${other} = ${InDegrees(first + second)}`;
}

function DrawPrediction(random: Random): State
{
    const degrees = () => Pick(random, [15, 30, 45, 60, 75, 90, 105, 120]);
    return OneAxis(degrees(), degrees(), Pick(random, directions));
}

export function PosePrediction(seed: number): PosedQuestion
{
    const state = DrawNumbers(seed, DrawPrediction, ({ first, second }) => first !== second && first + second <= 180, startState);
    const { first, second } = state;
    const [one, two] = [InDegrees(first), InDegrees(second)];
    const answers = Shuffle([
        { text: "They end in the same position.", misconception: "" },
        { text: `${InDegrees(Math.abs(first - second))} apart.`, misconception: "You subtracted the turns. Each box makes both of them." },
        { text: `${InDegrees(first + second)} apart.`, misconception: "You added the turns of one box. The other box turns just as far." }
    ], seed);
    answers.push({ text: "Nobody can tell without the axis.", misconception: "You asked for more than you need. Every axis gives the same answer." });
    return ToPosed(state, seed, `Two boxes start in the same position and turn about the same axis. Box 1 turns by ${one}, then by ${two}. Box 2 turns by ${two}, then by ${one}. How far apart are the boxes at the end?`,
        answers, `Turns about one axis add: ${SumInWords(first, second)} and ${SumInWords(second, first)}.`);
}

type Agreement = "axis" | "half" | "none";

// Two turns, each about its own arrow, as the question gives them.
interface TwoArrows
{
    first: number;
    second: number;
    u: Vector3;
    v: Vector3;
}

function AreParallel({ u, v }: TwoArrows): boolean
{
    return Dot(u, v) ** 2 === Dot(u, u) * Dot(v, v);
}

function AgreementOf(turns: TwoArrows): Agreement
{
    if (AreParallel(turns))
        return "axis";
    return Dot(turns.u, turns.v) === 0 && IsHalfTurn(turns.first) && IsHalfTurn(turns.second) ? "half" : "none";
}

function HasSameZeros(u: Vector3, v: Vector3): boolean
{
    return u.x ** 2 === v.x ** 2 && u.y ** 2 === v.y ** 2 && u.z ** 2 === v.z ** 2;
}

// Many pairs have their zeros in the same places. Only the signs then tell two axes from one.
function DrawOther(random: Random, direction: Vector3): Vector3
{
    const similar = directions.filter((other) => other !== direction && HasSameZeros(direction, other));
    return Pick(random, similar[0] !== undefined && random.Below(3) > 0 ? [similar[0], ...similar.slice(1)] : directions);
}

function DrawTwoArrows(random: Random, wanted: Agreement): TwoArrows
{
    const direction = Pick(random, directions);
    const other = wanted === "axis" ? direction : DrawOther(random, direction);
    const halfTurns = wanted === "half" || random.Below(3) > 0;
    const degrees = () => (halfTurns ? 180 : Pick(random, [60, 90, 120, 180]));
    return { first: degrees(), second: degrees(), u: Scale(Pick(random, [1, 2]), direction), v: Scale(Pick(random, [-2, -1, 1, 2]), other) };
}

// Opposite arrows give opposite turns. The scene then shows the second turn about the first arrow.
function ToScene(turns: TwoArrows): State
{
    const { first, second, u, v } = turns;
    if (AreParallel(turns))
        return OneAxis(first, Dot(u, v) < 0 ? -second : second, u);
    return { first, second, apart: AngleBetween(u, v), progress: bothTurns, axis: u, towards: v };
}

function IsWanted(turns: TwoArrows, wanted: Agreement): boolean
{
    return AgreementOf(turns) === wanted && InWords(turns.u) !== InWords(turns.v);
}

// For the rare seed that draws no fitting set.
export const fixedArrows: Record<Agreement, TwoArrows> = {
    axis: { first: 180, second: 90, u: { x: 1, y: 0, z: 1 }, v: { x: -2, y: 0, z: -2 } },
    half: { first: 180, second: 180, u: { x: 1, y: 0, z: 1 }, v: { x: 2, y: 0, z: -2 } },
    none: { first: 180, second: 180, u: { x: 1, y: 0, z: 1 }, v: { x: 2, y: 0, z: 0 } }
};

function AxisFact({ u, v, second }: TwoArrows): string
{
    const factor = Dot(u, v) / Dot(u, u);
    const times = factor < 0 ? `(${FormatNumber(factor)})` : FormatNumber(factor);
    const line = `${InWords(v)} = ${times} · ${InWords(u)}, so both arrows lie on one axis, and the turns add.`;
    return factor < 0 ? `${line} The arrows point in opposite directions, so the second turn is ${InDegrees(-second)} about the first arrow.` : line;
}

function DotInWords(u: Vector3, v: Vector3): string
{
    const factor = (value: number) => (value < 0 ? `(${FormatNumber(value)})` : FormatNumber(value));
    return `${factor(u.x)} · ${factor(v.x)} + ${factor(u.y)} · ${factor(v.y)} + ${factor(u.z)} · ${factor(v.z)} = ${FormatNumber(Dot(u, v))}`;
}

function OtherAxisFact(turns: TwoArrows): string
{
    const { u, v } = turns;
    const start = `${InWords(v)} is no multiple of ${InWords(u)}, so the turns have two axes.`;
    if (AgreementOf(turns) === "half")
        return `${start} ${DotInWords(u, v)}, so the axes are perpendicular, and both turns are half turns. The proposition does not cover this case, but the two results are equal.`;
    const reason = Dot(u, v) === 0 ? "The axes are perpendicular, but not both turns are half turns." : `${DotInWords(u, v)}, so the axes are not perpendicular.`;
    return `${start} ${reason} The two results are ${InDegrees(OrdersApart(ToScene(turns)))} apart.`;
}

function AskAgreement(seed: number, random: Random): PosedQuestion
{
    const wanted = Pick<Agreement>(random, ["axis", "half", "none"]);
    const turns = DrawNumbers(seed, (each) => DrawTwoArrows(each, wanted), (drawn) => IsWanted(drawn, wanted), fixedArrows[wanted]);
    const prompt = `The first turn goes ${InDegrees(turns.first)} about the arrow ${InWords(turns.u)}. The second turn goes ${InDegrees(turns.second)} about the arrow ${InWords(turns.v)}. Do both orders give the same result?`;
    const no = wanted === "axis" ? "You missed that one arrow is a multiple of the other one." : "You took “the same axis” for the only way to agree.";
    return ToPosed(ToScene(turns), seed, prompt, [
        { text: "Yes. Both arrows lie on one axis.", misconception: wanted === "axis" ? "" : "You took two axes for one." },
        { text: "Yes. These are two half turns about perpendicular axes.", misconception: wanted === "half" ? "" : "This needs two half turns and two perpendicular axes." },
        { text: "No.", misconception: wanted === "none" ? "" : no }
    ], wanted === "axis" ? AxisFact(turns) : OtherAxisFact(turns));
}

type End = "start" | "half" | "other";

const largestTurn = 330;

function DrawTotal(random: Random, wanted: End): State
{
    const first = Pick(random, [-1, 1]) * 30 * (1 + random.Below(11));
    const total = Pick(random, wanted === "other" ? [-300, -210, -150, 150, 210, 300] : wanted === "half" ? [-540, -180, 180, 540] : [-360, 0, 360]);
    return OneAxis(first, total - first, Pick(random, directions));
}

export const fixedTotals: Record<End, State> = {
    start: OneAxis(210, 150, { x: 0, y: 0, z: 1 }),
    half: OneAxis(210, -30, { x: 0, y: 0, z: 1 }),
    other: OneAxis(210, -60, { x: 0, y: 0, z: 1 })
};

const endFacts: Record<End, string> = {
    start: "A full turn is 360°, so the box is back at its start.",
    half: "This is half a turn, with or without full turns of 360°.",
    other: "This is no multiple of 180°, so the box ends at neither place."
};

function AskEnd(seed: number, random: Random): PosedQuestion
{
    const wanted = Pick<End>(random, ["start", "half", "other"]);
    const state = DrawNumbers(seed, (each) => DrawTotal(each, wanted), ({ second }) => second !== 0 && Math.abs(second) <= largestTurn, fixedTotals[wanted]);
    const { first, second } = state;
    const Wrong = (end: End, misconception: string) => (end === wanted ? "" : misconception);
    return ToPosed(state, seed, `The box turns by ${InDegrees(first)} about an axis, then by ${InDegrees(second)} about the same axis. Where does it end?`, [
        { text: "At its start.", misconception: Wrong("start", "You took the sum of the turns for a multiple of 360°.") },
        { text: "Half a turn from its start.", misconception: Wrong("half", "You took the sum of the turns for half a turn.") },
        { text: "At neither of these places.", misconception: Wrong("other", "You missed that the sum is a multiple of 180°.") }
    ], `The turns add: ${SumInWords(first, second)}. ${wanted === "start" && first + second === 0 ? "The box is back at its start." : endFacts[wanted]}`);
}

type Product = "BA" | "AB" | "both" | "neither";

const QuarterZ = ({ x, y, z }: Vector3): Vector3 => ({ x: 0 - y, y: x, z });
const QuarterX = ({ x, y, z }: Vector3): Vector3 => ({ x, y: 0 - z, z: y });
const BackX = ({ x, y, z }: Vector3): Vector3 => ({ x, y: z, z: 0 - y });

interface Sent
{
    from: Vector3;
    to: Vector3;
}

function ProductOf({ from, to }: Sent): Product
{
    const target = InWords(to);
    const [first, second] = [InWords(QuarterX(QuarterZ(from))) === target, InWords(QuarterZ(QuarterX(from))) === target];
    if (first && second)
        return "both";
    return first ? "BA" : second ? "AB" : "neither";
}

function DrawSent(random: Random, wanted: Product): Sent
{
    const number = () => Pick(random, [-2, -1, 0, 1, 2]);
    const from = wanted === "both" ? Scale(Pick(random, [-3, -2, -1, 1, 2, 3]), { x: 1, y: 1, z: -1 }) : { x: number(), y: number(), z: number() };
    const to = wanted === "AB" ? QuarterZ(QuarterX(from)) : wanted === "neither" ? BackX(QuarterZ(from)) : QuarterX(QuarterZ(from));
    return { from, to };
}

export const fixedSent: Record<Product, Sent> = {
    BA: { from: { x: 1, y: 0, z: 2 }, to: { x: 0, y: -2, z: 1 } },
    AB: { from: { x: 1, y: 0, z: 2 }, to: { x: 2, y: 1, z: 0 } },
    both: { from: { x: 1, y: 1, z: -1 }, to: { x: -1, y: 1, z: 1 } },
    neither: { from: { x: 1, y: 0, z: 2 }, to: { x: 0, y: 2, z: -1 } }
};

function ProductMisconception(answer: Product, wanted: Product): string
{
    if (answer === wanted)
        return "";
    if (wanted === "both")
        return answer === "neither" ? "You did not follow the point through both turns." : "You stopped at one product. The other one fits too.";
    if (wanted === "neither" || answer === "neither" || answer === "both")
        return "You did not follow the point through both turns.";
    return "You read the product from the left. The matrix beside the point acts first.";
}

const quarterTurns: State = { first: 90, second: 90, apart: 90, progress: bothTurns, axis: { x: 0, y: 0, z: 1 }, towards: { x: 1, y: 0, z: 0 } };

function AskProduct(seed: number, random: Random): PosedQuestion
{
    const wanted = Pick<Product>(random, ["BA", "BA", "BA", "AB", "AB", "AB", "both", "neither", "neither"]);
    const { from, to } = DrawNumbers(seed, (each) => DrawSent(each, wanted), (drawn) => ProductOf(drawn) === wanted, fixedSent[wanted]);
    const prompt = `A is a quarter turn about the z axis. It sends (x, y, z) to (−y, x, z). B is a quarter turn about the x axis. It sends (x, y, z) to (x, −z, y). Which product sends ${InWords(from)} to ${InWords(to)}?`;
    const answers = ([["BA", "B A."], ["AB", "A B."], ["both", "Both products."], ["neither", "Neither product."]] as const)
        .map(([product, text]): Answer => ({ text, misconception: ProductMisconception(product, wanted) }));
    const fact = `The matrix beside the point acts first. B A: A gives ${InWords(QuarterZ(from))}, then B gives ${InWords(QuarterX(QuarterZ(from)))}. ` +
        `A B: B gives ${InWords(QuarterX(from))}, then A gives ${InWords(QuarterZ(QuarterX(from)))}. In the scene, A is the first turn and B is the second turn.`;
    return ToPosed(quarterTurns, seed, prompt, answers, fact);
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskAgreement, AskEnd, AskProduct])(seed, random);
}
