import { BoxCorners, labelGap, markerRadius, origin, type Scene, type Vector3 } from "../lesson/Scene";
import { wall } from "./Place";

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
