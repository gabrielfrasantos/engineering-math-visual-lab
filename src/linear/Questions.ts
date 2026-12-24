import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer, Shuffle } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { type Columns, FromColumns, type Matrix, ToColumns } from "../shapes/Matrix";
import { FromPoint, InWords, ToPoint } from "../shapes/Place";
import { Apply, basis, FromState, Predict, SamePoint, type State } from "./Map";

type Three<T> = readonly [T, T, T];

const names: Three<string> = ["e₁", "e₂", "e₃"];

// Farther images are outside the start view.
const farthestImage = 2.6;

const fixedState: State = { arrow: { x: 2, y: 1, z: 1 }, map: { matrix: FromColumns([{ x: 1, y: 0.5, z: 0 }, { x: -1, y: 0.5, z: 0 }, { x: 0, y: 0.5, z: 1 }]), lift: 0 } };
export const startValues: readonly number[] = FromState(fixedState);

function DrawArrow(random: Random, sizes: readonly [number, ...number[]]): Vector3
{
    return { x: Pick(random, sizes), y: Pick(random, sizes), z: Pick(random, sizes) };
}

function DrawState(random: Random): State
{
    const column = () => DrawArrow(random, [-1, -0.5, 0, 0.5, 1]);
    return { arrow: DrawArrow(random, [-1, 0, 1, 2]), map: { matrix: FromColumns([column(), column(), column()]), lift: 0 } };
}

function Size({ x, y, z }: Vector3): number
{
    return Math.hypot(x, y, z);
}

// The arrow goes along at least two axes, and no image is at the origin or outside the start view.
function IsClear({ arrow, map }: State): boolean
{
    const images = [Predict(map, arrow), Apply(map, arrow), ...ToColumns(map.matrix)];
    return FromPoint(arrow).filter((times) => times !== 0).length >= 2 && images.every((image) => Size(image) > 0 && Size(image) <= farthestImage);
}

function ToFactor(times: number): string
{
    return times < 0 ? `(${FormatNumber(times)})` : FormatNumber(times);
}

// Such as 2 · e₁ + 1 · e₂, without the parts that are 0.
function SumInWords(times: readonly number[], parts: readonly string[]): string
{
    return times.map((each, i) => ({ each, part: parts[i]! })).filter(({ each }) => each !== 0).map(({ each, part }) => `${ToFactor(each)} · ${part}`).join(" + ");
}

function ColumnSum({ arrow, map }: State): string
{
    return SumInWords(FromPoint(arrow), ToColumns(map.matrix).map(InWords));
}

function ImagesInWords({ map }: State): string
{
    const [first, second, third] = ToColumns(map.matrix).map((column, i) => `${InWords(basis[i]!)} to ${InWords(column)}`);
    return `${first}, ${second} and ${third}`;
}

function ToPosed(state: State, seed: number, prompt: string, answers: Answer[], fact: string): PosedQuestion
{
    return { values: FromState(state), question: { seed, prompt, answers, right: RightAnswer(answers), fact }, breaks: state.map.lift !== 0 };
}

const ownCase = "You treated each arrow as a case of its own.";

function OnceEach([u, v, w]: Columns): Vector3
{
    return Add(Add(u, v), w);
}

// x times the x of the first image, y times the y of the second one, z times the z of the third one.
function OneNumberEach(arrow: Vector3, [u, v, w]: Columns): Vector3
{
    return { x: arrow.x * u.x, y: arrow.y * v.y, z: arrow.z * w.z };
}

// The three points of the answers.
function Points({ arrow, map }: State): Three<Vector3>
{
    const columns = ToColumns(map.matrix);
    return [Predict(map, arrow), OnceEach(columns), OneNumberEach(arrow, columns)];
}

function HasThreePoints(state: State): boolean
{
    const [right, onceEach, oneNumberEach] = Points(state);
    return IsClear(state) && !SamePoint(right, onceEach) && !SamePoint(right, oneNumberEach) && !SamePoint(onceEach, oneNumberEach);
}

export function PosePrediction(seed: number): PosedQuestion
{
    const state = DrawNumbers(seed, DrawState, HasThreePoints, fixedState);
    const [right, onceEach, oneNumberEach] = Points(state).map((point) => InWords(point) + ".") as [string, string, string];
    const arrow = InWords(state.arrow);
    const answers = Shuffle([
        { text: right, misconception: "" },
        { text: onceEach, misconception: "You added the three images once each." },
        { text: oneNumberEach, misconception: "You took one number from each image. The arrow needs all of each image." }
    ], seed);
    answers.push({ text: "Nobody can tell from these three images.", misconception: ownCase });
    return ToPosed(state, seed, `A linear map sends ${ImagesInWords(state)}. Where does it send ${arrow}?`, answers,
        `${arrow} is ${SumInWords(FromPoint(state.arrow), names)}, and a linear map keeps sums and multiples. Its image is ${ColumnSum(state)} = ${right}`);
}

