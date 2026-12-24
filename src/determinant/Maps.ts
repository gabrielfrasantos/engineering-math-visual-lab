import { FormatNumber } from "../lesson/Format";
import { blockSides, BoxCorners, type Vector3 } from "../lesson/Scene";

// Row by row.
export type Matrix = readonly [number, number, number, number, number, number, number, number, number];

export const identity: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const cubeACentre: Vector3 = { x: -1, y: 0, z: 0 };
export const cubeBCentre: Vector3 = { x: 1, y: 0, z: 0 };

// Half the smallest step that the controls can make: 0.1 × 0.1 × 0.1.
const flatLimit = 0.0005;
const brokenGrowth = 0.5;

export interface Numbers
{
    // Missing when the map is not linear: no single number describes it.
    determinant?: number;
    cubeA: number;
    cubeB: number;
}

// The signed volume of the box whose edges are a, b and c.
function TripleProduct(a: Vector3, b: Vector3, c: Vector3): number
{
    return a.x * (b.y * c.z - b.z * c.y) + a.y * (b.z * c.x - b.x * c.z) + a.z * (b.x * c.y - b.y * c.x);
}

export function Determinant(matrix: Matrix): number
{
    const [a, b, c, d, e, f, g, h, i] = matrix;
    return TripleProduct({ x: a, y: d, z: g }, { x: b, y: e, z: h }, { x: c, y: f, z: i });
}

export function IsFlat(volumeFactor: number): boolean
{
    return Math.abs(volumeFactor) < flatLimit;
}

// With "linear" off, z is stretched by a factor that grows with x before the matrix acts.
export function Apply(matrix: Matrix, linear: boolean, point: Vector3): Vector3
{
    const { x, y } = point;
    const z = linear ? point.z : point.z * (1 + brokenGrowth * x);
    const [a, b, c, d, e, f, g, h, i] = matrix;
    return { x: a * x + b * y + c * z, y: d * x + e * y + f * z, z: g * x + h * y + i * z };
}

// The corners of the image of the unit cube.
export function MapCube(matrix: Matrix, linear: boolean, centre: Vector3): Vector3[]
{
    return BoxCorners(centre, 0.5).map((corner) => Apply(matrix, linear, corner));
}

// Negative when the solid is inside out. Every side of the solid is flat.
export function SignedVolume(corners: readonly Vector3[]): number
{
    let sixfold = 0;
    for (const [a, b, c, d] of blockSides)
        sixfold += TripleProduct(corners[a]!, corners[b]!, corners[c]!) + TripleProduct(corners[a]!, corners[c]!, corners[d]!);
    return sixfold / 6;
}

export function Measure(matrix: Matrix, linear: boolean): Numbers
{
    const factor = (centre: Vector3) => Math.abs(SignedVolume(MapCube(matrix, linear, centre)));
    const cubes = { cubeA: factor(cubeACentre), cubeB: factor(cubeBCentre) };
    return linear ? { determinant: Determinant(matrix), ...cubes } : cubes;
}

// False when the numbers on the screen are equal, so that the scene never claims a difference that nobody sees.
export function CubesDiffer(numbers: Numbers): boolean
{
    return FormatNumber(numbers.cubeA) !== FormatNumber(numbers.cubeB);
}
