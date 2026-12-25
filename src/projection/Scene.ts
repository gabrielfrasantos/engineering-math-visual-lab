import { labelGap, type Look, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, SamePoint, Scale, Span, Unit } from "../shapes/Arrows";
import { PatchAround, PlaceForName } from "../shapes/Patch";
import { AddArrow, AddPoint, AddSheet } from "../shapes/Scene";
import { Between, Distance, type Points, PointsOf, type State } from "./Drop";

export const startView: View = { azimuth: 0.95, elevation: 0.35, distance: 7.2, target: { x: 0.2, y: 0.1, z: 0.4 } };

const markSize = 0.18;

export interface SceneState extends State
{
    slanted: boolean;
    // False while a question is open: q and r would show the answer.
    complete: boolean;
    // True where a slanted drop breaks a claim.
    counterexample: boolean;
}

function AddLink(scene: Scene, from: Vector3, to: Vector3, radius: number, look: Look): void
{
    if (!SamePoint(from, to))
        scene.links.push({ from, to, radius, look });
}

// The small square that marks a right angle at the corner.
function AddRightAngle(scene: Scene, corner: Vector3, first: Vector3, second: Vector3): void
{
    const [a, b] = [Add(corner, Scale(markSize, Unit(first))), Add(corner, Scale(markSize, Unit(second)))];
    const far = Add(a, Between(corner, b));
    AddLink(scene, a, far, 0.01, "point");
    AddLink(scene, b, far, 0.01, "point");
}

function AddDrop(scene: Scene, { p, q, r }: Points, { u, slanted, counterexample }: SceneState): void
{
    scene.spheres.push({ centre: p, radius: Distance(p, q), look: "ball" });
    AddLink(scene, q, p, 0.03, slanted ? "counterexample" : "output");
    AddLink(scene, r, p, 0.012, "point");
    AddLink(scene, q, r, 0.012, "point");
    if (!slanted)
        AddRightAngle(scene, q, Between(q, p), SamePoint(q, r) ? u : Between(q, r));

    if (slanted && counterexample)
        MarkCounterexample(scene, q, 4 * labelGap);
    if (SamePoint(q, r))
        return AddPoint(scene, q, "q and r");
    AddPoint(scene, q, "q");
    AddPoint(scene, r, "r");
}

export function BuildScene(state: SceneState): Scene
{
    const scene = StartScene();
    const points = PointsOf(state, state.slanted);
    const [u, v] = Span([state.u, state.v]) as [Vector3, Vector3];
    const patch = PatchAround(origin, u, v, state.complete ? [points.q, points.r] : []);
    AddSheet(scene, patch, "plane");
    scene.labels.push({ text: "plane", at: PlaceForName(patch, [...scene.labels.map(({ at }) => at), points.p], startView) });
    AddArrow(scene, state.u, 0.02, "input", "u");
    AddArrow(scene, state.v, 0.02, "input", "v");
    AddPoint(scene, points.p, "p");
    if (state.complete)
        AddDrop(scene, points, state);
    return scene;
}
