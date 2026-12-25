import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer, Shuffle } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { basis, Cross, Dot, Scale, Size } from "../shapes/Arrows";
import { Determinant, type Matrix, Multiply, ToRows } from "../shapes/Matrix";
import { DotInWords, FromPoint, InWords, ToPoint } from "../shapes/Place";
import { type Direction, FactorOf, FromDirections, FromState, IsSymmetric, type State, type ThreeDirections } from "./Stretch";

export const largestEntry = 3;

type Arrows = readonly [Vector3, Vector3, Vector3];

// Rounds to quarters, so that a sum of thirds has no rounding error. Adding 0 turns −0 into 0.
function Quarters(matrix: Matrix): Matrix
{
    return matrix.map((entry) => Math.round(4 * entry) / 4 + 0) as unknown as Matrix;
}

function ToDirections(arrows: Arrows, factors: readonly [number, number, number]): ThreeDirections
{
    const [u, v, w] = arrows.map((arrow, i) => ({ arrow, factor: factors[i]! })) as [Direction, Direction, Direction];
    return [u, v, w];
}

function ToPosed(state: State, seed: number, prompt: string, answers: Answer[], fact: string): PosedQuestion
{
    return { values: FromState(state), question: { seed, prompt, answers, right: RightAnswer(answers), fact }, breaks: !IsSymmetric(state.matrix) };
}

function RowsInWords(matrix: Matrix): string
{
    const [first, second, third] = ToRows(matrix).map(InWords);
    return `${first}, ${second} and ${third}`;
}

// Three perpendicular arrows: an axis and two diagonals of the plane across it.
function DrawFlatArrows(random: Random): Arrows
{
    const place = random.Below(3);
    const at = (x: number, y: number, z: number) => ToPoint([0, 1, 2].map((i) => [x, y, z][(i + place) % 3]!));
    return [at(1, 1, 0), at(1, -1, 0), at(0, 0, 1)];
}

// Three perpendicular arrows: a diagonal of the box, and two arrows across it.
function DrawSolidArrows(random: Random): Arrows
{
    const signs = [1, Pick(random, [-1, 1]), Pick(random, [-1, 1])];
    const place = random.Below(3);
    const at = (x: number, y: number, z: number) => ToPoint([0, 1, 2].map((i) => signs[i]! * [x, y, z][(i + place) % 3]!));
    return [at(1, 1, 1), at(1, -1, 0), at(0.5, 0.5, -1)];
}

const factors = [2, 1.5, 1, 0.5, -0.5, -1] as const;
type FactorPair = readonly [number, number];

// For the diagonal of the box and its last neighbour. Other pairs give entries with thirds.
const solidFactors: readonly [FactorPair, ...FactorPair[]] = [[2, 0.5], [0.5, 2], [1, -0.5], [-0.5, 1], [0.5, -1], [-1, 0.5]];

function DrawDirections(random: Random): ThreeDirections
{
    const middle = Pick(random, factors);
    if (random.Below(2) === 0)
        return ToDirections(DrawFlatArrows(random), [Pick(random, factors), middle, Pick(random, factors)]);

    const [first, last] = Pick(random, solidFactors);
    return ToDirections(DrawSolidArrows(random), [first, middle, last]);
}

// Otherwise two axes of the stretched ball have the same length, and the ball does not show them.
function HaveOwnSizes(directions: ThreeDirections): boolean
{
    return new Set(directions.map(({ factor }) => Math.abs(factor))).size === 3;
}

const startDirections = ToDirections([{ x: 1, y: 1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }], [2, 1, 0.5]);
export const startState: State = { p: basis[0], matrix: Quarters(FromDirections(startDirections)) };

