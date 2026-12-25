import { origin, type Vector3 } from "../lesson/Scene";
import { Add } from "../shapes/Arrows";
import { type Matrix, Multiply } from "../shapes/Matrix";
import { FromPoint, ToPoint } from "../shapes/Place";

// The columns of the matrix are the images of the basis arrows, also when the map lifts the origin.
export interface Map3
{
    matrix: Matrix;
    lift: number;
}

export interface State
{
    arrow: Vector3;
    map: Map3;
}

// The values are the arrow, the nine entries of the matrix row by row, and the lift of the origin.
export function ToState(values: readonly number[]): State
{
    return { arrow: ToPoint(values), map: { matrix: values.slice(3, 12) as unknown as Matrix, lift: values[12]! } };
}

export function FromState({ arrow, map }: State): number[]
{
    return [...FromPoint(arrow), ...map.matrix, map.lift];
}

// The point that the three columns give.
export function Predict({ matrix }: Map3, arrow: Vector3): Vector3
{
    return Multiply(matrix, arrow);
}

// The lift reaches each point in full where x + y + z is 0, and not at all where it is 1, as at the ends of the basis arrows.
export function Apply(map: Map3, arrow: Vector3): Vector3
{
    return Add(Predict(map, arrow), { ...origin, z: map.lift * (1 - arrow.x - arrow.y - arrow.z) });
}
