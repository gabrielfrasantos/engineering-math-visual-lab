import type { Label, Link, Scene, Vector3, View } from "../lesson/Scene";
import { Add, Scale, Size } from "./Arrows";

// Sizes on the smallest screen, in parts of the distance to the target: a letter, a line of text, and how far a name stands above its mark.
const letter = 0.0235;
const line = 0.056;
const lift = 0.057;
// The part of the screen from its centre that names use.
const room = 0.42;
const nearest = 4.6;

const elevations = [0.25, 0.45, 0.65];
// The azimuth of most start views, so that the axes keep their places where possible.
const usual = 0.6;
const directions = 24;

interface Flat
{
    x: number;
    y: number;
}

function Flatten({ x, y, z }: Vector3, { azimuth, elevation }: View): Flat
{
    const [cosine, sine] = [Math.cos(azimuth), Math.sin(azimuth)];
    return { x: y * cosine - x * sine, y: z * Math.cos(elevation) - (x * cosine + y * sine) * Math.sin(elevation) };
}

// 0 for two names that do not touch, and 1 for two names at one place.
function Overlap(a: Label, b: Label, view: View): number
{
    const [first, second] = [a, b].map((label) =>
    {
        const { x, y } = Flatten(label.at, view);
        return { x, y: y + (label.beside ? lift * view.distance : 0) };
    }) as [Flat, Flat];
    const across = Math.abs(first.x - second.x) / ((a.text.length + b.text.length + 2) / 2 * letter * view.distance);
    const up = Math.abs(first.y - second.y) / (line * view.distance);
    return Math.max(0, 1 - Math.max(across, up));
}

// 0 for an arrow that the learner sees at half its length or more, and 1 for one that points at the learner.
function Hidden({ from, to }: Link, view: View): number
{
    const along = Add(to, Scale(-1, from));
    const { x, y } = Flatten(along, view);
    return Math.max(0, 1 - 2 * Math.hypot(x, y) / Size(along));
}

// The names that hide each other, and the arrows that point at the learner. 0 when all is clear.
export function Clutter({ labels, arrows }: Scene, view: View): number
{
    const pairs = labels.flatMap((label, i) => labels.slice(i + 1).map((other) => Overlap(label, other, view)));
    return pairs.reduce((sum, each) => sum + each, 0) + arrows.reduce((sum, arrow) => sum + Hidden(arrow, view), 0);
}

function Detour({ azimuth, elevation }: View): number
{
    return 0.25 * (1 - Math.cos(azimuth - usual)) + 0.05 * Math.abs(elevation - elevations[1]!);
}

// Close enough to read the scene and far enough to hold all its names.
function DistanceFor(scenes: readonly Scene[]): number
{
    const reach = Math.max(...scenes.flatMap(({ labels }) => labels.map(({ at }) => Size(at))));
    return Math.max(nearest, reach / room);
}

// The view that shows the names and the arrows of all these scenes best. A scene can depend on the view.
export function ClearestView(scenesFrom: (view: View) => Scene[]): View
{
    const target = { x: 0, y: 0, z: 0 };
    const start: View = { azimuth: usual, elevation: elevations[1]!, distance: 1, target };
    const distance = DistanceFor(scenesFrom(start));
    const views = elevations.flatMap((elevation) => Array.from({ length: directions }, (_, i): View => ({ azimuth: usual + i * 2 * Math.PI / directions, elevation, distance, target })));
    const cost = (view: View) => scenesFrom(view).reduce((sum, scene) => sum + Clutter(scene, view), Detour(view));
    return views.map((view) => ({ view, cost: cost(view) })).reduce((best, each) => (each.cost < best.cost ? each : best)).view;
}
