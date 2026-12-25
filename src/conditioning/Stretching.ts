import { Pick } from "../lesson/Draw";
import type { Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { basis, Dot, Scale, Unit } from "../shapes/Arrows";
import { type Columns, Determinant, FromColumns, ToTriple } from "../shapes/Matrix";
import { DrawAxisArrows, DrawEvenArrows, DrawFlatArrows, DrawPerpendicular } from "../shapes/Perpendicular";
import { FactorsOf, type Stretching } from "../shapes/Stretching";
import type { State } from "./Errors";
import { startView } from "./Scene";

export function DrawSigned(random: Random): Columns
{
    return ToTriple(DrawFlatArrows(random).map((arrow) => Scale(Pick(random, [-1, 1]), arrow)));
}

// A mirror is no turn, so one factor would be negative.
export function WithoutMirror(arrows: Columns, images: Columns): Columns
{
    const isMirror = Determinant(FromColumns(arrows)) * Determinant(FromColumns(images)) < 0;
    return isMirror ? [images[0], images[1], Scale(-1, images[2])] : images;
}

const sight = Unit({ x: Math.cos(startView.azimuth), y: Math.sin(startView.azimuth), z: Math.tan(startView.elevation) });

// No important arrow points at the viewer, and p and b have different lines.
export function IsReadable({ arrows, images }: State): boolean
{
    const along = (a: Vector3, b: Vector3) => Math.abs(Dot(Unit(a), Unit(b)));
    return [arrows[0], arrows[1], images[0]].every((arrow) => along(arrow, sight) < 0.8) && along(arrows[0], images[0]) < 0.9;
}

// The state needs the arrow with the largest factor first and the one with the smallest second.
export function InOrder({ arrows, images }: Stretching, size: number): State
{
    const factors = FactorsOf({ arrows, images });
    const [second, third, first] = [0, 1, 2].sort((i, j) => factors[i]! - factors[j]!) as [number, number, number];
    const order = (columns: Columns) => ToTriple([first, second, third].map((i) => columns[i]!));
    return { error: Scale(size, Unit(images[second]!)), step: 0, arrows: order(arrows), images: order(images) };
}

// The place of the arrow with the smallest factor. 3 when all factors are equal.
export type Weakest = 0 | 1 | 2 | 3;

export function WeakestOf(stretching: Stretching): Weakest | undefined
{
    const factors = FactorsOf(stretching);
    const [first, second, third] = [...factors].sort((a, b) => a - b) as [number, number, number];
    if (third - first < 1e-9)
        return 3;
    return second > 1.1 * first ? factors.indexOf(first) as Weakest : undefined;
}

function DrawPlainStretching(random: Random): Stretching
{
    const [first, second, third] = DrawSigned(random);
    const arrows: Columns = [first, second, Scale(Pick(random, [0.5, 1, 2]), third)];
    return { arrows, images: WithoutMirror(arrows, DrawPerpendicular(random)) };
}

type Trap = readonly [number, number, number, number];

// The length of the third arrow, then the lengths of the three images. Each set defeats a rule that does not divide.
const traps: Record<Exclude<TrapName, "none">, readonly [Trap, ...Trap[]]> = {
    // The shortest image does not have the smallest factor.
    image: [[0.5, 1, 1.5, 0.5], [0.5, 1.5, 2, 1], [0.5, 1.5, 2, 0.75], [1, 1.25, 2, 1], [1, 1.5, 2, 1.25], [1, 2, 2.5, 1.75], [2, 1.25, 2, 1.5], [2, 1, 1.5, 1.25], [2, 1.75, 2.5, 2]],
    // The arrow with the smallest factor is long, but another one grows by less.
    growth: [[0.5, 2, 2.5, 0.8], [0.5, 2, 2.5, 1], [0.5, 1.75, 2.5, 0.75], [0.5, 1.75, 2, 0.75], [0.5, 1.75, 2.25, 0.7]],
    // The arrow with the smallest factor is short, but another one shrinks by more.
    loss: [[0.5, 1, 1.25, 0.25], [0.5, 1, 1.5, 0.25], [0.5, 0.75, 1.25, 0.2], [1, 0.8, 1.2, 0.5], [1, 0.8, 1.5, 0.5]]
};
// A loss comes twice as often. Only it defeats "the longest arrow, then the shortest image".
export const trapNames = ["none", "image", "growth", "loss", "loss"] as const;
type TrapName = typeof trapNames[number];

function DrawTrap(random: Random, trap: Exclude<TrapName, "none">): Stretching
{
    const [length, ...sizes] = Pick(random, traps[trap]);
    const [first, second, third] = DrawSigned(random);
    const arrows: Columns = [first, second, Scale(length, third)];
    return { arrows, images: WithoutMirror(arrows, ToTriple(DrawAxisArrows(random).map((axis, i) => Scale(sizes[i]!, axis)))) };
}

export function DrawStretching(random: Random, weakest: Weakest, trap: TrapName): Stretching
{
    if (weakest !== 3)
    {
        const { arrows, images } = trap === "none" ? DrawPlainStretching(random) : DrawTrap(random, trap);
        // The arrows move in a circle until the one with the smallest factor has the wanted place.
        const shift = 3 + (WeakestOf({ arrows, images }) ?? 0) - weakest;
        const move = (columns: Columns) => ToTriple([0, 1, 2].map((i) => columns[(i + shift) % 3]!));
        return { arrows: move(arrows), images: move(images) };
    }

    const factor = Pick(random, [0.5, 1, 1.5]);
    const isFlat = random.Below(2) === 0;
    const arrows = isFlat ? DrawSigned(random) : basis;
    const images = isFlat ? DrawSigned(random) : DrawEvenArrows(random);
    return { arrows, images: WithoutMirror(arrows, ToTriple(images.map((image) => Scale(factor, image)))) };
}

const flatArrows: Columns = [{ x: 1, y: 1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }];
export const fixedStretchings: Record<Weakest, Stretching> = {
    0: { arrows: flatArrows, images: [{ x: 0, y: 1, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }] },
    1: { arrows: flatArrows, images: [{ x: 0, y: 2, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }] },
    2: { arrows: flatArrows, images: [{ x: 0, y: 2, z: 0 }, { x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }] },
    3: { arrows: flatArrows, images: flatArrows }
};
