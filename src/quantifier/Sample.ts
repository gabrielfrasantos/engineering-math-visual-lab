import { Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { Locate, wall } from "../shapes/Place";

const places = 201;

// The first points of a drawing do not depend on the count.
export function DrawPoints(drawing: number, count: number): Vector3[]
{
    const random = new Random(drawing);
    const coordinate = () => (wall * (random.Below(places) - 100)) / 100;
    return Array.from({ length: count }, () => ({ x: coordinate(), y: coordinate(), z: coordinate() }));
}

export function CountInBall(points: readonly Vector3[], radius: number): number
{
    return points.filter((point) => Locate(point, radius).inBall).length;
}
