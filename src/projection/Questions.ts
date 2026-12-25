import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer, Shuffle } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { Add, Combine, Cross, Dot, Scale, Size } from "../shapes/Arrows";
import { DotInWords, InWords } from "../shapes/Place";
import { Between, Distance, Foot, FromState, PointOf, PointsOf, type Recipe, type State } from "./Drop";

// Farther points are at the edge of the start view.
const farthest = 2.6;

// The limit of the controls for r.
export const farthestRecipe = 2;

// An arrow down the plane, and the perpendicular arrow that points up. Both have length 1.
interface Slope
{
    down: Vector3;
    level: Vector3;
    up: Vector3;
}

function ToSlope(sine: number, sign: number, alongX: boolean): Slope
{
    const cosine = sine === 0.6 ? 0.8 : 0.6;
    const place = (flat: number, z: number) => (alongX ? { x: sign * flat, y: 0, z } : { x: 0, y: sign * flat, z });
    return { down: place(cosine, -sine), level: alongX ? { x: 0, y: 1, z: 0 } : { x: 1, y: 0, z: 0 }, up: place(sine, cosine) };
}

function DrawSlope(random: Random): Slope
{
    return ToSlope(Pick(random, [0.6, 0.8]), Pick(random, [-1, 1]), random.Below(2) === 0);
}

// A sum of two decimal numbers without its rounding error.
function Neat(value: number): number
{
    return Math.round(100 * value) / 100;
}

function Move([s, t]: Recipe, [ds, dt]: Recipe): Recipe
{
    return [Neat(s + ds), Neat(t + dt)];
}

// p stands over the foot. The state measures r and the landing point from the foot.
function ToSetting({ down, level, up }: Slope, foot: Recipe, height: number, r: Recipe, landing: Recipe): State
{
    const p = Add(Combine(foot, level, down), Scale(height, up));
    return { p, u: level, v: down, r: Move(foot, r), landing: Move(foot, landing) };
}

function DrawFoot(random: Random): Recipe
{
    const number = () => (random.Below(5) - 2) * 0.4;
    return [number(), number()];
}

function IsInView(state: State, slanted: boolean): boolean
{
    const { p, q, r } = PointsOf(state, slanted);
    return [p, q, r].every((point) => Size(point) <= farthest) && [...state.r, ...state.landing].every((number) => Math.abs(number) <= farthestRecipe);
}

function ToPosed(state: State, seed: number, prompt: string, answers: Answer[], fact: string, breaks = false): PosedQuestion
{
    return { values: FromState(state), question: { seed, prompt, answers, right: RightAnswer(answers), fact }, breaks };
}

// p is 1.5 above the plane, r is straight below p, and the slanted drop lands 0.8 beside the foot.
export const startState = ToSetting(ToSlope(0.8, 1, true), [0, -0.4], 1.5, [0, 2], [0.8, 0]);

// For each slope, the heights where all distances are tenths, and the ways down the plane that belong to them.
const drops: Record<number, readonly [Recipe, ...Recipe[]]> = { 0.6: [[0.8, 0.6], [1.2, 0.9], [1.6, 1.2]], 0.8: [[0.9, 1.2], [1.2, 1.6], [1.5, 2]] };

function DrawStraightDown(random: Random): State
{
    const sine = Pick(random, [0.6, 0.8]);
    const [height, way] = Pick(random, drops[sine]!);
    return ToSetting(ToSlope(sine, Pick(random, [-1, 1]), random.Below(2) === 0), DrawFoot(random), height, [0, way], [Pick(random, [-0.8, 0.8]), 0]);
}

export function PosePrediction(seed: number): PosedQuestion
{
    const state = DrawNumbers(seed, DrawStraightDown, (drawn) => IsInView(drawn, false), startState);
    const { p, q, r } = PointsOf(state, false);
    const [near, far] = [Distance(p, q), Distance(p, r)].map(FormatNumber);
    const answers = Shuffle([
        { text: "q.", misconception: "" },
        { text: "r.", misconception: "You took “straight below” for “closest”. The plane slants, so a shorter way leads to the side." },
        { text: "Both are equally close.", misconception: "The two drops are equally long only if the plane is level." }
    ], seed);
    answers.push({ text: "Nobody can tell without the angle of the plane.", misconception: "You asked for more than you need. The right angle at q decides it." });
    return ToPosed(state, seed, `The plane slants. A drop from p straight down reaches the plane at r, ${far} from p. The perpendicular drop reaches it at q. Which point is closer to p?`,
        answers, `q is ${near} from p, and r is ${far}. The error p − q is perpendicular to the plane, so q is closer to p than every other point of the plane is.`);
}

// "u" and "v" name the arrow that is not perpendicular to the error.
type Miss = "none" | "u" | "v";

const fixedArrows = { u: { x: 1, y: 0, z: 1 }, v: { x: 0, y: 1, z: 1 } };

