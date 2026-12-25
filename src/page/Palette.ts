import type { Look } from "../lesson/Scene";

export interface Material
{
    color: number;
    opacity: number;
}

type Palette = Record<Look, Material>;

const Solid = (color: number): Material => ({ color, opacity: 1 });

const light: Palette = {
    axisX: Solid(0xc0392b),
    axisY: Solid(0x229954),
    axisZ: Solid(0x1f5fbf),
    input: Solid(0x6b7280),
    output: { color: 0x3498db, opacity: 0.72 },
    otherOutput: { color: 0xe67e22, opacity: 0.72 },
    insideOut: { color: 0xe67e22, opacity: 0.72 },
    ball: { color: 0x3498db, opacity: 0.3 },
    plane: { color: 0x3498db, opacity: 0.2 },
    secondPlane: { color: 0xe67e22, opacity: 0.25 },
    thirdPlane: { color: 0x8e44ad, opacity: 0.25 },
    lost: Solid(0xe67e22),
    lostPlane: { color: 0xe67e22, opacity: 0.25 },
    point: Solid(0x1f2937),
    counterexample: Solid(0xc0392b)
};

const dark: Palette = {
    ...light,
    axisX: Solid(0xe8695c),
    axisY: Solid(0x3fbf74),
    axisZ: Solid(0x6fa0f0),
    input: Solid(0x9aa5b1),
    point: Solid(0xe6eaee),
    counterexample: Solid(0xf0564a)
};

export function PaletteFor(isDark: boolean): Palette
{
    return isDark ? dark : light;
}
