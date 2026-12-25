import { origin, type Vector3 } from "../lesson/Scene";
import { Add, basis, Dot, SamePoint, Scale, Size, Unit } from "../shapes/Arrows";
import { type Matrix, Multiply, ToColumns, ToRows } from "../shapes/Matrix";
import { FromPoint, ToPoint } from "../shapes/Place";

// The entries move in halves, and the rounding is far smaller.
const rounding = 1e-9;

export interface State
{
    matrix: Matrix;
    arrow: Vector3;
}

// The values are the nine entries of the matrix row by row, and the arrow.
export function ToState(values: readonly number[]): State
{
    return { matrix: values.slice(0, 9) as unknown as Matrix, arrow: ToPoint(values.slice(9)) };
}

export function FromState({ matrix, arrow }: State): number[]
{
    return [...matrix, ...FromPoint(arrow)];
}

// The fold takes the minus signs from y and z. After it, a matrix can keep two dimensions and lose none.
export function Apply(matrix: Matrix, folded: boolean, { x, y, z }: Vector3): Vector3
{
    return Multiply(matrix, folded ? { x, y: Math.abs(y), z: Math.abs(z) } : { x, y, z });
}

// The other arrow that the fold brings to the same place, with the signs of y and z turned round.
export function Mirrored({ x, y, z }: Vector3): Vector3
{
    return { x, y: 0 - y, z: 0 - z };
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

// The arrows that span the image. A fold changes no number of dimensions here: the matrix still gets a solid part of space.
export function ImageSpan(matrix: Matrix): Vector3[]
{
    return Span(ToColumns(matrix));
}

// The arrows that span what goes to the origin.
export function NullSpan(matrix: Matrix, folded: boolean): Vector3[]
{
    // The folded maps of this lesson lose no arrow outside the x axis.
    if (folded)
        return SamePoint(Multiply(matrix, basis[0]), origin) ? [basis[0]] : [];

    const rows = Span(ToRows(matrix));
    return Span([...rows, ...basis]).slice(rows.length);
}

// For a map that loses one dimension. The smallest number of the arrow, apart from 0, becomes 1 or −1, and every map of a question then gives whole numbers.
export function LostArrow(matrix: Matrix): Vector3
{
    const [direction] = NullSpan(matrix, false);
    const sizes = FromPoint(direction!).filter((each) => Math.abs(each) > rounding);
    const { x, y, z } = Scale(1 / Math.min(...sizes.map(Math.abs)), direction!);
    return { x: Math.round(x), y: Math.round(y), z: Math.round(z) };
}
