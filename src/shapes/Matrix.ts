import type { Vector3 } from "../lesson/Scene";

// Row by row.
export type Matrix = readonly [number, number, number, number, number, number, number, number, number];

export const identity: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];

// In the order of the entries.
export const entryNames = [1, 2, 3].flatMap((row) => [1, 2, 3].map((column) => `Row ${row}, column ${column}`));

export type Columns = readonly [Vector3, Vector3, Vector3];

export function Multiply(matrix: Matrix, { x, y, z }: Vector3): Vector3
{
    const [a, b, c, d, e, f, g, h, i] = matrix;
    return { x: a * x + b * y + c * z, y: d * x + e * y + f * z, z: g * x + h * y + i * z };
}

export function ToColumns([a, b, c, d, e, f, g, h, i]: Matrix): Columns
{
    return [{ x: a, y: d, z: g }, { x: b, y: e, z: h }, { x: c, y: f, z: i }];
}

export function FromColumns([u, v, w]: Columns): Matrix
{
    return [u.x, v.x, w.x, u.y, v.y, w.y, u.z, v.z, w.z];
}
