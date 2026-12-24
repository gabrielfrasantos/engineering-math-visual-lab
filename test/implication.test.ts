import { beforeEach, describe, expect, it } from "vitest";
import { ImplicationLesson } from "../src/implication/ImplicationLesson";
import { PoseCheck } from "../src/implication/Checks";
import { PosePrediction } from "../src/implication/Questions";
import { BuildScene } from "../src/implication/Scene";
import { Judge } from "../src/implication/Statements";
import { FormatNumber } from "../src/lesson/Format";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import { InWords, Locate, type Place, ToPoint } from "../src/shapes/Place";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

describe("the four statements", () =>
{
    it("follow the truth table", () =>
    {
        const judge = (inBall: boolean, inBox: boolean) => Judge({ distance: 0, reach: 0, inBall, inBox });

        expect(judge(true, true)).toEqual({ claim: true, converse: true, inverse: true, contrapositive: true });
        expect(judge(false, false)).toEqual({ claim: true, converse: true, inverse: true, contrapositive: true });
        expect(judge(true, false)).toEqual({ claim: false, converse: true, inverse: true, contrapositive: false });
        expect(judge(false, true)).toEqual({ claim: true, converse: false, inverse: false, contrapositive: true });
    });

    it("never break the claim while the ball fits", () =>
    {
        const grid = Seeds(13).map((i) => (i - 6) / 4);
        for (const x of grid)
            for (const y of grid)
                for (const z of grid)
                    expect(Judge(Locate({ x, y, z }, 1)).claim).toBe(true);
    });
});

describe("the place of a point", () =>
{
    it("counts the surface as inside, whatever the rounding of the numbers", () =>
    {
        const rounded = 0.1 + 0.2;
        expect(rounded).toBeGreaterThan(0.3);
        expect(Locate({ x: rounded, y: 0, z: 0 }, 0.3).inBall).toBe(true);
        expect(Locate({ x: 0.7 + rounded, y: 0, z: 0 }, 0.3).inBox).toBe(true);
        expect(Locate({ x: 0.31, y: 0, z: 0 }, 0.3).inBall).toBe(false);
        expect(Locate({ x: 1.01, y: 0, z: 0 }, 0.3).inBox).toBe(false);
    });

    it("uses the size of each coordinate, also on the negative side", () =>
    {
        for (const point of [{ x: -1.2, y: 0, z: 0 }, { x: 0, y: -1.2, z: 0 }, { x: 0, y: 0, z: -1.2 }])
        {
            expect(Locate(point, 1).reach).toBe(1.2);
            expect(Locate(point, 1).inBox).toBe(false);
        }
    });
});

