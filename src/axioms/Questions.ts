import { DrawNumbers, fixedNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { InWords } from "../shapes/Place";
import { EndOn, HeightAt, type Plane } from "../shapes/Plane";

interface Numbers
{
    plane: Plane;
    u: readonly [number, number];
    v: readonly [number, number];
}

// The check about a piece of the plane cuts it here.
const pieceEdge = 1;
const smallestHeight = 0.2;
const smallestSpread = 0.3;
const rounding = 1e-9;
const restingC = -0.5;

const fallback: Numbers = { plane: { climbX: 0.5, climbY: -0.5, atOrigin: 0 }, u: [0.8, -0.2], v: [0.2, -0.6] };

// The plane climbs to one side of the start view, so the learner never sees it edge on.
function Draw(random: Random): Numbers
{
    const climb = () => Pick(random, [0.3, 0.4, 0.5]);
    const side = () => (1 + random.Below(10)) / 10;
    return { plane: { climbX: climb(), climbY: -climb(), atOrigin: 0 }, u: [Pick(random, [0.6, 0.7, 0.8, 0.9]), -side()], v: [side(), -side()] };
}

function Ends({ plane, u, v }: Numbers)
{
    return { u: EndOn(plane, ...u), v: EndOn(plane, ...v) };
}

function IsClear(numbers: Numbers): boolean
{
    const { u, v } = Ends(numbers);
    const spread = Math.abs(u.x * v.y - u.y * v.x);
    return Math.min(u.z, v.z) >= smallestHeight - rounding && spread >= smallestSpread - rounding;
}

function ToPosed({ plane, u, v }: Numbers, c: number, seed: number, prompt: string, answers: Answer[], fact: string): PosedQuestion
{
    return { values: [...u, ...v, c, plane.climbX, plane.climbY, plane.atOrigin], question: { seed, prompt, answers, right: RightAnswer(answers), fact }, breaks: plane.atOrigin !== 0 };
}

export const startValues: readonly number[] = ToPosed(fallback, restingC, fixedNumbers, "", [], "").values;

export function PosePrediction(seed: number): PosedQuestion
{
    const numbers = DrawNumbers(seed, Draw, IsClear, fallback);
    const { u, v } = Ends(numbers);
    const sum = Add(u, v);
    const [first, second] = [FormatNumber(u.z), FormatNumber(v.z)];
    const prompt = `The plane contains the origin. u ends on the plane at height ${first}. v ends on the plane at height ${second}. Where does u + v end?`;
    const fact = `u + v ends at height ${first} + ${second} = ${FormatNumber(sum.z)}. The plane has the same height there, at x = ${FormatNumber(sum.x)} and y = ${FormatNumber(sum.y)}.`;
    return ToPosed(numbers, restingC, seed, prompt, [
        { text: "Above the plane.", misconception: "You added the heights and forgot that the plane climbs too." },
        { text: "On the plane.", misconception: "" },
        { text: "It depends on how steep the plane is.", misconception: "You let the climb decide. A steeper plane lifts the sum and the plane under it equally." }
    ], fact);
}

// Tells whether the plane contains the origin. The arrows end on it, also when it does not.
function DrawHeight(random: Random): number
{
    return random.Below(2) === 0 ? 0 : Pick(random, [0.2, 0.3, 0.4, 0.5]);
}

function Raise(numbers: Numbers, atOrigin: number): Numbers
{
    return { ...numbers, plane: { ...numbers.plane, atOrigin } };
}

// The plane keeps this sum only when it contains the origin.
function AskSum(drawn: Numbers, seed: number, random: Random): PosedQuestion
{
    const numbers = Raise(drawn, DrawHeight(random));
    const { plane } = numbers;
    const { u, v } = Ends(numbers);
    const sum = Add(u, v);
    const holds = plane.atOrigin === 0;
    const [height, reached] = [HeightAt(plane, sum.x, sum.y), sum.z].map((z) => FormatNumber(z));
    const prompt = `u ends at ${InWords(u)}, and v ends at ${InWords(v)}. Both ends are on one plane. u + v ends at x = ${FormatNumber(sum.x)} and y = ${FormatNumber(sum.y)}. The plane has height ${height} there. Does u + v end on the plane?`;
    return ToPosed(numbers, restingC, seed, prompt, [
        { text: "Yes. So the plane contains the origin.", misconception: holds ? "" : "You did not add the heights of u and v." },
        { text: "No. So the plane misses the origin.", misconception: holds ? "You did not add the heights of u and v." : "" },
        { text: "Yes. Every plane keeps its sums.", misconception: "You forgot the hypothesis. Only a plane that contains the origin keeps each sum." }
    ], `u + v ends at height ${FormatNumber(u.z)} + ${FormatNumber(v.z)} = ${reached}. The plane has height ${height} there. ` +
        (holds ? "They are equal, so the height of the plane at the origin is 0." : `u and v each bring the height ${FormatNumber(plane.atOrigin)} of the plane at the origin. The plane has it once.`));
}

// The plane contains the origin only when both constants are equal.
function AskEquation(drawn: Numbers, seed: number, random: Random): PosedQuestion
{
    const numbers = Raise(drawn, DrawHeight(random));
    const { climbX, climbY, atOrigin } = numbers.plane;
    // Large enough for a plus sign on both sides.
    const left = (6 + random.Below(4)) / 10;
    const right = left - atOrigin;
    const holds = atOrigin === 0;
    const prompt = `A plane holds the points with ${FormatNumber(climbX)} · x − ${FormatNumber(-climbY)} · y + ${FormatNumber(left)} = z + ${FormatNumber(right)}. Is this plane a vector space of its own?`;
    return ToPosed(numbers, restingC, seed, prompt, [
        { text: "Yes. It contains the origin.", misconception: holds ? "" : "You did not put x = y = z = 0 in the equation." },
        { text: "Yes. Every plane is a vector space.", misconception: "You forgot the hypothesis. The plane must contain the origin." },
        { text: "No. It does not contain the origin.", misconception: holds ? "You saw the extra numbers, but they cancel." : "" }
    ], `With x = 0 and y = 0, the equation gives z = ${FormatNumber(left)} − ${FormatNumber(right)} = ${FormatNumber(atOrigin)}. The plane ${holds ? "contains" : "misses"} the origin.`);
}

interface Part
{
    words: string;
    Holds(arrow: Vector3): boolean;
    leaving: string;
}

const upperPart: Part = { words: "at height 0 or more", Holds: ({ z }) => z >= -rounding, leaving: "A negative number shows it." };
const piece: Part = {
    words: `where x and y lie from −${FormatNumber(pieceEdge)} to ${FormatNumber(pieceEdge)}`,
    Holds: ({ x, y }) => Math.max(Math.abs(x), Math.abs(y)) <= pieceEdge + rounding,
    leaving: "The number 2 shows it."
};

// Neither part is a vector space. The question is whether this one multiple shows it.
function AskMultiple(numbers: Numbers, seed: number, random: Random): PosedQuestion
{
    const { u } = Ends(numbers);
    const part = Pick(random, [upperPart, piece]);
    const c = Pick(random, part === piece ? [-1.5, -1.2, 1.2, 1.5] : [-2, -1, -0.5, 0.5, 1.5, 2]);
    const multiple = Scale(c, u);
    const stays = part.Holds(multiple);
    const prompt = `Take only the part of the plane ${part.words}. It contains the origin and u, which ends at ${InWords(u)}. Does ${FormatNumber(c)} · u show that this part is not a vector space?`;
    return ToPosed(numbers, c, seed, prompt, [
        { text: "Yes. This multiple leaves the part.", misconception: stays ? "You did not check where the multiple ends." : "" },
        { text: "No. This multiple stays in the part.", misconception: stays ? "" : "You did not check where the multiple ends." },
        { text: "No. The part contains the origin, so it is a vector space.", misconception: "You used the claim for a part. The claim speaks of a whole plane." }
    ], `${FormatNumber(c)} · u ends at ${InWords(multiple)}, ${stays ? "in" : "outside"} the part. ` +
        (stays ? `The part is still no vector space, but this multiple does not show it. ${part.leaving}` : "A vector space keeps every multiple."));
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskSum, AskEquation, AskMultiple])(DrawNumbers(seed, Draw, IsClear, fallback), seed, random);
}
