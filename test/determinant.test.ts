import { beforeEach, describe, expect, it } from "vitest";
import { DeterminantLesson, entryLimit } from "../src/determinant/DeterminantLesson";
import { Apply, cubeACentre, cubeBCentre, CubesDiffer, IsFlat, MapCube, Measure, SignedVolume } from "../src/determinant/Maps";
import { PoseCheck, PosePrediction } from "../src/determinant/Questions";
import { BuildScene } from "../src/determinant/Scene";
import { FormatNumber } from "../src/lesson/Format";
import { Verdict } from "../src/lesson/Question";
import { Random } from "../src/lesson/Random";
import { origin } from "../src/lesson/Scene";
import { Determinant, identity, type Matrix } from "../src/shapes/Matrix";
import { AdvanceTo, Labels, Numbers, Panel, Seeds } from "./Helpers";

// Independent of the lesson: Gaussian elimination with row exchanges.
function ReferenceDeterminant(matrix: readonly number[]): number
{
    const rows = [matrix.slice(0, 3), matrix.slice(3, 6), matrix.slice(6, 9)];
    let product = 1;
    for (let column = 0; column < 3; ++column)
    {
        const pivot = [0, 1, 2].slice(column).reduce((best, row) => (Math.abs(rows[row]![column]!) > Math.abs(rows[best]![column]!) ? row : best));
        if (rows[pivot]![column] === 0)
            return 0;
        if (pivot !== column)
        {
            [rows[pivot], rows[column]] = [rows[column]!, rows[pivot]!];
            product = -product;
        }
        product *= rows[column]![column]!;
        for (let row = column + 1; row < 3; ++row)
        {
            const factor = rows[row]![column]! / rows[column]![column]!;
            rows[row] = rows[row]!.map((value, i) => value - factor * rows[column]![i]!);
        }
    }
    return product;
}

const random = new Random(1);
const RandomMatrix = () => Seeds(9).map(() => (random.Below(61) - 30) / 10) as unknown as Matrix;
const flat: Matrix = [1, 2, 0, 1, 2, 0, 0, 0, 1];
const mirror: Matrix = [-1, 0, 0, 0, 1, 0, 0, 0, 1];
const Diagonal = (a: number, b: number, c: number): Matrix => [a, 0, 0, 0, b, 0, 0, 0, c];

describe("a map", () =>
{
    it("has the determinant of the reference", () =>
    {
        for (const matrix of Seeds(2000).map(RandomMatrix))
            expect(Determinant(matrix)).toBeCloseTo(ReferenceDeterminant(matrix), 9);
    });

    it("scales every cube by its determinant when it is linear", () =>
    {
        for (const matrix of Seeds(200).map(RandomMatrix))
            for (const centre of [origin, cubeACentre, cubeBCentre])
                expect(SignedVolume(MapCube(matrix, true, centre))).toBeCloseTo(ReferenceDeterminant(matrix), 9);
    });

    it("scales equal cubes by different factors when it is not linear", () =>
    {
        const { determinant, cubeA, cubeB } = Measure(identity, false);
        expect(determinant).toBeUndefined();
        expect(cubeA).toBeCloseTo(0.5, 12);
        expect(cubeB).toBeCloseTo(1.5, 12);
    });

    it("breaks the definition of linear only when it is not linear", () =>
    {
        const deviation = (linear: boolean) =>
            Apply(identity, linear, { x: 1, y: 0, z: 1 }).z - Apply(identity, linear, { x: 1, y: 0, z: 0 }).z - Apply(identity, linear, { x: 0, y: 0, z: 1 }).z;
        expect([deviation(true), deviation(false)]).toEqual([0, 0.5]);
    });

    it("is flat only when it destroys a dimension", () =>
    {
        expect(IsFlat(Determinant(flat))).toBe(true);
        expect(IsFlat(Determinant(Diagonal(0.1, 0.1, 0.1)))).toBe(false);
    });

    it("gives two cubes different sizes only when the screen shows two numbers", () =>
    {
        expect(CubesDiffer(Measure(identity, false))).toBe(true);
        expect(CubesDiffer(Measure(Diagonal(0.1, 0.1, 0.2), false))).toBe(true);
        expect(CubesDiffer(Measure(Diagonal(0.1, 0.1, 0.1), false))).toBe(true);
        expect(CubesDiffer(Measure(flat, false))).toBe(false);
        expect(CubesDiffer(Measure(identity, true))).toBe(false);
    });
});

