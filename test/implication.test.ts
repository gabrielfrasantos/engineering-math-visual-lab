import { beforeEach, describe, expect, it } from "vitest";
import { ImplicationLesson } from "../src/implication/ImplicationLesson";
import { PoseCheck, PosePrediction } from "../src/implication/Questions";
import { BuildScene } from "../src/implication/Scene";
import { Judge } from "../src/implication/Statements";
import { Verdict } from "../src/lesson/Question";
import { Locate, ToPoint } from "../src/shapes/Place";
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

    it("ask each direction with each radius and each answer", () =>
    {
        const checks = Seeds(1801).slice(1).map((seed) => PoseCheck(seed).question);
        const endings = new Set(checks.map((question) => question.prompt.slice(question.prompt.indexOf("A point"))));

        expect(new Set(checks.map((question) => question.prompt)).size).toBe(18);
        expect(endings.size).toBe(3);
        expect(endings).not.toContain("A point is in the box. You do not see where. Is it in the ball?");
        expect(new Set(checks.map((question) => question.right)).size).toBe(3);
    });

    it("mark the answer that a search over many points gives", () =>
    {
        const grid = Seeds(31).map((i) => (i - 15) / 10);
        const points = grid.flatMap((x) => grid.flatMap((y) => grid.map((z) => ({ x, y, z }))));
        for (const seed of Seeds(12))
            for (const { values, question } of [PosePrediction(seed), PoseCheck(seed)])
            {
                const places = points.map((point) => Locate(point, values[3]!));
                const asksBall = question.prompt.endsWith("Is it in the ball?");
                const outside = question.prompt.includes("A point is outside");
                const given = places.filter((place) => (asksBall ? place.inBox : place.inBall) !== outside);
                const hits = given.filter((place) => (asksBall ? place.inBall : place.inBox)).length;

                expect(question.right).toBe(hits === given.length ? 0 : hits > 0 ? 1 : 2);
            }
    });

    it("show a point that obeys the question, clear of every surface", () =>
    {
        for (const seed of Seeds(500))
            for (const { values, question } of [PosePrediction(seed), PoseCheck(seed)])
            {
                const place = Locate(ToPoint(values), values[3]!);
                expect(Math.abs(place.distance - values[3]!)).toBeGreaterThanOrEqual(0.0999);
                expect(Math.abs(place.reach - 1)).toBeGreaterThanOrEqual(0.0499);
                const { prompt } = question;
                const expected = prompt.includes("is outside the box") ? [false, false] : prompt.includes("is in the ball.") ? [true, true] : [false, true];
                expect([place.inBall, place.inBox]).toEqual(expected);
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
        expect(lesson.Banner()).toBe("“the ball fits” is off. The claim promises nothing here.");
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
