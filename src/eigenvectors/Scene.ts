import { FormatNumber } from "../lesson/Format";
import { labelGap, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Scale, Unit } from "../shapes/Arrows";
import { Multiply, ToColumns } from "../shapes/Matrix";
import { MostRoom } from "../shapes/Patch";
import { AddArrow, AddBall } from "../shapes/Scene";
import type { Direction, State } from "./Stretch";

export const startView: View = { azimuth: 0.6, elevation: 0.4, distance: 6.6, target: { x: 0, y: 0, z: 0.1 } };

const halfLine = 2.4;

export interface SceneState extends State
{
    showImage: boolean;
    // The matrix only stretches the arrow p.
    stretched: boolean;
    // The lines that the scene names.
    directions: readonly Direction[];
    counterexample: boolean;
}

function AddLine(scene: Scene, arrow: Vector3, radius: number, look: "point" | "output"): void
{
    const end = Scale(halfLine, Unit(arrow));
    scene.links.push({ from: Scale(-1, end), to: end, radius, look });
}

function AddDirection(scene: Scene, { arrow, factor }: Direction): void
{
    AddLine(scene, arrow, 0.02, "output");
    const end = Scale(halfLine + labelGap, Unit(arrow));
    scene.labels.push({ text: `× ${FormatNumber(factor)}`, at: MostRoom([end, Scale(-1, end)], scene.labels.map(({ at }) => at), startView) });
}

export function BuildScene({ p, matrix, showImage, stretched, directions, counterexample }: SceneState): Scene
{
    const scene = StartScene();
    AddArrow(scene, p, 0.02, "input", "p");
    if (!showImage)
    {
        AddBall(scene, 1);
        return scene;
    }

    const image = Multiply(matrix, p);
    scene.spheres.push({ centre: origin, radius: 1, look: "ball", axes: ToColumns(matrix) });
    AddArrow(scene, image, 0.03, "output", "A p");
    if (p.x !== 0 || p.y !== 0 || p.z !== 0)
        AddLine(scene, p, stretched ? 0.02 : 0.008, stretched ? "output" : "point");
    directions.forEach((direction) => AddDirection(scene, direction));
    if (counterexample)
        MarkCounterexample(scene, image, 4 * labelGap);
    return scene;
}
