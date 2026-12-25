import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatNumber, SumInWords } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer, Shuffle } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { origin, type Vector3 } from "../lesson/Scene";
import { Add, basis, SamePoint, Scale, Size } from "../shapes/Arrows";
import { type Columns, Determinant, FromColumns, ImagesInWords, type Matrix, ToColumns } from "../shapes/Matrix";
import { FromPoint, InWords } from "../shapes/Place";
import { Apply, FromState, ImageSpan, LostArrow, Mirrored, NullSpan, type State } from "./Flat";

// A few dots can land outside the start view. The image of p stays inside.
const farthestDot = 4.7;
const farthestImage = 3;
const largestNumber = 2;

type Kept = 1 | 2 | 3;

// For the first question, and for the rare seed that draws no fitting set.
export const fixedStates: Record<Kept, State> = {
    1: { matrix: [1, 1, -1, 1, 1, -1, 0, 0, 0], arrow: { x: 1, y: 0, z: 0 } },
    2: { matrix: [1, 0, 1, 0, 1, 1, 0, 0, 0], arrow: { x: 0, y: 1, z: 1 } },
    3: { matrix: [1, 0, 1, 0, 1, 1, 1, 1, 0], arrow: { x: 0, y: 1, z: 1 } }
};

export const fixedFolds: Record<1 | 2, State> = {
    1: { matrix: [0, 1, 1, 0, 1, 1, 0, 0, 0], arrow: { x: 1, y: 1, z: 0 } },
    2: fixedStates[2]
};

function ToPosed(state: State, seed: number, prompt: string, answers: Answer[], fact: string, breaks = false): PosedQuestion
{
    return { values: FromState(state), question: { seed, prompt, answers, right: RightAnswer(answers), fact }, breaks };
}

function DrawArrow(random: Random): Vector3
{
    const number = () => random.Below(3) - 1;
    return { x: number(), y: number(), z: number() };
}

// The third image is a sum of multiples of the other two. To keep three dimensions, one number of it changes its sign.
// Another change would turn an even number of zeros into an odd one, and the zeros alone would show the answer.
function DrawColumns(random: Random, kept: Kept): Columns
{
    const u = DrawArrow(random);
    if (kept === 1)
        return [u, Scale(Pick(random, [-1, 1, 2]), u), Scale(Pick(random, [-1, 1, 2]), u)];

    const v = DrawArrow(random);
    // Without a factor 0: two images along one line would show the answer at once.
    const sum = Add(Scale(Pick(random, [-1, 1]), u), Scale(Pick(random, [-1, 1]), v));
    if (kept === 2)
        return [u, v, sum];
    const axis = Pick(random, ["x", "y", "z"] as const);
    return [u, v, { ...sum, [axis]: 0 - sum[axis] }];
}

function DrawState(random: Random, kept: Kept): State
{
    const [u, v, w] = DrawColumns(random, kept);
    return { matrix: FromColumns(([[u, v, w], [v, w, u], [w, u, v]] as const)[random.Below(3)]!), arrow: DrawArrow(random) };
}

// The numbers are inside the limits of the controls, and the scene fits the start view.
function IsInView({ matrix, arrow }: State, folded: boolean): boolean
{
    const [u, v, w] = ToColumns(matrix);
    const corners = [-1, 1].flatMap((s) => [-1, 1].map((t) => Size(Add(u, Add(Scale(s, v), Scale(t, w))))));
    const small = [...matrix, ...FromPoint(arrow)].every((each) => Math.abs(each) <= largestNumber);
    return small && Math.max(...corners) <= farthestDot && Size(Apply(matrix, folded, arrow)) <= farthestImage;
}

function IsLost({ matrix, arrow }: State, folded: boolean): boolean
{
    return SamePoint(Apply(matrix, folded, arrow), origin);
}

function DrawKept(seed: number, kept: Kept): State
{
    const fits = (state: State) => IsInView(state, false) && !IsLost(state, false) && ImageSpan(state.matrix).length === kept && ToColumns(state.matrix).every((column) => Size(column) > 0);
    return DrawNumbers(seed, (random) => DrawState(random, kept), fits, fixedStates[kept]);
}

const lostAnswers = ["Only (0, 0, 0).", "A whole line of arrows.", "A whole plane of arrows."] as const;
const keptForLost = "You took what the map keeps for what it loses.";