export const fixedClosest: Record<Miss, State> = {
    none: { ...fixedArrows, p: { x: 2, y: 1, z: 0 }, landing: [1, 0], r: [0, 0] },
    u: { ...fixedArrows, p: { x: 1, y: 0, z: 0 }, landing: [0, 0], r: [2 / 3, -1 / 3] },
    v: { ...fixedArrows, p: { x: 0, y: 1, z: 0 }, landing: [0, 0], r: [-1 / 3, 2 / 3] }
};

function DrawWhole(random: Random): Vector3
{
    const number = () => random.Below(3) - 1;
    return { x: number(), y: number(), z: number() };
}

function DrawClosest(random: Random, miss: Miss): State
{
    const [u, v] = [DrawWhole(random), DrawWhole(random)];
    const landing: Recipe = [random.Below(3) - 1, random.Below(3) - 1];
    // Perpendicular to both arrows, or to the other one.
    const error = miss === "none" ? Scale(Pick(random, [-1, 1]), Cross(u, v)) : Cross(miss === "u" ? v : u, DrawWhole(random));
    const state = { u, v, p: Add(Combine(landing, u, v), error), landing, r: landing };
    // After the answer, r is the closest point, or another point beside it.
    return { ...state, r: miss === "none" ? Move(landing, Pick(random, [[1, 0], [-1, 0], [0, 1], [0, -1]])) : Foot(state) };
}

function MissOf({ u, v, p, landing }: State): Miss | "both"
{
    const error = Between(Combine(landing, u, v), p);
    if (Dot(error, u) === 0)
        return Dot(error, v) === 0 ? "none" : "v";
    return Dot(error, v) === 0 ? "u" : "both";
}

function IsClosestCase(state: State, miss: Miss): boolean
{
    const { u, v, p } = state;
    return Size(Cross(u, v)) > 0 && Dot(Cross(u, v), p) !== 0 && MissOf(state) === miss && IsInView(state, true);
}

function AskClosest(seed: number, random: Random): PosedQuestion
{
    const miss = Pick<Miss>(random, ["none", "u", "v"]);
    const state = DrawNumbers(seed, (each) => DrawClosest(each, miss), (drawn) => IsClosestCase(drawn, miss), fixedClosest[miss]);
    const { u, v, p } = state;
    const q = PointOf(state, state.landing);
    const error = Between(q, p);
    const answers = [
        { text: "Yes.", misconception: miss === "none" ? "" : "You did not test both arrows." },
        { text: "No. p − q is not perpendicular to u.", misconception: miss === "u" ? "" : "The dot product of p − q and u is 0." },
        { text: "No. p − q is not perpendicular to v.", misconception: miss === "v" ? "" : "The dot product of p − q and v is 0." }
    ];
    const fact = miss === "none" ? "Both are 0, so the error is perpendicular to the plane, and q is the closest point." : "The scene shows the closest point as r.";
    return ToPosed(state, seed, `The plane holds every sum of multiples of u ${InWords(u)} and v ${InWords(v)}. p is ${InWords(p)}. q is ${InWords(q)}, a point of the plane. Is q the point of the plane that is closest to p?`,
        answers, `p − q is ${InWords(error)}. With u: ${DotInWords(error, u)}. With v: ${DotInWords(error, v)}. ${fact}`, miss !== "none");
}

type Legs = readonly [number, readonly [number, ...number[]]];

// A height, and ways along the plane from short to long. Both distances of each pair have two decimals at most.
const longLegs: readonly [Legs, ...Legs[]] = [[0.6, [0.25, 0.45, 0.8]], [0.75, [0.4, 1]], [0.8, [0.6, 1.5]], [1.05, [1, 1.4]], [1.2, [0.35, 0.5, 0.9, 1.6]], [1.5, [0.8, 2]]];
const legs: readonly [Legs, ...Legs[]] = [...longLegs, [0.9, [1.2]], [1.6, [1.2]]];

function DrawWay(random: Random, ways: readonly [number, ...number[]]): number
{
    return Pick(random, [-1, 1]) * Pick(random, ways);
}

// Along the level arrow, or along the arrow down the plane.
function DrawAlong(random: Random): (way: number) => Recipe
{
    const level = random.Below(2) === 0;
    return (way) => (level ? [way, 0] : [0, way]);
}

// In a report that does not fit, q is not the foot. Most of the time r is farther out than q, so that p to r is the longest distance, as in a report that fits.
function DrawReport(random: Random, fits: boolean): State
{
    const [height, ways] = Pick(random, longLegs);
    const along = DrawAlong(random);
    const place = 1 + random.Below(ways.length - 1);
    const [near, far] = [ways[random.Below(place)]!, ways[place]!];
    const side = Pick(random, [-1, 1]);
    const [landing, r] = random.Below(4) !== 0 ? [near, far] : Pick(random, [[far, near], [far, 0], [far, -near]]);
    return ToSetting(DrawSlope(random), DrawFoot(random), height, along(side * (fits ? Pick(random, ways) : r!)), along(fits ? 0 : side * landing!));
}

