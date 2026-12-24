import { beforeEach, describe, expect, it } from "vitest";
import { CorollaryLesson } from "../src/corollary/CorollaryLesson";
import { CompareSides, LengthOf, Measure, TheoremHolds } from "../src/corollary/Product";
import { PoseCheck, PosePrediction } from "../src/corollary/Questions";
import { FormatNumber } from "../src/lesson/Format";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { text } from "../src/corollary/Text";
import { Add, Scale } from "../src/shapes/Arrows";
import { InWords } from "../src/shapes/Place";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

const steps = [-1, -0.4, 0, 0.3, 1];
const arrows = steps.flatMap((x) => steps.flatMap((y) => steps.map((z): Vector3 => ({ x, y, z }))));

function ForEachPair(visit: (u: Vector3, v: Vector3) => void): void
{
    for (const u of arrows)
        for (const v of arrows)
            visit(u, v);
}

function Split(values: readonly number[]): [Vector3, Vector3]
{
    const [a, b, c, d, e, f] = values as [number, number, number, number, number, number];
    return [{ x: a, y: b, z: c }, { x: d, y: e, z: f }];
}

function SumLength(u: Vector3, v: Vector3): number
{
    return Math.hypot(u.x + v.x, u.y + v.y, u.z + v.z);
}

describe("the theorem and its corollary", () =>
{
    // The reference for the gap of the theorem: the square of the area between the arrows, from the cross product.
    it("leave a gap of the squared area while every axis counts as positive", () =>
    {
        ForEachPair((u, v) =>
        {
            const numbers = Measure(u, v, true);
            const area = Math.hypot(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x);
            expect(numbers.uu * numbers.vv - numbers.uv ** 2).toBeCloseTo(area ** 2, 12);
            expect([TheoremHolds(numbers), CompareSides(numbers)]).toMatchObject([true, { side: "u + v", holds: true }]);
            expect(LengthOf(numbers.sum)).toBeCloseTo(SumLength(u, v), 7);
        });
    });

    // The reference: the longest side against the other two. With three lengths, both statements fail together.
    it("fail for some arrows only when z counts as negative", () =>
    {
        const seen = new Set<string>();
        ForEachPair((u, v) =>
        {
            const numbers = Measure(u, v, false);
            const uv = u.x * v.x + u.y * v.y - u.z * v.z;
            expect(numbers.uv).toBeCloseTo(uv, 12);
            const comparison = CompareSides(numbers);
            seen.add(`${TheoremHolds(numbers)} ${comparison?.holds} ${comparison?.side}`);
            const sides = [numbers.uu, numbers.vv, numbers.sum].map((square) => Math.sqrt(Math.abs(square) < 1e-9 ? 0 : square)).sort((a, b) => a - b) as [number, number, number];
            expect(comparison?.holds).toBe(sides.some(Number.isNaN) ? undefined : sides[2] <= sides[0] + sides[1] + 1e-9);
        });
        expect([...seen].sort()).toEqual(["false false u", "false false u + v", "false false v", "false undefined undefined", "true true u + v", "true undefined undefined"]);
    });

    it("tell the smallest gaps of tenths from no gap", () =>
    {
        const [u, v] = [{ x: 1, y: 1, z: 0.9 }, { x: 0.9, y: 0.9, z: 0.8 }];
        expect(TheoremHolds(Measure(u, v, false))).toBe(false);
        expect(CompareSides(Measure(u, v, false))).toMatchObject({ side: "u + v", holds: false });
        expect(TheoremHolds(Measure(u, u, false))).toBe(true);
    });

    // The arrow w of the third line of the proof.
    it("agree with the proof", () =>
    {
        expect(text.proof[2]!.text).toContain("w = (v · v) u − (u · v) v. Then w · w = (v · v) × [(u · u)(v · v) − (u · v)²].");
        ForEachPair((u, v) =>
        {
            const { uv, uu, vv } = Measure(u, v, true);
            const w = Add(Scale(vv, u), Scale(-uv, v));
            expect(w.x ** 2 + w.y ** 2 + w.z ** 2).toBeCloseTo(vv * (uu * vv - uv ** 2), 10);
        });
    });

    it("have no length for a square below 0", () =>
    {
        expect([LengthOf(-0.01), LengthOf(-1e-17), LengthOf(0.49)]).toEqual([undefined, 0, 0.7]);
    });
});

