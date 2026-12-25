import { BoxCorners, labelGap, type Look, markerRadius, origin, type Scene, type Vector3 } from "../lesson/Scene";
import { Add, Cross, SamePoint, Scale, Unit } from "./Arrows";
import { wall } from "./Place";
import { EndOn, type Plane } from "./Plane";

const halfThickness = 0.005;

export function AddBox(scene: Scene): void
{
    scene.blocks.push({ corners: BoxCorners(origin, wall), look: "input", filled: false });
    scene.labels.push({ text: "box", at: { x: -wall, y: wall, z: wall + labelGap } });
}

export function AddBall(scene: Scene, radius: number): void
{
    scene.spheres.push({ centre: origin, radius, look: "ball" });
    scene.labels.push({ text: "ball", at: { x: 0, y: 0, z: -radius - labelGap } });
}

// From the centre along x, then y, then z, so that the eye finds the depth of the point.
export function AddPath(scene: Scene, point: Vector3): void
{
    const corners = [origin, { x: point.x, y: 0, z: 0 }, { x: point.x, y: point.y, z: 0 }, point];
    for (let i = 1; i < corners.length; ++i)
        scene.links.push({ from: corners[i - 1]!, to: corners[i]!, radius: 0.01, look: "point" });
}

export function AddPoint(scene: Scene, at: Vector3, text: string): void
{
    scene.spheres.push({ centre: at, radius: markerRadius, look: "point" });
    scene.labels.push({ text, at, beside: true });
}

// The piece of the plane where x and y lie from −edge to edge.
export function AddPlane(scene: Scene, plane: Plane, edge: number): void
{
    const corners = Array.from({ length: 8 }, (_, i) =>
    {
        const corner = EndOn(plane, i & 1 ? edge : -edge, i & 2 ? edge : -edge);
        return { ...corner, z: corner.z + (i & 4 ? halfThickness : -halfThickness) };
    });
    scene.blocks.push({ corners, look: "plane", filled: true });
    scene.labels.push({ text: "plane", at: { ...corners[7]!, z: corners[7]!.z + 2 * labelGap } });
}

// An arrow of length 0 has no direction to draw.
export function AddArrow(scene: Scene, to: Vector3, radius: number, look: Look, name: string): void
{
    if (!SamePoint(origin, to))
        scene.arrows.push({ from: origin, to, radius, look });
    scene.labels.push({ text: name, at: { ...to, z: to.z + labelGap }, beside: true });
}

// A flat rectangle. The perpendicular arrows u and v lead from its centre to the middle of two sides.
export function AddSheet(scene: Scene, centre: Vector3, u: Vector3, v: Vector3, look: Look): void
{
    const normal = Unit(Cross(u, v));
    const corners = Array.from({ length: 8 }, (_, i) =>
        Add(Add(Add(centre, Scale(i & 1 ? 1 : -1, u)), Scale(i & 2 ? 1 : -1, v)), Scale(i & 4 ? halfThickness : -halfThickness, normal)));
    scene.blocks.push({ corners, look, filled: true });
}
