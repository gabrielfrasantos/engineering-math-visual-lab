import type { Vector3 } from "../lesson/Scene";
import { Add, basis, Cross, Dot, Scale, Size } from "../shapes/Arrows";
import { type Matrix, Multiply } from "../shapes/Matrix";
import { FromPoint, ToPoint } from "../shapes/Place";

const rounding = 1e-9;

export interface State
{
    // The arrow that the learner moves.
    p: Vector3;
    matrix: Matrix;
}

export function ToState(values: readonly number[]): State
{
    return { p: ToPoint(values), matrix: values.slice(3, 12) as unknown as Matrix };
}

export function FromState({ p, matrix }: State): number[]
{
    return [...FromPoint(p), ...matrix];
}

export interface Direction
{
    arrow: Vector3;
    factor: number;
}

export type ThreeDirections = readonly [Direction, Direction, Direction];

// About the z axis. A half turn is symmetric, so it breaks nothing.
export const quarterTurn: Matrix = [0, -1, 0, 1, 0, 0, 0, 0, 1];
export const turnAxis: Direction = { arrow: basis[2], factor: 1 };

export function IsSymmetric([, b, c, d, , f, g, h]: Matrix): boolean
{
    return Math.max(Math.abs(b - d), Math.abs(c - g), Math.abs(f - h)) < rounding;
}

// The factor by which the matrix stretches the arrow. Undefined when the image leaves the line of the arrow.
export function FactorOf(matrix: Matrix, arrow: Vector3): number | undefined
{
    const image = Multiply(matrix, arrow);
    return Size(arrow) === 0 || Size(Cross(arrow, image)) > rounding ? undefined : Dot(arrow, image) / Dot(arrow, arrow);
}

// Between the two lines, so never more than 90, in degrees.
export function AngleOff(matrix: Matrix, arrow: Vector3): number
{
    const image = Multiply(matrix, arrow);
    return Math.atan2(Size(Cross(arrow, image)), Math.abs(Dot(arrow, image))) * 180 / Math.PI;
}

// The matrix that stretches each arrow by its factor. The three arrows fill space, and need not be perpendicular.
export function FromDirections(directions: ThreeDirections): Matrix
{
    const [u, v, w] = directions.map(({ arrow }) => arrow) as [Vector3, Vector3, Vector3];
    const volume = Dot(u, Cross(v, w));
    // How much of each arrow an image needs is a dot product with one of these.
    const parts = [Cross(v, w), Cross(w, u), Cross(u, v)].map((part) => Scale(1 / volume, part));
    const image = (point: Vector3) => directions.reduce((sum, { arrow, factor }, i) => Add(sum, Scale(factor * Dot(parts[i]!, point), arrow)), { x: 0, y: 0, z: 0 });
    const [first, second, third] = basis.map(image) as [Vector3, Vector3, Vector3];
    return [first.x, second.x, third.x, first.y, second.y, third.y, first.z, second.z, third.z];
}

const pairs = [["x", "y"], ["x", "z"], ["y", "z"]] as const;
const sweeps = 12;

// After this turn in their plane, the image of the first arrow has no part along the second one. Later pairs undo a part of it, so the sweeps repeat.
function TurnPair(matrix: Matrix, u: Vector3, v: Vector3): [Vector3, Vector3]
{
    const angle = Math.atan2(2 * Dot(u, Multiply(matrix, v)), Dot(u, Multiply(matrix, u)) - Dot(v, Multiply(matrix, v))) / 2;
    const [cosine, sine] = [Math.cos(angle), Math.sin(angle)];
    return [Add(Scale(cosine, u), Scale(sine, v)), Add(Scale(cosine, v), Scale(-sine, u))];
}

// For a symmetric matrix: three perpendicular arrows of length 1, with the method of Jacobi.
export function DirectionsOf(matrix: Matrix): Direction[]
{
    const arrows = { x: basis[0], y: basis[1], z: basis[2] };
    for (let i = 0; i < sweeps; ++i)
        for (const [first, second] of pairs)
            [arrows[first], arrows[second]] = TurnPair(matrix, arrows[first], arrows[second]);
    return Object.values(arrows).map((arrow) => ({ arrow, factor: Dot(arrow, Multiply(matrix, arrow)) }));
}
