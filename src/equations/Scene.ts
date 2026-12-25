import { type Look, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, basis, Dot, Scale, Span } from "../shapes/Arrows";
import { PatchAround, PlaceForName } from "../shapes/Patch";
import { AddPoint, AddSheet } from "../shapes/Scene";
import { IsOn, type Line, LinesOf, type Plane3, SharedBy, type State, type Three, ToPlanes } from "./Planes";

export const startView: View = { azimuth: 0.55, elevation: 0.9, distance: 6.9, target: { x: 0.1, y: 0.3, z: 0.3 } };

const looks: Three<Look> = ["plane", "secondPlane", "thirdPlane"];
const halfLine = 2.1;

export interface SceneState extends State
{
    broken: boolean;
    // False while a question is open: the third plane would show the answer.
    complete: boolean;
}

function AddPlaneSheets(scene: Scene, planes: readonly Plane3[], shared: readonly Vector3[]): void
{
    const used = scene.labels.map(({ at }) => at);
    planes.forEach((plane, index) =>
    {
        const [, u, v] = Span([plane.factors, ...basis]) as [Vector3, Vector3, Vector3];
        const foot = Scale(plane.right / Dot(plane.factors, plane.factors), plane.factors);
        const patch = PatchAround(foot, u, v, shared.filter((point) => IsOn(plane, point)));
        AddSheet(scene, patch, looks[index]!);
        const at = PlaceForName(patch, used, startView);
        used.push(at);
        scene.labels.push({ text: `plane ${index + 1}`, at });
    });
}

// The points that the drawn planes must reach.
function PointsToReach(planes: Three<Plane3>): Vector3[]
{
    const shared = SharedBy(planes);
    return shared.kind === "none" ? LinesOf(planes).map(({ at }) => at) : [shared.at];
}

function AddLine(scene: Scene, { at, along }: Line, radius: number, look: Look): void
{
    scene.links.push({ from: Add(at, Scale(-halfLine, along)), to: Add(at, Scale(halfLine, along)), radius, look });
}

function AddShared(scene: Scene, planes: Three<Plane3>): void
{
    const shared = SharedBy(planes);
    if (shared.kind === "line")
    {
        AddLine(scene, shared, 0.03, "counterexample");
        scene.labels.push({ text: "shared line", at: Add(shared.at, Scale(-0.6 * halfLine, shared.along)), beside: true });
        return;
    }

    LinesOf(planes).forEach((line) => AddLine(scene, line, 0.012, "point"));
    if (shared.kind === "point")
        AddPoint(scene, shared.at, "common point");
}

export function BuildScene(state: SceneState): Scene
{
    const scene = StartScene();
    const planes = ToPlanes(state, state.broken);
    AddPlaneSheets(scene, state.complete ? planes : planes.slice(0, 2), state.complete ? PointsToReach(planes) : []);
    if (state.complete)
        AddShared(scene, planes);
    return scene;
}
