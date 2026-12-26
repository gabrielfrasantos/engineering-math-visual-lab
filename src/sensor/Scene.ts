import { labelGap, type Look, markerRadius, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, basis, Cross, SamePoint, Scale, Size, Span, Unit } from "../shapes/Arrows";
import { type Columns, identity, ImagesOf, type Matrix, Multiply, ToColumns } from "../shapes/Matrix";
import { PatchAround, PlaceForName } from "../shapes/Patch";
import { FromPoint, InWords } from "../shapes/Place";
import { AddArrow, AddPath, AddSheet } from "../shapes/Scene";
import { squareNames } from "./Facts";
import { type Fit, fitArrows, FittedReadings } from "./Fit";
import type { Three } from "./Numbers";

const thin = 0.02;
const thick = 0.03;
const halfBall = 0.5;
// How far the image of the ball of E reaches.
const errorReach = 2;

// Horizontal, from left to right on the screen.
function Sideways({ azimuth }: View): Vector3
{
    return { x: -Math.sin(azimuth), y: Math.cos(azimuth), z: 0 };
}

function AddLink(scene: Scene, from: Vector3, to: Vector3, look: Look): void
{
    if (!SamePoint(from, to))
        scene.links.push({ from, to, radius: 0.014, look });
}

function AddColumns(scene: Scene, matrix: Matrix, name: string): void
{
    ToColumns(matrix).forEach((column, i) => AddArrow(scene, column, thin, "output", `${name} e${"₁₂₃"[i]}`));
}

function AddStretched(scene: Scene, matrix: Matrix, radius: number, look: Look, centre = origin): void
{
    scene.spheres.push({ centre, radius, look, axes: ToColumns(matrix) });
}

function AddName(scene: Scene, text: string, at: Vector3): void
{
    scene.labels.push({ text, at });
}

// The three readings of the maker, the true arrow and the reading that the learner sets.
export function ReadingScene(matrix: Matrix, arrow: Vector3, answer: Vector3, answered: boolean): Scene
{
    const scene = StartScene();
    AddColumns(scene, matrix, "S");
    const reading = Multiply(matrix, arrow);
    // One name for two equal arrows. A second one would hide it.
    const isSame = SamePoint(answer, arrow);
    AddArrow(scene, arrow, thin, "input", isSame ? "true arrow = your reading" : "true arrow");
    if (!isSame && (!answered || !SamePoint(answer, reading)))
    {
        AddArrow(scene, answer, thin, "otherOutput", "your reading");
        AddPath(scene, answer);
    }
    if (!answered)
        return scene;

    AddArrow(scene, reading, thick, "output", "reading");
    let from = origin;
    ToColumns(matrix).forEach((column, i) =>
    {
        const to = Add(from, Scale(FromPoint(arrow)[i]!, column));
        AddLink(scene, from, to, "point");
        from = to;
    });
    return scene;
}

// Where e₁ goes in each order.
export function MountScene(sensor: Matrix, mount: Matrix, answered: boolean): Scene
{
    const scene = StartScene();
    if (!answered)
    {
        AddColumns(scene, sensor, "S");
        return scene;
    }

    const turned = Multiply(mount, basis[0]);
    AddArrow(scene, basis[0], thin, "input", "e₁");
    AddArrow(scene, turned, thin, "input", "R e₁");
    AddArrow(scene, Multiply(sensor, turned), thick, "output", "S R e₁");
    AddArrow(scene, Multiply(mount, Multiply(sensor, basis[0])), thick, "otherOutput", "R S e₁");
    return scene;
}

export function VolumeScene(matrix: Matrix, mirrors: boolean, answered: boolean): Scene
{
    const scene = StartScene();
    AddColumns(scene, matrix, "A");
    if (!answered)
        scene.spheres.push({ centre: origin, radius: 1, look: "ball" });
    else
        AddStretched(scene, matrix, 1, mirrors ? "insideOut" : "ball");
    return scene;
}

// Three poses, and the plane that holds them when they reach no more.
export function PosesScene(matrix: Matrix, poses: Columns | undefined, view: View): Scene
{
    const scene = StartScene();
    if (poses === undefined)
    {
        AddColumns(scene, matrix, "A");
        return scene;
    }

    const [first, second, more] = Span(poses) as [Vector3, Vector3, Vector3?];
    if (more === undefined)
    {
        const patch = PatchAround(origin, first, second, poses);
        AddSheet(scene, patch, "plane");
        AddName(scene, "plane", PlaceForName(patch, poses, view));
    }
    poses.forEach((pose) => AddArrow(scene, pose, thin, "input", InWords(pose)));
    return scene;
}

export function ArrowScene(matrix: Matrix, arrow: Vector3, answer: Vector3, answered: boolean): Scene
{
    const scene = StartScene();
    AddArrow(scene, Multiply(matrix, arrow), thick, "output", "reading");
    if (!answered || !SamePoint(answer, arrow))
    {
        AddArrow(scene, answer, thin, "otherOutput", "your arrow");
        AddPath(scene, answer);
    }
    if (!answered)
        return scene;

    AddArrow(scene, arrow, thick, "input", "true arrow");
    if (!SamePoint(answer, arrow))
        AddArrow(scene, Multiply(matrix, answer), thin, "otherOutput", "its reading");
    return scene;
}