const missedSum = "You did not add the images, each one as many times as the arrow goes along its axis.";

function DrawLifted(random: Random): State
{
    const { arrow, map } = DrawState(random);
    return { arrow, map: { ...map, lift: Pick(random, [0.5, 1]) } };
}

// A map with a lift sends the arrow elsewhere, but not where x + y + z is 1.
function AskLinear(seed: number, random: Random): PosedQuestion
{
    const fits = random.Below(2) === 0;
    const fallback: State = fits ? fixedState : { ...fixedState, map: { ...fixedState.map, lift: 0.5 } };
    const state = DrawNumbers(seed, fits ? DrawState : DrawLifted, (drawn) => IsClear(drawn) && (fits || !SamePoint(Apply(drawn.map, drawn.arrow), Predict(drawn.map, drawn.arrow))), fallback);
    const [arrow, image, predicted] = [state.arrow, Apply(state.map, state.arrow), Predict(state.map, state.arrow)].map(InWords);
    const fact = fits ? "This map does the same. Four arrows fit, but “linear” speaks about every arrow. The scene shows the linear map with these images."
        : `This map sends it to ${image}. The scene shows such a map: it lifts the origin to ${InWords({ x: 0, y: 0, z: state.map.lift })}.`;
    return ToPosed(state, seed, `A map sends ${ImagesInWords(state)}. It sends ${arrow} to ${image}. Is the map linear?`, [
        { text: "No. The last image does not fit the first three.", misconception: fits ? missedSum : "" },
        { text: "It can be linear. The four images fit, but they do not prove it.", misconception: fits ? "" : missedSum },
        { text: "Yes. The four images prove it.", misconception: "You took four arrows for a proof. “Linear” speaks about every arrow." }
    ], `A linear map sends ${arrow} to ${ColumnSum(state)} = ${predicted}. ${fact}`);
}

type Axis = "x" | "y" | "z";

const axes: Three<Axis> = ["x", "y", "z"];

// The numbers that wrong ways to read the images give in place of the coordinate.
function Mistakes({ arrow, map }: State, axis: Axis): { value: number; misconception: string }[]
{
    const columns = ToColumns(map.matrix);
    const own = FromPoint(columns[axes.indexOf(axis)]!);
    const products = columns.map((column, i) => column[axis] * FromPoint(arrow)[i]!);
    return [
        { value: FromPoint(arrow).reduce((sum, times, i) => sum + times * own[i]!, 0), misconception: "You used the three numbers of one image." },
        { value: OnceEach(columns)[axis], misconception: "You added the images once each." },
        { value: arrow[axis], misconception: "You judged by the arrow. The map moves it." },
        { value: products.reduce((sum, product) => sum + Math.abs(product), 0), misconception: "You lost a minus sign." }
    ];
}

// Changes one row of the matrix so that the coordinate gets the wanted sign more often.
function Steer(random: Random, axis: Axis, wanted: number): State
{
    const { arrow, map } = DrawState(random);
    const row = 3 * axes.indexOf(axis);
    const entries = [...map.matrix];
    const value = Predict(map, arrow)[axis];
    const single = FromPoint(arrow).findIndex((times) => Math.abs(times) === 1);
    if (wanted === 0 && single >= 0)
        entries[row + single]! -= value * FromPoint(arrow)[single]!;
    else if (Math.sign(value) === -wanted)
        [0, 1, 2].forEach((column) => entries[row + column] = 0 - entries[row + column]!);
    return { arrow, map: { ...map, matrix: entries as unknown as Matrix } };
}

// For the rare seed that draws no clear set.
export function FixedSign(axis: Axis, wanted: number): State
{
    const first = { x: 0.5, y: 0.5, z: 0.5, [axis]: wanted === 0 ? 0.5 : wanted / 2 };
    const second = { x: 0.5, y: 0.5, z: 0.5, [axis]: wanted === 0 ? -0.5 : wanted / 2 };
    return { arrow: { x: 1, y: 1, z: 0 }, map: { matrix: FromColumns([first, second, { x: 0.5, y: -0.5, z: 0.5 }]), lift: 0 } };
}

function HasSign(state: State, axis: Axis, wanted: number): boolean
{
    return IsClear(state) && state.map.matrix.every((entry) => Math.abs(entry) <= 1) && Math.sign(Predict(state.map, state.arrow)[axis]) === wanted;
}