export function PosePrediction(seed: number): PosedQuestion
{
    const directions = DrawNumbers(seed, DrawDirections, HaveOwnSizes, startDirections);
    const matrix = Quarters(FromDirections(directions));
    const p = basis.find((arrow) => FactorOf(matrix, arrow) === undefined)!;
    const answers = Shuffle([
        { text: "None.", misconception: "You took one arrow that leaves its line for all arrows." },
        { text: "One, its axis.", misconception: "You took the matrix for a quarter turn. That turn keeps one line only, but this matrix is no turn." },
        { text: "Three.", misconception: "" }
    ], seed);
    answers.push({ text: "Nobody can tell without a test of every direction.", misconception: "You asked for more than you need. The entries of the matrix decide it." });
    const [first, second, third] = [...directions].map(({ factor }) => factor).sort((a, b) => b - a).map(FormatNumber);
    return ToPosed({ p, matrix }, seed,
        `The matrix A has the rows ${RowsInWords(matrix)}. It is symmetric. It sends ${InWords(p)} to ${InWords(Multiply(matrix, p))}, so this arrow leaves its line. How many perpendicular directions does A only stretch?`,
        answers, `A is symmetric, so it only stretches three perpendicular directions. Here the factors are ${first}, ${second} and ${third}.`);
}

interface Stretching
{
    directions: ThreeDirections;
    p: Vector3;
}

// At least two numbers of the arrow are not 0. One number alone would always give a factor.
function DrawStretching(random: Random, stays: boolean): Stretching
{
    const directions = DrawDirections(random);
    const arrows = stays ? directions.map(({ arrow }) => arrow) as unknown as Arrows : Pick(random, [DrawFlatArrows, DrawSolidArrows])(random);
    return { directions, p: Scale(Pick(random, [-1, 1]), Pick(random, arrows)) };
}

// What each number of the image, divided by the number of the arrow, says about the factor.
function Ratios(matrix: Matrix, p: Vector3): number[]
{
    const image = FromPoint(Multiply(matrix, p));
    return FromPoint(p).flatMap((each, i) => (each === 0 ? [] : [image[i]! / each]));
}

function IsStretching({ directions, p }: Stretching, stays: boolean): boolean
{
    const matrix = Quarters(FromDirections(directions));
    const ratios = Ratios(matrix, p);
    return HaveOwnSizes(directions) && ratios.length > 1 && (FactorOf(matrix, p) !== undefined) === stays && (stays || new Set(ratios).size > 1);
}

export const fixedStretching: Record<"stays" | "leaves", Stretching> = {
    stays: { directions: startDirections, p: { x: 1, y: 1, z: 0 } },
    leaves: { directions: startDirections, p: { x: 1, y: 0.5, z: -1 } }
};

function AskImage(seed: number, random: Random): PosedQuestion
{
    const stays = random.Below(2) === 0;
    const { directions, p } = DrawNumbers(seed, (each) => DrawStretching(each, stays), (drawn) => IsStretching(drawn, stays), stays ? fixedStretching.stays : fixedStretching.leaves);
    const matrix = Quarters(FromDirections(directions));
    const factor = FactorOf(matrix, p);
    const ratios = [...new Set(Ratios(matrix, p))];
    const others = directions.map((each) => each.factor).filter((each) => each !== factor) as [number, ...number[]];
    const [first, second] = factor === undefined ? [ratios[0]!, ratios[1]!] : [factor, Pick(random, others)];
    const byOne = "You compared one number only. Every number of p needs the same factor.";
    const answers = Shuffle([
        { text: `It only stretches p, by the factor ${FormatNumber(first)}.`, misconception: factor === undefined ? byOne : "" },
        { text: `It only stretches p, by the factor ${FormatNumber(second)}.`, misconception: factor === undefined ? byOne : "This factor belongs to another direction." }
    ], seed);
    answers.push({ text: "It takes p off its line.", misconception: factor === undefined ? "" : "You did not compare p with its image." });
    const rows = ToRows(matrix).map((row, i) => `Row ${i + 1}: ${DotInWords(row, p)}.`).join(" ");
    const fact = factor === undefined ? "No factor takes p to this arrow." : `This is ${FormatNumber(factor)} · p.`;
    return ToPosed({ p, matrix }, seed, `The matrix A has the rows ${RowsInWords(matrix)}. p is ${InWords(p)}. What does A do to p?`,
        answers, `${rows} So A p is ${InWords(Multiply(matrix, p))}. ${fact}`);
}