// A point with its name above it or, for the side −1, below it.
function AddMark(scene: Scene, at: Vector3, text: string, side: number): void
{
    scene.spheres.push({ centre: at, radius: markerRadius, look: "point" });
    AddName(scene, text, { ...at, z: at.z + side * 2 * labelGap });
}

// Shows the plane of all fits open, and its perpendicular arrows upright on the screen.
export const fitView: View = { azimuth: 0.75 * Math.PI, elevation: 0.45, distance: 6.2, target: origin };
// Shows the plane of each pose set open.
export const posesView: View = { azimuth: 0.6, elevation: 0.45, distance: 7.6, target: origin };

// The closest fits of all rounds. A plane that fits only this one would hint at it.
const farthestFits: Fit[] = [[0, -1.25], [0, 1.25]];

// Every point holds three numbers, one for each pose.
export function FitScene(readings: Vector3, fit: Vector3, closest: Vector3, answered: boolean, view: View): Scene
{
    const scene = StartScene();
    const [u, v] = Span(fitArrows) as [Vector3, Vector3];
    const patch = PatchAround(origin, u, v, [...farthestFits.map(FittedReadings), fit]);
    AddSheet(scene, patch, "plane");
    AddName(scene, "all fits", PlaceForName(patch, [readings, closest, fit], view));
    // The names stand on the outer sides, so that no name hides the short line between the points.
    const outwards = readings.z > closest.z ? 1 : -1;
    AddMark(scene, readings, "p", outwards);
    if (!answered || !SamePoint(fit, closest))
        AddMark(scene, fit, "r", -outwards);
    if (!answered)
        return scene;

    AddMark(scene, closest, SamePoint(fit, closest) ? "q and r" : "q", -outwards);
    AddLink(scene, closest, readings, "output");
    AddLink(scene, fit, readings, "otherOutput");
    return scene;
}

// The directions as arrows of length 1. After the answer, their images as arrows of a smaller ball.
export function ErrorsScene(matrix: Matrix, directions: readonly Vector3[], largest: number, answered: boolean): Scene
{
    const scene = StartScene();
    const radius = answered ? errorReach / largest : 1;
    for (const direction of directions)
    {
        const arrow = Scale(radius, Unit(direction));
        if (answered)
            AddArrow(scene, Multiply(matrix, arrow), thick, "output", `E ${InWords(direction)}`);
        else
            AddArrow(scene, arrow, thin, "input", InWords(direction));
    }
    AddStretched(scene, answered ? matrix : identity, radius, "ball");
    return scene;
}

export function FactorsScene(matrix: Matrix, arrows: Columns, answered: boolean): Scene
{
    const scene = StartScene();
    arrows.forEach((arrow, i) => AddArrow(scene, arrow, thin, "input", squareNames[i]!));
    ImagesOf(matrix, arrows).forEach((image, i) => AddArrow(scene, image, thick, "output", `A ${squareNames[i]!}`));
    if (answered)
        AddStretched(scene, matrix, 1, "ball");
    return scene;
}

// One stretched ball for each set, all with the same height. The roundest one has the smallest limit.
export function LimitScene(sets: readonly Three[], best: number, view: View): Scene
{
    const scene = StartScene();
    const sideways = Sideways(view);
    const inwards = Cross(sideways, basis[2]);
    sets.forEach(([largest, middle, smallest], i) =>
    {
        const centre = Scale(1.9 * (i - 1), sideways);
        const axes = [Scale(smallest / largest, sideways), Scale(middle / largest, inwards), basis[2]] as const;
        scene.spheres.push({ centre, radius: 1, look: i === best ? "output" : "ball", axes });
        AddName(scene, `Set ${i + 1}`, { ...centre, z: -1 - 2 * labelGap });
    });
    return scene;
}

export function BallScene(matrix: Matrix): Scene
{
    const scene = StartScene();
    AddStretched(scene, matrix, 1, "ball");
    AddColumns(scene, matrix, "A");
    return scene;
}

// The readings of a ball of true arrows, and the ball that the correction gives back.
export function ResultScene(matrix: Matrix, view: View): Scene
{
    const scene = StartScene();
    const sideways = Sideways(view);
    const [left, right] = [Scale(-1.7, sideways), Scale(1.7, sideways)];
    AddStretched(scene, matrix, halfBall, "ball", left);
    AddName(scene, "readings", { ...left, z: -halfBall * Size(ToColumns(matrix)[2]) - 2 * labelGap });
    scene.spheres.push({ centre: right, radius: halfBall, look: "output" });
    AddName(scene, "after the correction", { ...right, z: -halfBall - 2 * labelGap });
    return scene;
}
