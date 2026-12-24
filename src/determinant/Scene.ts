import { FormatNumber } from "../lesson/Format";
import { BoxCorners, labelGap, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import type { Matrix } from "../shapes/Matrix";
import { cubeACentre, cubeBCentre, CubesDiffer, IsFlat, MapCube, Measure, SignedVolume } from "./Maps";

export const startView: View = { azimuth: 0.95, elevation: 0.38, distance: 5, target: { x: 0, y: 0, z: 0.2 } };

export interface SceneState
{
    map: Matrix;
    linear: boolean;
    twoCubes: boolean;
    showOutput: boolean;
}

// Above the middle of the solid, so a label stays in the picture when a corner does not.
function Above(corners: readonly Vector3[], gap: number): Vector3
{
    const mean = (axis: "x" | "y") => corners.reduce((sum, corner) => sum + corner[axis], 0) / corners.length;
    return { x: mean("x"), y: mean("y"), z: Math.max(...corners.map((corner) => corner.z)) + gap };
}

function InWords(signedVolume: number): string
{
    const factor = "× " + FormatNumber(Math.abs(signedVolume));
    if (IsFlat(signedVolume))
        return factor + ", flat";
    return signedVolume < 0 ? factor + ", inside out" : factor;
}

function AddInput(scene: Scene, centre: Vector3): void
{
    scene.blocks.push({ corners: BoxCorners(centre, 0.5), look: "input", filled: false });
}

function AddOutput(scene: Scene, state: SceneState, centre: Vector3, name: string): void
{
    const corners = MapCube(state.map, state.linear, centre);
    const volume = SignedVolume(corners);
    scene.labels.push({ text: name + InWords(volume), at: Above(corners, 2.5 * labelGap) });
    scene.blocks.push({ corners, look: volume < 0 && !IsFlat(volume) ? "insideOut" : "output", filled: true });
}

export function BuildScene(state: SceneState): Scene
{
    const scene = StartScene();
    const cubes = state.twoCubes ? [{ centre: cubeACentre, name: "A: " }, { centre: cubeBCentre, name: "B: " }] : [{ centre: origin, name: "volume " }];
    for (const { centre, name } of cubes)
    {
        AddInput(scene, centre);
        if (state.showOutput)
            AddOutput(scene, state, centre, name);
    }

    if (state.twoCubes && state.showOutput && !state.linear && CubesDiffer(Measure(state.map, false)))
        MarkCounterexample(scene, Above(MapCube(state.map, false, cubeBCentre), 5 * labelGap));
    return scene;
}
