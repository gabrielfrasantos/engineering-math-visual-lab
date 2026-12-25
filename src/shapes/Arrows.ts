import type { Vector3 } from "../lesson/Scene";

// The numbers move in halves and tenths, and the rounding is far smaller.
const rounding = 1e-9;

export const basis: readonly [Vector3, Vector3, Vector3] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];

export function Add(u: Vector3, v: Vector3): Vector3
{
    return { x: u.x + v.x, y: u.y + v.y, z: u.z + v.z };
}

export function Scale(c: number, u: Vector3): Vector3
{
    return { x: c * u.x, y: c * u.y, z: c * u.z };
}

export function Dot(u: Vector3, v: Vector3): number
{
    return u.x * v.x + u.y * v.y + u.z * v.z;
}

export function Cross(u: Vector3, v: Vector3): Vector3
{
    return { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
}

export function Size(u: Vector3): number
{
    return Math.sqrt(Dot(u, u));
}

export function Unit(u: Vector3): Vector3
{
    return Scale(1 / Size(u), u);
}

export function SamePoint(a: Vector3, b: Vector3): boolean
{
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.z - b.z)) < rounding;
}

// The signed volume of the box whose edges are a, b and c.
export function TripleProduct(a: Vector3, b: Vector3, c: Vector3): number
{
    return a.x * (b.y * c.z - b.z * c.y) + a.y * (b.z * c.x - b.x * c.z) + a.z * (b.x * c.y - b.y * c.x);
}

// Perpendicular arrows of length 1 that reach all that the given arrows reach.
export function Span(arrows: readonly Vector3[]): Vector3[]
{
    const found: Vector3[] = [];
    for (const arrow of arrows)
    {
        const rest = found.reduce((left, each) => Add(left, Scale(-Dot(each, arrow), each)), arrow);
        if (Size(rest) > rounding)
            found.push(Unit(rest));
    }
    return found;
}

export function Combine([s, t]: readonly [number, number], u: Vector3, v: Vector3): Vector3
{
    return Add(Scale(s, u), Scale(t, v));
}
