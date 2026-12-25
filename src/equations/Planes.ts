import type { Vector3 } from "../lesson/Scene";
import { Add, Cross, Dot, Scale, Unit } from "../shapes/Arrows";
import { Determinant, type Matrix, ToRows } from "../shapes/Matrix";
import { FromPoint } from "../shapes/Place";

// The numbers move in halves, and the rounding is far smaller.
const rounding = 1e-9;

export type Three<T> = readonly [T, T, T];

// The points where factors · point is the right-hand side.
export interface Plane3
{
    factors: Vector3;
    right: number;
}

export interface State
{
    // Each row holds the factors of one plane. The determinant is not 0.
    matrix: Matrix;
    right: Three<number>;
    // With the hypothesis off, the left side of plane 3 is this many times plane 1 plus this many times plane 2.
    recipe: readonly [number, number];
}

export interface Line
{
    // The point closest to the origin.
    at: Vector3;
    along: Vector3;
}

export type Shared = { kind: "point"; at: Vector3 } | ({ kind: "line" } & Line) | { kind: "none" };

// The values are the nine entries of the matrix row by row, the three right-hand sides and the recipe of plane 3.
export function ToState(values: readonly number[]): State
{
    return { matrix: values.slice(0, 9) as unknown as Matrix, right: values.slice(9, 12) as unknown as Three<number>, recipe: [values[12]!, values[13]!] };
}

export function FromState({ matrix, right, recipe }: State): number[]
{
    return [...matrix, ...right, ...recipe];
}

export function Combine([s, t]: readonly [number, number], u: Vector3, v: Vector3): Vector3
{
    return Add(Scale(s, u), Scale(t, v));
}

export function ToPlanes({ matrix, right, recipe }: State, broken: boolean): Three<Plane3>
{
    const [first, second, third] = ToRows(matrix) as [Vector3, Vector3, Vector3];
    return [{ factors: first, right: right[0] }, { factors: second, right: right[1] }, { factors: broken ? Combine(recipe, first, second) : third, right: right[2] }];
}

export function DeterminantOf(planes: Three<Plane3>): number
{
    return Determinant(FromRows(planes.map(({ factors }) => factors) as unknown as Three<Vector3>));
}

// The line that two planes share. Missing for parallel planes.
export function LineOf(first: Plane3, second: Plane3): Line | undefined
{
    const along = Cross(first.factors, second.factors);
    const square = Dot(along, along);
    if (square < rounding)
        return undefined;

    const at = Add(Scale(first.right / square, Cross(second.factors, along)), Scale(second.right / square, Cross(along, first.factors)));
    return { at, along: Unit(along) };
}

// One line for each pair of planes that are not parallel.
export function LinesOf([first, second, third]: Three<Plane3>): Line[]
{
    return [LineOf(first, second), LineOf(first, third), LineOf(second, third)].filter((line) => line !== undefined);
}

export function IsOn({ factors, right }: Plane3, point: Vector3): boolean
{
    return Math.abs(Dot(factors, point) - right) < rounding;
}

// Planes 1 and 2 of this lesson are never parallel, so three planes with determinant 0 share a line or nothing.
export function SharedBy(planes: Three<Plane3>): Shared
{
    const [first, second, third] = planes;
    const determinant = DeterminantOf(planes);
    if (Math.abs(determinant) < rounding)
    {
        const line = LineOf(first, second);
        return line !== undefined && IsOn(third, line.at) ? { kind: "line", ...line } : { kind: "none" };
    }

    // Cramer's rule.
    const parts = [Scale(first.right, Cross(second.factors, third.factors)), Scale(second.right, Cross(third.factors, first.factors)), Scale(third.right, Cross(first.factors, second.factors))] as const;
    return { kind: "point", at: Scale(1 / determinant, Add(Add(parts[0], parts[1]), parts[2])) };
}

export function FromRows(rows: Three<Vector3>): Matrix
{
    return rows.flatMap(FromPoint) as unknown as Matrix;
}

// The right-hand sides that send all three planes through the point.
export function RightSides(matrix: Matrix, point: Vector3): Three<number>
{
    return ToRows(matrix).map((row) => Dot(row, point)) as unknown as Three<number>;
}

// The right-hand side of plane 3 that fits its left side while the determinant is 0.
export function Fitting({ right, recipe }: State): number
{
    return recipe[0] * right[0] + recipe[1] * right[1];
}
