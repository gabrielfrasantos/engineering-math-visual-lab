import { fixedNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type Question, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { CornerDistance, InWords, wall } from "../shapes/Place";
import { CountInBall, DrawPoints } from "./Sample";

// The largest radius in tenths that misses the corners, and the smallest that reaches them.
export const shortRadius = 1.7;
export const reachingRadius = 1.8;

export interface Numbers
{
    corner: Vector3;
    radius: number;
    count: number;
    drawing: number;
}

export interface CornerQuestion
{
    numbers: Numbers;
    question: Question;
    // True when a point outside the ball is an example for the claim, and not a counterexample.
    asksSome?: boolean;
}

const fallback: Numbers = { corner: { x: wall, y: wall, z: wall }, radius: reachingRadius, count: 100, drawing: 1 };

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
        drawing: 1 + random.Below(99)
    };
}

function Ask(seed: number, prompt: string, answers: Answer[], fact: string): Question
{
    return { seed, prompt, answers, right: RightAnswer(answers), fact };
}

// The limits keep their distance from the corner, which is 1.732 away.
const shortLimits = [1.2, 1.3, 1.4, 1.5, 1.6] as const;
const longLimits = [1.8, 1.9, 2] as const;

function CornerFact(corner: Vector3, limit: number): string
{
    return `The corner ${InWords(corner)} is ${FormatNumber(CornerDistance())} from the centre, ${CornerDistance() > limit ? "farther than" : "within"} ${FormatNumber(limit)}. `;
}

const boxWords = `The box holds every point with x, y and z from −${FormatNumber(wall)} to ${FormatNumber(wall)}. `;
const noFarther = "No point of the box is farther than a corner, so ";

// The scene shows the ball of the claim after the answer.
function ToCheck(numbers: Numbers, limit: number, question: Question): CornerQuestion
{
    return { numbers: { ...numbers, radius: limit }, question };
}

function AskEvery(numbers: Numbers, seed: number, random: Random): CornerQuestion
{
    const { corner, count } = numbers;
    const isTrue = random.Below(2) === 0;
    const limit = Pick(random, isTrue ? longLimits : shortLimits);
    const missedCorner = "You missed the corners. They are farther away.";
    const answers = [
        { text: "It is false. One point shows it.", misconception: isTrue ? "You expected a point that is too far. No point of the box is." : "" },
        { text: "It is false. Most points of the box show it.", misconception: "You read “not every” as “most are not”." },
        { text: `It is true. ${count} random points that obey it show it.`, misconception: "You treated examples as a proof." },
        { text: "It is true. An argument about every point shows it.", misconception: isTrue ? "" : missedCorner }
    ];
    return ToCheck(numbers, limit, Ask(seed, `${boxWords}Claim: “Every point of the box is at most ${FormatNumber(limit)} from the centre.” Is the claim true, and what shows it?`, answers,
        CornerFact(corner, limit) + (isTrue ? noFarther + "this argument covers every point." : "This one point ends the claim.")));
}

function AskSome(numbers: Numbers, seed: number, random: Random): CornerQuestion
{
    const { corner, count } = numbers;
    const isTrue = random.Below(2) === 0;
    const limit = Pick(random, isTrue ? shortLimits : longLimits);
    const answers = [
        { text: "It is true. One point shows it.", misconception: isTrue ? "" : "You expected a point that is far enough. No point of the box is." },
        { text: "It is true only if every point of the box is that far.", misconception: "You read “some” as “every”." },
        { text: `It is false. ${count} random points that are nearer show it.`, misconception: "You treated examples as a proof." },
        { text: "It is false. An argument about every point shows it.", misconception: isTrue ? "You missed the corners. They are far enough." : "" }
    ];
    const posed = ToCheck(numbers, limit, Ask(seed, `${boxWords}Claim: “Some point of the box is farther than ${FormatNumber(limit)} from the centre.” Is the claim true, and what shows it?`, answers,
        CornerFact(corner, limit) + (isTrue ? "This one point proves the claim." : noFarther + "the argument covers every point.")));
    return { ...posed, asksSome: true };
}

// The points of the scene, so the learner can count them after the answer.
function AskCount(numbers: Numbers, seed: number, random: Random): CornerQuestion
{
    const { corner, count, drawing } = numbers;
    const limit = Pick(random, [1.2, 1.3, 1.4, shortRadius, reachingRadius, 1.9]);
    const near = CountInBall(DrawPoints(drawing, count), limit);
    const far = count - near;
    const answers = [
        { text: "The claim is true.", misconception: far > 0 ? "You read “most” as “every”." : "You treated examples as a proof." },
        { text: "The claim is false.", misconception: far > 0 ? "" : "You ended the claim without a counterexample. None of these points is one." },
        { text: "Neither. These points leave the claim open.", misconception: far > 0 ? "You missed what one counterexample does." : "" }
    ];
    const settled = CornerDistance() > limit ? "This one point ends the claim." : noFarther + "an argument proves the claim.";
    const open = `Every one of these points obeys the claim, but the box has more points. ${CornerFact(corner, limit)}${settled}`;
    return ToCheck(numbers, limit, Ask(seed, `A computer drew ${count} random points of the box. ${near} of them are at most ${FormatNumber(limit)} from the centre. Claim: “Every point of the box is at most ${FormatNumber(limit)} from the centre.” What do these points alone show?`,
        answers, far > 0 ? `Counterexamples among the ${count} points: ${far}. One is enough.` : open));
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
    const random = new Random(Opposite(seed));
    return Pick(random, [AskEvery, AskSome, AskCount])(Draw(seed), seed, random);
}
