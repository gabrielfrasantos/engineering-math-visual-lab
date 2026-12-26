import type { Vector3 } from "../lesson/Scene";
import { Add, basis, Dot, Scale, TripleProduct } from "./Arrows";
import { InWords } from "./Place";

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

export function ToRows([a, b, c, d, e, f, g, h, i]: Matrix): Vector3[]
{
    return [{ x: a, y: b, z: c }, { x: d, y: e, z: f }, { x: g, y: h, z: i }];
}

export function FromColumns([u, v, w]: Columns): Matrix
{
    return [u.x, v.x, w.x, u.y, v.y, w.y, u.z, v.z, w.z];
}

// Such as "(1, 0, 0) to (…), (0, 1, 0) to (…) and (0, 0, 1) to (…)".
export function ImagesInWords(matrix: Matrix): string
{
    const [first, second, third] = ToColumns(matrix).map((column, i) => `${InWords(basis[i]!)} to ${InWords(column)}`);
    return `${first}, ${second} and ${third}`;
}

// Such as "(1, 0, 0), (0, 1, 0) and (0, 0, 1)".
export function RowsInWords(matrix: Matrix): string
{
    const [first, second, third] = ToRows(matrix).map(InWords);
    return `${first}, ${second} and ${third}`;
}

export function Determinant(matrix: Matrix): number
{
    return TripleProduct(...ToColumns(matrix));
}

export function ToTriple(arrows: readonly Vector3[]): Columns
{
    const [u, v, w] = arrows as [Vector3, Vector3, Vector3];
    return [u, v, w];
}

export function ImagesOf(matrix: Matrix, [u, v, w]: Columns): Columns
{
    return [Multiply(matrix, u), Multiply(matrix, v), Multiply(matrix, w)];
}

// The matrix that sends three perpendicular arrows to the images.
export function FromImages(arrows: Columns, images: Columns): Matrix
{
    const image = (point: Vector3) => images.reduce((sum, each, i) => Add(sum, Scale(Dot(arrows[i]!, point) / Dot(arrows[i]!, arrows[i]!), each)), { x: 0, y: 0, z: 0 });
    return FromColumns([image(basis[0]), image(basis[1]), image(basis[2])]);
}
