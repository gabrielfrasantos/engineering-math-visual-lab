import { beforeEach, describe, expect, it } from "vitest";
import { AxiomsLesson } from "../src/axioms/AxiomsLesson";
import { EndOn, HeightAt, IsOn, Miss } from "../src/shapes/Plane";
import { PoseCheck, PosePrediction } from "../src/axioms/Questions";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import { FormatNumber } from "../src/lesson/Format";
import type { Vector3 } from "../src/lesson/Scene";
import { Add, Scale } from "../src/shapes/Arrows";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

const steps = [-1, -0.7, -0.2, 0, 0.3, 1];

// The reference: the volume of the slanted box on three points of the plane and the tested point. Its base covers an area of 4 on the ground.
function MissByVolume(corners: readonly [Vector3, Vector3, Vector3], point: Vector3): number
{
    const [a, b, c] = [corners[1], corners[2], point].map(({ x, y, z }) => [x - corners[0].x, y - corners[0].y, z - corners[0].z]) as [number[], number[], number[]];
    const minor = (i: number, j: number) => a[i]! * b[j]! - a[j]! * b[i]!;
    return (minor(1, 2) * c[0]! + minor(2, 0) * c[1]! + minor(0, 1) * c[2]!) / 4;
}

function ForEachPair(visit: (u: readonly [number, number], v: readonly [number, number]) => void): void
{
    for (const ux of steps)
        for (const uy of steps)
            for (const vx of steps)
                for (const vy of steps)
                    visit([ux, uy], [vx, vy]);
}

describe("the plane", () =>
{
    it("agrees with the volume over three of its points", () =>
    {
        const plane = { climbX: 0.3, climbY: -0.5, atOrigin: 0.4 };
        const corners = [{ x: -1, y: -1, z: 0.6 }, { x: 1, y: -1, z: 1.2 }, { x: -1, y: 1, z: -0.4 }] as const;
        ForEachPair(([x, y], [z]) => expect(Miss(plane, { x, y, z })).toBeCloseTo(MissByVolume(corners, { x, y, z }), 12));
        expect(HeightAt(plane, 0, 0)).toBe(0.4);
    });

    it("keeps every sum and multiple when it contains the origin", () =>
    {
        const plane = { climbX: 0.3, climbY: -0.5, atOrigin: 0 };
        ForEachPair((first, second) =>
        {
            const [u, v] = [EndOn(plane, ...first), EndOn(plane, ...second)];
            expect(IsOn(plane, Add(u, v))).toBe(true);
            for (const c of [-2, -0.5, 0, 1.7])
                expect(IsOn(plane, Scale(c, u))).toBe(true);
        });
    });

    it("loses every sum by its height at the origin", () =>
    {
        const plane = { climbX: 0.3, climbY: -0.5, atOrigin: 0.1 };
        ForEachPair((first, second) =>
        {
            const sum = Add(EndOn(plane, ...first), EndOn(plane, ...second));
            expect(Miss(plane, sum)).toBeCloseTo(0.1, 12);
            expect(IsOn(plane, sum)).toBe(false);
        });
    });
});

