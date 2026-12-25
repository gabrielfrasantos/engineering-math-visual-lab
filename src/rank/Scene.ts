import { labelGap, type Look, markerRadius, origin, type Scene, StartScene, type Vector3, type View } from "../lesson/Scene";
import { Add, Cross, SamePoint, Scale } from "../shapes/Arrows";
import { AddArrow } from "../shapes/Scene";
import { Apply, ImageSpan, Mirrored, NullSpan, type State } from "./Flat";

export const startView: View = { azimuth: 0.6, elevation: 0.5, distance: 6.4, target: { x: 0.1, y: 0.2, z: 0.1 } };

// Five dots along each axis, from −1 to 1.
const dotsAlong = 5;
const dotRadius = 0.028;
const reach = 2.3;
const halfThickness = 0.004;

export interface SceneState extends State
{
    folded: boolean;
    showImage: boolean;
}

function Dots(): Vector3[]
{
    const place = (index: number) => (index % dotsAlong) / 2 - 1;
    return Array.from({ length: dotsAlong ** 3 }, (_, i) => ({ x: place(i), y: place(Math.floor(i / dotsAlong)), z: place(Math.floor(i / dotsAlong ** 2)) }));
}

function AddSheet(scene: Scene, u: Vector3, v: Vector3, half: number, look: Look): void
{
    const normal = Cross(u, v);
    const corners = Array.from({ length: 8 }, (_, i) =>
        Add(Add(Scale(i & 1 ? half : -half, u), Scale(i & 2 ? half : -half, v)), Scale(i & 4 ? halfThickness : -halfThickness, normal)));
    scene.blocks.push({ corners, look, filled: true });
}

interface Style
{
    line: Look;
    sheet: Look;
    reach: number;
    // The label stands at the highest end or at the lowest one, so that two labels do not meet.
    labelOnTop: boolean;
}

function LabelPlace(ends: readonly Vector3[], onTop: boolean): Vector3
{
    return ends.reduce((best, end) => ((end.z > best.z) === onTop && end.z !== best.z ? end : best));
}

// The origin, a line or a plane. All of space needs no mark. Returns the place for a label.
function AddSpan(scene: Scene, [u, v, w]: readonly Vector3[], style: Style): Vector3
{
    if (u === undefined || w !== undefined)
    {
        if (u === undefined)
            scene.spheres.push({ centre: origin, radius: markerRadius, look: style.line });
        return { ...origin, z: -labelGap };
    }

    if (v === undefined)
    {
        const ends = [Scale(style.reach, u), Scale(-style.reach, u)] as const;
        scene.links.push({ from: ends[0], to: ends[1], radius: 0.02, look: style.line });
        return LabelPlace(ends, style.labelOnTop);
    }

    const half = 0.8 * style.reach;
    AddSheet(scene, u, v, half, style.sheet);
    return LabelPlace([[half, half], [half, -half], [-half, half], [-half, -half]].map(([s, t]) => Add(Scale(s!, u), Scale(t!, v))), style.labelOnTop);
}

function AddImage(scene: Scene, { matrix, arrow, folded }: SceneState): void
{
    const image = Apply(matrix, folded, arrow);
    const kept = ImageSpan(matrix);
    // The image of a folded space is only a part of a plane or a line, and the dots show which one.
    if (!folded && (kept.length === 1 || kept.length === 2))
        scene.labels.push({ text: "image", at: AddSpan(scene, kept, { line: "output", sheet: "plane", reach, labelOnTop: false }) });
    const name = folded ? "lost" : "null space";
    scene.labels.push({ text: name, at: AddSpan(scene, NullSpan(matrix, folded), { line: "lost", sheet: "lostPlane", reach: 0.9 * reach, labelOnTop: true }), beside: true });

    AddArrow(scene, arrow, 0.018, "point", "p");
    AddArrow(scene, image, 0.024, "output", "f(p)");
    if (folded)
        AddMirrored(scene, arrow, image);
}

function AddMirrored(scene: Scene, arrow: Vector3, image: Vector3): void
{
    const other = Mirrored(arrow);
    if (SamePoint(arrow, other))
        return;

    AddArrow(scene, other, 0.018, "point", "q");
    for (const from of [arrow, other])
        scene.links.push({ from, to: image, radius: 0.008, look: "point" });
}

export function BuildScene(state: SceneState): Scene
{
    const { matrix, folded, showImage } = state;
    const scene = StartScene();
    for (const dot of Dots())
        scene.spheres.push({ centre: showImage ? Apply(matrix, folded, dot) : dot, radius: dotRadius, look: showImage ? "output" : "input" });
    if (showImage)
        AddImage(scene, state);
    return scene;
}