describe("the questions of If … then", () =>
{
    it("start with the numbers of the design", () =>
    {
        const { values, question } = PosePrediction(0);

        expect(values).toEqual([0.9, 0.9, 0.3, 1]);
        expect(question.prompt).toBe("The ball has radius 1 and fits in the box. A point is in the box. You do not see where. Is it in the ball?");
        expect(Verdict(question, 0)).toBe("Wrong. You read the claim backwards. The point (0.9, 0.9, 0.3) is in the box, but its distance from the centre is 1.308 and the radius is 1. The centre is in both.");
        expect(question.answers[question.right]?.text).toBe("For some points, but not for all.");
    });

    const Checks = (part: string) => Seeds(1800).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));
    const grid = Seeds(31).map((i) => (i - 15) / 10);
    const points = grid.flatMap((x) => grid.flatMap((y) => grid.map((z) => ({ x, y, z }))));

    // 0 for always, 1 for some points, 2 for never.
    function Search(places: readonly Place[], hit: (place: Place) => boolean): number
    {
        const hits = places.filter(hit).length;
        expect(places.length).toBeGreaterThan(0);
        return hits === places.length ? 0 : hits > 0 ? 1 : 2;
    }

    // The reference moves many points to the given distance.
    it("answer the check about a distance as a search does", () =>
    {
        const directions = points.filter((point) => Math.hypot(point.x, point.y, point.z) > 0);
        const seen = new Set<string>();
        for (const { values, question } of Checks("from the centre. You do not see its direction"))
        {
            const given = Number(question.prompt.match(/A point is ([\d.]+) from/)![1]);
            const radius = values[3]!;
            const key = `${given} ${radius}`;
            if (seen.has(key))
                continue;
            seen.add(key);
            const Move = (point: { x: number; y: number; z: number }) =>
            {
                const factor = given / Math.hypot(point.x, point.y, point.z);
                return Locate({ x: factor * point.x, y: factor * point.y, z: factor * point.z }, radius);
            };
            expect(question.right, key).toBe(Search(directions.map(Move), (place) => place.inBox));
            expect(Locate(ToPoint(values), radius).distance).toBeCloseTo(given, 9);
            if (question.right === 1)
                expect(question.fact).toContain(`its x, y and z have only the size ${FormatNumber(Math.sqrt(given * given / 3))}, so it is in the box.`);
            expect(question.fact.includes("so the point is in the ball")).toBe(given < radius);
            expect(question.fact.includes("The point is outside the ball, so the claim says nothing")).toBe(given > radius && given < 1);
            expect(question.answers.some((answer) => answer.misconception.startsWith("You used the inverse."))).toBe(given > radius && given < 1);
            expect(question.answers[1]!.misconception.startsWith("You stopped at the claim.")).toBe(given > radius && given < 1);
            for (const edge of [radius, 1, Math.sqrt(3)])
                expect(Math.abs(given - edge)).toBeGreaterThan(0.06);
        }
        expect(seen.size).toBeGreaterThan(40);
    });

    // The reference takes every point of the grid with this largest size.
    it("answer the check about the largest number as a search does", () =>
    {
        const asked = new Map(Checks("The largest size among").map((posed) => [posed.question.prompt, posed]));
        expect(asked.size).toBeGreaterThan(20);
        for (const { values, question } of asked.values())
        {
            const given = Number(question.prompt.match(/of a point is ([\d.]+)\./)![1]);
            const radius = values[3]!;
            const places = points.map((point) => Locate(point, radius)).filter((place) => Math.abs(place.reach - given) < 1e-9);
            expect(question.right, question.prompt).toBe(Search(places, (place) => place.inBall));
            expect(Locate(ToPoint(values), radius).reach).toBeCloseTo(given, 9);
            const farthest = FormatNumber(Math.hypot(given, given, given));
            if (question.right < 2)
                expect(question.fact).toContain(question.right === 1 ? `it is ${farthest}: outside the ball.` : `The distance is then ${farthest}, and the ball ends at ${FormatNumber(radius)}.`);
            expect(question.fact.includes("The contrapositive")).toBe(given > 1);
            for (const distance of [given, given * Math.sqrt(3)])
                expect(Math.abs(distance - radius)).toBeGreaterThan(0.05);
        }
    });

    it("answer the check about the converse as the truth table does", () =>
    {
        for (const { values, question } of Checks("The converse of the claim"))
        {
            const place = Locate(ToPoint(values), values[3]!);
            expect(question.prompt).toContain(`What does the point ${InWords(ToPoint(values))} show about the converse?`);
            expect(question.right === 0).toBe(!Judge(place).converse);
            expect(question.right === 2).toBe(!place.inBox);
            expect(question.fact).toBe(`The largest size of its numbers is ${FormatNumber(place.reach)}, so it is ${place.inBox ? "in" : "outside"} the box. ` +
                `Its distance is ${FormatNumber(place.distance)} and the radius is ${FormatNumber(values[3]!)}, so it is ${place.inBall ? "in" : "outside"} the ball.`);
            const texts = question.answers.map((answer) => answer.misconception).join();
            expect([texts.includes("You put the point in the ball"), texts.includes("You put the point outside the ball")]).toEqual([place.inBox && !place.inBall, place.inBall]);
            expect([texts.includes("You put the point in the box"), texts.includes("You put the point outside the box")]).toEqual([!place.inBox, place.inBox]);
        }
    });

    it("ask each check with each of its answers", () =>
    {
        const Rights = (asked: PosedQuestion[]) => [0, 1, 2].map((right) => asked.filter(({ question }) => question.right === right).length);
        for (const part of ["You do not see its direction", "The largest size among", "The converse of the claim"])
            for (const count of Rights(Checks(part)))
                expect(count).toBeGreaterThan(120);
    });

    it("show in the prediction a point that breaks the converse, clear of every surface", () =>
    {
        for (const seed of Seeds(500))
        {
            const { values } = PosePrediction(seed);
            const place = Locate(ToPoint(values), values[3]!);
            expect([place.inBall, place.inBox]).toEqual([false, true]);
            expect(Math.abs(place.distance - values[3]!)).toBeGreaterThanOrEqual(0.0999);
            expect(Math.abs(place.reach - 1)).toBeGreaterThanOrEqual(0.0499);
        }
    });
});

