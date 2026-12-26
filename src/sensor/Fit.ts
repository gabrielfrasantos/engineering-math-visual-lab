import type { Vector3 } from "../lesson/Scene";
import { Add, Combine, Dot, Scale } from "../shapes/Arrows";
import { FromPoint } from "../shapes/Place";
import type { Numbers } from "./Numbers";

export const poses: readonly [Vector3, Vector3, Vector3] = [{ x: 0, y: 1, z: 0 }, { x: 0, y: 1, z: 1 }, { x: 0, y: 0, z: 1 }];

// A point holds one number for each pose. The fit (b, c) gives the numbers b, b + c and c.
export const fitArrows: readonly [Vector3, Vector3] = [{ x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: 1 }];

// b and c.
export type Fit = readonly [number, number];

// The noise is perpendicular to the plane of all fits, so it leaves the closest fit as it is.
const noise: Vector3 = { x: 0.25, y: -0.25, z: 0.25 };

export function ClosestFit({ third, ageing }: Numbers): Fit
{
    return [0, third * ageing];
}

export function FittedReadings(fit: Fit): Vector3
{
    return Combine(fit, ...fitArrows);
}

export function NoisyReadings(numbers: Numbers): Vector3
{
    return Add(FittedReadings(ClosestFit(numbers)), Scale(numbers.noise, noise));
}

// What the fit leaves over, one number for each pose.
export function ErrorsOf(numbers: Numbers, fit: Fit): Vector3
{
    return Add(NoisyReadings(numbers), Scale(-1, FittedReadings(fit)));
}

export function SumOfSquares(errors: Vector3): number
{
    return Dot(errors, errors);
}

// The place of the only reading that the fit misses. Undefined for any other fit.
export function OnlyMiss(numbers: Numbers, fit: Fit): number | undefined
{
    const missed = FromPoint(ErrorsOf(numbers, fit)).flatMap((error, i) => (error === 0 ? [] : [i]));
    return missed.length === 1 ? missed[0] : undefined;
}
