import { labelGap, type Vector3, type View } from "../lesson/Scene";
import { Add, Combine, Dot, Scale, Size, Unit } from "./Arrows";

const halfSquare = 1.7;
const margin = 0.3;
const rounding = 1e-9;

// The drawn piece of a plane. The perpendicular arrows u and v lead from its centre to the middle of two sides.
export interface Patch
{
    centre: Vector3;
    u: Vector3;
    v: Vector3;
}

function Sides(places: readonly number[]): [number, number]
{
    return [Math.min(-halfSquare, ...places.map((place) => place - margin)), Math.max(halfSquare, ...places.map((place) => place + margin))];
}

// A square around the foot, the point of the plane closest to the origin. Longer where a point needs it. u and v are perpendicular and have length 1.
export function PatchAround(foot: Vector3, u: Vector3, v: Vector3, points: readonly Vector3[]): Patch
{
    const [left, right] = Sides(points.map((point) => Dot(point, u)));
    const [low, high] = Sides(points.map((point) => Dot(point, v)));
    return { centre: Add(foot, Combine([(left + right) / 2, (low + high) / 2], u, v)), u: Scale((right - left) / 2, u), v: Scale((high - low) / 2, v) };
}

// Without the part along the view, so that the distance is the one on the screen.
function OnScreen(point: Vector3, { azimuth, elevation }: View): Vector3
{
    const towards = { x: Math.cos(elevation) * Math.cos(azimuth), y: Math.cos(elevation) * Math.sin(azimuth), z: Math.sin(elevation) };
    return Add(point, Scale(-Dot(point, towards), towards));
}

// The place that is farthest from the places in use.
export function MostRoom(places: readonly Vector3[], used: readonly Vector3[], view: View): Vector3
{
    const room = (place: Vector3) => Math.min(...used.map((each) => Size(OnScreen(Add(place, Scale(-1, each)), view))));
    return places.reduce((best, place) => (room(place) > room(best) + rounding ? place : best));
}

// Just outside a corner.
export function PlaceForName({ centre, u, v }: Patch, used: readonly Vector3[], view: View): Vector3
{
    const beyond = (side: Vector3) => Add(side, Scale(labelGap, Unit(side)));
    return MostRoom(([[1, 1], [1, -1], [-1, 1], [-1, -1]] as const).map((signs) => Add(centre, Combine(signs, beyond(u), beyond(v)))), used, view);
}
