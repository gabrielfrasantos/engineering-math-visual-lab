import { labelGap, type Look, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, SamePoint, Scale, Size, Unit } from "../shapes/Arrows";
import { ToColumns } from "../shapes/Matrix";
import { AddPoint } from "../shapes/Scene";
import { GrowthOf, InverseOf, OtherSolution, type State } from "./Errors";

export const startView: View = { azimuth: 0.7, elevation: 0.5, distance: 6, target: { x: 0.2, y: 0.2, z: 0.3 } };

const halfLine = 2.2;

export interface Shown
{
    arrows: boolean;
    errors: boolean;
    // Without an inverse, a line of solutions takes the place of the errors.
    hasInverse: boolean;
}

// The name stands at the middle, because the error starts at the tip.
function AddNamed(scene: Scene, to: Vector3, look: Look, name: string): void
{
    scene.arrows.push({ from: origin, to, radius: 0.03, look });
    scene.labels.push({ text: name, at: Scale(0.5, to), beside: true });
}

function AddError(scene: Scene, from: Vector3, error: Vector3, name: string): void
{
    const to = Add(from, error);
    scene.arrows.push({ from, to, radius: 0.02, look: "lost" });
    scene.labels.push({ text: name, at: { ...to, z: to.z + labelGap }, beside: true });
}

// All errors of this size fill a ball around b. The way back turns it into a stretched ball around p.
function AddErrors(scene: Scene, state: State): void
{
    const [p, b] = [state.arrows[0], state.images[0]];
    const radius = Size(state.error);
    scene.spheres.push({ centre: b, radius, look: "ball" }, { centre: p, radius, look: "ball", axes: ToColumns(InverseOf(state)) });
    AddError(scene, b, state.error, "e");
    AddError(scene, p, GrowthOf(state).moved, "d");
}

function AddSolutions(scene: Scene, state: State): void
{
    const p = state.arrows[0];
    const q = OtherSolution(state);
    const reach = Scale(halfLine, Unit(state.arrows[1]));
    scene.links.push({ from: Add(p, Scale(-1, reach)), to: Add(p, reach), radius: 0.015, look: "lost" });
    if (SamePoint(p, q))
        return;
    scene.arrows.push({ from: origin, to: q, radius: 0.03, look: "input" });
    AddPoint(scene, q, "q");
    MarkCounterexample(scene, q, 4 * labelGap);
}

export function BuildScene(state: State, { arrows, errors, hasInverse }: Shown): Scene
{
    const scene = StartScene();
    if (!arrows)
        return scene;

    AddNamed(scene, state.arrows[0], "input", "p");
    AddNamed(scene, state.images[0], "output", "b");
    if (errors && !hasInverse)
        AddSolutions(scene, state);
    else if (errors && Size(state.error) > 0)
        AddErrors(scene, state);
    return scene;
}
