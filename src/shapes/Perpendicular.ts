import { Pick } from "../lesson/Draw";
import type { Random } from "../lesson/Random";
import { basis, Scale } from "./Arrows";
import { type Columns, ToTriple } from "./Matrix";
import { ToPoint } from "./Place";

// Three perpendicular arrows: an axis and two diagonals of the plane across it.
export function DrawFlatArrows(random: Random): Columns
{
    const place = random.Below(3);
    const at = (x: number, y: number, z: number) => ToPoint([0, 1, 2].map((i) => [x, y, z][(i + place) % 3]!));
    return [at(1, 1, 0), at(1, -1, 0), at(0, 0, 1)];
}

// Three perpendicular arrows: a diagonal of the box, and two arrows across it.
export function DrawSolidArrows(random: Random): Columns
{
    const signs = [1, Pick(random, [-1, 1]), Pick(random, [-1, 1])];
    const place = random.Below(3);
    const at = (x: number, y: number, z: number) => ToPoint([0, 1, 2].map((i) => signs[i]! * [x, y, z][(i + place) % 3]!));
    return [at(1, 1, 1), at(1, -1, 0), at(0.5, 0.5, -1)];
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
