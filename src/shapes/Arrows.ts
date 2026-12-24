import type { Vector3 } from "../lesson/Scene";

export function Add(u: Vector3, v: Vector3): Vector3
{
    return { x: u.x + v.x, y: u.y + v.y, z: u.z + v.z };
}

export function Scale(c: number, u: Vector3): Vector3
{
    return { x: c * u.x, y: c * u.y, z: c * u.z };
}
