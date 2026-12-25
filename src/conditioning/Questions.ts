import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer, Shuffle } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { Scale, Size, Unit } from "../shapes/Arrows";
import { type Columns, ToTriple } from "../shapes/Matrix";
import { DrawAxisArrows } from "../shapes/Perpendicular";
import { InWords } from "../shapes/Place";
import { FactorsOf, type Stretching } from "../shapes/Stretching";
import { FromState, type State } from "./Errors";
import { DrawSigned, DrawStretching, fixedStretchings, InOrder, IsReadable, trapNames, type Weakest, WeakestOf, WithoutMirror } from "./Stretching";

export const largestError = 0.15;

function ToPosed(state: State, seed: number, prompt: string, answers: Answer[], fact: string): PosedQuestion
{
    return { values: FromState(state), question: { seed, prompt, answers, right: RightAnswer(answers), fact } };
}

interface Limits
{
    largest: number;
    smallest: number;
}

interface Factors extends Limits
{
    middle: number;
}

function Condition({ largest, smallest }: Limits): number
{
    return largest / smallest;
}

function Stretched(images: Columns, { largest, smallest, middle }: Factors): Columns
{
    return [Scale(largest, images[0]), Scale(smallest, images[1]), Scale(middle, images[2])];
}

const startFactors: Factors = { largest: 1.5, smallest: 0.25, middle: 0.75 };
const factorSets: readonly [Factors, ...Factors[]] = [
    startFactors, { largest: 1.5, smallest: 0.5, middle: 1 }, { largest: 1.5, smallest: 0.3, middle: 0.75 }, { largest: 1.2, smallest: 0.3, middle: 0.6 },
    { largest: 1.2, smallest: 0.2, middle: 0.6 }, { largest: 1.2, smallest: 0.4, middle: 0.8 }, { largest: 1, smallest: 0.25, middle: 0.5 }, { largest: 1, smallest: 0.2, middle: 0.5 }
];

// The error starts along the third image. The steps of the controls reach the worst direction, a diagonal.
function WithMiddleError(arrows: Columns, images: Columns): State
{
    return { error: Scale(largestError, Unit(images[2])), step: 0, arrows, images };
}

export const startState = WithMiddleError([{ x: 1, y: 0, z: 1 }, { x: 1, y: 0, z: -1 }, { x: 0, y: 1, z: 0 }],
    Stretched([{ x: 0, y: 1, z: 1 }, { x: 0, y: -1, z: 1 }, { x: 1, y: 0, z: 0 }], startFactors));

function DrawState(random: Random): State
{
    const [first, second, axis] = DrawSigned(random);
    const arrows: Columns = random.Below(2) === 0 ? [first, second, axis] : [second, first, axis];
    return WithMiddleError(arrows, Stretched(WithoutMirror(arrows, DrawSigned(random)), Pick(random, factorSets)));
}

export function PosePrediction(seed: number): PosedQuestion
{
    const state = DrawNumbers(seed, DrawState, IsReadable, startState);
    const percent = seed === 0 ? 1 : Pick(new Random(Opposite(seed)), [1, 2, 5]);
    const [largest, smallest] = FactorsOf(state);
    const [high, low, condition, limit] = [largest, smallest, largest / smallest, percent * largest / smallest].map(FormatNumber);
    const answers = Shuffle([
        { text: `${percent} %, as large as the error of b.`, misconception: "You let the error pass unchanged. The way back divides it by a stretch factor of A." },
        { text: `At most ${limit} %.`, misconception: "" },
        { text: `Exactly ${limit} %.`, misconception: "You took a limit for the result. Only the worst direction of the error reaches it." }
    ], seed);
    answers.push({ text: "Nobody can give a limit without the direction of the error.", misconception: "You asked for more than you need. The limit holds for every direction." });
    return ToPosed(state, seed,
        `The largest stretch factor of the matrix A is ${high}, and the smallest is ${low}. A stretches p by the largest one: |b| = ${high} · |p|. You measure b with an error of ${percent} % of its length. Then you solve A p = b for p. How large is the error of the solution, as a part of |p|?`,
        answers, `The way back stretches an error by 1 / ${low} at most. The relative error then grows by ${high} / ${low} = ${condition} at most, to ${limit} %.`);
}

type Texts = readonly [string, string, ...string[]];

