import { Pick } from "../lesson/Draw";
import type { Random } from "../lesson/Random";
import type { Columns } from "./Matrix";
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
