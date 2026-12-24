import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { FromPoint } from "../shapes/Place";
import { LengthOf, Measure } from "./Product";

interface Pair
{
    u: Vector3;
    v: Vector3;
}

// In tenths. The length of each arrow is a whole number of tenths.
type Tenths = readonly [number, number, number];
const longArrows: readonly [Tenths, ...Tenths[]] = [[7, 4, 4], [8, 1, 4], [9, 2, 6], [7, 6, 6], [8, 4, 1]];
const shortArrows: readonly [Tenths, ...Tenths[]] = [[4, 2, 4], [2, 4, 4], [6, 2, 3], [6, 3, 2], [3, 6, 2], [2, 6, 3]];
// These also have a length in whole tenths when z counts as negative.
const steepArrows: readonly [Tenths, ...Tenths[]] = [[7, 4, 4], [8, 1, 4], [9, 2, 6], [7, 6, 6]];
const steepShortArrows: readonly [Tenths, ...Tenths[]] = [[4, 2, 4], [2, 4, 4], [2, 1, 2], [1, 2, 2]];
const smallestGap = 0.05;

// x points to the learner's right and y away from it, so that no arrow points at the start view.
function ToArrow([x, y, z]: Tenths, side: number, up: number): Vector3
{
    return { x: x / 10, y: (-side * y) / 10, z: (up * z) / 10 };
}

const fallback: Pair = { u: ToArrow([7, 4, 4], 1, 1), v: ToArrow([4, 2, 4], 1, -1) };
export const startValues: readonly number[] = ToValues(fallback);

function ToValues({ u, v }: Pair): number[]
{
    return [...FromPoint(u), ...FromPoint(v)];
}

function Lengths({ u, v }: Pair)
{
    const { uv, uu, vv, sum } = Measure(u, v, true);
    return { a: LengthOf(uu)!, b: LengthOf(vv)!, sum: LengthOf(sum)!, uv };
}

function Draw(random: Random): Pair
{
    return { u: ToArrow(Pick(random, longArrows), 1, 1), v: ToArrow(Pick(random, shortArrows), Pick(random, [1, -1]), Pick(random, [1, -1])) };
}

// The scene then rejects both answers that name one length only.
function IsClear(pair: Pair): boolean
{
    const { a, b, sum } = Lengths(pair);
    return [a + b, Math.hypot(a, b), a - b].every((length) => Math.abs(sum - length) >= smallestGap);
}

function ToPosed(pair: Pair, seed: number, prompt: string, answers: Answer[], fact: string): PosedQuestion
{
    return { values: ToValues(pair), question: { seed, prompt, answers, right: RightAnswer(answers), fact } };
}

export function PosePrediction(seed: number): PosedQuestion
{
    const pair = DrawNumbers(seed, Draw, IsClear, fallback);
    const { a, b, sum } = Lengths(pair);
    const [first, second, longest, shortest] = [a, b, a + b, a - b].map((length) => FormatNumber(length));
    const prompt = `u has length ${first} and v has length ${second}. v can turn to any direction. How long is u + v?`;
    const fact = `v adds the most when it points the same way as u: ${first} + ${second} = ${longest}. ` +
        `It takes away the most when it points the opposite way: ${first} − ${second} = ${shortest}. In the scene, u + v has length ${FormatNumber(sum)}.`;
    return ToPosed(pair, seed, prompt, [
        { text: `Always ${longest}.`, misconception: "You added the lengths. This is right only when both arrows point the same way." },
        { text: `Always ${FormatNumber(Math.hypot(a, b))}.`, misconception: "You used Pythagoras. It needs a right angle between u and v." },
        { text: `Each length from 0 to ${longest}, as v turns.`, misconception: "You let v cancel u. v is too short for that." },
        { text: `Each length from ${shortest} to ${longest}, as v turns.`, misconception: "" }
    ], fact);
}

const theorem = "(u · v)² ≤ (u · u)(v · v)";

function AskReport(seed: number, random: Random): PosedQuestion
{
    const pair = DrawNumbers(seed, Draw, IsClear, fallback);
    const { a, b, uv } = Lengths(pair);
    const fits = random.Below(2) === 0;
    const limit = a * b * 10;
    const size = fits ? Math.floor(limit) - 1 - random.Below(2) : Math.ceil(limit) + 1 + random.Below(2);
    const reported = (Pick(random, [1, -1]) * size) / 10;
    const prompt = `Every axis counts as positive. A program reports that u has length ${FormatNumber(a)}, v has length ${FormatNumber(b)} and u · v is ${FormatNumber(reported)}. Do two arrows with these numbers exist?`;
    const fact = `(u · v)² is ${FormatDigits(reported ** 2, 4)} and (u · u)(v · v) is ${FormatDigits((a * b) ** 2, 4)}. ` +
        (fits ? "This is within the limit, and u · v reaches each value within the limit while v turns." : "The theorem forbids this, so the program has an error.") +
        ` For the arrows of the scene, u · v is ${FormatNumber(uv)}.`;
    return ToPosed(pair, seed, prompt, [
        { text: "Yes.", misconception: fits ? "" : "You did not compare u · v with the two lengths." },
        { text: "No.", misconception: fits ? "You rejected a u · v that the two lengths allow." : "" },
        { text: "Nobody can tell without x, y and z.", misconception: "You asked for more than you need. The two lengths limit u · v." }
    ], fact);
}

