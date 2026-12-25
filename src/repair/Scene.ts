import { type Look, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, SamePoint, Scale, Span } from "../shapes/Arrows";
import { PatchAround, PlaceForName } from "../shapes/Patch";
import type { Plane } from "../shapes/Plane";
import { AddArrow, AddPath, AddPoint, AddSheet } from "../shapes/Scene";
import type { Arrows, Recipe } from "./Arrows";

const elevation = 0.6;
// Straight from the lower side of the plane, both horizontal axes can point away from the learner.
const besideLowerSide = 1.2;

const arrowRadius = 0.02;
const routeRadius = 0.012;

// What the learner knows at a screen, beside the arrows.
export interface Parts
{
    // Shows how far w goes along each axis.
    path?: true;
    plane?: true;
    points?: readonly { name: string; at: Vector3 }[];
    // The legs along u, v and w of one recipe.
    route?: Recipe;
    // The line through p along w.
    line?: { from: Vector3; to: Vector3 };
}

// Shows the plane of u and v open. Seen from its edge, it would tell the learner where to set w.
export function StartViewOf({ climbX, climbY }: Plane): View
{
    return { azimuth: Math.atan2(-climbY, -climbX) + besideLowerSide, elevation, distance: 5.8, target: { x: 0.1, y: 0.1, z: 0.2 } };
}

function AddRoute(scene: Scene, { u, v, w }: Arrows, recipe: Recipe, look: Look): void
{
    let from = origin;
    [u, v, w].forEach((arrow, i) =>
    {
        const to = Add(from, Scale(recipe[i]!, arrow));
        if (!SamePoint(from, to))
            scene.arrows.push({ from, to, radius: routeRadius, look });
        from = to;
    });
}

function AddPlane(scene: Scene, { u, v, w }: Arrows, points: readonly Vector3[], view: View): void
{
    const [first, second] = Span([u, v]) as [Vector3, Vector3];
    const patch = PatchAround(origin, first, second, [u, v, w, ...points]);
    AddSheet(scene, patch, "plane");
    scene.labels.push({ text: "plane", at: PlaceForName(patch, [u, v, w, ...points], view) });
}

export function BuildScene(arrows: Arrows, view: View, { path, plane, points = [], route, line }: Parts): Scene
{
    const scene = StartScene();
    AddArrow(scene, arrows.u, arrowRadius, "input", "u");
    AddArrow(scene, arrows.v, arrowRadius, "input", "v");
    AddArrow(scene, arrows.w, arrowRadius, "otherOutput", "w");
    if (path)
        AddPath(scene, arrows.w);
    if (plane)
        AddPlane(scene, arrows, points.map((point) => point.at), view);
    points.forEach(({ name, at }) => AddPoint(scene, at, name));
    if (route)
        AddRoute(scene, arrows, route, "point");
    if (line)
        scene.links.push({ ...line, radius: routeRadius / 2, look: "point" });
    return scene;
}
