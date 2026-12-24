import { DrawNumbers, fixedNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { Add, Scale } from "../shapes/Arrows";
import { InWords } from "../shapes/Place";
import { EndOn, type Plane } from "./Plane";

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
const leaves = "No. A multiple of one of its arrows leaves it.";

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
    return { values: [...u, ...v, c, plane.climbX, plane.climbY, plane.atOrigin], question: { seed, prompt, answers, right: RightAnswer(answers), fact } };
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

function AskAxiom(numbers: Numbers, seed: number): PosedQuestion
{
    const { u, v } = Ends(numbers);
    return ToPosed(numbers, restingC, seed, "The plane contains the origin. In space, the axiom u + v = v + u holds. What shows that it holds on the plane too?", [
        { text: "100 random pairs of arrows of the plane obey it.", misconception: "You treated examples as a proof." },
        { text: "Every arrow of the plane is an arrow of space.", misconception: "" },
        { text: "The plane contains the origin.", misconception: "You used the hypothesis where the axiom does not need it. The axiom holds for every pair of arrows, on any plane." }
    ], `What holds for every arrow of space holds for the arrows of the plane. Here, u + v and v + u both end at ${InWords(Add(u, v))}.`);
}

function AskPiece(numbers: Numbers, seed: number): PosedQuestion
{
    const { u } = Ends(numbers);
    const c = 2;
    const edge = FormatNumber(pieceEdge);
    return ToPosed(numbers, c, seed, `Take only the piece of the plane where x and y lie from −${edge} to ${edge}. It contains the origin. Is this piece a vector space of its own?`, [
        { text: "Yes. It contains the origin.", misconception: "You used the claim for a piece. The claim speaks of a whole plane." },
        { text: "Yes. It is a part of a vector space.", misconception: "You treated every part of a vector space as a vector space." },
        { text: leaves, misconception: "" }
    ], `u ends at ${InWords(u)}, on the piece. ${c} · u ends at ${InWords(Scale(c, u))}: its x is more than ${edge}.`);
}

function AskUpperPart(numbers: Numbers, seed: number): PosedQuestion
{
    const { u } = Ends(numbers);
    const c = -1;
    return ToPosed(numbers, c, seed, "Take only the part of the plane at height 0 or more. It contains the origin. The sum of two of its arrows never leaves it. Is this part a vector space of its own?", [
        { text: leaves, misconception: "" },
        { text: "Yes. It contains the origin.", misconception: "You used the claim for a part. The claim speaks of a whole plane." },
        { text: "Yes. Its sums stay in it, so its multiples do too.", misconception: "You forgot the negative numbers." }
    ], `u ends at height ${FormatNumber(u.z)}. ${FormatNumber(c)} · u ends at height ${FormatNumber(c * u.z)}, below 0.`);
}

export function PoseCheck(seed: number): PosedQuestion
{
    const ask = Pick(new Random(Opposite(seed)), [AskAxiom, AskPiece, AskUpperPart]);
    return ask(DrawNumbers(seed, Draw, IsClear, fallback), seed);
}