interface Pair
{
    row: number;
    column: number;
}

const mirrorPairs: readonly [Pair, Pair, Pair] = [{ row: 0, column: 1 }, { row: 0, column: 2 }, { row: 1, column: 2 }];

function EntryAt(matrix: Matrix, row: number, column: number): number
{
    return matrix[3 * row + column]!;
}

// Two entries across the diagonal differ in one pair only, often in the sign alone.
function DrawEntries(random: Random, pair: Pair | undefined): Matrix
{
    const [a, b, c] = [1, 2, 3].map(() => Pick(random, [-1, -0.5, 0.5, 1, 1.5, 2])) as [number, number, number];
    const [d, e, f] = [1, 2, 3].map(() => Pick(random, [-1, -0.5, 0, 0.5, 1])) as [number, number, number];
    const matrix = [a, d, e, d, b, f, e, f, c];
    if (pair !== undefined)
    {
        const place = 3 * pair.column + pair.row;
        const entry = matrix[place]!;
        matrix[place] = entry !== 0 && random.Below(2) === 0 ? -entry : Pick(random, [-1, -0.5, 0, 0.5, 1]);
    }
    return matrix as unknown as Matrix;
}

function IsEntriesCase(matrix: Matrix, isSymmetric: boolean): boolean
{
    const [a, , , , b, , , , c] = matrix;
    return IsSymmetric(matrix) === isSymmetric && Math.abs(Determinant(matrix)) >= 0.25 && !(a === b && b === c);
}

export const fixedEntries: Record<"symmetric" | "other", Matrix> = { symmetric: [1, 0.5, 0, 0.5, 1.5, -0.5, 0, -0.5, 2], other: [1, 0.5, 0, 0.5, 1.5, -0.5, 0, 0.5, 2] };

function DifferenceInWords(matrix: Matrix): string
{
    const { row, column } = mirrorPairs.find((pair) => EntryAt(matrix, pair.row, pair.column) !== EntryAt(matrix, pair.column, pair.row))!;
    const [upper, lower] = [EntryAt(matrix, row, column), EntryAt(matrix, column, row)].map(FormatNumber);
    return `The entry in row ${row + 1}, column ${column + 1} is ${upper}, and the entry in row ${column + 1}, column ${row + 1} is ${lower}.`;
}

function AskEntries(seed: number, random: Random): PosedQuestion
{
    const holds = random.Below(2) === 0;
    const drawnPair = Pick(random, mirrorPairs);
    const matrix = DrawNumbers(seed, (each) => DrawEntries(each, holds ? undefined : drawnPair), (drawn) => IsEntriesCase(drawn, holds), holds ? fixedEntries.symmetric : fixedEntries.other);
    const answers = [
        { text: "Yes.", misconception: holds ? "" : "You did not compare all three pairs of mirror entries." },
        { text: "No. An entry differs from its mirror entry.", misconception: holds ? "All three pairs of mirror entries are equal." : "" },
        { text: "No. The entries on the diagonal differ.", misconception: "An entry on the diagonal is its own mirror entry, so any number is right there." }
    ];
    const fact = holds ? "Each entry equals its mirror entry across the diagonal. So A is symmetric, and the claim gives three such directions."
        : `${DifferenceInWords(matrix)} So A is not symmetric. Only a symmetric matrix has three such directions.`;
    return ToPosed({ p: basis[0], matrix }, seed, `The matrix A has the rows ${RowsInWords(matrix)}. Does A have three perpendicular directions that it only stretches?`, answers, fact);
}

// Why the directions fit a symmetric matrix, or why they do not.
type Kind = "perpendicular" | "sameFactor" | "neither";

function DrawWhole(random: Random): Vector3
{
    const number = () => random.Below(3) - 1;
    return { x: number(), y: number(), z: number() };
}

