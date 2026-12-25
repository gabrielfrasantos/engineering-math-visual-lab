import type { Vector3 } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { FromPoint, ToPoint } from "../shapes/Place";

// The rounding of an angle is far smaller, in degrees.
const sameAngle = 1e-4;
const fullTurn = 360;
const basis: readonly Vector3[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];
export const bothTurns = 2;

export interface Turn
{
    axis: Vector3;
    degrees: number;
}

export interface State
{
    first: number;
    second: number;
    // The angle between the axes in degrees. At 0, both turns have the first axis.
    apart: number;
    // From 0, the start, over 1, the end of one turn, to 2, the end of both turns.
    progress: number;
    axis: Vector3;
    // The second axis lies between the first axis and this arrow, or behind it.
    towards: Vector3;
}

export function ToState(values: readonly number[]): State
{
    const [first, second, apart, progress] = values as [number, number, number, number];
    return { first, second, apart, progress, axis: ToPoint(values.slice(4)), towards: ToPoint(values.slice(7)) };
}

export function FromState({ first, second, apart, progress, axis, towards }: State): number[]
{
    return [first, second, apart, progress, ...FromPoint(axis), ...FromPoint(towards)];
}

export function Dot(u: Vector3, v: Vector3): number
{
    return u.x * v.x + u.y * v.y + u.z * v.z;
}

function Cross(u: Vector3, v: Vector3): Vector3
{
    return { x: u.y * v.z - u.z * v.y, y: u.z * v.x - u.x * v.z, z: u.x * v.y - u.y * v.x };
}

export function Size(u: Vector3): number
{
    return Math.sqrt(Dot(u, u));
}

export function Unit(u: Vector3): Vector3
{
    return Scale(1 / Size(u), u);
}

function ToRadians(degrees: number): number
{
    return degrees * Math.PI / 180;
}

function ToDegrees(cosine: number): number
{
    return Math.acos(Math.min(1, Math.max(-1, cosine))) * 180 / Math.PI;
}

export function AngleBetween(u: Vector3, v: Vector3): number
{
    return ToDegrees(Dot(Unit(u), Unit(v)));
}

// Rodrigues' formula. Seen from the tip of the axis, a positive turn goes against the clock.
export function Apply({ axis, degrees }: Turn, point: Vector3): Vector3
{
    const unit = Unit(axis);
    const [cosine, sine] = [Math.cos(ToRadians(degrees)), Math.sin(ToRadians(degrees))];
    const along = Scale(Dot(unit, point) * (1 - cosine), unit);
    return Add(Add(Scale(cosine, point), Scale(sine, Cross(unit, point))), along);
}

export function SecondAxis({ axis, towards, apart }: State): Vector3
{
    const unit = Unit(axis);
    const sideways = Unit(Add(towards, Scale(-Dot(unit, towards), unit)));
    return Add(Scale(Math.cos(ToRadians(apart)), unit), Scale(Math.sin(ToRadians(apart)), sideways));
}

export function ToTurns(state: State): [Turn, Turn]
{
    return [{ axis: state.axis, degrees: state.first }, { axis: SecondAxis(state), degrees: state.second }];
}

// The point after the turns, one after the other, as far as the progress goes.
export function Follow(turns: readonly Turn[], point: Vector3, progress = bothTurns): Vector3
{
    return turns.reduce((moved, { axis, degrees }, i) => Apply({ axis, degrees: degrees * Math.min(1, Math.max(0, progress - i)) }, moved), point);
}

// The size of the one turn that brings the end of one order onto the end of the other one, in degrees.
export function OrdersApart(state: State): number
{
    const [first, second] = ToTurns(state);
    const trace = basis.reduce((sum, arrow) => sum + Dot(Follow([first, second], arrow), Follow([second, first], arrow)), 0);
    return ToDegrees((trace - 1) / 2);
}

export function OrdersAgree(state: State): boolean
{
    return OrdersApart(state) < sameAngle;
}

export function IsFullTurn(degrees: number): boolean
{
    return degrees % fullTurn === 0;
}

export function IsHalfTurn(degrees: number): boolean
{
    return Math.abs(degrees % fullTurn) === fullTurn / 2;
}
