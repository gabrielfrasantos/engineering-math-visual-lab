import { labelGap, type Look, MarkCounterexample, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, Scale, Size, Unit } from "../shapes/Arrows";
import { bothTurns, Follow, type State, ToTurns, type Turn } from "./Turns";

export const startView: View = { azimuth: 0.7, elevation: 0.5, distance: 5.4, target: { x: 0, y: 0, z: 0.1 } };

// Three different sides and a corner at the origin: only a full turn gives the same picture.
const sides: Vector3 = { x: 1.3, y: 0.75, z: 0.4 };
const farCorner = 7;
// Far from the label of the box.
const markedCorner = 1;
// Two boxes in one place would flicker.
const sameCorner = 1e-6;
const axisReach = 1.7;

export interface Parts
{
    axes: boolean;
    results: boolean;
    counterexample: boolean;
}

function BoxAfter(turns: readonly Turn[], progress: number): Vector3[]
{
    return Array.from({ length: 8 }, (_, i) => Follow(turns, { x: i & 1 ? sides.x : 0, y: i & 2 ? sides.y : 0, z: i & 4 ? sides.z : 0 }, progress));
}

function IsSameBox(one: readonly Vector3[], other: readonly Vector3[]): boolean
{
    return one.every((corner, i) => Size(Add(corner, Scale(-1, other[i]!))) < sameCorner);
}

function AddAxisLine(scene: Scene, axis: Vector3, name: string): void
{
    const tip = Scale(axisReach, Unit(axis));
    scene.links.push({ from: Scale(-1, tip), to: origin, radius: 0.012, look: "point" });
    scene.arrows.push({ from: origin, to: tip, radius: 0.012, look: "point" });
    scene.labels.push({ text: name, at: tip, beside: true });
}

function AddBoxAt(scene: Scene, corners: Vector3[], look: Look, name: string): void
{
    scene.blocks.push({ corners, look, filled: true });
    scene.labels.push({ text: name, at: Scale(1 + labelGap, corners[farCorner]!) });
}

function AddResults(scene: Scene, state: State, counterexample: boolean): void
{
    const [first, second] = ToTurns(state);
    const [one, other] = [BoxAfter([first, second], state.progress), BoxAfter([second, first], state.progress)];
    if (IsSameBox(one, other))
    {
        AddBoxAt(scene, one, "output", state.progress === 0 ? "start" : "both orders");
        return;
    }

    AddBoxAt(scene, one, "output", "first, then second");
    AddBoxAt(scene, other, "otherOutput", "second, then first");
    if (counterexample && state.progress === bothTurns)
        MarkCounterexample(scene, other[markedCorner]!);
}

export function BuildScene(state: State, parts: Parts): Scene
{
    const scene = StartScene();
    scene.blocks.push({ corners: BoxAfter([], 0), look: "input", filled: false });
    if (parts.axes)
    {
        const [first, second] = ToTurns(state);
        AddAxisLine(scene, first.axis, state.apart === 0 ? "axis" : "first axis");
        if (state.apart !== 0)
            AddAxisLine(scene, second.axis, "second axis");
    }
    if (parts.results)
        AddResults(scene, state, parts.counterexample);
    return scene;
}