// The right answer is the one at this place.
function ToAnswers(texts: Texts, misconceptions: readonly string[], right: number): Answer[]
{
    return texts.map((text, i) => ({ text, misconception: i === right ? "" : misconceptions[i]! }));
}

// The error that grows most, as a part of the length of b.
function WorstCase(random: Random, factors: Factors, part: number): State
{
    const arrows = DrawAxisArrows(random);
    // One or two places further, so that p and b have different lines.
    const place = 1 + random.Below(2);
    const turned = ToTriple([0, 1, 2].map((i) => Scale(Pick(random, [-1, 1]), arrows[(i + place) % 3]!)));
    const images = Stretched(WithoutMirror(arrows, turned), factors);
    return { error: Scale(part * factors.largest, Unit(images[1])), step: 0, arrows, images };
}

const sizes = [0.2, 0.25, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2] as const;

// The condition number is a whole number, for a decision on paper.
function IsWhole(limits: Limits): boolean
{
    const condition = Condition(limits);
    return condition >= 2 && condition <= 8 && Math.abs(condition - Math.round(condition)) < 1e-9;
}

type Some<T> = [T, ...T[]];

// With a shorter b, the names in the scene hide each other.
const allLimits = sizes.flatMap((largest) => sizes.map((smallest) => ({ largest, smallest }))).filter((limits) => limits.largest >= 0.8 && IsWhole(limits)) as Some<Limits>;

function DrawMiddle(random: Random, { largest, smallest }: Limits): Factors
{
    return { largest, smallest, middle: Pick(random, sizes.filter((size) => size >= smallest && size <= largest) as Some<number>) };
}

function InAnyOrder(random: Random, { largest, smallest, middle }: Factors): string
{
    const [first, second, third] = Pick(random, [[largest, smallest, middle], [largest, middle, smallest], [smallest, largest, middle], [smallest, middle, largest], [middle, largest, smallest], [middle, smallest, largest]]).map(FormatNumber);
    return `${first}, ${second} and ${third}`;
}

function AskPossible(seed: number, random: Random): PosedQuestion
{
    // The growth comes first, so that its size does not give the answer.
    const growth = Pick(random, [3, 4, 5, 6]);
    const isPossible = random.Below(2) === 0;
    const near = allLimits.filter((limits) => (Condition(limits) > growth - 1e-9) === isPossible && Math.abs(Condition(limits) - growth) < 2.1) as Some<Limits>;
    const factors = DrawMiddle(random, Pick(random, near));
    const condition = Math.round(Condition(factors));
    const percent = Pick(random, [5, 10]);
    const asked = percent * growth;
    const [high, low, limit] = [factors.largest, factors.smallest, percent * condition].map(FormatNumber);
    const answers = ToAnswers(["Yes, for some p and some error.", "Yes, for every p and every error.", "No, for no p and no error.", "Nobody can tell without p and the error."], [
        "You did not compare the error with the limit.",
        isPossible ? "You let every error grow equally. The growth depends on p and on the direction of the error." : "You did not compare the error with the limit.",
        "You found a lower limit than the condition number gives.",
        "You asked for more than you need. The condition number holds for every p and every error."
    ], isPossible ? 0 : 2);
    return ToPosed(WorstCase(random, factors, percent / 100), seed,
        `The stretch factors of the matrix A are ${InAnyOrder(random, factors)}. The error of b is ${percent} % of its length. You solve A p = b. Can the error of the solution be ${asked} % of |p|?`,
        answers, `The condition number is ${high} / ${low} = ${condition}. So the error of the solution is ${limit} % at most. The scene shows a case that reaches this limit.`);
}

type Winner = 0 | 1 | 2;
type LimitsPair = readonly [Limits, Limits];

// The matrix with the smaller condition number. 2 when they are equal.
function WinnerOf([a, b]: LimitsPair): Winner
{
    const difference = a.largest * b.smallest - b.largest * a.smallest;
    return Math.abs(difference) < 1e-9 ? 2 : difference < 0 ? 0 : 1;
}

// One factor alone must not decide: the matrix with the smaller largest factor also has the smaller smallest one.
const allPairs = allLimits.flatMap((a) => allLimits.map((b): LimitsPair => [a, b])).filter(([a, b]) => (a.largest - b.largest) * (a.smallest - b.smallest) > 0);
const pairsOf = ([0, 1, 2] as const).map((winner) => allPairs.filter((pair) => WinnerOf(pair) === winner) as Some<LimitsPair>);

