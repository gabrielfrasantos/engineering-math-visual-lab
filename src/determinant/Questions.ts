import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { Determinant, type Matrix } from "./Maps";

const exact = 0.001;
const predictionMargin = 0.15;
const checkMargin = 0.25;

interface SlantedBox
{
    stretch: number;
    slant: number;
    squeeze: number;
}

interface Triangular
{
    diagonal: [number, number, number];
    upper: number;
    lower: number;
}

const fixedBox: SlantedBox = { stretch: 2, slant: 1, squeeze: 0.5 };
const fixedTriangular: Triangular = { diagonal: [3, -1, 0.5], upper: 1, lower: 1 };

function BoxMatrix(box: SlantedBox): Matrix
{
    return [box.stretch, box.slant, 0, 0, 1, 0, 0, 0, box.squeeze];
}

function TriangularMatrix(numbers: Triangular): Matrix
{
    const [a, b, c] = numbers.diagonal;
    return [a, numbers.upper, 0, 0, b, numbers.lower, 0, 0, c];
}

function Trace(numbers: Triangular): number
{
    const [a, b, c] = numbers.diagonal;
    return a + b + c;
}

// Exact products of 1 are rare in the grid, so one draw in three takes a cancelling pair.
function DrawSlantedBox(random: Random): SlantedBox
{
    const slant = Pick(random, [-1.5, -1, -0.5, 0.5, 1, 1.5]);
    if (random.Below(3) === 0)
        return { slant, ...Pick(random, [{ stretch: 2, squeeze: 0.5 }, { stretch: 2.5, squeeze: 0.4 }]) };

    const stretch = Pick(random, [1.5, 1.6, 1.8, 2.2, 2.4, 2.5, 3]);
    return { slant, stretch, squeeze: Pick(random, [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) };
}

function IsClearBox(box: SlantedBox): boolean
{
    const distance = Math.abs(Determinant(BoxMatrix(box)) - 1);
    return distance < exact || distance >= predictionMargin;
}

function DrawTriangular(random: Random): Triangular
{
    const size = () => Pick(random, [0.5, 1, 1.5, 2, 3]);
    const slant = () => Pick(random, [-2, -1, 1, 2]);
    const diagonal: Triangular["diagonal"] = [size(), size(), size()];
    const first = random.Below(3);
    const minusSigns = Pick(random, [1, 2, 2, 3]);
    for (let i = 0; i < minusSigns; ++i)
        diagonal[(first + i) % 3]! *= -1;
    return { diagonal, upper: slant(), lower: slant() };
}

function IsClearTriangular(numbers: Triangular): boolean
{
    const factor = Math.abs(Determinant(TriangularMatrix(numbers)));
    const sum = Math.abs(Trace(numbers));
    return factor >= checkMargin && sum >= checkMargin && Math.abs(factor - sum) >= checkMargin;
}

function SlantInWords(slant: number): string
{
    const size = Math.abs(slant);
    const amount = size === 1 ? "y" : FormatNumber(size) + " × y";
    return slant > 0 ? `adds ${amount} to it` : `subtracts ${amount} from it`;
}

function InProduct(value: number): string
{
    return value < 0 ? `(${FormatNumber(value)})` : FormatNumber(value);
}

function Shuffle(answers: Answer[], seed: number): Answer[]
{
    const random = new Random(Opposite(seed));
    const shuffled = [...answers];
    for (let i = shuffled.length - 1; i > 0; --i)
    {
        const j = random.Below(i + 1);
        [shuffled[i], shuffled[j]] = [shuffled[j]!, shuffled[i]!];
    }
    return shuffled;
}

// "Does the volume grow, stay or shrink?" The volume factor is exactly 1 or at least 0.15 away from it.
export function PosePrediction(seed: number): PosedQuestion
{
    const box = DrawNumbers(seed, DrawSlantedBox, IsClearBox, fixedBox);
    const map = BoxMatrix(box);
    const factor = Determinant(map);
    const [stretch, squeeze] = [FormatNumber(box.stretch), FormatNumber(box.squeeze)];

    const same = Math.abs(factor - 1) < exact;
    const answers: Answer[] = [
        { text: "It grows.", misconception: !same && factor > 1 ? "" : "You judged by the longest edge." },
        { text: "It stays the same.", misconception: same ? "" : "You assumed that the stretch and the squeeze cancel." },
        { text: "It shrinks.", misconception: !same && factor < 1 ? "" : "You judged by the thinnest edge." }
    ];
    return {
        values: [...map],
        question: {
            seed,
            prompt: `This matrix multiplies x by ${stretch}, then ${SlantInWords(box.slant)}. It keeps y and multiplies z by ${squeeze}. What happens to the volume of the box?`,
            answers,
            right: RightAnswer(answers),
            fact: `Everything below the diagonal is zero, so the volume factor is the product of the diagonal: ${stretch} × 1 × ${squeeze} = ${FormatNumber(factor)}. The slant changes no volume.`
        }
    };
}

// Why the opposite orientation is wrong.
function SignMisconception(minusSigns: number): string
{
    if (minusSigns === 1)
        return "You ignored the minus sign.";
    return minusSigns === 2 ? "You let one minus sign decide. Two minus signs cancel." : "You let the three minus signs cancel. Two cancel, and one stays.";
}

// "What are the volume factor and the orientation?" The number of minus signs on the diagonal decides the orientation.
export function PoseCheck(seed: number): PosedQuestion
{
    const numbers = DrawNumbers(seed, DrawTriangular, IsClearTriangular, fixedTriangular);
    const map = TriangularMatrix(numbers);
    const determinant = Determinant(map);
    const size = FormatNumber(Math.abs(determinant));
    const trace = Trace(numbers);
    const minusSigns = numbers.diagonal.filter((entry) => entry < 0).length;
    const [orientation, opposite] = determinant < 0 ? ["Inside out.", "Not inside out."] : ["Not inside out.", "Inside out."];

    const answers = Shuffle([
        { text: `Factor ${size}. ${orientation}`, misconception: "" },
        { text: `Factor −${size}. Inside out.`, misconception: determinant < 0 ? "You kept the minus sign. A volume is never negative." : "You let one minus sign decide. Two minus signs cancel, and a volume is never negative." },
        { text: `Factor ${size}. ${opposite}`, misconception: SignMisconception(minusSigns) },
        { text: `Factor ${FormatNumber(Math.abs(trace))}. ${trace < 0 ? "Inside out." : "Not inside out."}`, misconception: "You added the diagonal. The factors multiply." }
    ], seed);
    return {
        values: [...map],
        question: {
            seed,
            prompt: "Read the matrix in the controls. What is the volume factor? Does the map turn space inside out?",
            answers,
            right: RightAnswer(answers),
            fact: `Everything below the diagonal is zero, so the determinant is the product of the diagonal: ${numbers.diagonal.map(InProduct).join(" × ")} = ${FormatNumber(determinant)}.` +
                " Its size is the volume factor. " + (determinant < 0 ? "Its minus sign turns space inside out." : "It is positive, so the map does not turn space inside out.")
        }
    };
}