export function PosePrediction(seed: number): PosedQuestion
{
    const kept = seed === 0 || new Random(Opposite(seed)).Below(2) === 0 ? 2 : 1;
    const [image, lost] = kept === 2 ? ["plane", "line"] : ["line", "plane"];
    const answers = Shuffle([
        { text: lostAnswers[0], misconception: "A map that sends only (0, 0, 0) to the origin keeps all three dimensions." },
        { text: lostAnswers[1], misconception: kept === 2 ? "" : keptForLost },
        { text: lostAnswers[2], misconception: kept === 1 ? "" : keptForLost }
    ], seed);
    answers.push({ text: "Nobody can tell without the matrix.", misconception: `The matrix decides which ${lost} it is. Every such map loses a ${lost}.` });
    return ToPosed(DrawKept(seed, kept), seed, `A linear map sends space onto a ${image}: the images of all arrows fill this ${image}. Which arrows does the map send to the origin?`, answers,
        `The map keeps ${kept} of the 3 dimensions, so it loses 3 − ${kept} = ${3 - kept}. The arrows that go to the origin fill a ${lost}.`);
}

function LostMisconception(chosen: number, lost: number): string
{
    if (chosen === lost)
        return "";
    if (chosen === 3 - lost)
        return keptForLost;
    if (chosen === 0)
        return "You missed that one image is a sum of multiples of the other ones.";
    return chosen === 1 ? "You took one image for a sum of multiples of the other ones." : "You took the three images for multiples of one arrow.";
}

function LostFact(matrix: Matrix, kept: Kept): string
{
    const columns = ToColumns(matrix);
    if (kept === 3)
        return `The determinant is ${FormatNumber(Determinant(matrix))}, not 0, so the map keeps all 3 dimensions and loses 3 − 3 = 0.`;
    if (kept === 1)
        return `All three images are multiples of ${InWords(columns[0])}. The map keeps 1 dimension and loses 3 − 1 = 2.`;
    const lost = LostArrow(matrix);
    return `${SumInWords(FromPoint(lost), columns.map(InWords))} = (0, 0, 0), so the map sends ${InWords(lost)} and each multiple of it to the origin. It loses 1 dimension and keeps 3 − 1 = 2.`;
}

function AskLost(seed: number, random: Random): PosedQuestion
{
    const kept = Pick<Kept>(random, [1, 2, 2, 3, 3]);
    const state = DrawKept(seed, kept);
    return ToPosed(state, seed, `A linear map sends ${ImagesInWords(state.matrix)}. Which arrows does it send to the origin?`,
        lostAnswers.map((text, lost) => ({ text, misconception: LostMisconception(lost, 3 - kept) })), LostFact(state.matrix, kept));
}

type Fate = "always" | "never" | "open";

// Two arrows with images along one line, and a third arrow. The first one is a basis arrow. The second one adds another basis arrow to a multiple of it.
interface Pair
{
    state: State;
    u: Vector3;
    v: Vector3;
    images: readonly [Vector3, Vector3];
    // The third arrow is this many times u, plus this many times v, plus this many times the missing basis arrow.
    recipe: readonly [number, number, number];
    missing: number;
}

function MakePair(first: number, second: number, slant: number, times: number, image: Vector3, other: Vector3, recipe: Pair["recipe"]): Pair
{
    const missing = 3 - first - second;
    const u = basis[first]!;
    const v = Add(Scale(slant, u), basis[second]!);
    const columns = [origin, origin, origin];
    columns[first] = image;
    columns[second] = Scale(times - slant, image);
    columns[missing] = other;
    const arrow = Add(Add(Scale(recipe[0], u), Scale(recipe[1], v)), Scale(recipe[2], basis[missing]!));
    return { state: { matrix: FromColumns(columns as unknown as Columns), arrow }, u, v, images: [image, Scale(times, image)], recipe, missing };
}

function DrawPair(random: Random, wanted: Fate): Pair
{
    const first = random.Below(3);
    const second = (first + 1 + random.Below(2)) % 3;
    const times = Pick(random, [-2, -1, 1, 2]);
    const b = Pick(random, [-1, 1]);
    const a = wanted === "always" ? 0 - times * b : random.Below(5) - 2;
    return MakePair(first, second, random.Below(3) - 1, times, DrawArrow(random), DrawArrow(random), [a, b, wanted === "open" ? Pick(random, [-1, 1]) : 0]);
}

function FateOf({ images, recipe }: Pair): Fate
{
    if (recipe[2] !== 0)
        return "open";
    return SamePoint(Add(Scale(recipe[0], images[0]), Scale(recipe[1], images[1])), origin) ? "always" : "never";
}

function IsFair(pair: Pair, wanted: Fate): boolean
{
    const { state, u, v, images } = pair;
    return IsInView(state, false) && Size(images[0]) > 0 && FateOf(pair) === wanted && !SamePoint(state.arrow, u) && !SamePoint(state.arrow, v);
}