describe("the scene of If … then", () =>
{
    const texts = (x: number, radius: number) => BuildScene({ x, y: 0, z: 0 }, radius, true).labels.map((label) => label.text);

    it("says in a word where the point is", () =>
    {
        expect(texts(0.3, 1)).toEqual(["x", "y", "z", "box", "ball", "in both"]);
        expect(texts(0.9, 0.5)).toContain("only in the box");
        expect(texts(1.2, 1)).toContain("outside both");
    });

    it("marks a point in the ball and outside the box", () =>
    {
        expect(texts(1.2, 1.3)).toContain("Counterexample");
        expect(texts(0.9, 1.3)).not.toContain("Counterexample");
    });

    it("leaves no trace of a hidden point", () =>
    {
        expect(BuildScene({ x: 1.5, y: 1.5, z: 1.5 }, 1, false)).toEqual(BuildScene({ x: 0.3, y: 0.2, z: 0.4 }, 1, false));
    });
});

describe("the lesson If … then", () =>
{
    let lesson: ImplicationLesson;
    beforeEach(() =>
    {
        lesson = new ImplicationLesson(5);
    });

    it("hides the point while a question is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(lesson.Controls().map((group) => group.visible)).toEqual([false, true]);
            expect(Numbers(lesson)).toBe("Point: hidden");
        }
        lesson.Commit(0);
        expect(lesson.Controls()[0]!.visible).toBe(true);
    });

    it("judges each statement at the point", () =>
    {
        AdvanceTo(lesson, "test");
        Put(lesson, 0.9, 0.9, 0.3);

        expect(Numbers(lesson)).toBe(["In the ball: no", "Distance 1.308. Radius 1.", "In the box: yes", "Largest size 0.9. Walls at 1.", "Ball ⇒ box: not broken here",
            "Converse: broken here", "Inverse: broken here", "Contrapositive: not broken here"].join("\n"));
    });

    it("judges each place of the point in the task", () =>
    {
        AdvanceTo(lesson, "test");
        Put(lesson, 0.1, 0, 0);
        expect(Panel(lesson)).toContain("The point is in both. No statement breaks here.");
        Put(lesson, 0.9, 0.9, 0.3);
        expect(Panel(lesson)).toContain("The claim says nothing about a point outside the ball, so this point does not break it.");
        Put(lesson, 1.1, 0, 0);
        expect(Panel(lesson)).toContain("The point left the box, so it is outside the ball.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “the ball fits” on.");
    });

    it("keeps the radius in agreement with the hypothesis", () =>
    {
        AdvanceTo(lesson, "break");
        expect(lesson.SetValue(3, 1.1)).toBe(false);
        expect(lesson.SetValue(3, 0.5)).toBe(true);
        lesson.SetHypothesis(false);
        expect(lesson.Values()).toEqual([1.2, 0, 0, 1.3]);
        expect(lesson.SetValue(3, 1)).toBe(false);
        expect(lesson.SetValue(3, 1.6)).toBe(true);
        lesson.SetHypothesis(true);
        expect(lesson.Values()[3]).toBe(1);
    });

    it("shows a counterexample when the ball does not fit", () =>
    {
        AdvanceTo(lesson, "break");
        expect(Panel(lesson)).toContain("While the ball fits, no point is in the ball and outside the box.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("The point is in the ball: its distance is 1.2 and the radius is 1.3. It is outside the box: the walls are at 1.");
        expect(Panel(lesson)).toContain("The claim no longer promises this. The proposition is still true: this ball does not fit.");
        expect(Labels(lesson)).toContain("Counterexample");
        expect(lesson.Banner()).toBe("“the ball fits” is off. The claim of the lesson promises nothing here.");
    });

    it("does not call an obeying point a proof", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        Put(lesson, 0.5, 0, 0);

        expect(Panel(lesson)).toContain("One point that obeys is not a proof.");
        expect(Panel(lesson)).not.toContain("The claim no longer promises this.");
        lesson.SetHypothesis(false);
        expect(lesson.Values()[0]).toBe(0.5);
    });

    it("moves only the point when the point appears", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetValue(3, 0.6);

        expect(lesson.RestValues()).toEqual([0.3, 0.2, 0.4, 0.6]);
    });

    it("keeps the broken scene until the check", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        lesson.OpenProof();
        expect(lesson.Values()[3]).toBe(1.3);
        lesson.Next();
        expect(lesson.HypothesisHolds()).toBe(false);
        lesson.Next();
        expect(lesson.HypothesisHolds()).toBe(true);
    });
});
