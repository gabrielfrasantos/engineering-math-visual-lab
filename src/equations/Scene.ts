import { labelGap, type Look, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, basis, Dot, Scale, Size, Span } from "../shapes/Arrows";
import { AddPoint, AddSheet } from "../shapes/Scene";
import { Combine, IsOn, type Line, LinesOf, type Plane3, SharedBy, type State, type Three, ToPlanes } from "./Planes";

export const startView: View = { azimuth: 0.55, elevation: 0.9, distance: 6.9, target: { x: 0.1, y: 0.3, z: 0.3 } };

const looks: Three<Look> = ["plane", "secondPlane", "thirdPlane"];
const halfSheet = 1.7;
const margin = 0.3;
const halfLine = 2.1;
const rounding = 1e-9;

export interface SceneState extends State
{
    broken: boolean;
    // False while a question is open: the third plane would show the answer.
    complete: boolean;
}

// Without the part along the start view, so that the distance is the one on the screen.
function OnScreen(point: Vector3): Vector3
{
    const { azimuth, elevation } = startView;
    const towards = { x: Math.cos(elevation) * Math.cos(azimuth), y: Math.cos(elevation) * Math.sin(azimuth), z: Math.sin(elevation) };
    return Add(point, Scale(-Dot(point, towards), towards));
}

// The corner that is farthest from the places in use.
function FreeCorner(corners: readonly Vector3[], used: readonly Vector3[]): Vector3
{
    const room = (corner: Vector3) => Math.min(...used.map((each) => Size(OnScreen(Add(corner, Scale(-1, each))))));
    return corners.reduce((best, corner) => (room(corner) > room(best) + rounding ? corner : best));
}

// From the middle to both sides along one direction: a square around the foot, longer where a shared point needs it.
function Sides(places: readonly number[]): [number, number]
{
    return [Math.min(-halfSheet, ...places.map((place) => place - margin)), Math.max(halfSheet, ...places.map((place) => place + margin))];
}

function AddPlaneSheets(scene: Scene, planes: readonly Plane3[], shared: readonly Vector3[]): void
{
    const used = scene.labels.map(({ at }) => at);
    planes.forEach((plane, index) =>
    {
        const [, u, v] = Span([plane.factors, ...basis]) as [Vector3, Vector3, Vector3];
        const foot = Scale(plane.right / Dot(plane.factors, plane.factors), plane.factors);
        const here = shared.filter((point) => IsOn(plane, point));
        const [left, right] = Sides(here.map((point) => Dot(point, u)));
        const [low, high] = Sides(here.map((point) => Dot(point, v)));
        const centre = Add(foot, Combine([(left + right) / 2, (low + high) / 2], u, v));
        const [alongU, alongV] = [(right - left) / 2, (high - low) / 2];
        AddSheet(scene, centre, Scale(alongU, u), Scale(alongV, v), looks[index]!);
        const at = FreeCorner([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([s, t]) => Add(centre, Combine([s! * (alongU + labelGap), t! * (alongV + labelGap)], u, v))), used);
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
