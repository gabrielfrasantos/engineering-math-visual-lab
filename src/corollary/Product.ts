import type { Vector3 } from "../lesson/Scene";
import { Add } from "../shapes/Arrows";

// The rounding of the numbers is far smaller, and the smallest difference between two tenths-products is far larger.
const rounding = 1e-9;

// The products of two arrows and of their sum, each arrow with itself.
export interface Numbers
{
    uv: number;
    uu: number;
    vv: number;
    sum: number;
}

export function DotProduct(u: Vector3, v: Vector3, zIsPositive: boolean): number
{
    return u.x * v.x + u.y * v.y + (zIsPositive ? 1 : -1) * u.z * v.z;
}

export function Measure(u: Vector3, v: Vector3, zIsPositive: boolean): Numbers
{
    const sum = Add(u, v);
    return { uv: DotProduct(u, v, zIsPositive), uu: DotProduct(u, u, zIsPositive), vv: DotProduct(v, v, zIsPositive), sum: DotProduct(sum, sum, zIsPositive) };
}

// Undefined when the product of the arrow with itself is below 0.
export function LengthOf(square: number): number | undefined
{
    return square < -rounding ? undefined : Math.sqrt(Math.max(0, square));
}

export function TheoremHolds({ uv, uu, vv }: Numbers): boolean
{
    return uv * uv <= uu * vv + rounding;
}

// One side of the triangle against the other two.
export interface Comparison
{
    side: "u" | "v" | "u + v";
    length: number;
    others: number;
    holds: boolean;
}

// The side that breaks the rule, or u + v when no side does. Undefined when a side has no length.
export function CompareSides({ uu, vv, sum }: Numbers): Comparison | undefined
{
    const [u, v, both] = [uu, vv, sum].map(LengthOf);
    if (u === undefined || v === undefined || both === undefined)
        return undefined;

    const Compare = (side: Comparison["side"], length: number, others: number): Comparison => ({ side, length, others, holds: length <= others + rounding });
    const comparisons = [Compare("u + v", both, u + v), Compare("u", u, v + both), Compare("v", v, u + both)];
    return comparisons.find((each) => !each.holds) ?? comparisons[0];
}