function ConditionInWords(name: string, factors: Factors): string
{
    if (factors.smallest === 0)
        return `${name} flattens a direction to zero, so it has no inverse and no limit.`;
    return `The condition number of ${name} is ${FormatNumber(factors.largest)} / ${FormatNumber(factors.smallest)} = ${FormatNumber(Condition(factors))}.`;
}

function AskSmaller(seed: number, random: Random): PosedQuestion
{
    const winner = Pick<Winner>(random, [0, 1, 2]);
    const drawn = Pick(random, pairsOf[winner]!);
    const isFlat = winner !== 2 && random.Below(4) === 0;
    const [a, b] = drawn.map((limits) => DrawMiddle(random, limits)).map((each, i) => (isFlat && i !== winner ? { ...each, smallest: 0 } : each)) as [Factors, Factors];
    const divide = "You did not divide the largest factor by the smallest one for both matrices.";
    const compare = isFlat ? "This matrix has the factor 0. It has no limit at all." : divide;
    const names = ["A", "B"] as const;
    const shown = winner === 1 ? 1 : 0;
    const answers = ToAnswers(["For A.", "For B.", "Both have the same limit."], [compare, compare, isFlat ? "One of the matrices has the factor 0. It has no limit at all." : divide], winner);
    return ToPosed(WorstCase(random, [a, b][shown]!, 0.1), seed,
        `The stretch factors of the matrix A are ${InAnyOrder(random, a)}. The stretch factors of the matrix B are ${InAnyOrder(random, b)}. For which matrix is the limit on the growth of a relative error smaller?`,
        answers, `${ConditionInWords("A", a)} ${ConditionInWords("B", b)} The scene shows the matrix ${names[shown]} and its worst case, with an error of 10 %.`);
}

const arrowNames = ["u", "v", "w"] as const;

const smallError = 0.1;

function DirectionMisconceptions(images: Columns, weakest: Weakest): string[]
{
    if (weakest === 3)
        return arrowNames.map(() => "You did not compare the three factors. They are equal.");
    const shorter = (i: number) => Size(images[i]!) < Size(images[weakest]!);
    return [...arrowNames.map((_, i) => (shorter(i) ? "You compared the lengths of the images only. Divide each one by the length of its arrow." : "Another arrow has a smaller factor. The way back divides an error by the factor.")),
        "The factors differ, and the way back divides an error by the factor."];
}

function AskDirection(seed: number, random: Random): PosedQuestion
{
    const weakest = Pick<Weakest>(random, [0, 1, 2, 3]);
    const trap = Pick(random, trapNames);
    const accept = (drawn: Stretching) => WeakestOf(drawn) === weakest && drawn.images.every((image) => Size(image) <= 2.6) && IsReadable(InOrder(drawn, smallError));
    const stretching = DrawNumbers(seed, (each) => DrawStretching(each, weakest, trap), accept, fixedStretchings[weakest]);
    const { arrows, images } = stretching;
    const factors = FactorsOf(stretching);
    const [first, second, third] = arrows.map((arrow, i) => `${arrowNames[i]} ${InWords(arrow)} to ${InWords(images[i]!)}`);
    const [f, g, h] = factors.map(FormatNumber);
    const low = factors[weakest === 3 ? 0 : weakest];
    const moved = `the solution moves by ${smallError} / ${FormatNumber(low)} = ${FormatNumber(smallError / low)}`;
    return ToPosed(InOrder(stretching, smallError), seed,
        `The matrix A sends the perpendicular arrows ${first}, ${second} and ${third}. The images are perpendicular too. You solve A p = b, and the error of b has the length ${smallError}. Which direction of the error moves the solution most?`,
        ToAnswers(["Along A u.", "Along A v.", "Along A w.", "Every direction moves it equally far."], DirectionMisconceptions(images, weakest), weakest),
        `The factors |A u| / |u|, |A v| / |v| and |A w| / |w| are ${f}, ${g} and ${h}. ` + (weakest === 3 ? `They are equal, so ${moved} for every direction of the error.` : `The smallest one belongs to ${arrowNames[weakest]}. For an error along A ${arrowNames[weakest]}, ${moved}.`));
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskPossible, AskSmaller, AskDirection])(seed, random);
}
