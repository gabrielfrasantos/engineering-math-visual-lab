export interface Vector3
{
    x: number;
    y: number;
    z: number;
}

// What a part means. The renderer gives each meaning its colour.
export type Look = "axisX" | "axisY" | "axisZ" | "input" | "output" | "otherOutput" | "insideOut" | "ball" | "plane" | "secondPlane" | "thirdPlane" | "lost" | "lostPlane" | "point" | "counterexample";

export interface Sphere
{
    centre: Vector3;
    radius: number;
    look: Look;
    // A map stretches the sphere: the images of the arrows of length 1 along x, y and z.
    axes?: readonly [Vector3, Vector3, Vector3];
}

export interface Link
{
    from: Vector3;
    to: Vector3;
    radius: number;
    look: Look;
}

// The image of a box under a map. Bit 0 of a corner's index tells the end of the edge along x, bit 1 along y, bit 2 along z.
export interface Block
{
    corners: Vector3[];
    look: Look;
    filled: boolean;
}

export interface Label
{
    text: string;
    at: Vector3;
    // The label names a small mark, so it stands beside the mark and does not cover it.
    beside?: true;
}

export interface Scene
{
    spheres: Sphere[];
    links: Link[];
    arrows: Link[];
    blocks: Block[];
    labels: Label[];
}

// The camera looks at the target from this direction, in radians, and distance.
export interface View
{
    azimuth: number;
    elevation: number;
    distance: number;
    target: Vector3;
}

export const labelGap = 0.15;
export const markerRadius = 0.06;
export const origin: Vector3 = { x: 0, y: 0, z: 0 };

// The corners of each side, in the order that turns the side outwards.
export const blockSides = [[0, 4, 6, 2], [1, 3, 7, 5], [0, 1, 5, 4], [2, 6, 7, 3], [0, 2, 3, 1], [4, 5, 7, 6]] as const;

export function BoxCorners(centre: Vector3, half: number): Vector3[]
{
    const end = (index: number, bit: number) => (index & bit ? half : -half);
    return Array.from({ length: 8 }, (_, i) => ({ x: centre.x + end(i, 1), y: centre.y + end(i, 2), z: centre.z + end(i, 4) }));
}

function AddAxis(scene: Scene, look: Look, name: string, tip: Vector3): void
{
    const along = (factor: number) => ({ x: tip.x * factor, y: tip.y * factor, z: tip.z * factor });
    scene.arrows.push({ from: origin, to: tip, radius: 0.012, look });
    scene.labels.push({ text: name, at: along(1 + (2 * labelGap) / axisLength) });
}

const axisLength = 2.2;

// The three axes. Every lesson adds its own parts.
export function StartScene(): Scene
{
    const scene: Scene = { spheres: [], links: [], arrows: [], blocks: [], labels: [] };
    AddAxis(scene, "axisX", "x", { x: axisLength, y: 0, z: 0 });
    AddAxis(scene, "axisY", "y", { x: 0, y: axisLength, z: 0 });
    AddAxis(scene, "axisZ", "z", { x: 0, y: 0, z: axisLength });
    return scene;
}

// The gap keeps the word off a name that is next to the point.
export function MarkCounterexample(scene: Scene, at: Vector3, gap = 0): void
{
    scene.spheres.push({ centre: at, radius: markerRadius, look: "counterexample" });
    scene.labels.push({ text: "Counterexample", at: { ...at, z: at.z + gap }, beside: true });
}
