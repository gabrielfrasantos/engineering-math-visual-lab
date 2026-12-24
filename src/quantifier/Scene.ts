import { type Look, markerRadius, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Locate } from "../shapes/Place";
import { AddBall, AddBox, AddPath, AddPoint } from "../shapes/Scene";

const dotRadius = 0.028;

// The corner (1, 1, 1) stands beside the z axis, so its label stays readable.
export const startView: View = { azimuth: 0.55, elevation: 0.38, distance: 5.8, target: { x: 0, y: 0, z: 0.1 } };

// What a point outside the ball means for the claim.
export interface Meaning
{
    text: string;
    look: Look;
}

export const counterexample: Meaning = { text: "Counterexample", look: "counterexample" };
export const example: Meaning = { text: "Example", look: "output" };

function MarkOutside(scene: Scene, at: Vector3, { text, look }: Meaning): void
{
    scene.spheres.push({ centre: at, radius: markerRadius, look });
    scene.labels.push({ text, at, beside: true });
}

// One label serves every point outside the ball.
function AddRandomPoints(scene: Scene, points: readonly Vector3[], radius: number, marked: boolean, outside: Meaning): void
{
    for (const point of points)
    {
        const inBall = Locate(point, radius).inBall;
        if (inBall || marked)
            scene.spheres.push({ centre: point, radius: inBall ? dotRadius : 1.6 * dotRadius, look: inBall ? "point" : outside.look });
        else
            MarkOutside(scene, point, outside);
        marked ||= !inBall;
    }
}

export function BuildScene(point: Vector3, radius: number, randomPoints: readonly Vector3[], showPoints: boolean, showBall = true, outside = counterexample): Scene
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
        MarkOutside(scene, point, outside);
    AddRandomPoints(scene, randomPoints, radius, !inBall, outside);
    return scene;
}
