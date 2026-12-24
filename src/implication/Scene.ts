import { MarkCounterexample, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Locate } from "../shapes/Place";
import { AddBall, AddBox, AddPath, AddPoint } from "../shapes/Scene";

export const startView: View = { azimuth: 0.95, elevation: 0.38, distance: 5.3, target: { x: 0, y: 0, z: 0.2 } };

export function BuildScene(point: Vector3, radius: number, showPoint: boolean): Scene
{
    const scene = StartScene();
    AddBox(scene);
    AddBall(scene, radius);
    if (!showPoint)
        return scene;

    AddPath(scene, point);
    const place = Locate(point, radius);
    if (place.inBall && !place.inBox)
        MarkCounterexample(scene, point);
    else
        AddPoint(scene, point, place.inBall ? "in both" : place.inBox ? "only in the box" : "outside both");
    return scene;
}
