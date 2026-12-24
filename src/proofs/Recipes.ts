import type { Vector3 } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { EndOn, type Plane } from "../shapes/Plane";
import { ToPoint } from "../shapes/Place";

// The numbers move in tenths and the rounding is far smaller.
const rounding = 1e-9;

// How many times to go along u, along v and along w, as x, y and z.
export type Recipe = Vector3;

export interface Arrows
{
    u: Vector3;
    v: Vector3;
    w: Vector3;
}

export interface Routes
{
    arrows: Arrows;
    first: Recipe;
    second: Recipe;
    // The second recipe minus the first.
    loop: Recipe;
    // How far w is above the plane of u and v.
    lift: number;
}

export const plane: Plane = { climbX: -0.5, climbY: -0.5, atOrigin: 0 };
const u = EndOn(plane, 0.6, 0);
const v = EndOn(plane, 0, 0.6);

export function Reach(arrows: Arrows, recipe: Recipe): Vector3
{
    return Add(Add(Scale(recipe.x, arrows.u), Scale(recipe.y, arrows.v)), Scale(recipe.z, arrows.w));
}

// The values are the first recipe, how much of w to swap, the numbers that build w, and the lift of w.
export function ToRoutes(values: readonly number[]): Routes
{
    const [swap, alongU, alongV, lift] = values.slice(3) as [number, number, number, number];
    const onPlane = Add(Scale(alongU, u), Scale(alongV, v));
    const first = ToPoint(values);
    const loop = { x: swap * alongU, y: swap * alongV, z: -swap };
    return { arrows: { u, v, w: { ...onPlane, z: onPlane.z + lift } }, first, second: Add(first, loop), loop, lift };
}

export function IsZero({ x, y, z }: Vector3): boolean
{
    return Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < rounding;
}

// u and v never lie on one line, so only a lifted w leaves (0, 0, 0) alone at the origin.
export function OnlyZeroReachesOrigin({ lift }: Routes): boolean
{
    return lift > rounding;
}