describe("the questions of Determinant", () =>
{
    it("start with the numbers of the design", () =>
    {
        const { values, question } = PosePrediction(0);
        expect(values).toEqual([2, 1, 0, 0, 1, 0, 0, 0, 0.5]);
        expect(question.prompt).toBe("This matrix multiplies x by 2, then adds y to it. It keeps y and multiplies z by 0.5. What happens to the volume of the box?");
        expect(question.answers[question.right]?.text).toBe("It stays the same.");
        expect(Verdict(question, 0)).toBe("Wrong. You judged by the longest edge. Everything below the diagonal is zero, so the volume factor is the product of the diagonal: 2 × 1 × 0.5 = 1. The slant changes no volume.");
    });

    it("mark in the prediction the answer that the reference gives", () =>
    {
        const rights = Seeds(2000).map((seed) =>
        {
            const { values, question } = PosePrediction(seed);
            const factor = ReferenceDeterminant(values);
            const same = Math.abs(factor - 1) < 1e-9;
            expect(question.right).toBe(same ? 1 : factor > 1 ? 0 : 2);
            expect(same || Math.abs(factor - 1) >= 0.1499).toBe(true);
            expect(question.fact).toContain(`= ${FormatNumber(factor)}.`);
            return question.right;
        });
        expect(new Set(rights).size).toBe(3);
    });

    it("mark in the check the answer that the reference gives", () =>
    {
        const counts = [0, 0, 0, 0];
        const rights = Seeds(2000).map((seed) =>
        {
            const { values, question } = PoseCheck(seed);
            const determinant = ReferenceDeterminant(values);
            const minusSigns = [values[0]!, values[4]!, values[8]!].filter((entry) => entry < 0).length;
            counts[minusSigns]! += 1;
            expect(question.answers[question.right]?.text).toBe(`Factor ${FormatNumber(Math.abs(determinant))}. ${determinant < 0 ? "Inside out." : "Not inside out."}`);
            expect(question.fact).toContain(`= ${FormatNumber(determinant)}.`);
            expect(question.fact.includes("Its minus sign turns space inside out.")).toBe(determinant < 0);
            expect(question.answers.some((answer) => answer.misconception.includes("Two minus signs cancel."))).toBe(minusSigns === 2);
            expect(question.answers.some((answer) => answer.misconception.includes("the three minus signs"))).toBe(minusSigns === 3);
            expect(new Set(question.answers.map((answer) => answer.text)).size).toBe(4);
            return question.right;
        });
        expect(counts[0]).toBe(0);
        expect(Math.min(...counts.slice(1))).toBeGreaterThan(300);
        expect(new Set(rights).size).toBe(4);
    });

    it("use numbers that the controls can make, and never state the determinant", () =>
    {
        for (const seed of Seeds(500))
            for (const { values, question } of [PosePrediction(seed), PoseCheck(seed)])
            {
                expect(values.every((value) => Math.abs(value) <= entryLimit && Math.abs(value * 10 - Math.round(value * 10)) < 1e-9)).toBe(true);
                expect(question.prompt).not.toMatch(/determinant/i);
            }
    });
});

describe("the scene of Determinant", () =>
{
    const Texts = (map: Matrix, linear = true, twoCubes = false, showOutput = true) => BuildScene({ map, linear, twoCubes, showOutput }).labels.slice(3).map((label) => label.text);

    it("says in words what the box became", () =>
    {
        expect(Texts(identity)).toEqual(["volume × 1"]);
        expect(Texts(mirror)).toEqual(["volume × 1, inside out"]);
        expect(Texts(flat)).toEqual(["volume × 0, flat"]);
        expect(BuildScene({ map: mirror, linear: true, twoCubes: false, showOutput: true }).blocks.map((block) => block.look)).toEqual(["input", "insideOut"]);
    });

    it("draws no output and no number while the result is hidden", () =>
    {
        expect(Texts(mirror, true, false, false)).toEqual([]);
        expect(BuildScene({ map: mirror, linear: true, twoCubes: false, showOutput: false }).blocks.length).toBe(1);
    });

    it("marks the counterexample only when the factors differ", () =>
    {
        expect(Texts(identity, false, true)).toEqual(["A: × 0.5", "B: × 1.5", "Counterexample"]);
        expect(Texts(identity, true, true)).toEqual(["A: × 1", "B: × 1"]);
        expect(Texts(flat, false, true)).not.toContain("Counterexample");
    });
});

describe("the lesson Determinant", () =>
{
    let lesson: DeterminantLesson;
    beforeEach(() =>
    {
        lesson = new DeterminantLesson(5);
    });

    it("never shows the answer of an open question", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Determinant: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z"]);
        }
    });

    it("changes the map only while the controls are unlocked", () =>
    {
        expect(lesson.SetValue(0, 3) || lesson.SetHypothesis(false)).toBe(false);
        AdvanceTo(lesson, "test");
        expect(lesson.SetValue(0, 3) && lesson.SetHypothesis(false)).toBe(true);
        expect(lesson.SetValue(9, 1) || lesson.SetValue(0, entryLimit + 0.1)).toBe(false);
        AdvanceTo(lesson, "check");
        expect(lesson.HypothesisHolds()).toBe(true);
        expect(lesson.SetValue(0, 1)).toBe(false);
    });

    it("needs a flat box without a zero on the diagonal", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).not.toContain("The box is flat");
        lesson.SetValue(8, 0);
        expect(Panel(lesson)).toContain("The box is flat, but the matrix has a zero on the diagonal.");
        lesson.SetValue(8, 1);
        lesson.SetValue(3, 2);
        expect(Panel(lesson)).toContain("The box is flat. The determinant is 0. The map destroyed a dimension.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “linear” on.");
    });

    it("breaks the claim from the map that changes nothing", () =>
    {
        AdvanceTo(lesson, "test");
        lesson.SetValue(0, 0);
        AdvanceTo(lesson, "break");
        expect(lesson.Values()).toEqual(identity);
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Cube A: 0.5. Cube B: 1.5. No single number describes this map.");
        expect(Panel(lesson)).toContain("The claim no longer promises this. The theorem is still true: this map is not linear.");
        expect(Numbers(lesson)).toBe("Determinant: none\nCube A: × 0.5\nCube B: × 1.5");
        lesson.SetValue(0, 0);
        expect(Panel(lesson)).toContain("too small to compare");
        expect(Panel(lesson)).not.toContain("No single number");
    });
});
