import { labelGap, type Look, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { identity, ToColumns } from "../shapes/Matrix";
import { FromPoint } from "../shapes/Place";
import { AddPath, AddPoint } from "../shapes/Scene";
import { Apply, basis, type Map3, Predict, SamePoint, type State } from "./Map";

export const startView: View = { azimuth: 0.75, elevation: 0.55, distance: 6, target: { x: 0.2, y: 0.3, z: 0.3 } };

const gridEnd = 2;
const still: Map3 = { matrix: identity, lift: 0 };

export interface SceneState extends State
{
    showImage: boolean;
    counterexample: boolean;
}

// The floor as squares of side 1, after the map. A map keeps these lines straight, also when it lifts the origin.
function AddGrid(scene: Scene, map: Map3, look: Look): void
{
    const line = (from: Vector3, to: Vector3) => scene.links.push({ from: Apply(map, from), to: Apply(map, to), radius: 0.006, look });
    for (let i = -gridEnd; i <= gridEnd; ++i)
    {
        line({ x: i, y: -gridEnd, z: 0 }, { x: i, y: gridEnd, z: 0 });
        line({ x: -gridEnd, y: i, z: 0 }, { x: gridEnd, y: i, z: 0 });
    }
}

// An arrow of length 0 has no direction to draw.
function AddArrow(scene: Scene, to: Vector3, radius: number, look: Look, name: string): void
{
    if (!SamePoint(origin, to))
        scene.arrows.push({ from: origin, to, radius, look });
    scene.labels.push({ text: name, at: { ...to, z: to.z + labelGap }, beside: true });
}

// x times column 1, then y times column 2, then z times column 3.
function AddColumnPath(scene: Scene, { arrow, map }: State): void
{
    let from = origin;
    const columns = ToColumns(map.matrix);
    FromPoint(arrow).forEach((times, i) =>
    {
        const to = Add(from, Scale(times, columns[i]!));
        if (!SamePoint(from, to))
            scene.links.push({ from, to, radius: 0.014, look: "point" });
        from = to;
    });
}

// The point that the columns predict, and the image that is elsewhere.
function AddMiss(scene: Scene, predicted: Vector3, image: Vector3, counterexample: boolean): void
{
    AddPoint(scene, predicted, "predicted");
    scene.links.push({ from: predicted, to: image, radius: 0.012, look: "counterexample" });
    if (!counterexample)
    {
        AddPoint(scene, image, "f(p)");
        return;
    }
    MarkCounterexample(scene, image);
    scene.labels.push({ text: "f(p)", at: { ...image, z: image.z - 1.5 * labelGap } });
}

function AddImage(scene: Scene, state: SceneState): void
{
    const { arrow, map } = state;
    ToColumns(map.matrix).forEach((column, i) => AddArrow(scene, column, 0.024, "output", `f(e${"₁₂₃"[i]})`));
    AddColumnPath(scene, state);

    const [image, predicted] = [Apply(map, arrow), Predict(map, arrow)];
    if (SamePoint(image, predicted))
        AddPoint(scene, image, "f(p)");
    else
        AddMiss(scene, predicted, image, state.counterexample);
}

export function BuildScene(state: SceneState): Scene
{
    const scene = StartScene();
    AddGrid(scene, state.showImage ? state.map : still, state.showImage ? "output" : "input");
    if (state.showImage)
    {
        AddImage(scene, state);
        return scene;
    }

    basis.forEach((arrow, i) => AddArrow(scene, arrow, 0.024, "input", `e${"₁₂₃"[i]}`));
    AddArrow(scene, state.arrow, 0.018, "point", "p");
    AddPath(scene, state.arrow);
    return scene;
}
