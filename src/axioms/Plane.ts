import type { Vector3 } from "../lesson/Scene";

// The rounding of the numbers is far smaller, and the smallest height at the origin is far larger.
const onPlane = 1e-9;

export interface Plane
{
    climbX: number;
    climbY: number;
    // The height of the plane above the origin.
    atOrigin: number;
}

export function HeightAt(plane: Plane, x: number, y: number): number
{
    return plane.climbX * x + plane.climbY * y + plane.atOrigin;
}

export function EndOn(plane: Plane, x: number, y: number): Vector3
{
    return { x, y, z: HeightAt(plane, x, y) };
}

// How far the point is above the plane, straight up.
export function Miss(plane: Plane, point: Vector3): number
{
    return point.z - HeightAt(plane, point.x, point.y);
}

export function IsOn(plane: Plane, point: Vector3): boolean
{
    return Math.abs(Miss(plane, point)) < onPlane;
}
