import { labelGap, type Look, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { EndOn, HeightAt, IsOn, type Plane } from "./Plane";

export const startView: View = { azimuth: 0.95, elevation: 0.42, distance: 6.4, target: { x: 0, y: 0, z: 0.5 } };

// Every sum and every multiple ends above the drawn piece of the plane.
const drawnEdge = 2;
const halfThickness = 0.005;

export interface Arrows
{
    plane: Plane;
    u: Vector3;
    v: Vector3;
    sum: Vector3;
    multiple: Vector3;
}

export function ToArrows(values: readonly number[]): Arrows
{
    const [ux, uy, vx, vy, c, climbX, climbY, atOrigin] = values as [number, number, number, number, number, number, number, number];
    const plane = { climbX, climbY, atOrigin };
    const [u, v] = [EndOn(plane, ux, uy), EndOn(plane, vx, vy)];
    return { plane, u, v, sum: Add(u, v), multiple: Scale(c, u) };
}

function AddPlane(scene: Scene, plane: Plane): void
{
    const corners = Array.from({ length: 8 }, (_, i) =>
    {
        const corner = EndOn(plane, i & 1 ? drawnEdge : -drawnEdge, i & 2 ? drawnEdge : -drawnEdge);
        return { ...corner, z: corner.z + (i & 4 ? halfThickness : -halfThickness) };
    });
    scene.blocks.push({ corners, look: "plane", filled: true });
    scene.labels.push({ text: "plane", at: { ...corners[7]!, z: corners[7]!.z + 2 * labelGap } });
}

function AddArrow(scene: Scene, name: string, to: Vector3, radius: number, look: Look, gap = 2 * labelGap): void
{
    scene.arrows.push({ from: origin, to, radius, look });
    scene.labels.push({ text: name, at: { ...to, z: to.z + gap } });
}

// A straight line down or up to the plane shows how far an arrow misses it.
function AddMiss(scene: Scene, plane: Plane, end: Vector3): void
{
    if (!IsOn(plane, end))
        scene.links.push({ from: end, to: { ...end, z: HeightAt(plane, end.x, end.y) }, radius: 0.015, look: "counterexample" });
}

export function BuildScene(arrows: Arrows, showResult: boolean, showPlane = true): Scene
{
    const { plane, u, v, sum, multiple } = arrows;
    const scene = StartScene();
    if (showPlane)
        AddPlane(scene, plane);
    AddArrow(scene, "u", u, 0.018, "input");
    AddArrow(scene, "v", v, 0.018, "input");
    if (!showResult)
        return scene;

    scene.links.push({ from: u, to: sum, radius: 0.008, look: "point" }, { from: v, to: sum, radius: 0.008, look: "point" });
    // The word "Counterexample" needs the place next to the tip.
    AddArrow(scene, "u + v", sum, 0.03, "output", (IsOn(plane, sum) ? 2 : 5) * labelGap);
    scene.arrows.push({ from: origin, to: multiple, radius: 0.024, look: "output" });
    scene.labels.push({ text: "c · u", at: multiple, beside: true });
    AddMiss(scene, plane, sum);
    AddMiss(scene, plane, multiple);
    if (!IsOn(plane, sum))
        MarkCounterexample(scene, sum);
    return scene;
}