function InScene(pair: Pair): string
{
    const { a, b, sum } = Lengths(pair);
    return `In the scene, u + v has length ${FormatNumber(sum)}, and u and v together have length ${FormatNumber(a + b)}.`;
}

function AskProofError(pair: Pair, seed: number): PosedQuestion
{
    return ToPosed(pair, seed, `Suppose that somebody finds an error in the proof of the theorem ${theorem}. What do you then know about its corollary, the triangle rule?`, [
        { text: "It is false.", misconception: "You read “not proved” as “false”. A true statement can have a bad proof." },
        { text: "It is still proved.", misconception: "You cut the corollary off from the theorem. Its proof uses the theorem." },
        { text: "It is open, until somebody proves it or the theorem again.", misconception: "" }
    ], `The proof of the corollary is only as good as the proof of the theorem. ${InScene(pair)} This is one example and no proof.`);
}

function AskBrokenRule(pair: Pair, seed: number): PosedQuestion
{
    return ToPosed(pair, seed, `Every axis counts as positive. Suppose that somebody finds a triangle with one side longer than the other two together. What does this tell you about the theorem ${theorem}?`, [
        { text: "The theorem is false.", misconception: "" },
        { text: "Nothing. The triangle rule is another statement.", misconception: "You cut the corollary off from the theorem. If the theorem is true, the rule is true." },
        { text: "The theorem is less certain, but one triangle does not end it.", misconception: "You gave an “every” claim an exception. One counterexample ends it." }
    ], `The theorem gives the rule, so a false rule means a false theorem. This is the contrapositive. In fact, the proof shows that no such triangle exists. ${InScene(pair)}`);
}

function AskLink(seed: number, random: Random): PosedQuestion
{
    return Pick(random, [AskProofError, AskBrokenRule])(DrawNumbers(seed, Draw, IsClear, fallback), seed);
}

const supposeNegative = "Suppose that the z part counts as negative: to get u · v, you subtract the product of the two z numbers. ";
const besideScene = "The numbers beside the scene still count z as positive.";

function DrawSteep(random: Random): Pair
{
    return { u: ToArrow(Pick(random, steepArrows), 1, 1), v: ToArrow(Pick(random, steepShortArrows), 1, -1) };
}

function AskSteep(seed: number): PosedQuestion
{
    const pair = DrawNumbers(seed, DrawSteep, () => true, fallback);
    const { uu, vv, sum } = Measure(pair.u, pair.v, false);
    const [first, second, both] = [uu, vv, sum].map((square) => FormatNumber(LengthOf(square)!));
    return ToPosed(pair, seed, supposeNegative + "The theorem then promises nothing. What about its corollary, the triangle rule?", [
        { text: "It holds for every triangle.", misconception: "You kept the promise of the corollary without its theorem." },
        { text: "It fails for some triangles.", misconception: "" },
        { text: "It fails for every triangle.", misconception: "You read “not promised” as “false”. A triangle with each z at 0 still obeys it." }
    ], `With a negative z part, u has length ${first}, v has length ${second} and u + v has length ${both}. This triangle breaks the rule. ${besideScene}`);
}

function DrawFlat(random: Random): Pair
{
    return { u: ToArrow(Pick(random, [[8, 6, 0], [6, 8, 0]]), 1, 1), v: ToArrow(Pick(random, [[4, 3, 0], [3, 4, 0]]), Pick(random, [1, -1]), 1) };
}

function AskFlat(seed: number): PosedQuestion
{
    const pair = DrawNumbers(seed, DrawFlat, IsClear, { u: ToArrow([8, 6, 0], 1, 1), v: ToArrow([4, 3, 0], -1, 1) });
    return ToPosed(pair, seed, supposeNegative + "Two arrows u and v both have z = 0. What about the triangle rule for these two?", [
        { text: "It fails.", misconception: "You read “not promised” as “false”." },
        { text: "It holds.", misconception: "" },
        { text: "Nobody can tell without x and y.", misconception: "You asked for more than you need. The z part adds 0, with each sign." }
    ], `The z part is 0 × 0 = 0, so its sign changes nothing. u · v is the ordinary dot product, and the ordinary rule holds. ${InScene(pair)}`);
}

function AskNegative(seed: number, random: Random): PosedQuestion
{
    return Pick(random, [AskSteep, AskFlat])(seed);
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskReport, AskLink, AskNegative])(seed, random);
}
