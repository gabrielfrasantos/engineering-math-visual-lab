import type { Columns, Matrix } from "../shapes/Matrix";
import type { Three } from "./Numbers";

// In the second and the third set, the third pose is the sum of the first two.
export const poseSets: readonly Columns[] = [
    [{ x: 1, y: 0, z: 1 }, { x: 0, y: 1, z: 1 }, { x: 1, y: 1, z: 0 }],
    [{ x: 1, y: 0, z: 1 }, { x: 0, y: 1, z: 1 }, { x: 1, y: 1, z: 2 }],
    [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }]
];

const [rising, falling, upwards]: Columns = [{ x: 1, y: 1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }];

// The perpendicular directions that E only stretches.
export const keptDirections: Columns = [rising, falling, upwards];

// The perpendicular arrows whose images under A are perpendicular too.
export const squareArrows: Columns = [falling, rising, upwards];
export const squareNames = ["u", "v", "w"] as const;

export function ErrorMatrix([first, second, third]: Three): Matrix
{
    const [m, n] = [(first + second) / 2, (first - second) / 2];
    return [m, n, 0, n, m, 0, 0, 0, third];
}
