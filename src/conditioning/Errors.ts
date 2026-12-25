import { origin, type Vector3 } from "../lesson/Scene";
import { Add, Scale, Size } from "../shapes/Arrows";
import { FromColumns, FromImages, type Matrix, Multiply, ToColumns } from "../shapes/Matrix";
import { FromPoint, ToPoint } from "../shapes/Place";
import { FactorsOf, type Stretching } from "../shapes/Stretching";

// The matrix sends three perpendicular arrows to perpendicular images. The first arrow has the largest factor, the second one the smallest.
export interface State extends Stretching
{
    // The error of b.
    error: Vector3;
    // Without an inverse, q is this many times the second arrow away from p.
    step: number;
}

export function ToState(values: readonly number[]): State
{
    const columns = (start: number) => ToColumns(values.slice(start, start + 9) as unknown as Matrix);
    return { error: ToPoint(values), step: values[3]!, arrows: columns(4), images: columns(13) };
}

export function FromState({ error, step, arrows, images }: State): number[]
{
    return [...FromPoint(error), step, ...FromColumns(arrows), ...FromColumns(images)];
}

export function MatrixOf({ arrows, images }: State): Matrix
{
    return FromImages(arrows, images);
}

// The same map, but it flattens the second arrow to zero.
export function Flattened(state: State): State
{
    return { ...state, images: [state.images[0], origin, state.images[2]] };
}

// The images are perpendicular too, so they give the way back.
export function InverseOf({ arrows, images }: State): Matrix
{
    return FromImages(images, arrows);
}

export function ConditionOf(state: State): number
{
    const [largest, smallest] = FactorsOf(state);
    return largest / smallest;
}

export interface Growth
{
    // The error of the solution.
    moved: Vector3;
    // Both as a part of the length of the exact arrow.
    before: number;
    after: number;
}

export function GrowthOf(state: State): Growth
{
    const moved = Multiply(InverseOf(state), state.error);
    return { moved, before: Size(state.error) / Size(state.images[0]), after: Size(moved) / Size(state.arrows[0]) };
}

// Another arrow with the same image, when the matrix flattens the second arrow.
export function OtherSolution({ step, arrows }: State): Vector3
{
    return Add(arrows[0], Scale(step, arrows[1]));
}
