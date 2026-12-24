import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { FromPoint, InWords } from "../shapes/Place";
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
// These have a length in whole tenths when z counts as negative.
const negativeLongArrows = NegativeArrows(5, 9, 8, 4);
const negativeShortArrows = NegativeArrows(1, 6, 6, 1);
const smallestGap = 0.05;
// How far u · v stays inside its limit when z counts as negative.
const smallestSpare = 0.01;

function NegativeArrows(firstX: number, lastX: number, lastY: number, shortest: number): Tenths[]
{
    const arrows: Tenths[] = [];
    for (let x = firstX; x <= lastX; ++x)
        for (let y = 1; y <= lastY; ++y)
            for (let z = 1; z <= 6; ++z)
                if (x * x + y * y - z * z >= shortest * shortest && Number.isInteger(Math.sqrt(x * x + y * y - z * z)))
                    arrows.push([x, y, z]);
    return arrows;
}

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

// Three sides that fit together or clearly do not. The longest side is the third one or the first one.
function DrawThirdSide(random: Random, a: number, b: number, fits: boolean): number
{
    const [sum, difference] = [Math.round((a + b) * 10), Math.round((a - b) * 10)];
    if (fits)
        return (difference + 1 + random.Below(sum - difference - 1)) / 10;
    const tooLong = sum + 1 + random.Below(3);
    return (difference >= 2 && random.Below(2) === 0 ? 1 + random.Below(difference - 1) : tooLong) / 10;
}

function AskSides(seed: number, random: Random): PosedQuestion
{
    const pair = DrawNumbers(seed, Draw, IsClear, fallback);
    const { a, b } = Lengths(pair);
    const fits = random.Below(2) === 0;
    const sides = [a, b, DrawThirdSide(random, a, b, fits)];
    const [shortest, middle, longest] = [...sides].sort((first, second) => first - second) as [number, number, number];
    const [first, second, third] = sides.map((side) => FormatNumber(side));
    const wrongSides = "You did not compare the longest side with the other two together.";
    return ToPosed(pair, seed, `Every axis counts as positive. The theorem ${theorem} has a corollary: no side of a triangle is longer than the other two together. A program reports a triangle with the sides ${first}, ${second} and ${third}. What follows?`, [
        { text: "The report is wrong. If it were right, the theorem would be false.", misconception: fits ? wrongSides : "" },
        { text: "The report can be right. It proves nothing about other triangles.", misconception: fits ? "" : wrongSides },
        { text: "The report can be right. It proves the corollary.", misconception: fits ? "You treated an example as a proof." : wrongSides },
        { text: "The report is right. The theorem is false.", misconception: fits ? wrongSides : "You trusted a report more than a proof." }
    ], `The longest side is ${FormatNumber(longest)}, and the other two together are ${FormatNumber(shortest + middle)}. ` +
        (fits ? "The corollary allows this." : "The theorem gives the corollary, so a triangle that breaks the corollary would end the theorem too. This is the contrapositive.") +
        ` The scene shows another triangle with the sides ${first} and ${second}.`);
}

// The rule breaks at the side u + v, or at no side.
function MeasureNegative({ u, v }: Pair)
{
    const numbers = Measure(u, v, false);
    const [a, b, sum] = [numbers.uu, numbers.vv, numbers.sum].map(LengthOf) as [number, number, number | undefined];
    const clear = sum !== undefined && Math.abs(sum - a - b) >= smallestGap;
    return { a, b, sum: sum!, breaks: clear && sum > a + b, obeys: clear && Math.abs(numbers.uv) <= a * b - smallestSpare };
}

function NegativePairs(breaks: boolean, side: number, up: number): Pair[]
{
    const pairs = negativeLongArrows.flatMap((u) => negativeShortArrows.map((v): Pair => ({ u: ToArrow(u, 1, 1), v: ToArrow(v, side, up) })));
    return pairs.filter((pair) => MeasureNegative(pair)[breaks ? "breaks" : "obeys"]);
}

function AskNegative(seed: number, random: Random): PosedQuestion
{
    const breaks = random.Below(2) === 0;
    // Both answers are equally common for each pair of signs, so no sign tells the answer.
    const pairs = NegativePairs(breaks, Pick(random, [1, -1]), Pick(random, [1, -1]));
    const pair = pairs[random.Below(pairs.length)]!;
    const { a, b, sum } = MeasureNegative(pair);
    const prompt = "Suppose that the z part counts as negative. To get u · v, add the x product and the y product, then subtract the z product. The length of u is the square root of u · u. " +
        `u is ${InWords(pair.u)} and v is ${InWords(pair.v)}. Is u + v longer than u and v together?`;
    const posed = ToPosed(pair, seed, prompt, [
        { text: "No. The triangle rule forbids it.", misconception: "You kept the promise of the corollary without its theorem. The rule holds for some triangles only." },
        { text: "No. These two arrows still obey the rule.", misconception: breaks ? "You did not count these two arrows." : "" },
        { text: "Yes. These two arrows break the rule.", misconception: breaks ? "" : "You read “not promised” as “false”." }
    ], `u has length ${FormatNumber(a)} and v has length ${FormatNumber(b)}, together ${FormatNumber(a + b)}. u + v has length ${FormatNumber(sum)}. The picture still shows ordinary lengths.`);
    return { ...posed, breaks: true };
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskReport, AskSides, AskNegative])(seed, random);
}
