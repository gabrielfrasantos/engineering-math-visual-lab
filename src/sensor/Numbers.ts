import { fixedNumbers, Pick } from "../lesson/Draw";
import { Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { SamePoint } from "../shapes/Arrows";
import { type Matrix, Multiply } from "../shapes/Matrix";
import { FromPoint } from "../shapes/Place";

export type Three = readonly [number, number, number];

export interface Sensor
{
    // The sensor reads (1, 0, 0) as (m, n, 0) and (0, 1, 0) as (n, m, 0).
    m: number;
    n: number;
    // The sensor reads (0, 0, 1) as (0, 0, third). It is −1 for a reversed axis, or 1.
    third: number;
    // 1 for a quarter turn of the mount from x to y, −1 for one from y to x.
    turn: number;
}

// Everything that a repeat draws. All steps come from these numbers.
export interface Numbers extends Sensor
{
    // How many times its old size the third factor has with age.
    ageing: number;
    // The sign of the noise.
    noise: number;
    // The true arrow whose reading the learner sets, and the one that the learner recovers.
    read: Vector3;
    hidden: Vector3;
    // The factors of E along (1, 1, 0), (1, −1, 0) and (0, 0, 1).
    errors: Three;
    // The stretch factors of the three pose sets, the largest first.
    sets: Three[];
}

const fixed: Numbers = {
    m: 1.5, n: 0.5, third: -1, turn: 1, ageing: 1.25, noise: 1,
    read: { x: 2, y: 1, z: 1 }, hidden: { x: 1, y: 2, z: -1 },
    errors: [4, 2, 1],
    sets: [[1.2, 0.8, 0.3], [1.5, 1, 0.5], [3, 2, 0.6]]
};

// The limit of the controls for an arrow.
export const farthest = 4;

export function SensorMatrix({ m, n, third }: Sensor): Matrix
{
    return [m, n, 0, n, m, 0, 0, 0, third];
}

export function MountMatrix({ turn }: Sensor): Matrix
{
    return [0, -turn, 0, turn, 0, 0, 0, 0, 1];
}

// The mount first, then the sensor.
export function BothMatrix(sensor: Sensor): Matrix
{
    const { m, n, third, turn } = sensor;
    return [turn * n, -turn * m, 0, turn * m, -turn * n, 0, 0, 0, third];
}

export function AgedMatrix(numbers: Numbers): Matrix
{
    return BothMatrix({ ...numbers, third: numbers.third * numbers.ageing });
}

const wholeNumbers = [-2, -1, 1, 2];
const arrows = wholeNumbers.flatMap((x) => wholeNumbers.flatMap((y) => wholeNumbers.map((z): Vector3 => ({ x, y, z }))));

function IsReachable(point: Vector3): boolean
{
    return FromPoint(point).every((value) => Math.abs(value) <= farthest);
}

function PickFrom<T>(random: Random, values: readonly T[]): T
{
    return Pick(random, values as [T, ...T[]]);
}

// The reading fits on the controls and differs from the arrow, so the sensor does something.
function DrawRead(random: Random, sensor: Sensor): Vector3
{
    return PickFrom(random, arrows.filter((arrow) =>
    {
        const reading = Multiply(SensorMatrix(sensor), arrow);
        return IsReachable(reading) && !SamePoint(reading, arrow);
    }));
}

// Two known wrong results, the reading and the arrow without the mount, are different.
function DrawHidden(random: Random, sensor: Sensor, read: Vector3): Vector3
{
    return PickFrom(random, arrows.filter((arrow) =>
    {
        const reading = Multiply(BothMatrix(sensor), arrow);
        return IsReachable(reading) && !SamePoint(arrow, read) && !SamePoint(reading, Multiply(MountMatrix(sensor), arrow));
    }));
}

function DrawErrors(random: Random): Three
{
    const left = [1, 2, 3, 4, 5, 6];
    const take = () => left.splice(random.Below(left.length), 1)[0]!;
    return [take(), take(), take()];
}

function ToSet(condition: number, smallest: number): Three
{
    const largest = condition * smallest;
    const tenths = (value: number) => Math.round(10 * value) / 10;
    return [tenths(largest), tenths((largest + smallest) / 2), smallest];
}

const limits = [3, 4, 5, 6, 7, 8];

// The set with the smallest limit, one with smaller factors, and one with a larger smallest factor.
const choices: Three[][] = limits.flatMap((best) => limits.flatMap((weak) => limits.flatMap((strong) =>
    [0.4, 0.5].flatMap((smallest) => [0.1, 0.2, 0.3].flatMap((weakest) => [0.6, 0.8].flatMap((strongest): Three[][] =>
    {
        const sets = [ToSet(best, smallest), ToSet(weak, weakest), ToSet(strong, strongest)] as const;
        const isTrap = best < weak && best < strong && weak !== strong && sets[1].every((factor, i) => factor < sets[0][i]!);
        return isTrap ? [[...sets]] : [];
    }))))));

function DrawSets(random: Random): Three[]
{
    const [best, weak, strong] = PickFrom(random, choices) as [Three, Three, Three];
    const place = random.Below(3);
    const others = random.Below(2) === 0 ? [weak, strong] : [strong, weak];
    return others.toSpliced(place, 0, best);
}

export function DrawAll(seed: number): Numbers
{
    if (seed === fixedNumbers)
        return fixed;

    const random = new Random(seed);
    const [sum, difference] = PickFrom(random, [[2, 1], [3, 1], [3, 2], [2.5, 1.5]] as const);
    const sign = () => Pick(random, [-1, 1]);
    const sensor: Sensor = { m: (sum + difference) / 2, n: (sum - difference) / 2, third: sign(), turn: sign() };
    const read = DrawRead(random, sensor);
    return {
        ...sensor, ageing: Pick(random, [0.75, 1.25]), noise: sign(), read, hidden: DrawHidden(random, sensor, read),
        errors: DrawErrors(random), sets: DrawSets(random)
    };
}

// The place of the smallest limit on the growth of a relative error.
export function BestSet(sets: readonly Three[]): number
{
    const conditions = sets.map(ConditionOf);
    return conditions.indexOf(Math.min(...conditions));
}

export function ConditionOf([largest, , smallest]: Three): number
{
    return largest / smallest;
}
