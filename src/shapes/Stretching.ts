import { Size } from "./Arrows";
import type { Columns } from "./Matrix";

// Three perpendicular arrows and their images.
export interface Stretching
{
    arrows: Columns;
    images: Columns;
}

export function FactorsOf({ arrows, images }: Stretching): [number, number, number]
{
    const factor = (i: 0 | 1 | 2) => Size(images[i]) / Size(arrows[i]);
    return [factor(0), factor(1), factor(2)];
}