const flatSlope = ToSlope(0.6, 1, true);

export const fixedReports: Record<"fits" | "fails", State> = {
    fits: ToSetting(flatSlope, [0, 0], 1.2, [0.9, 0], [0, 0]),
    fails: ToSetting(flatSlope, [0, 0], 1.2, [-0.5, 0], [0.9, 0])
};

function AskReport(seed: number, random: Random): PosedQuestion
{
    const fits = random.Below(2) === 0;
    const accept = (drawn: State) => IsInView(drawn, !fits) && Distance(PointOf(drawn, drawn.r), PointOf(drawn, drawn.landing)) > 0;
    const state = DrawNumbers(seed, (each) => DrawReport(each, fits), accept, fits ? fixedReports.fits : fixedReports.fails);
    const { p, q, r } = PointsOf(state, !fits);
    const [pq, qr, pr] = [Distance(p, q), Distance(q, r), Distance(p, r)].map(FormatNumber);
    const answers = [
        { text: "No.", misconception: fits ? "You did not compare the squares." : "" },
        { text: "It can be. The numbers fit, but they do not prove it.", misconception: fits ? "" : "You did not compare the squares." },
        { text: "Yes. The numbers prove it.", misconception: fits ? "One point r tests one direction of the plane only." : "You did not compare the squares." }
    ];
    const sum = Distance(p, q) ** 2 + Distance(q, r) ** 2;
    const squares = `${pq}² + ${qr}² is ${FormatDigits(sum, 4)}, and ${pr}² is ${FormatDigits(Distance(p, r) ** 2, 4)}.`;
    const fact = fits ? "So p − q is perpendicular to the way from q to r. A plane has a second direction, and nobody tested it. The scene shows one case that fits."
        : "For a perpendicular error, the two are equal. They differ, so p − q is not perpendicular to the plane. The scene shows a slanted drop with these three distances.";
    return ToPosed(state, seed, `q and r are points of a plane. Someone measures three distances. p to q: ${pq}. q to r: ${qr}. p to r: ${pr}. Is p − q perpendicular to the plane?`, answers, `${squares} ${fact}`, !fits);
}

type Count = "none" | "one" | "circle";

const onlyQ = "Only q has the shortest distance. Every other point is farther away.";

const countMisconceptions: Record<Count, readonly [string, string, string]> = {
    none: ["", "The closest point is q, and q is farther away than this.", "The closest point is q, and q is farther away than this."],
    one: ["You missed q itself.", "", onlyQ],
    circle: ["You took the distance of q for the distance of every point.", "You found one such point. Turn it around q: its distance from p stays the same.", ""]
};

function CountFact(wanted: Count, near: number, way: number, asked: number): string
{
    if (wanted === "none")
        return `q is the closest point, and it is ${FormatNumber(near)} from p. No point of the plane is closer.`;
    if (wanted === "one")
        return `This is the distance of q. ${onlyQ}`;
    return `Every point of the plane that is ${FormatNumber(way)} from q is ${FormatNumber(asked)} from p: ${FormatNumber(near)}² + ${FormatNumber(way)}² = ${FormatNumber(asked)}². The scene shows one of them as r.`;
}

function DrawHeight(random: Random, wanted: Count): State
{
    const [height, ways] = Pick(random, legs);
    const way = wanted === "one" ? 0 : DrawWay(random, ways);
    return ToSetting(DrawSlope(random), DrawFoot(random), height, DrawAlong(random)(way), [0.8, 0]);
}

function AskCount(seed: number, random: Random): PosedQuestion
{
    const wanted = Pick<Count>(random, ["none", "one", "circle"]);
    const shorter = Pick(random, [0.1, 0.2, 0.3, 0.5]);
    const fallback = ToSetting(flatSlope, [0, 0], 1.2, wanted === "one" ? [0, 0] : [0.9, 0], [0.8, 0]);
    const state = DrawNumbers(seed, (each) => DrawHeight(each, wanted), (drawn) => IsInView(drawn, false), fallback);
    const { p, q, r } = PointsOf(state, false);
    const near = Distance(p, q);
    const asked = wanted === "none" ? near - shorter : Distance(p, r);
    const answers = ["None.", "Exactly one.", "A whole circle of points."].map((text, i) => ({ text, misconception: countMisconceptions[wanted][i]! }));
    return ToPosed(state, seed, `The perpendicular drop from p lands at q, ${FormatNumber(near)} from p. How many points of the plane are ${FormatNumber(asked)} from p?`, answers, CountFact(wanted, near, Distance(q, r), asked));
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskClosest, AskReport, AskCount])(seed, random);
}
