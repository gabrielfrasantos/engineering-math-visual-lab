import { DrawNumbers, Pick } from "../lesson/Draw";
import type { Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { Miss, type Plane } from "../shapes/Plane";

// u is (1, 0, climbX) and v is (0, 1, climbY), so both are on this plane through the origin.
export type Slopes = readonly [climbX: number, climbY: number];

// How many times to go along u, along v and along w.
export type Recipe = readonly [number, number, number];

export interface Arrows
{
    u: Vector3;
    v: Vector3;
    w: Vector3;
}

const fallback: Slopes = [0.5, 0.5];
const slopes = [-1, -0.5, 0, 0.5, 1] as const;
// A drawn arrow is not longer than about this in each direction.
const reachShown = 2;

// Leaves the plane of u and v for every draw.
export const upright: Vector3 = { x: 0, y: 0, z: 1 };

function Draw(random: Random): Slopes
{
    return [Pick(random, slopes), Pick(random, slopes)];
}

// Without a slope, u, v and the upright arrow are perpendicular, and one wrong hypothesis would look right.
function HasSlope([climbX, climbY]: Slopes): boolean
{
    return climbX !== 0 || climbY !== 0;
}

export function DrawSlopes(seed: number): Slopes
{
    return DrawNumbers(seed, Draw, HasSlope, fallback);
}

export function ToPlane([climbX, climbY]: Slopes): Plane
{
    return { climbX, climbY, atOrigin: 0 };
}

export function ToArrows([climbX, climbY]: Slopes, w: Vector3): Arrows
{
    return { u: { x: 1, y: 0, z: climbX }, v: { x: 0, y: 1, z: climbY }, w };
}

export function SumOfBoth(slopes: Slopes): Vector3
{
    return { x: 1, y: 1, z: slopes[0] + slopes[1] };
}

export function Reach({ u, v, w }: Arrows, [alongU, alongV, alongW]: Recipe): Vector3
{
    return Add(Add(Scale(alongU, u), Scale(alongV, v)), Scale(alongW, w));
}

// For a w on the plane: a · u + b · v = w. The first two numbers of u and v make a and b easy to read.
export function PartsOnPlane(w: Vector3): readonly [number, number]
{
    return [w.x, w.y];
}

// For a w outside the plane: a recipe for a point straight above or below the origin. No recipe of u and v alone reaches it.
export function RecipeOutside(plane: Plane, w: Vector3): Recipe
{
    let share = 1;
    while (Math.abs(share * Miss(plane, w)) > reachShown)
        share /= 2;
    return [-share * w.x, -share * w.y, share];
}