describe("the questions of Axioms and definitions", () =>
{
    it("start with the numbers of the design", () =>
    {
        const { values, question } = PosePrediction(0);

        expect(values).toEqual([0.8, -0.2, 0.2, -0.6, -0.5, 0.5, -0.5, 0]);
        expect(question.prompt).toBe("The plane contains the origin. u ends on the plane at height 0.5. v ends on the plane at height 0.4. Where does u + v end?");
        expect(Verdict(question, 0)).toBe("Wrong. You added the heights and forgot that the plane climbs too. u + v ends at height 0.5 + 0.4 = 0.9. The plane has the same height there, at x = 1 and y = −0.8.");
        expect(question.answers[question.right]!.text).toBe("On the plane.");
    });

    it("make the sum higher than both arrows, on arrows that point apart", () =>
    {
        for (const seed of Seeds(500))
        {
            const [ux, uy, vx, vy, , climbX, climbY, atOrigin] = PosePrediction(seed).values as [number, number, number, number, number, number, number, number];
            const [u, v] = [climbX * ux + climbY * uy, climbX * vx + climbY * vy];
            expect(Math.min(u, v)).toBeGreaterThan(0.1999);
            expect(Math.abs(ux * vy - uy * vx)).toBeGreaterThan(0.2999);
            expect(atOrigin).toBe(0);
        }
    });

    const Checks = (part: string) => Seeds(900).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));
    const RightText = ({ question }: PosedQuestion) => question.answers[question.right]!.text;
    const ArrowsIn = (text: string) => [...text.matchAll(/\((−?[\d.]+), (−?[\d.]+), (−?[\d.]+)\)/g)].map((match) => match.slice(1).map((number) => Number(number.replace("−", "-"))) as [number, number, number]);

    // The reference: the plane through the ends of u, of v and of the point over u + v contains the origin exactly when the three arrows span no volume.
    it("answer the check about a sum as the volume does", () =>
    {
        const asked = Checks("Both ends are on one plane.");
        for (const posed of asked)
        {
            const { prompt, fact } = posed.question;
            const [u, v] = ArrowsIn(prompt) as [[number, number, number], [number, number, number]];
            const [x, y, height] = prompt.match(/u \+ v ends at x = (−?[\d.]+) and y = (−?[\d.]+)\. The plane has height (−?[\d.]+) there/)!.slice(1).map((number) => Number(number.replace("−", "-"))) as [number, number, number];
            expect(x).toBeCloseTo(u[0] + v[0], 9);
            expect(y).toBeCloseTo(u[1] + v[1], 9);
            const volume = u[0] * (v[1] * height - v[2] * y) - u[1] * (v[0] * height - v[2] * x) + u[2] * (v[0] * y - v[1] * x);
            const onPlane = Math.abs(volume) < 1e-9;
            expect(onPlane || Math.abs(volume) > 0.05).toBe(true);
            expect(RightText(posed)).toBe(onPlane ? "Yes. So the plane contains the origin." : "No. So the plane misses the origin.");
            const atOrigin = posed.values[7]!;
            expect(u[2] + v[2] - height).toBeCloseTo(atOrigin, 9);
            expect(fact).toBe(`u + v ends at height ${FormatNumber(u[2])} + ${FormatNumber(v[2])} = ${FormatNumber(u[2] + v[2])}. The plane has height ${FormatNumber(height)} there. ` +
                (onPlane ? "They are equal, so the height of the plane at the origin is 0." : `u and v each bring the height ${FormatNumber(atOrigin)} of the plane at the origin. The plane has it once.`));
        }
        expect(asked.length).toBeGreaterThan(200);
    });

    // The reference puts the origin in the equation.
    it("answer the check about an equation as the origin does", () =>
    {
        const asked = Checks("A plane holds the points with");
        for (const posed of asked)
        {
            const [, climbX, climbY, left, right] = posed.question.prompt.match(/with ([\d.]+) · x − ([\d.]+) · y \+ ([\d.]+) = z \+ ([\d.]+)\./)!.map(Number) as [number, number, number, number, number];
            expect([climbX, -climbY]).toEqual([posed.values[5], posed.values[6]]);
            expect(RightText(posed)).toBe(left === right ? "Yes. It contains the origin." : "No. It does not contain the origin.");
            expect(posed.values[7]).toBeCloseTo(left - right, 9);
            expect(posed.question.fact).toContain(`= ${FormatNumber(left - right)}. The plane ${left === right ? "contains" : "misses"} the origin.`);
        }
        expect(asked.length).toBeGreaterThan(200);
    });

    // The reference tries the multiple that the scene shows, on the set that the prompt describes.
    it("answer the check about a multiple as the set does", () =>
    {
        for (const [part, Holds] of [["at height 0 or more", ([, , z]: number[]) => z! >= -1e-9], ["where x and y lie from −1 to 1", ([x, y]: number[]) => Math.abs(x!) <= 1 + 1e-9 && Math.abs(y!) <= 1 + 1e-9]] as const)
        {
            const asked = Checks(part);
            for (const posed of asked)
            {
                const [u] = ArrowsIn(posed.question.prompt) as [[number, number, number]];
                const c = Number(posed.question.prompt.match(/Does (−?[\d.]+) · u/)![1]!.replace("−", "-"));
                expect([Holds(u), posed.values[4]]).toEqual([true, c]);
                expect(RightText(posed)).toBe(Holds(u.map((value) => c * value)) ? "No. This multiple stays in the part." : "Yes. This multiple leaves the part.");
                expect(posed.question.fact).toContain(Holds(u.map((value) => c * value)) ? ", in the part. The part is still no vector space" : ", outside the part. A vector space");
            }
            expect(asked.length).toBeGreaterThan(100);
        }
    });
});

describe("a saved round of Axioms and definitions", () =>
{
    it("still fits seed 2", () =>
    {
        const lesson = new AxiomsLesson(5);
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([1628936718, 3082973811]);
    });
});

