import { labelGap, type Look, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, Scale } from "../shapes/Arrows";
import { ToPoint } from "../shapes/Place";
import { LengthOf, Measure, type Numbers, TheoremHolds } from "./Product";

export const startView: View = { azimuth: 0.95, elevation: 0.35, distance: 4.4, target: { x: 0.45, y: -0.3, z: 0.5 } };

export interface Triangle
{
    u: Vector3;
    v: Vector3;
    sum: Vector3;
    zIsPositive: boolean;
    numbers: Numbers;
}

export function ToTriangle(values: readonly number[], zIsPositive: boolean): Triangle
{
    const [u, v] = [ToPoint(values), ToPoint(values.slice(3))];
    return { u, v, sum: Add(u, v), zIsPositive, numbers: Measure(u, v, zIsPositive) };
}

function AddArrow(scene: Scene, name: string, to: Vector3, radius: number, look: Look, side = Math.sign(to.z || 1)): void
{
    scene.arrows.push({ from: origin, to, radius, look });
    scene.labels.push({ text: name, at: { ...to, z: to.z + side * 2 * labelGap } });
}

// The ball holds every end of u + v while v turns. The farthest one lies straight on from u.
function AddReach(scene: Scene, { u, numbers }: Triangle): void
{
    const [a, b] = [LengthOf(numbers.uu)!, LengthOf(numbers.vv)!];
    if (a === 0 || b === 0)
        return;

    const farthest = Scale((a + b) / a, u);
    scene.spheres.push({ centre: u, radius: b, look: "ball" }, { centre: farthest, radius: 0.035, look: "point" });
    scene.links.push({ from: u, to: farthest, radius: 0.008, look: "point" });
    scene.labels.push({ text: "|u| + |v|", at: { ...farthest, z: farthest.z + 1.5 * labelGap } });
}

export function BuildScene(triangle: Triangle, showResult: boolean): Scene
{
    const { u, v, sum, zIsPositive, numbers } = triangle;
    const scene = StartScene();
    AddArrow(scene, "u", u, 0.018, "input");
    AddArrow(scene, "v", v, 0.018, "input");
    if (!showResult)
        return scene;

    scene.links.push({ from: u, to: sum, radius: 0.012, look: "input" });
    // Below the arrow: the labels of u, of the farthest point and of the counterexample need the place above it.
    AddArrow(scene, "u + v", sum, 0.03, "output", -1);
    if (zIsPositive)
        AddReach(scene, triangle);
    if (!TheoremHolds(numbers))
        MarkCounterexample(scene, sum);
    return scene;
}
