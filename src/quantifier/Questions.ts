import { fixedNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type Question, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { CornerDistance, InWords, wall } from "../shapes/Place";

// The largest radius in tenths that misses the corners, and the smallest that reaches them.
export const shortRadius = 1.7;
export const reachingRadius = 1.8;

export interface Numbers
{
    corner: Vector3;
    radius: number;
    count: number;
    drawing: number;
    // The distance that a check compares with.
    limit: number;
}

export interface CornerQuestion
{
    numbers: Numbers;
    question: Question;
}

const fallback: Numbers = { corner: { x: wall, y: wall, z: wall }, radius: reachingRadius, count: 100, drawing: 1, limit: 1.4 };

function Draw(seed: number): Numbers
{
    if (seed === fixedNumbers)
        return fallback;

    const random = new Random(seed);
    const side = () => (random.Below(2) === 0 ? wall : -wall);
    return {
        corner: { x: side(), y: side(), z: side() },
        radius: Pick(random, [1.8, 1.9, 2]),
        count: Pick(random, [50, 100, 150, 200]),
        drawing: 1 + random.Below(99),
        limit: Pick(random, [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7])
    };
}

function Ask(seed: number, prompt: string, answers: Answer[], fact: string): Question
{
    return { seed, prompt, answers, right: RightAnswer(answers), fact };
}

function CornerFact(numbers: Numbers): string
{
    return `The corner ${InWords(numbers.corner)} is ${FormatNumber(CornerDistance())} from the centre. `;
}

function AskEndEvery(numbers: Numbers, seed: number): Question
{
    const limit = FormatNumber(numbers.limit);
    const farther = ` farther than ${limit}.`;
    return Ask(seed, `Claim: “Every point of the box is at most ${limit} from the centre.” What is the least that you must show to prove it false?`,
        [
            { text: "Most points of the box are" + farther, misconception: "You read “not every” as “most are not”." },
            { text: "One point of the box is" + farther, misconception: "" },
            { text: "Every point of the box is" + farther, misconception: "You read “not every” as “none”." }
        ],
        CornerFact(numbers) + "This one point ends the claim.");
}

function AskProveSome(numbers: Numbers, seed: number): Question
{
    const limit = FormatNumber(numbers.limit);
    const farther = ` farther than ${limit}.`;
    return Ask(seed, `Claim: “Some point of the box is farther than ${limit} from the centre.” What is the least that you must show to prove it true?`,
        [
            { text: "One point of the box is" + farther, misconception: "" },
            { text: "Most points of the box are" + farther, misconception: "You read “some” as “most”." },
            { text: "Every point of the box is" + farther, misconception: "You read “some” as “every”." }
        ],
        CornerFact(numbers) + "This one point proves the claim.");
}

function AskEndSome(numbers: Numbers, seed: number): Question
{
    const { count } = numbers;
    const radius = FormatNumber(numbers.radius);
    return Ask(seed, `The ball has radius ${radius}. Claim: “Some point of the box is outside the ball.” ${count} random points of the box are all in the ball. What proves the claim false?`,
        [
            { text: "One point of the box in the ball.", misconception: "You used one example against a “some” claim." },
            { text: `The ${count} random points in the ball.`, misconception: "You treated examples as a proof." },
            { text: "An argument that every point of the box is in the ball.", misconception: "" }
        ],
        `No point of the box is farther from the centre than a corner: ${FormatNumber(CornerDistance())}. The ball reaches ${radius}. This argument covers every point.`);
}

export function PosePrediction(seed: number): CornerQuestion
{
    const numbers = Draw(seed);
    const { count, corner } = numbers;
    const prompt = `The ball has radius ${FormatNumber(numbers.radius)}. A computer drew ${count} random points of the box. All ${count} are in the ball. What do these ${count} points alone prove?`;
    const fact = `One point in the ball proves “at least one”. The same ${count} points are also in a ball of radius ${FormatNumber(shortRadius)},` +
        ` but the corner ${InWords(corner)} is not: its distance is ${FormatNumber(CornerDistance())}.`;
    const answers = [
        { text: "Every point of the box is in the ball.", misconception: "You treated examples as a proof." },
        { text: "Most points of the box are in the ball.", misconception: "You treated a sample as a count of all points." },
        { text: "At least one point of the box is in the ball.", misconception: "" },
        { text: "Nothing.", misconception: "You missed what one example proves." }
    ];
    return { numbers, question: Ask(seed, prompt, answers, fact) };
}

export function PoseCheck(seed: number): CornerQuestion
{
    const numbers = Draw(seed);
    const ask = Pick(new Random(Opposite(seed)), [AskEndEvery, AskProveSome, AskEndSome]);
    return { numbers, question: ask(numbers, seed) };
}