function AskSign(seed: number, random: Random): PosedQuestion
{
    const axis = Pick(random, axes);
    const wanted = Pick(random, [-1, 0, 1]);
    const state = DrawNumbers(seed, (each) => Steer(each, axis, wanted), (drawn) => HasSign(drawn, axis, wanted), FixedSign(axis, wanted));
    const mistakes = Mistakes(state, axis);
    const answers = ([[1, "Positive."], [0, "Zero."], [-1, "Negative."]] as const).map(([sign, text]): Answer =>
        ({ text, misconception: sign === wanted ? "" : mistakes.find(({ value }) => Math.sign(value) === sign)?.misconception ?? "The sum has another sign." }));
    const products = SumInWords(FromPoint(state.arrow), ToColumns(state.map.matrix).map((column) => ToFactor(column[axis])));
    return ToPosed(state, seed, `A linear map sends ${ImagesInWords(state)}. Is the ${axis} of the image of ${InWords(state.arrow)} positive, zero or negative?`, answers,
        `Take the ${axis} of each image, as many times as the arrow goes along each axis: ${products} = ${FormatNumber(Predict(state.map, state.arrow)[axis])}.`);
}

// The images of two arrows. The first one is a basis arrow. The second one adds another basis arrow to a multiple of the first one.
interface Known
{
    state: State;
    first: number;
    second: number;
    missing: number;
    // How many times the second known arrow goes along the first basis arrow.
    slant: number;
}

function DrawKnown(random: Random, decided: boolean): Known
{
    const first = random.Below(3);
    const second = (first + 1 + random.Below(2)) % 3;
    const missing = 3 - first - second;
    const times = [0, 0, 0];
    times[first] = Pick(random, [-1, 1, 2]);
    times[decided ? second : missing] = Pick(random, [-1, 1, 2]);
    return { state: { ...DrawState(random), arrow: ToPoint(times) }, first, second, missing, slant: Pick(random, [-1, 0, 1]) };
}

function SecondKnown({ first, second, slant }: Known, parts: Columns): Vector3
{
    return Add(Scale(slant, parts[first]!), parts[second]!);
}

function IsNew(known: Known): boolean
{
    const image = SecondKnown(known, ToColumns(known.state.map.matrix));
    return IsClear(known.state) && !SamePoint(known.state.arrow, SecondKnown(known, basis)) && Size(image) > 0;
}

function DecidedFact(known: Known): string
{
    const { state, first, second, slant } = known;
    const times = FromPoint(state.arrow);
    const recipe = [times[first]! - slant * times[second]!, times[second]!];
    const columns = ToColumns(state.map.matrix);
    const sum = SumInWords(recipe, [basis[first]!, SecondKnown(known, basis)].map(InWords));
    const imageSum = SumInWords(recipe, [columns[first]!, SecondKnown(known, columns)].map(InWords));
    return `${InWords(state.arrow)} is ${sum}. Its image is ${imageSum} = ${InWords(Predict(state.map, state.arrow))}.`;
}

function AskDecided(seed: number, random: Random): PosedQuestion
{
    const decided = random.Below(2) === 0;
    const fallback: Known = { state: { ...fixedState, arrow: decided ? { x: 2, y: 1, z: 0 } : { x: 1, y: 0, z: 1 } }, first: 0, second: 1, missing: 2, slant: 1 };
    const known = DrawNumbers(seed, (drawn) => DrawKnown(drawn, decided), IsNew, fallback);
    const { state, first, missing } = known;
    const columns = ToColumns(state.map.matrix);
    const arrow = InWords(state.arrow);
    const prompt = `A linear map sends ${InWords(basis[first]!)} to ${InWords(columns[first]!)} and ${InWords(SecondKnown(known, basis))} to ${InWords(SecondKnown(known, columns))}. Do these two images decide the image of ${arrow}?`;
    const undecidedFact = `${arrow} goes ${FormatNumber(FromPoint(state.arrow)[missing]!)} along the ${axes[missing]} axis. Neither of the two arrows goes along this axis, so nothing tells where ${names[missing]} goes.`;
    return ToPosed(state, seed, prompt, [
        { text: "Yes. The arrow is a sum of multiples of the two arrows.", misconception: decided ? "" : "You missed one axis. Both arrows are 0 on it." },
        { text: "No. The arrow goes along an axis that both arrows miss.", misconception: decided ? "You did not try to build the arrow from the two arrows." : "" },
        { text: "No. Each arrow needs its own image.", misconception: ownCase + " A linear map keeps sums and multiples." }
    ], `${decided ? DecidedFact(known) : undecidedFact} The scene shows one linear map with these two images.`);
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskLinear, AskSign, AskDecided])(seed, random);
}