function DrawKind(random: Random, kind: Kind): ThreeDirections
{
    const [first, second, third] = [Pick(random, factors), Pick(random, factors), Pick(random, factors)];
    const [u, v] = [DrawWhole(random), DrawWhole(random)];
    const across = Cross(u, v);
    // Whole numbers and halves, 1 at most. Two arrows on one line give no third one, and the draw is not accepted.
    const w = Scale(1 / Math.max(1, ...FromPoint(across).map(Math.abs)), across);
    return ToDirections([u, v, w], [first, kind === "sameFactor" ? first : second, third]);
}

function KindOf([u, v]: ThreeDirections): Kind
{
    if (Dot(u.arrow, v.arrow) === 0)
        return "perpendicular";
    return u.factor === v.factor ? "sameFactor" : "neither";
}

// The third arrow is always perpendicular to the first two, so it never decides the answer.
function IsKind(directions: ThreeDirections, kind: Kind): boolean
{
    const [u, , w] = directions;
    const isUseful = Size(w.arrow) > 0 && w.factor !== u.factor;
    return isUseful && KindOf(directions) === kind && FromDirections(directions).every((entry) => Math.abs(entry) <= largestEntry);
}

export const fixedKinds: Record<Kind, ThreeDirections> = {
    perpendicular: startDirections,
    sameFactor: ToDirections([{ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }], [2, 2, 0.5]),
    neither: ToDirections([{ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }], [2, 1, 0.5])
};

function KindFact(directions: ThreeDirections, kind: Kind, givesThird: boolean): string
{
    const [u, v] = directions;
    const product = `u · v is ${FormatNumber(Dot(u.arrow, v.arrow))}`;
    if (kind === "neither")
        return `${product}, so u and v are not perpendicular, and their factors differ. A symmetric matrix keeps directions with different factors perpendicular.`;

    const plane = `${product}, but u and v have the same factor. So A stretches every arrow in their plane by ${FormatNumber(u.factor)}, and this plane holds two perpendicular ones.`;
    if (!givesThird)
        return `${kind === "perpendicular" ? `${product}, so u and v are perpendicular.` : plane} Nobody tested a direction outside the plane of u and v. The scene shows one matrix that fits.`;
    return kind === "perpendicular" ? "All three arrows are perpendicular to each other. A matrix with three such directions is always symmetric."
        : `${plane} w is perpendicular to both. A matrix with three such directions is always symmetric.`;
}

function AskDirections(seed: number, random: Random): PosedQuestion
{
    const kind = Pick<Kind>(random, ["perpendicular", "sameFactor", "neither", "neither"]);
    const givesThird = random.Below(2) === 0;
    const directions = DrawNumbers(seed, (each) => DrawKind(each, kind), (drawn) => IsKind(drawn, kind), fixedKinds[kind]);
    const given = directions.slice(0, givesThird ? 3 : 2).map(({ arrow, factor }, i) => `${["u", "v", "w"][i]} ${InWords(arrow)} to ${FormatNumber(factor)} · ${["u", "v", "w"][i]}`);
    const list = `${given.slice(0, -1).join(", ")} and ${given.at(-1)}`;
    const missed = kind === "neither" ? "You did not test u and v for a right angle." : kind === "perpendicular" ? "The given arrows are perpendicular, so nothing speaks against it." : "You did not compare the factors of u and v.";
    const isOpen = kind !== "neither" && !givesThird;
    const isCertain = kind !== "neither" && givesThird;
    const answers = [
        { text: "No.", misconception: kind === "neither" ? "" : missed },
        { text: "It can be. These numbers do not decide it.", misconception: isOpen ? "" : isCertain ? "Three arrows that fill space decide the whole matrix." : missed },
        { text: "Yes.", misconception: isCertain ? "" : isOpen ? "You do not know what A does outside the plane of u and v." : missed }
    ];
    return ToPosed({ p: directions[0].arrow, matrix: FromDirections(directions) }, seed, `The matrix A sends ${list}. Is A symmetric?`, answers, KindFact(directions, kind, givesThird));
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskImage, AskEntries, AskDirections])(seed, random);
}
