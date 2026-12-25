import { FormatNumber, ToFactor } from "../lesson/Format";
import type { Vector3 } from "../lesson/Scene";
import { Dot } from "./Arrows";

// The box and the ball share their centre, the origin. The walls of the box are at this distance.
export const wall = 1;

// The points move in hundredths and the radius in tenths. Two different distances then differ by more than this.
const onSurface = 1e-5;

export interface Place
{
    distance: number;
    // The largest size of the three coordinates.
    reach: number;
    inBall: boolean;
    inBox: boolean;
}

export function Locate(point: Vector3, radius: number): Place
{
    const distance = Math.hypot(point.x, point.y, point.z);
    const reach = Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
    return { distance, reach, inBall: distance <= radius + onSurface, inBox: reach <= wall + onSurface };
}

// No point of the box is farther from the centre.
export function CornerDistance(): number
{
    return Locate({ x: wall, y: wall, z: wall }, 0).distance;
}

export function InWords(point: Vector3): string
{
    return "(" + [point.x, point.y, point.z].map(FormatNumber).join(", ") + ")";
}

export function ToPoint(values: readonly number[]): Vector3
{
    return { x: values[0]!, y: values[1]!, z: values[2]! };
}

export function FromPoint(point: Vector3): number[]
{
    return [point.x, point.y, point.z];
}

// Such as "1 · 0 + 1 · 1 + 0 · 2 = 1".
export function DotInWords(u: Vector3, v: Vector3): string
{
    return `${ToFactor(u.x)} · ${ToFactor(v.x)} + ${ToFactor(u.y)} · ${ToFactor(v.y)} + ${ToFactor(u.z)} · ${ToFactor(v.z)} = ${FormatNumber(Dot(u, v))}`;
}
