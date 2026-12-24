import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { origin, type Vector3 } from "../lesson/Scene";
import { FromPoint, InWords, Locate, wall } from "../shapes/Place";

type Given = "inBox" | "outsideBox" | "inBall" | "outsideBall";
type Axis = keyof Vector3;

interface Numbers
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
const axes: readonly [Axis, Axis, Axis] = ["x", "y", "z"];
const fallback: Numbers = {
    radius: 1,
    corner: { x: 0.9, y: 0.9, z: 0.3 },
    outside: { x: 1.3, y: 0.2, z: 0.4 },
    inside: { x: 0.2, y: -0.1, z: 0.3 }
};

function PickSigned(random: Random, sizes: readonly [number, ...number[]]): number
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

const prompts: Record<Given, string> = {
    inBox: "A point is in the box. You do not see where. Is it in the ball?",
    outsideBox: "A point is outside the box. You do not see where. Is it in the ball?",
    inBall: "A point is in the ball. You do not see where. Is it in the box?",
    outsideBall: "A point is outside the ball. You do not see where. Is it in the box?"
};

// For the answers "Always", "For some points" and "Never". The empty one belongs to the right answer.
const misconceptions: Record<Given, readonly [string, string, string]> = {
    inBox: ["You read the claim backwards.", "", "You treated the ball and the box as two separate places."],
    outsideBox: ["You treated the outside of the box as a part of the ball.", "You missed the contrapositive.", ""],
    inBall: ["", "You treated a promise for every point as a promise for some points.", "You treated the ball and the box as two separate places."],
    outsideBall: ["You treated the box as all of space.", "", "You used the inverse. The claim says nothing about a point outside the ball."]
};

function Fact(given: Given, numbers: Numbers): string
{
    const { corner, outside } = numbers;
    const radius = FormatNumber(numbers.radius);
    switch (given)
    {
        case "inBox":
            return `The point ${InWords(corner)} is in the box, but its distance from the centre is ${FormatNumber(Locate(corner, numbers.radius).distance)}` +
                ` and the radius is ${radius}. The centre is in both.`;
        case "outsideBox":
            return `A point outside the box is more than 1 from the centre. The ball ends at ${radius}.`;
        case "inBall":
            return `No point of the ball is more than ${radius} from the centre. The walls are at 1.`;
        case "outsideBall":
            return `The point ${InWords(corner)} is outside the ball and in the box. The point ${InWords(outside)} is outside both.`;
    }
}

// The scene shows this point after the answer.
function ShownPoint(given: Given, numbers: Numbers): Vector3
{
    if (given === "outsideBox")
        return numbers.outside;
    return given === "inBall" ? numbers.inside : numbers.corner;
}

function Pose(given: Given, seed: number): PosedQuestion
{
    const numbers = DrawNumbers(seed, Draw, IsClear, fallback);
    const [always, some, never] = misconceptions[given];
    const answers: Answer[] = [{ text: "Always.", misconception: always }, { text: "For some points, but not for all.", misconception: some }, { text: "Never.", misconception: never }];
    return {
        values: [...FromPoint(ShownPoint(given, numbers)), numbers.radius],
        question: {
            seed,
            prompt: `The ball has radius ${FormatNumber(numbers.radius)} and fits in the box. ${prompts[given]}`,
            answers,
            right: RightAnswer(answers),
            fact: Fact(given, numbers)
        }
    };
}

export function PosePrediction(seed: number): PosedQuestion
{
    return Pose("inBox", seed);
}

export function PoseCheck(seed: number): PosedQuestion
{
    return Pose(Pick(new Random(Opposite(seed)), ["outsideBox", "inBall", "outsideBall"]), seed);
}