describe("the questions of Theorem to corollary", () =>
{
    it("start with the numbers of the design", () =>
    {
        const { values, question } = PosePrediction(0);
        expect(values).toEqual([0.7, -0.4, 0.4, 0.4, -0.2, -0.4]);
        expect(question.prompt).toBe("u has length 0.9 and v has length 0.6. v can turn to any direction. How long is u + v?");
        expect(question.answers.map((answer) => answer.text)).toEqual(["Always 1.5.", "Always 1.082.", "Each length from 0 to 1.5, as v turns.", "Each length from 0.3 to 1.5, as v turns."]);
        expect(question.right).toBe(3);
        expect(Verdict(question, 2)).toBe("Wrong. You let v cancel u. v is too short for that. v adds the most when it points the same way as u: 0.9 + 0.6 = 1.5. " +
            "It takes away the most when it points the opposite way: 0.9 − 0.6 = 0.3. In the scene, u + v has length 1.253.");
    });

    // The reference turns v through many directions and measures the sum.
    it("give the shortest and the longest sum, and a scene that rejects each “always”", () =>
    {
        for (const seed of Seeds(200))
        {
            const { values, question } = PosePrediction(seed);
            const [u, v] = Split(values);
            const [a, b] = [Math.hypot(u.x, u.y, u.z), Math.hypot(v.x, v.y, v.z)];
            const ends = [-b / a, b / a].map((factor) => SumLength(u, { x: factor * u.x, y: factor * u.y, z: factor * u.z }));
            const turned = arrows.filter((d) => Math.hypot(d.x, d.y, d.z) > 0).map((d) => SumLength(u, { x: d.x * b / Math.hypot(d.x, d.y, d.z), y: d.y * b / Math.hypot(d.x, d.y, d.z), z: d.z * b / Math.hypot(d.x, d.y, d.z) }));
            expect(Math.min(...turned)).toBeGreaterThan(ends[0]! - 1e-9);
            expect(Math.max(...turned)).toBeLessThan(ends[1]! + 1e-9);
            expect(ends[0]!).toBeGreaterThan(0.1999);
            expect(question.answers[question.right]!.text).toBe(`Each length from ${FormatNumber(ends[0]!)} to ${FormatNumber(ends[1]!)}, as v turns.`);

            const always = question.answers.slice(0, 2).map((answer) => Number(answer.text.match(/[\d.]+\d/)![0]));
            for (const wrong of always)
                expect(Math.abs(wrong - SumLength(u, v))).toBeGreaterThan(0.049);
        }
    });

    const Checks = (part: string) => Seeds(600).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));
    const RightText = ({ question }: PosedQuestion) => question.answers[question.right]!.text;

    // The reference: arrows with these lengths exist exactly when the product of the lengths covers u · v.
    it("report numbers that clearly fit or clearly do not fit", () =>
    {
        for (const posed of Checks("program reports that"))
        {
            const [u, v] = Split(posed.values);
            const [a, b, uv] = posed.question.prompt.match(/−?\d+\.?\d*/g)!.map((text) => Number(text.replace("−", "-"))) as [number, number, number];
            expect([a, b]).toEqual([Math.hypot(u.x, u.y, u.z), Math.hypot(v.x, v.y, v.z)].map((length) => Number(length.toFixed(9))));
            expect(Math.abs(Math.abs(uv) - a * b)).toBeGreaterThan(0.0999);
            expect(uv).not.toBe(0);
            expect(RightText(posed)).toBe(Math.abs(uv) <= a * b ? "Yes." : "No.");
            expect(posed.question.fact).toContain(`(u · v)² is ${Number((uv * uv).toFixed(4))} and (u · u)(v · v) is ${Number((a * a * b * b).toFixed(4))}. `);
            expect(posed.question.fact).toContain(`For the arrows of the scene, u · v is ${FormatNumber(u.x * v.x + u.y * v.y + u.z * v.z)}.`);
        }
    });

    // The reference tries every pair of sides against the third one.
    it("answer the check about three sides as the rule does", () =>
    {
        const broken = new Set<string>();
        for (const posed of Checks("reports a triangle"))
        {
            const [a, b, c] = posed.question.prompt.match(/sides ([\d.]+), ([\d.]+) and ([\d.]+)\./)!.slice(1).map((side) => Math.round(Number(side) * 10)) as [number, number, number];
            const gaps = [a + b - c, a + c - b, b + c - a];
            expect(gaps).not.toContain(0);
            const fits = Math.min(...gaps) > 0;
            expect(RightText(posed)).toBe(fits ? "The report can be right. It proves nothing about other triangles." : "The report is wrong. If it were right, the theorem would be false.");
            const [first, second, third] = [a, b, c].sort((left, right) => left - right) as [number, number, number];
            expect(posed.question.fact.startsWith(`The longest side is ${third / 10}, and the other two together are ${(first + second) / 10}. ${fits ? "The corollary allows this." : "The theorem gives the corollary"}`)).toBe(true);
            expect(posed.question.fact.endsWith(`another triangle with the sides ${a / 10} and ${b / 10}.`)).toBe(true);
            if (!fits)
                broken.add(gaps[0]! < 0 ? "third" : "first");
        }
        expect(broken).toEqual(new Set(["third", "first"]));
    });

    it("answer the check about a negative z part as the count does", () =>
    {
        const found = new Map<string, number>();
        for (const { question, values } of Seeds(1500).map(PoseCheck))
        {
            if (!question.prompt.includes("counts as negative"))
                continue;
            const [u, v] = Split(values);
            const counted = (w: Vector3) => Math.sqrt(w.x ** 2 + w.y ** 2 - w.z ** 2);
            const sides = [u, v, { x: u.x + v.x, y: u.y + v.y, z: u.z + v.z }].map(counted) as [number, number, number];
            const breaks = sides[2] > sides[0] + sides[1];
            expect(Math.abs(sides[2] - sides[0] - sides[1])).toBeGreaterThan(0.04);
            expect(question.prompt).toContain(`u is ${InWords(u)} and v is ${InWords(v)}.`);
            expect(question.answers[question.right]!.text).toBe(breaks ? "Yes. These two arrows break the rule." : "No. These two arrows still obey the rule.");
            expect(question.fact).toBe(`u has length ${FormatNumber(sides[0])} and v has length ${FormatNumber(sides[1])}, together ${FormatNumber(sides[0] + sides[1])}. ` +
                `u + v has length ${FormatNumber(sides[2])}. The picture still shows ordinary lengths.`);
            // A z part of 0 would tell the answer without a count. Another side that breaks the rule would make “obey” wrong.
            expect(u.z * v.z).not.toBe(0);
            expect(breaks || Math.max(...sides) * 2 <= sides[0] + sides[1] + sides[2]).toBe(true);
            const key = `${breaks} ${Math.sign(u.y * v.y)} ${Math.sign(u.z * v.z)}`;
            found.set(key, (found.get(key) ?? 0) + 1);
        }
        expect(found.size).toBe(8);
        // No sign tells the answer.
        for (const signs of ["1 1", "1 -1", "-1 1", "-1 -1"])
        {
            const [breaking, obeying] = [found.get("true " + signs)!, found.get("false " + signs)!];
            expect(Math.max(breaking, obeying) / (breaking + obeying)).toBeLessThan(0.67);
        }
    });

    it("turn v to every side", () =>
    {
        const signs = Seeds(200).map((seed) => Split(PosePrediction(seed).values)[1]).map((v) => `${Math.sign(v.y)} ${Math.sign(v.z)}`);
        expect(new Set(signs).size).toBe(4);
    });
});

