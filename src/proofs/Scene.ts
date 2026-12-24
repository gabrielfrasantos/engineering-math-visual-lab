import { labelGap, type Look, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { AddPlane } from "../shapes/Scene";
import { IsZero, OnlyZeroReachesOrigin, plane, Reach, type Recipe, type Routes } from "./Recipes";

export const startView: View = { azimuth: 0.6, elevation: 0.62, distance: 3.9, target: { x: 0.4, y: 0.35, z: -0.1 } };

const drawnEdge = 1.6;

type Leg = readonly [times: number, arrow: Vector3];

function AddArrow(scene: Scene, name: string, to: Vector3): void
{
    scene.arrows.push({ from: origin, to, radius: 0.018, look: "input" });
    scene.labels.push({ text: name, at: { ...to, z: to.z + 2 * labelGap } });
}

// One leg after the other. A leg of length 0 has no direction to draw.
function AddRoute(scene: Scene, legs: readonly Leg[], radius: number, look: Look): Vector3[]
{
    const corners: Vector3[] = [origin];
    for (const [times, arrow] of legs)
    {
        const from = corners.at(-1)!;
        const leg = Scale(times, arrow);
        if (IsZero(leg))
            continue;
        const to = Add(from, leg);
        scene.arrows.push({ from, to, radius, look });
        corners.push(to);
    }
    return corners;
}

// The name is beside the last leg, at this part of its length.
function NameRoute(scene: Scene, name: string, corners: readonly Vector3[], part: number): void
{
    const [from, to] = corners.slice(-2);
    if (to !== undefined)
        scene.labels.push({ text: name, at: Add(Scale(1 - part, from!), Scale(part, to)), beside: true });
}

function Legs({ arrows }: Routes, recipe: Recipe): [Leg, Leg, Leg]
{
    return [[recipe.x, arrows.u], [recipe.y, arrows.v], [recipe.z, arrows.w]];
}

function AddEnds(scene: Scene, routes: Routes): void
{
    const [first, second] = [routes.first, routes.second].map((recipe) => Reach(routes.arrows, recipe)) as [Vector3, Vector3];
    const loopEnd = Reach(routes.arrows, routes.loop);
    const same = IsZero(loopEnd);
    scene.spheres.push({ centre: first, radius: 0.045, look: "point" });
    scene.labels.push({ text: same ? "same point" : "end 1", at: { ...first, z: first.z + 1.5 * labelGap } });
    if (same)
        return;

    scene.spheres.push({ centre: second, radius: 0.045, look: "point" });
    scene.labels.push({ text: "end 2", at: { ...second, z: second.z - 1.5 * labelGap } });
    scene.links.push({ from: loopEnd, to: origin, radius: 0.015, look: "counterexample" });
}

export interface Parts
{
    w: boolean;
    routes: boolean;
    counterexample: boolean;
}

export function BuildScene(routes: Routes, parts: Parts): Scene
{
    const { arrows, first, second, loop } = routes;
    const scene = StartScene();
    AddArrow(scene, "u", arrows.u);
    AddArrow(scene, "v", arrows.v);
    if (parts.w)
        AddArrow(scene, "w", arrows.w);
    if (!parts.routes)
        return scene;

    AddPlane(scene, plane, drawnEdge);
    NameRoute(scene, "first", AddRoute(scene, Legs(routes, first), 0.012, "input"), 0.5);
    // In the opposite order, so that the two routes part at the start.
    NameRoute(scene, "second", AddRoute(scene, Legs(routes, second).reverse(), 0.012, "point"), 0.25);
    NameRoute(scene, "loop", AddRoute(scene, Legs(routes, loop), 0.028, "output"), 0.5);
    AddEnds(scene, routes);
    if (parts.counterexample && OnlyZeroReachesOrigin(routes))
        MarkCounterexample(scene, arrows.w);
    return scene;
}
