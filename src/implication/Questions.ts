import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import type { Random } from "../lesson/Random";
import { origin, type Vector3 } from "../lesson/Scene";
import { FromPoint, InWords, Locate, wall } from "../shapes/Place";

type Axis = keyof Vector3;

export interface Numbers
{
    radius: number;
    // In the box and outside the ball.
    corner: Vector3;
    // Outside both.
    outside: Vector3;
    // In both.
    inside: Vector3;
}

const margin = 0.1;
export const axes: readonly [Axis, Axis, Axis] = ["x", "y", "z"];
const fallback: Numbers = {
    radius: 1,
    corner: { x: 0.9, y: 0.9, z: 0.3 },
    outside: { x: 1.3, y: 0.2, z: 0.4 },
    inside: { x: 0.2, y: -0.1, z: 0.3 }
};

export function PickSigned(random: Random, sizes: readonly [number, ...number[]]): number
{
    const size = Pick(random, sizes);
    return random.Below(2) === 0 ? size : -size;
}

function Draw(random: Random): Numbers
{
    const nearCentre = [0.1, 0.2, 0.3] as const;
    const radius = Pick(random, [0.5, 0.6, 0.7, 0.8, 0.9, 1]);
    const numbers: Numbers = { radius, corner: { ...origin }, outside: { ...origin }, inside: { ...origin } };
    for (const axis of axes)
    {
        numbers.corner[axis] = PickSigned(random, [0.7, 0.8, 0.9]);
        numbers.outside[axis] = PickSigned(random, nearCentre);
        numbers.inside[axis] = PickSigned(random, nearCentre);
    }
    const behindWall = PickSigned(random, [1.2, 1.3, 1.4]);
    numbers.outside[Pick(random, axes)] = behindWall;
    return numbers;
}

function IsAt(point: Vector3, radius: number, inBall: boolean, inBox: boolean): boolean
{
    const place = Locate(point, radius);
    return place.inBall === inBall && place.inBox === inBox && Math.abs(place.distance - radius) >= margin && Math.abs(place.reach - wall) >= margin / 2;
}

function IsClear(numbers: Numbers): boolean
{
    const { radius, corner, outside, inside } = numbers;
    return IsAt(corner, radius, false, true) && IsAt(outside, radius, false, false) && IsAt(inside, radius, true, true);
}

export function DrawPlaces(seed: number): Numbers
{
    return DrawNumbers(seed, Draw, IsClear, fallback);
}

// "A point is in the box. Is it in the ball?" The learner meets the converse.
export function PosePrediction(seed: number): PosedQuestion
{
    const { radius, corner } = DrawPlaces(seed);
    const answers: Answer[] = [
        { text: "Always.", misconception: "You read the claim backwards." },
        { text: "For some points, but not for all.", misconception: "" },
        { text: "Never.", misconception: "You treated the ball and the box as two separate places." }
    ];
    return {
        values: [...FromPoint(corner), radius],
        question: {
            seed,
            prompt: `The ball has radius ${FormatNumber(radius)} and fits in the box. A point is in the box. You do not see where. Is it in the ball?`,
            answers,
            right: RightAnswer(answers),
            fact: `The point ${InWords(corner)} is in the box, but its distance from the centre is ${FormatNumber(Locate(corner, radius).distance)} and the radius is ${FormatNumber(radius)}. The centre is in both.`
        }
    };
}