const fixedImage: Vector3 = { x: 1, y: 0, z: 1 };
const otherImage: Vector3 = { x: 0, y: 1, z: 0 };
export const fixedPairs: Record<Fate, Pair> = {
    always: MakePair(0, 1, 1, 2, fixedImage, otherImage, [-2, 1, 0]),
    never: MakePair(0, 1, 1, 2, fixedImage, otherImage, [-1, 1, 0]),
    open: MakePair(0, 1, 1, 2, fixedImage, otherImage, [-2, 1, 1])
};

const notBuilt = "You did not try to build the arrow from the two arrows.";
const missedAxis = "You missed one axis. Both arrows are 0 on it.";

function PairFact({ state, u, v, images, recipe, missing }: Pair): string
{
    const arrow = InWords(state.arrow);
    if (recipe[2] !== 0)
        return `${arrow} goes ${FormatNumber(recipe[2])} along the ${"xyz"[missing]} axis. Neither of the two arrows goes along this axis, so a linear map with these images can send ${arrow} to the origin or to another point.`;
    const sum = SumInWords(recipe, images.map(InWords));
    const image = InWords(Add(Scale(recipe[0], images[0]), Scale(recipe[1], images[1])));
    return `${arrow} is ${SumInWords(recipe, [u, v].map(InWords))}. Its image is ${sum} = ${image}.`;
}

function AskFate(seed: number, random: Random): PosedQuestion
{
    const wanted = Pick<Fate>(random, ["always", "never", "open"]);
    const pair = DrawNumbers(seed, (drawn) => DrawPair(drawn, wanted), (drawn) => IsFair(drawn, wanted), fixedPairs[wanted]);
    const prompt = `A linear map sends ${InWords(pair.u)} to ${InWords(pair.images[0])} and ${InWords(pair.v)} to ${InWords(pair.images[1])}. Does it send ${InWords(pair.state.arrow)} to the origin?`;
    return ToPosed(pair.state, seed, prompt, [
        { text: "Yes.", misconception: wanted === "always" ? "" : wanted === "never" ? "The images do not cancel." : missedAxis },
        { text: "No.", misconception: wanted === "never" ? "" : wanted === "always" ? "You missed that the images cancel." : missedAxis },
        { text: "The two images do not decide it.", misconception: wanted === "open" ? "" : notBuilt }
    ], `${PairFact(pair)} The scene shows one linear map with these two images.`);
}

// A map that keeps fewer dimensions than it does not lose: the matrix acts after the fold.
function DrawFold(random: Random, kept: 1 | 2): State
{
    if (kept === 2)
        return DrawState(random, kept);
    const image = DrawArrow(random);
    return { matrix: FromColumns([origin, image, image]), arrow: DrawArrow(random) };
}

// Only arrows on the x axis go to the origin after the fold, and p and its mirror image are two arrows.
function LosesTooLittle(state: State, kept: number): boolean
{
    const { matrix, arrow } = state;
    if (ImageSpan(matrix).length !== kept || IsLost(state, true) || SamePoint(arrow, Mirrored(arrow)))
        return false;

    const { y, z } = LostArrow(matrix);
    return kept === 1 || y * z < 0;
}

function AskReport(seed: number, random: Random): PosedQuestion
{
    const fits = random.Below(2) === 0;
    const kept = fits ? Pick<Kept>(random, [1, 2, 3]) : Pick<1 | 2>(random, [1, 2]);
    const folded = () => DrawNumbers(seed, (drawn) => DrawFold(drawn, kept as 1 | 2), (state) => IsInView(state, true) && LosesTooLittle(state, kept), fixedFolds[kept as 1 | 2]);
    const state = fits ? DrawKept(seed, kept) : folded();
    const lost = NullSpan(state.matrix, !fits).length;
    const notAdded = "You did not add the two numbers.";
    const fact = fits ? `${kept} + ${lost} = 3, as for every linear map. Some other maps reach 3 too, so the numbers do not prove it. The scene shows a linear map with these numbers.`
        : `${kept} + ${lost} = ${kept + lost}. Every linear map reaches 3, so this map is not linear. The scene shows such a map. It takes the minus signs from y and z first, so p and q share one image.`;
    return ToPosed(state, seed, `Someone measures a map of space. Dimensions kept: ${kept}. Dimensions lost: ${lost}. Is the map linear?`, [
        { text: "No.", misconception: fits ? notAdded : "" },
        { text: "It can be linear. The numbers fit, but they do not prove it.", misconception: fits ? "" : notAdded },
        { text: "Yes. The numbers prove it.", misconception: "You read the claim backwards. It starts from a linear map and ends with the numbers." }
    ], fact, !fits);
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskLost, AskFate, AskReport])(seed, random);
}

export const startState = fixedStates[2];
