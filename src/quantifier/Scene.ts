import { MarkCounterexample, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Locate } from "../shapes/Place";
import { AddBall, AddBox, AddPath, AddPoint } from "../shapes/Scene";

const dotRadius = 0.028;

// The corner (1, 1, 1) stands beside the z axis, so its label stays readable.
export const startView: View = { azimuth: 0.55, elevation: 0.38, distance: 5.8, target: { x: 0, y: 0, z: 0.1 } };

// One label serves every counterexample.
function AddRandomPoints(scene: Scene, points: readonly Vector3[], radius: number, marked: boolean): void
{
    for (const point of points)
    {
        const inBall = Locate(point, radius).inBall;
        if (inBall || marked)
            scene.spheres.push({ centre: point, radius: inBall ? dotRadius : 1.6 * dotRadius, look: inBall ? "point" : "counterexample" });
        else
            MarkCounterexample(scene, point);
        marked ||= !inBall;
    }
}

export function BuildScene(point: Vector3, radius: number, randomPoints: readonly Vector3[], showPoints: boolean, showBall = true): Scene
{
    const scene = StartScene();
    AddBox(scene);
    if (showBall)
        AddBall(scene, radius);
    if (!showPoints)
        return scene;

    AddPath(scene, point);
    const inBall = Locate(point, radius).inBall;
    if (inBall)
        AddPoint(scene, point, "point");
    else
        MarkCounterexample(scene, point);
    AddRandomPoints(scene, randomPoints, radius, !inBall);
    return scene;
}
