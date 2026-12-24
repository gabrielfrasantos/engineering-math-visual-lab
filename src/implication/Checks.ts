import { Pick } from "../lesson/Draw";
import { FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { origin, type Vector3 } from "../lesson/Scene";
import { CornerDistance, FromPoint, InWords, Locate, wall } from "../shapes/Place";
import { axes, DrawPlaces, PickSigned } from "./Questions";

type Misconceptions = readonly [string, string, string];

// One place of the point, and what each answer means there. The empty misconception belongs to the right answer.
interface Case
{
    // The number that the question gives.
    given: number;
    point: Vector3;
    misconceptions: Misconceptions;
    fact: string;
}

const always = "Always.";
const some = "For some points, but not for all.";
const never = "Never.";
const separate = "You treated the ball and the box as two separate places.";
const backwards = "You read the claim backwards. A point in the box can be outside the ball.";

interface PastCorner
{
    distance: number;
    sizes: readonly [number, number, number];
}

// Each distance is exact in tenths.
const pastCorners: readonly [PastCorner, ...PastCorner[]] = [{ distance: 1.8, sizes: [1.2, 1.2, 0.6] }, { distance: 1.9, sizes: [1.5, 1, 0.6] }, { distance: 2.1, sizes: [1.4, 1.4, 0.7] }];

function Setting(radius: number): string
{
    return `The box holds every point with x, y and z from −${FormatNumber(wall)} to ${FormatNumber(wall)}. The ball has the same centre and radius ${FormatNumber(radius)}, so it fits in the box. `;
}

function Tenths(random: Random, first: number, last: number): number
{
    return (first + random.Below(last - first + 1)) / 10;
}

function OnAxis(random: Random, size: number): Vector3
{
    return { ...origin, [Pick(random, axes)]: PickSigned(random, [size]) };
}

function Pose(seed: number, radius: number, { point, misconceptions, fact }: Omit<Case, "given">, prompt: string, texts: readonly [string, string, string]): PosedQuestion
{
    const answers = texts.map((text, i): Answer => ({ text, misconception: misconceptions[i]! }));
    return { values: [...FromPoint(point), radius], question: { seed, prompt: Setting(radius) + prompt, answers, right: RightAnswer(answers), fact } };
}

// The number of tenths is the radius of the ball.
type DrawCase = (random: Random, tenths: number) => Case;

const InBallByDistance: DrawCase = (random, tenths) =>
{
    const given = Tenths(random, 3, tenths - 1);
    return {
        given,
        point: OnAxis(random, given),
        misconceptions: ["", "You treated a promise for every point as a promise for some points.", separate],
        fact: `The distance is less than ${FormatNumber(tenths / 10)}, so the point is in the ball. The claim puts it in the box.`
    };
};

const BeforeWalls: DrawCase = (random, tenths) =>
{
    const given = Tenths(random, tenths + 1, 9);
    return {
        given,
        point: OnAxis(random, given),
        misconceptions: ["", "You stopped at the claim. Here the distance decides.", "You used the inverse. The claim says nothing about a point outside the ball."],
        fact: `The point is outside the ball, so the claim says nothing about it. But its distance is less than ${FormatNumber(wall)}, and each wall is ${FormatNumber(wall)} away.`
    };
};

const PastWalls: DrawCase = (random) =>
{
    const given = Tenths(random, 11, 15);
    return {
        given,
        point: OnAxis(random, given),
        misconceptions: ["You missed the walls. Straight along an axis, the point is behind one.", "", "You treated the box as a ball. Its corners are farther away than its walls."],
        fact: `Straight along an axis, the point is behind a wall. Straight to a corner, its x, y and z have only the size ${FormatNumber(given / Math.sqrt(3))}, so it is in the box.`
    };
};

const PastCorners: DrawCase = (random) =>
{
    const { distance, sizes } = Pick(random, pastCorners);
    const [x, y, z] = sizes.map((size) => PickSigned(random, [size])) as [number, number, number];
    return {
        given: distance,
        point: { x, y, z },
        misconceptions: ["You missed the walls.", "You made the box larger than it is.", ""],
        fact: `No point of the box is farther from the centre than a corner, and a corner is at ${FormatNumber(CornerDistance())}.`
    };
};

function AskDistance(seed: number, random: Random): PosedQuestion
{
    const tenths = 5 + random.Below(6);
    const near = tenths <= 8 ? Pick(random, [InBallByDistance, BeforeWalls]) : InBallByDistance;
    const drawn = Pick(random, [near, PastWalls, PastCorners])(random, tenths);
    return Pose(seed, tenths / 10, drawn, `A point is ${FormatNumber(drawn.given)} from the centre. You do not see its direction. Is it in the box?`, [always, some, never]);
}

// The next cases give the largest size among x, y and z. The distance lies between it and √3 times it.
function Farthest(size: number): string
{
    return FormatNumber(size * Math.sqrt(3));
}

function ToCorner(random: Random, size: number): Vector3
{
    const [x, y, z] = axes.map(() => PickSigned(random, [size])) as [number, number, number];
    return { x, y, z };
}

const OutsideBox: DrawCase = (random) =>
{
    const given = Tenths(random, 11, 14);
    return {
        given,
        point: OnAxis(random, given),
        misconceptions: ["You treated the outside of the box as a part of the ball.", "You missed the contrapositive.", ""],
        fact: "The point is outside the box. The contrapositive of the claim says that it is outside the ball."
    };
};

const OnlyInBox: DrawCase = (random, tenths) =>
{
    const given = Tenths(random, tenths + 1, 9);
    return {
        given,
        point: OnAxis(random, given),
        misconceptions: [backwards, "You missed that a point is at least as far away as its largest number.", ""],
        fact: `The point is in the box, and there the claim says nothing about the ball. Its distance is at least ${FormatNumber(given)}, and the ball ends at ${FormatNumber(tenths / 10)}.`
    };
};

const Undecided: DrawCase = (random, tenths) =>
{
    // From 0.4 on, the farthest distance clears the radius.
    const given = Math.max(4, tenths - 1 - random.Below(2)) / 10;
    return {
        given,
        point: ToCorner(random, given),
        misconceptions: [backwards, "", "You took the farthest case for every case. The other two numbers can be 0."],
        fact: `With 0 for the other two numbers, the distance is ${FormatNumber(given)}: in the ball. With the same size for all three, it is ${Farthest(given)}: outside the ball.`
    };
};

const InBallBySize: DrawCase = (random, tenths) =>
{
    const given = Tenths(random, 1, Math.floor((tenths - 0.5) / Math.sqrt(3)));
    return {
        given,
        point: ToCorner(random, given),
        misconceptions: ["", "You did not check the farthest case.", separate],
        fact: `In the farthest case, all three numbers have this size. The distance is then ${Farthest(given)}, and the ball ends at ${FormatNumber(tenths / 10)}.`
    };
};

function AskLargest(seed: number, random: Random): PosedQuestion
{
    const tenths = 5 + random.Below(6);
    const outside = tenths <= 8 ? Pick(random, [OutsideBox, OnlyInBox]) : OutsideBox;
    const drawn = Pick(random, [outside, Undecided, InBallBySize])(random, tenths);
    return Pose(seed, tenths / 10, drawn, `The largest size among x, y and z of a point is ${FormatNumber(drawn.given)}. A size has no sign. Is the point in the ball?`, [always, some, never]);
}

function ConverseCase(point: Vector3, radius: number): Omit<Case, "given">
{
    const { distance, reach, inBall, inBox } = Locate(point, radius);
    const [toBall, toBox] = ["You put the point " + (inBall ? "outside" : "in") + " the ball.", "You put the point " + (inBox ? "outside" : "in") + " the box."];
    const fact = `The largest size of its numbers is ${FormatNumber(reach)}, so it is ${inBox ? "in" : "outside"} the box. ` +
        `Its distance is ${FormatNumber(distance)} and the radius is ${FormatNumber(radius)}, so it is ${inBall ? "in" : "outside"} the ball.`;
    if (!inBox)
        return { point, fact, misconceptions: ["You asked for the “then” part, but the “if” part is false here.", toBox, ""] };
    return { point, fact, misconceptions: inBall ? [toBall, "", toBox] : ["", toBall, toBox] };
}

function AskConverse(seed: number, random: Random): PosedQuestion
{
    const { radius, corner, outside, inside } = DrawPlaces(seed);
    const point = Pick(random, [corner, outside, inside]);
    return Pose(seed, radius, ConverseCase(point, radius), `The converse of the claim: “If a point is in the box, it is in the ball.” What does the point ${InWords(point)} show about the converse?`,
        ["It breaks the converse.", "It obeys the converse: both parts are true.", "It obeys the converse: the “if” part is false."]);
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskDistance, AskLargest, AskConverse])(seed, random);
}
