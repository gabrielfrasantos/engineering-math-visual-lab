import type { Vector3 } from "../lesson/Scene";
import { Add, Combine, Cross, Dot, Scale, Size, Unit } from "../shapes/Arrows";
import { type Columns, FromColumns, type Matrix, Multiply, ToColumns } from "../shapes/Matrix";

const rounding = 1e-9;

export interface State
{
    // Of the first two arrows about the third one, in degrees.
    turn: number;
    matrix: Matrix;
    // Three perpendicular arrows before the turn.
    arrows: Columns;
}

export function ToState(values: readonly number[]): State
{
    return { turn: values[0]!, matrix: values.slice(1, 10) as unknown as Matrix, arrows: ToColumns(values.slice(10, 19) as unknown as Matrix) };
}

export function FromState({ turn, matrix, arrows }: State): number[]
{
    return [turn, ...matrix, ...FromColumns(arrows)];
}

export function Turned({ turn, arrows }: State): Columns
{
    const [u, v, w] = arrows;
    const [cosine, sine] = [Math.cos(turn * Math.PI / 180), Math.sin(turn * Math.PI / 180)];
    return [Combine([cosine, sine], u, v), Combine([-sine, cosine], u, v), w];
}

export function ImagesOf(matrix: Matrix, [u, v, w]: Columns): Columns
{
    return [Multiply(matrix, u), Multiply(matrix, v), Multiply(matrix, w)];
}

// The matrix that sends three perpendicular arrows to the images.
export function FromImages(arrows: Columns, images: Columns): Matrix
{
    const image = (point: Vector3) => images.reduce((sum, each, i) => Add(sum, Scale(Dot(arrows[i]!, point) / Dot(arrows[i]!, arrows[i]!), each)), { x: 0, y: 0, z: 0 });
    return FromColumns([image({ x: 1, y: 0, z: 0 }), image({ x: 0, y: 1, z: 0 }), image({ x: 0, y: 0, z: 1 })]);
}

// The zero arrow counts as perpendicular to every arrow.
export function ArePerpendicular(a: Vector3, b: Vector3): boolean
{
    return Math.abs(Dot(a, b)) < rounding;
}

export const pairs = [[0, 1], [0, 2], [1, 2]] as const;
export type Pair = typeof pairs[number];

export function SlantedPairs(images: Columns): Pair[]
{
    return pairs.filter(([i, j]) => !ArePerpendicular(images[i], images[j]));
}

// In degrees.
export function AngleBetween(a: Vector3, b: Vector3): number
{
    return Math.atan2(Size(Cross(a, b)), Dot(a, b)) * 180 / Math.PI;
}

// The turn from 0 to 90 at which the images of the first two arrows are perpendicular. The two arrows have the same length.
export function FittingTurn({ matrix, arrows }: State): number
{
    const [a, b] = ImagesOf(matrix, arrows);
    const turn = Math.atan2(2 * Dot(a, b), Dot(a, a) - Dot(b, b)) * 90 / Math.PI;
    return turn < 0 ? turn + 90 : turn;
}

// The images of the arrows of length 1 along x, y and z. The light on a ball without thickness is wrong, so a flat ball stays a thin one.
export function BallAxes(matrix: Matrix, arrows: Columns): Columns
{
    const images = ImagesOf(matrix, arrows);
    const lost = images.findIndex((image) => Size(image) < rounding);
    if (lost < 0)
        return ToColumns(matrix);

    const across = Scale(0.01, Unit(Cross(images[(lost + 1) % 3]!, images[(lost + 2) % 3]!)));
    return ToColumns(FromImages(arrows, images.map((image, i) => (i === lost ? across : image)) as unknown as Columns));
}
