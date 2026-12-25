import type { Vector3 } from "../lesson/Scene";
import { Add, Combine, Dot, Scale, Size } from "../shapes/Arrows";
import { FromPoint, ToPoint } from "../shapes/Place";

const rounding = 1e-9;

// How many times u, and how many times v.
export type Recipe = readonly [number, number];

export interface State
{
    // The point that the learner moves in the plane.
    r: Recipe;
    p: Vector3;
    // The plane goes through the origin and holds these two arrows. They are not parallel.
    u: Vector3;
    v: Vector3;
    // Where the drop from p lands while it is not perpendicular to the plane.
    landing: Recipe;
}

export function ToState(values: readonly number[]): State
{
    return { r: [values[0]!, values[1]!], p: ToPoint(values.slice(2)), u: ToPoint(values.slice(5)), v: ToPoint(values.slice(8)), landing: [values[11]!, values[12]!] };
}

export function FromState({ r, p, u, v, landing }: State): number[]
{
    return [...r, ...FromPoint(p), ...FromPoint(u), ...FromPoint(v), ...landing];
}

export function PointOf({ u, v }: State, recipe: Recipe): Vector3
{
    return Combine(recipe, u, v);
}

// The foot of the perpendicular. It solves (p − q) · u = 0 and (p − q) · v = 0 for the point q.
export function Foot({ p, u, v }: State): Recipe
{
    const [uu, uv, vv] = [Dot(u, u), Dot(u, v), Dot(v, v)];
    const [pu, pv] = [Dot(p, u), Dot(p, v)];
    const determinant = uu * vv - uv * uv;
    return [(pu * vv - pv * uv) / determinant, (pv * uu - pu * uv) / determinant];
}

export interface Points
{
    p: Vector3;
    q: Vector3;
    r: Vector3;
}

export function LandingOf(state: State, slanted: boolean): Recipe
{
    return slanted ? state.landing : Foot(state);
}

export function PointsOf(state: State, slanted: boolean): Points
{
    return { p: state.p, q: PointOf(state, LandingOf(state, slanted)), r: PointOf(state, state.r) };
}

export function Between(from: Vector3, to: Vector3): Vector3
{
    return Add(to, Scale(-1, from));
}

// Without the rounding: two points can be equally far.
export function IsCloser(point: Vector3, other: Vector3, to: Vector3): boolean
{
    return Distance(to, point) < Distance(to, other) - rounding;
}

export function Distance(from: Vector3, to: Vector3): number
{
    return Size(Between(from, to));
}