describe("the lesson Theorem to corollary", () =>
{
    let lesson: CorollaryLesson;
    beforeEach(() =>
    {
        lesson = new CorollaryLesson(5);
    });

    it("hides the sum while a question is open, and moves nothing at the answer", () =>
    {
        lesson.Repeat(2);
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("u + v: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z", "u", "v"]);
            expect(lesson.Controls().some((group) => group.visible)).toBe(false);
        }
        const before = [...lesson.RestValues()];
        lesson.Commit(0);
        expect(lesson.Values()).toEqual(before);
        expect(Labels(lesson).slice(0, 6)).toEqual(["x", "y", "z", "u", "v", "u + v"]);
    });

    it("counts z after a check as its question does", () =>
    {
        for (const seed of Seeds(100))
        {
            const review = new CorollaryLesson(5);
            review.StartReview(seed, seed + 1);
            const { prompt, answers, right } = review.Runner().OpenQuestion()!;
            review.Commit(0);
            const negative = prompt.includes("counts as negative");
            expect(review.HypothesisHolds()).toBe(!negative);
            if (negative)
                expect(Numbers(review).includes("Corollary: ") && Numbers(review).includes(">")).toBe(answers[right]!.text.startsWith("Yes."));
        }
    });

    it("measures both statements", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Numbers(lesson)).toBe(["Theorem: 0.04 ≤ 0.2916", "u · v = 0.2. u · u = 0.81. v · v = 0.36.", "Corollary: 1.253 ≤ 1.5", "|u| = 0.9. |v| = 0.6. |u + v| = 1.253."].join("\n"));
        lesson.SetHypothesis(false);
        expect(Numbers(lesson)).toBe(["Theorem: 0.2704 > 0.0196", "u · v = 0.52. u · u = 0.49. v · v = 0.04.", "Corollary: 1.253 > 0.9", "|u| = 0.7. |v| = 0.2. |u + v| = 1.253."].join("\n"));
    });

    it("draws every place where v can end, and the farthest one", () =>
    {
        AdvanceTo(lesson, "test");
        const { spheres, labels } = lesson.BuildScene(lesson.Values());
        expect(spheres[0]).toMatchObject({ centre: { x: 0.7, y: -0.4, z: 0.4 }, look: "ball" });
        expect(spheres[0]!.radius).toBeCloseTo(0.6, 12);
        const { x, y, z } = spheres[1]!.centre;
        expect(Math.hypot(x, y, z)).toBeCloseTo(1.5, 12);
        expect(x / 0.7).toBeCloseTo(z / 0.4, 12);
        expect(labels.at(-1)).toMatchObject({ text: "|u| + |v|", at: { x, y } });
        expect(Panel(lesson)).toContain("The surface of the ball shows every place where u + v can end");
        for (const zero of [[0, 0, 0, 0.4, -0.2, -0.4], [0.7, -0.4, 0.4, 0, 0, 0]])
        {
            Put(lesson, ...zero);
            expect(Labels(lesson)).not.toContain("|u| + |v|");
            expect(Panel(lesson)).not.toContain("ball");
        }
    });

    it("draws the triangle and marks the side that fails", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        const { links, spheres } = lesson.BuildScene(lesson.Values());
        const [u, sum] = [{ x: 0.7, y: -0.4, z: 0.4 }, { x: expect.closeTo(1.1, 9), y: expect.closeTo(-0.6, 9), z: 0 }];
        expect(links).toMatchObject([{ from: u, to: sum }]);
        expect(spheres).toMatchObject([{ centre: sum, look: "counterexample" }]);
    });

    it("judges the task", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).toContain("u + v has length 1.253. u and v together have length 1.5. The gap is about 0.247.");
        Put(lesson, 0.7, -0.4, 0.4, 0.7, -0.4, 0.4);
        expect(Panel(lesson)).toContain("There is no gap: v points the same way as u. Every other direction leaves a gap. (u · v)² and (u · u)(v · v) are equal here.");
        Put(lesson, 1, 1, 0.9, 0.9, 0.9, 0.8);
        expect(Panel(lesson)).toContain("u + v has length 3.17962. u and v together have length 3.17964. The gap is about 0.00001.");
        Put(lesson, 0.7, -0.4, 0.4, 0, 0, 0);
        expect(Panel(lesson)).toContain("An arrow of length 0 makes no triangle. Give u and v a length.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “every axis counts as positive” on.");
    });

    it("shows a counterexample when z counts as negative", () =>
    {
        AdvanceTo(lesson, "break");
        expect(Labels(lesson)).not.toContain("Counterexample");
        expect(Panel(lesson)).toContain("While every axis counts as positive, both statements hold for every two arrows.");
        lesson.SetHypothesis(false);
        expect(Labels(lesson)).toContain("Counterexample");
        expect(lesson.BuildScene(lesson.Values()).spheres.some((sphere) => sphere.look === "ball")).toBe(false);
        const panel = Panel(lesson);
        expect(panel).toContain("(u · v)² is 0.2704, but (u · u)(v · v) is only 0.0196. The theorem fails for these arrows.");
        expect(panel).toContain("The side u + v has length 1.253. The other two sides together have length 0.9. This breaks the corollary too.");
        expect(panel).toContain("The picture still shows ordinary lengths. Only the numbers count z as negative.");
        expect(panel).toContain("The claim no longer promises this. The theorem is still true: here one axis counts as negative.");
        expect(lesson.Banner()).toBe("“every axis counts as positive” is off. The claim of the lesson promises nothing here.");
    });

    it.each([
        ["arrows that still obey both", [0.7, -0.4, 0, 0.4, -0.2, 0], false, "These arrows still obey both statements. The claim does not promise it: u = (0.7, −0.4, 0.4) and v = (0.4, −0.2, −0.4) break both."],
        ["an arrow without a length", [0, 0, 1, 0.4, 0, 0.1], true, "u · u is −1, below 0, so u has no length. The corollary has nothing to compare."],
        ["a triangle that breaks the rule with u", [1, 0, 0, -0.4, 0, 0.3], true, "The side u has length 1. The other two sides together have length 0.784. This breaks the corollary too."],
        ["a triangle that breaks the rule by little", [-0.8, 0, -0.7, 0.7, 0.8, 1], true, "The side u + v has length 0.7483. The other two sides together have length 0.7479. This breaks the corollary too."],
        ["a sum without a length", [0.7, -0.4, 0.4, -0.4, 0.2, 0.4], true, "(u + v) · (u + v) is −0.51, below 0, so u + v has no length."],
        ["arrows that obey the theorem without lengths", [0, 0, 1, 0, 0, 1], false, "These arrows still obey the theorem. The claim does not promise it: u = (0.7, −0.4, 0.4) and v = (0.4, −0.2, −0.4) break it."]
    ] as const)("tells the truth about %s when the hypothesis is off", (_, values, fails, sentence) =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        expect(Put(lesson, ...values)).toBe(true);
        expect(Panel(lesson)).toContain(sentence);
        expect(Labels(lesson).includes("Counterexample")).toBe(fails);
    });

    it("never writes a number that it does not have", () =>
    {
        AdvanceTo(lesson, "break");
        for (const holds of [true, false])
        {
            lesson.SetHypothesis(holds);
            ForEachPair((u, v) =>
            {
                Put(lesson, u.x, u.y, u.z, v.x, v.y, v.z);
                expect(Panel(lesson) + Numbers(lesson)).not.toMatch(/NaN|undefined|Infinity/);
                const [, first, second] = Numbers(lesson).match(/Corollary: (\S+) > (\S+)/) ?? [];
                expect(first === undefined || first !== second).toBe(true);
                expect(Labels(lesson).includes("Counterexample")).toBe(!TheoremHolds(Measure(u, v, holds)));
            });
        }
    });

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([976929152, 1955575250]);
    });
});