describe("the lesson Axioms and definitions", () =>
{
    let lesson: AxiomsLesson;
    beforeEach(() =>
    {
        lesson = new AxiomsLesson(5);
    });

    it("hides the sum and the multiple while a question is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("u + v and c · u: hidden");
            expect(Labels(lesson)).toEqual(step === "check" ? ["x", "y", "z", "u", "v"] : ["x", "y", "z", "plane", "u", "v"]);
            expect(lesson.Controls().some((group) => group.visible)).toBe(false);
        }
        lesson.Commit(0);
        expect(Labels(lesson).slice(0, 8)).toEqual(["x", "y", "z", "plane", "u", "v", "u + v", "c · u"]);
    });

    it("shows after a check the plane of the question", () =>
    {
        const found = new Set<boolean>();
        for (const seed of Seeds(200))
        {
            const review = new AxiomsLesson(5);
            review.StartReview(seed, seed + 1);
            const { prompt, answers, right } = review.Runner().OpenQuestion()!;
            review.Commit(0);
            const misses = answers[right]!.text.includes("origin") && answers[right]!.text.startsWith("No.");
            found.add(misses);
            expect(review.HypothesisHolds(), prompt).toBe(!misses);
            expect(Numbers(review).startsWith("u + v: misses the plane by"), prompt).toBe(misses);
            expect(Labels(review).includes("Counterexample")).toBe(misses);
        }
        expect(found.size).toBe(2);
    });

    it("moves nothing that the learner saw before the answer", () =>
    {
        lesson.Repeat(2);
        AdvanceTo(lesson, "predict");
        const before = [...lesson.RestValues()];
        lesson.Commit(0);
        expect(lesson.Values()).toEqual(before);
    });

    it("measures the sum and the multiple against the plane", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Numbers(lesson)).toBe(["u + v: on the plane", "Height 0.9. The plane there: 0.9.", "c · u: on the plane", "Height −0.25. The plane there: −0.25."].join("\n"));
        lesson.SetHypothesis(false);
        expect(Numbers(lesson)).toBe(["u + v: misses the plane by 0.5", "Height 1.9. The plane there: 1.4.", "c · u: misses the plane by 0.75", "Height −0.5. The plane there: 0.25."].join("\n"));
    });

    it("judges each place of the sum in the task", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).toContain("u + v ends at (1, −0.8, 0.9). This is on the plane, but not at the origin.");
        Put(lesson, 0.8, -0.2, -0.8, 0.2);
        expect(Panel(lesson)).toContain("u + v ends at the origin, because v is the opposite of u.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “the plane contains the origin” on.");
    });

    it("keeps the height at the origin in agreement with the hypothesis", () =>
    {
        AdvanceTo(lesson, "break");
        expect(lesson.Controls().at(-1)!.visible).toBe(false);
        expect(lesson.SetValue(7, 0.1)).toBe(false);
        lesson.SetHypothesis(false);
        expect(lesson.Controls().at(-1)!.visible).toBe(true);
        expect(lesson.SetValue(7, 0)).toBe(false);
        expect(lesson.SetValue(7, 0.2)).toBe(true);
        lesson.SetHypothesis(false);
        expect(lesson.Values()[7]).toBe(0.2);
        lesson.SetHypothesis(true);
        expect(lesson.Values()[7]).toBe(0);
    });

    it("shows a counterexample when the plane misses the origin", () =>
    {
        AdvanceTo(lesson, "break");
        expect(Labels(lesson)).not.toContain("Counterexample");
        expect(Panel(lesson)).toContain("While the plane contains the origin, each sum and each multiple ends on the plane.");
        lesson.SetHypothesis(false);
        expect(Labels(lesson)).toContain("Counterexample");
        expect(Panel(lesson)).toContain("u + v ends at height 1.9. The plane is at height 1.4 there. The sum misses it by 0.5.");
        expect(Panel(lesson)).toContain("The claim no longer promises this. The proposition is still true: this plane misses the origin.");
        expect(lesson.Banner()).toBe("“the plane contains the origin” is off. The claim of the lesson promises nothing here.");
    });

    it("shows a counterexample for every setting of the broken plane", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        for (const values of [[0, 0, 0, 0, 1, 0, 0, 0.1], [1, 1, 1, 1, 2, 0.5, 0.5, 1], [-1, 1, 1, -1, -2, -0.5, 0.5, 0.1]])
        {
            expect(Put(lesson, ...values)).toBe(true);
            expect(Labels(lesson)).toContain("Counterexample");
        }
    });
});
