import { Pick } from "../lesson/Draw";
import type { Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import { Add, basis, Cross, Scale, Size } from "../shapes/Arrows";
import { type Columns, Determinant, FromColumns } from "../shapes/Matrix";
import { DrawFlatArrows, DrawSolidArrows } from "../shapes/Perpendicular";
import { FromPoint, ToPoint } from "../shapes/Place";

// Longer images leave the screen of a phone.
const longestImage = 2.6;

export function ToTriple(arrows: readonly Vector3[]): Columns
{
    const [u, v, w] = arrows as [Vector3, Vector3, Vector3];
    return [u, v, w];
}

// The images of the arrows along x and y, in one plane. They are perpendicular after a turn by 22.5° or 45°.
type Slant = readonly [number, number, number, number];
const startSlant: Slant = [0.4, -0.8, 0.8, 1.2];
const slants: readonly [Slant, ...Slant[]] = [
    startSlant, [0.6, 0.8, -0.4, 0.6], [0.2, -0.6, 0.6, 1], [0.8, 1.2, -0.4, 0.8], [1.4, 0.4, 0.4, 0.6],
    [1, 0.6, 0.6, 1], [1, 0, 0.6, 0.8], [0.6, -0.8, 0, 1], [1.2, -0.4, 1.2, 0.4], [0.8, -0.4, -0.4, 0.8]
];

function FromSlant([a, b, c, d]: Slant, third: number): Columns
{
    return [{ x: a, y: b, z: 0 }, { x: c, y: d, z: 0 }, { x: 0, y: 0, z: third }];
}

export const startImages = FromSlant(startSlant, 0.5);

export function DrawPlacedSlant(random: Random): Columns
{
    const [a, b, c, d] = Pick(random, slants);
    // With x and y exchanged on both sides, a turn by 22.5° becomes 67.5°.
    const slant: Slant = random.Below(2) === 0 ? [a, b, c, d] : [d, c, b, a];
    const images = FromSlant(slant, Pick(random, [0.5, 0.8, 1.2]));
    // A turn of the images only. It exchanges the axes in a circle and reverses two of them or none.
    const place = random.Below(3);
    const signs = Pick(random, [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]]);
    return ToTriple(images.map((image) => ToPoint([0, 1, 2].map((i) => signs[i]! * FromPoint(image)[(i + place) % 3]! + 0))));
}

export function DrawAxisArrows(random: Random): Columns
{
    const place = random.Below(3);
    return ToTriple([0, 1, 2].map((i) => Scale(Pick(random, [-1, 1]), basis[(i + place) % 3]!)));
}

// Three perpendicular arrows of the length 1.5.
export function DrawEvenArrows(random: Random): Columns
{
    const signs = [1, 2, 3].map(() => Pick(random, [-1, 1]));
    const place = random.Below(3);
    const at = (x: number, y: number, z: number) => ToPoint([x * signs[0]!, y * signs[1]!, z * signs[2]!]);
    const arrows = [at(0.5, 1, 1), at(1, 0.5, -1), at(1, -1, 0.5)];
    return ToTriple([0, 1, 2].map((i) => arrows[(i + place) % 3]!));
}

export function DrawPerpendicular(random: Random): Columns
{
    const arrows = Pick(random, [DrawAxisArrows, DrawEvenArrows, DrawFlatArrows, DrawSolidArrows])(random);
    const place = random.Below(3);
    return ToTriple([0, 1, 2].map((i) => Scale(Pick(random, [0.5, 1, 1, 1.5, 2]), arrows[(i + place) % 3]!)));
}

// Changes one number of one image.
export function Disturb(random: Random, images: Columns): Columns
{
    const [which, axis, change] = [random.Below(3), random.Below(3), Pick(random, [-1, -0.5, 0.5, 1])];
    return ToTriple(images.map((image, i) => (i === which ? Add(image, Scale(change, basis[axis]!)) : image)));
}

// Reverses one image along one axis. The length stays.
export function Reflect(random: Random, images: Columns): Columns
{
    const [which, axis] = [random.Below(3), random.Below(3)];
    return ToTriple(images.map((image, i) => (i === which ? ToPoint(FromPoint(image).map((number, j) => (j === axis ? -number : number))) : image)));
}

// Moves one image towards another one. The third image, at the given place, stays perpendicular to both.
export function Skew(random: Random, images: Columns, third: number): Columns
{
    const side = 1 + random.Below(2);
    const which = (third + side) % 3;
    const towards = images[(third + 3 - side) % 3]!;
    const part = Pick(random, [-1, -0.5, 0.5, 1]);
    return ToTriple(images.map((image, i) => (i === which ? Add(image, Scale(part, towards)) : image)));
}

// The images fill space, or a plane when one of them is zero.
export function IsReadable(images: Columns): boolean
{
    const filled = ToTriple(images.map((image, i) => (Size(image) === 0 ? Cross(images[(i + 1) % 3]!, images[(i + 2) % 3]!) : image)));
    return Math.abs(Determinant(FromColumns(filled))) >= 0.25 && images.every((image) => Size(image) <= longestImage);
}
