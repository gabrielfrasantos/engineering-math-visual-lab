import { beforeEach, describe, expect, it } from "vitest";
import { ConditioningLesson } from "../src/conditioning/ConditioningLesson";
import { MatrixOf, ToState } from "../src/conditioning/Errors";
import { PoseCheck, PosePrediction } from "../src/conditioning/Questions";
import { fixedStretchings, WeakestOf } from "../src/conditioning/Stretching";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

type Three = [Vector3, Vector3, Vector3];
const Point = (x: number, y: number, z: number): Vector3 => ({ x, y, z });
const Dot = (a: Vector3, b: Vector3) => a.x * b.x + a.y * b.y + a.z * b.z;
const Cross = (a: Vector3, b: Vector3) => Point(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const Plus = (a: Vector3, b: Vector3) => Point(a.x + b.x, a.y + b.y, a.z + b.z);
const Times = (c: number, a: Vector3) => Point(c * a.x, c * a.y, c * a.z);
const Size = (a: Vector3) => Math.hypot(a.x, a.y, a.z);
const Far = (a: Vector3, b: Vector3) => Size(Plus(a, Times(-1, b)));
const NumbersIn = (text: string) => [...text.matchAll(/−?\d+(\.\d+)?/g)].map(([number]) => Number(number.replace("−", "-")));
const RightText = ({ question }: PosedQuestion) => question.answers[question.right]!.text;
const axes: Three = [Point(1, 0, 0), Point(0, 1, 0), Point(0, 0, 1)];
const names = ["u", "v", "w"];

const RowsOf = (m: readonly number[]) => [0, 3, 6].map((i) => Point(m[i]!, m[i + 1]!, m[i + 2]!)) as Three;
const ImageOf = (m: readonly number[], p: Vector3) => Point(...RowsOf(m).map((row) => Dot(row, p)) as [number, number, number]);

// The reference for the way back: Cramer's rule.
function Solve(m: readonly number[], b: Vector3): Vector3
{
    const [r, s, t] = RowsOf(m);
    return Times(1 / Dot(r, Cross(s, t)), Plus(Times(b.x, Cross(s, t)), Plus(Times(b.y, Cross(t, r)), Times(b.z, Cross(r, s)))));
}

// Points of a ball of radius 1, close to every direction, together with the diagonals and the axes.
const directions = [...axes, ...[-1, 1].flatMap((sign) => [Point(1, sign, 0), Point(1, 0, sign), Point(0, 1, sign)]),
    ...Array.from({ length: 400 }, (_, i) => Point(Math.sqrt(1 - ((i + 0.5) / 200 - 1) ** 2) * Math.cos(2.4 * i), Math.sqrt(1 - ((i + 0.5) / 200 - 1) ** 2) * Math.sin(2.4 * i), (i + 0.5) / 200 - 1))]
    .map((each) => Times(1 / Size(each), each));

function Growth(m: readonly number[], p: Vector3, e: Vector3): number
{
    return Size(Solve(m, e)) / Size(p) / (Size(e) / Size(ImageOf(m, p)));
}

function ShareOf(posed: readonly PosedQuestion[], part: string): number
{
    return posed.filter((each) => RightText(each).includes(part)).length / posed.length;
}

describe("the prediction of Conditioning", () =>
{
    it("starts with the question of the design", () =>
    {
        const { question } = PosePrediction(0);
        expect(question.prompt).toBe("The largest stretch factor of the matrix A is 1.5, and the smallest is 0.25. A stretches p by the largest one: |b| = 1.5 · |p|. You measure b with an error of 1 % of its length. Then you solve A p = b for p. How large is the error of the solution, as a part of |p|?");
        const exact = question.answers.findIndex(({ text }) => text === "Exactly 6 %.");
        expect(Verdict(question, exact)).toBe("Wrong. You took a limit for the result. Only the worst direction of the error reaches it. The way back stretches an error by 1 / 0.25 at most. The relative error then grows by 1.5 / 0.25 = 6 at most, to 6 %.");
        expect(question.answers.map(({ text }) => text)).toContain("1 %, as large as the error of b.");
        expect(question.answers.at(-1)!.text).toBe("Nobody can give a limit without the direction of the error.");
    });

    it("gives a limit that holds and that an error reaches", () =>
    {
        const prompts = new Set<string>();
        const percents = new Set<number>();
        for (const seed of Seeds(150))
        {
            const posed = PosePrediction(seed);
            const state = ToState(posed.values);
            const matrix = MatrixOf(state);
            const [p] = state.arrows;
            const [largest, smallest, , percent] = NumbersIn(posed.question.prompt) as [number, number, number, number];
            const limit = NumbersIn(RightText(posed))[0]!;
            expect(RightText(posed)).toMatch(/^At most /);
            expect(limit).toBeCloseTo(percent * largest / smallest, 2.9);
            expect(Size(ImageOf(matrix, p)) / Size(p)).toBeCloseTo(largest, 9);

            const growths = directions.map((e) => Growth(matrix, p, e));
            expect(Math.max(...growths)).toBeCloseTo(largest / smallest, 9);
            // A smaller growth exists too, so "exactly" is wrong.
            expect(Math.min(...growths)).toBeLessThan(1.1);
            prompts.add(posed.question.prompt);
            percents.add(percent);
            expect(posed.question.answers.map(({ text, misconception }) => misconception && `${text} ${misconception}`)).toEqual(expect.arrayContaining([
                `${percent} %, as large as the error of b. You let the error pass unchanged. The way back divides it by a stretch factor of A.`,
                "Nobody can give a limit without the direction of the error. You asked for more than you need. The limit holds for every direction."
            ]));
        }
        expect([...percents].sort()).toEqual([1, 2, 5]);
        expect(prompts.size).toBeGreaterThan(15);
    });

    it("never mirrors space, and never hides p behind b", () =>
    {
        for (const seed of Seeds(400))
        {
            const { arrows, images } = ToState(PosePrediction(seed).values);
            const Volume = ([a, b, c]: readonly Vector3[]) => Dot(Cross(a!, b!), c!);
            expect(Volume(arrows) * Volume(images)).toBeGreaterThan(0);
            expect(Size(Cross(arrows[0], images[0])) / Size(arrows[0]) / Size(images[0])).toBeGreaterThan(0.4);
        }
    });
});

describe("the checks of Conditioning", () =>
{
    const all = Seeds(1500).map(PoseCheck);
    const Checks = (part: string) => all.filter(({ question }) => question.prompt.includes(part));
    const possible = Checks("Can the error of the solution be");
    const smaller = Checks("For which matrix is the limit on the growth of a relative error smaller?");
    const direction = Checks("Which direction of the error moves the solution most?");

    it("ask three questions, each with its own numbers", () =>
    {
        expect(possible.length + smaller.length + direction.length).toBe(all.length);
        for (const kind of [possible, smaller, direction])
        {
            expect(kind.length).toBeGreaterThan(400);
            expect(new Set(kind.map(({ question }) => question.prompt)).size / kind.length).toBeGreaterThan(0.7);
        }
    });

    it("tell whether an error of a given size is possible", () =>
    {
        for (const each of possible)
        {
            const { prompt, answers, right, fact } = each.question;
            const [a, b, c, percent, asked] = NumbersIn(prompt) as [number, number, number, number, number];
            const factors = [a, b, c].sort((x, y) => x - y);
            const limit = percent * factors[2]! / factors[0]!;
            expect(right).toBe(asked <= limit + 1e-9 ? 0 : 2);
            expect(NumbersIn(fact)).toEqual([factors[2], factors[0], Math.round(limit / percent), Math.round(limit)]);
            const compare = "You did not compare the error with the limit.";
            expect(answers.map(({ misconception }) => misconception)).toEqual([
                right === 0 ? "" : compare,
                right === 0 ? "You let every error grow equally. The growth depends on p and on the direction of the error." : compare,
                right === 2 ? "" : "You found a lower limit than the condition number gives.",
                "You asked for more than you need. The condition number holds for every p and every error."
            ]);
        }
        expect(ShareOf(possible, "Yes, for some")).toBeGreaterThan(0.4);
        expect(ShareOf(possible, "No,")).toBeGreaterThan(0.4);
        // The size of the asked error alone does not give the answer.
        for (const growth of [3, 4, 5])
        {
            const hits = possible.filter(({ question }) => (NumbersIn(question.prompt)[4]! / NumbersIn(question.prompt)[3]! <= growth) === (question.right === 0));
            expect(hits.length / possible.length).toBeLessThan(0.6);
        }
        // Some questions ask for the limit itself.
        expect(possible.some(({ question }) => NumbersIn(question.prompt)[4] === NumbersIn(question.fact)[3])).toBe(true);
    });

    it("compare the limits of two matrices", () =>
    {
        let flat = 0;
        const rules = { largest: 0, smallest: 0, spread: 0 };
        for (const { question: { prompt, answers, right, fact } } of smaller)
        {
            const numbers = NumbersIn(prompt);
            const [a, b] = [numbers.slice(0, 3), numbers.slice(3, 6)].map((each) => ({ largest: Math.max(...each), smallest: Math.min(...each) })) as [{ largest: number; smallest: number }, { largest: number; smallest: number }];
            const Compare = (x: number, y: number) => x === y || Math.abs(x - y) < 1e-9 ? 2 : x < y ? 0 : 1;
            expect(right).toBe(Compare(a.largest / a.smallest, b.largest / b.smallest));
            expect(fact).toContain(`The scene shows the matrix ${right === 1 ? "B" : "A"}`);
            const isFlat = a.smallest * b.smallest === 0;
            const wrong = answers.filter((_, i) => i !== right).map(({ misconception }) => misconception);
            if (isFlat)
            {
                ++flat;
                expect(right).not.toBe(2);
                expect(fact).toContain(`${right === 0 ? "B" : "A"} flattens a direction to zero, so it has no inverse and no limit.`);
                expect(wrong).toEqual(["This matrix has the factor 0. It has no limit at all.", "One of the matrices has the factor 0. It has no limit at all."]);
                continue;
            }
            expect(new Set(wrong)).toEqual(new Set(["You did not divide the largest factor by the smallest one for both matrices."]));
            const [conditionOfA, conditionOfB] = [NumbersIn(fact)[2]!, NumbersIn(fact)[5]!];
            expect(conditionOfA).toBeCloseTo(a.largest / a.smallest, 9);
            expect(conditionOfB).toBeCloseTo(b.largest / b.smallest, 9);
            rules.largest += Number(Compare(a.largest, b.largest) === right);
            rules.smallest += Number(Compare(b.smallest, a.smallest) === right);
            rules.spread += Number(Compare(a.largest - a.smallest, b.largest - b.smallest) === right);
        }
        expect(flat / smaller.length).toBeGreaterThan(0.1);
        // One number alone, or a difference, does not give the answer.
        for (const hits of Object.values(rules))
            expect(hits / (smaller.length - flat)).toBeLessThan(0.45);
        for (const answer of ["For A.", "For B.", "Both"])
            expect(ShareOf(smaller, answer)).toBeGreaterThan(0.27);
    });

    // The arrows and the images that the prompt names.
    function Given(prompt: string): { arrows: Three; images: Three }
    {
        const found = [...prompt.matchAll(/\((.*?)\) to \((.*?)\)/g)].map((match) => [match[1]!, match[2]!].map((text) => Point(...NumbersIn(text) as [number, number, number])));
        expect(found.length).toBe(3);
        return { arrows: found.map(([arrow]) => arrow) as Three, images: found.map(([, image]) => image) as Three };
    }

    it("find the direction of the error that moves the solution most", () =>
    {
        const rules = { shortest: 0, difference: 0, longest: 0 };
        for (const { question: { prompt, right, fact }, values } of direction)
        {
            const { arrows, images } = Given(prompt);
            const matrix = MatrixOf(ToState(values));
            arrows.forEach((arrow, i) => expect(Far(ImageOf(matrix, arrow), images[i]!)).toBeLessThan(1e-9));
            for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as const)
                expect(Math.abs(Dot(arrows[i], arrows[j])) + Math.abs(Dot(images[i], images[j]))).toBeLessThan(1e-9);

            const Moved = (e: Vector3) => Size(Solve(matrix, Times(0.1 / Size(e), e)));
            const along = images.map(Moved);
            const most = Math.max(...along);
            directions.forEach((e) => expect(Moved(e)).toBeLessThan(most + 1e-9));
            const winners = [0, 1, 2].filter((i) => along[i]! > most - 1e-9);
            expect(right).toBe(winners.length === 3 ? 3 : winners[0]);
            expect(winners.length).not.toBe(2);
            NumbersIn(fact).slice(0, 3).forEach((factor, i) => expect(factor).toBeCloseTo(Size(images[i]!) / Size(arrows[i]!), 2.9));
            expect(NumbersIn(fact).at(-1)).toBeCloseTo(most, 2.9);
            expect(fact).toContain(right === 3 ? "for every direction of the error." : `The smallest one belongs to ${names[right]}. For an error along A ${names[right]},`);
            if (right === 3)
                continue;
            const Least = (sizes: readonly number[]) => sizes.every((size) => sizes[right]! < size + 1e-9);
            rules.shortest += Number(Least(images.map(Size)));
            rules.difference += Number(Least(images.map((image, i) => Size(image) - Size(arrows[i]!))));
            rules.longest += Number(Least(images.map((image, i) => Size(image) - 100 * Size(arrows[i]!))));
        }
        for (const answer of ["A u", "A v", "A w", "Every"])
            expect(ShareOf(direction, answer)).toBeGreaterThan(0.18);
        // The shortest image, the smallest difference of the lengths, and the longest arrow with the shorter image do not give the answer.
        for (const hits of Object.values(rules))
            expect(hits / direction.filter(({ question }) => question.right !== 3).length).toBeLessThan(0.7);
    });

    it("name the misconception of each wrong direction", () =>
    {
        for (const { question: { prompt, answers, right } } of direction)
        {
            const { images } = Given(prompt);
            answers.forEach(({ misconception }, i) => expect(misconception).toBe(i === right ? "" : right === 3 ? "You did not compare the three factors. They are equal."
                : i === 3 ? "The factors differ, and the way back divides an error by the factor."
                : Size(images[i]!) < Size(images[right]!) - 1e-9 ? "You compared the lengths of the images only. Divide each one by the length of its arrow." : "Another arrow has a smaller factor. The way back divides an error by the factor."));
        }
    });

    it("have fixed numbers with one answer each", () =>
    {
        expect(Object.values(fixedStretchings).map((stretching) => WeakestOf(stretching))).toEqual([0, 1, 2, 3]);
        // Two factors that are close together leave the answer open.
        expect(WeakestOf({ arrows: axes, images: [axes[0], Times(1.05, axes[1]), Times(2, axes[2])] })).toBeUndefined();
    });
});

describe("the lesson Conditioning", () =>
{
    let lesson: ConditioningLesson;
    beforeEach(() =>
    {
        lesson = new ConditioningLesson(5);
    });

    const Scene = (shown = lesson) => shown.BuildScene(shown.Values());
    const Arrows = (look: string, shown = lesson) => Scene(shown).arrows.filter((arrow) => arrow.look === look);
    const Balls = (shown = lesson) => Scene(shown).spheres.filter(({ look }) => look === "ball");

    it("shows p and b, and hides the error, until the learner answers", () =>
    {
        for (const step of ["claim", "predict"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Error of the solution: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z", "p", "b"]);
        }
        AdvanceTo(lesson, "check");
        expect(Numbers(lesson)).toBe("Error of the solution: hidden");
        // The case of the scene is the answer of the check.
        expect(Labels(lesson)).toEqual(["x", "y", "z"]);
        expect(lesson.Controls().some(({ visible }) => visible)).toBe(false);
    });

    it("shows a ball of errors and the stretched ball of solutions", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Numbers(lesson)).toBe("Error of b: 7.1 %\nError of the solution: 14.1 %\nGrowth: 2\nCondition number: 1.5 / 0.25 = 6\ne (0.15, 0, 0)\nd (0, 0.2, 0)\n" +
            "Row 1 of A (0, 0.75, 0)\nRow 2 of A (0.625, 0, 0.875)\nRow 3 of A (0.875, 0, 0.625)");
        expect(Labels(lesson)).toEqual(["x", "y", "z", "p", "b", "e", "d"]);
        const [p, b] = [Point(1, 0, 1), Point(0, 1.5, 1.5)];
        const [errors, solutions] = Balls();
        expect(errors).toEqual({ centre: b, radius: 0.15, look: "ball" });
        expect([solutions!.centre, solutions!.radius]).toEqual([p, 0.15]);
        const matrix = [0, 0.75, 0, 0.625, 0, 0.875, 0.875, 0, 0.625];
        solutions!.axes!.forEach((axis, i) => expect(Far(axis, Solve(matrix, axes[i]!))).toBeLessThan(1e-9));
        const [e, d] = Arrows("lost");
        expect([e!.from, d!.from]).toEqual([b, p]);
        expect(Far(e!.to, Plus(b, Point(0.15, 0, 0))) + Far(d!.to, Plus(p, Point(0, 0.2, 0)))).toBeLessThan(1e-9);
        expect(lesson.BuildScene(lesson.RestValues()).spheres.filter(({ look }) => look === "ball")).toEqual([]);
    });

    it("lets the learner find the worst error with the sliders", () =>
    {
        const steps = [-0.15, -0.1, -0.05, 0, 0.05, 0.1, 0.15];
        for (const seed of Seeds(8))
        {
            if (seed > 0)
                lesson.Repeat(seed);
            AdvanceTo(lesson, "test");
            const state = ToState(lesson.Values());
            const matrix = MatrixOf(state);
            const condition = NumbersIn(Numbers(lesson).split("Condition number:")[1]!)[2]!;
            let reached = 0;
            for (const e of steps.flatMap((x) => steps.flatMap((y) => steps.map((z) => Point(x, y, z)))))
            {
                expect(Put(lesson, e.x, e.y, e.z)).toBe(true);
                if (Size(e) === 0)
                {
                    expect(Panel(lesson)).toContain("The error is zero, so nothing grows. Change e.");
                    expect(Numbers(lesson)).toContain("Growth: none, there is no error");
                    expect(Balls()).toEqual([]);
                    continue;
                }
                const growth = Growth(matrix, state.arrows[0], e);
                expect(growth).toBeLessThan(condition + 1e-3);
                const isWorst = growth > condition - 1e-3;
                expect(Panel(lesson).includes(`The limit is ${condition}.`)).toBe(!isWorst);
                reached += Number(isWorst);
                expect(Panel(lesson).includes("This is the condition number")).toBe(isWorst);
                expect(Panel(lesson).includes("Look for its longest axis, and put d along it.")).toBe(!isWorst);
                expect(NumbersIn(Numbers(lesson).split("Growth:")[1]!)[0]).toBeCloseTo(growth, 2.9);
            }
            expect(reached).toBeGreaterThan(0);
        }
    });

    it("breaks the claim with a line of solutions", () =>
    {
        AdvanceTo(lesson, "break");
        expect(Panel(lesson)).toContain("the limit is 1.5 / 0.25 = 6. If the smallest factor goes down, the limit goes up: with 0.01, it is 1.5 / 0.01 = 150.");
        const Visible = () => lesson.Controls().filter(({ visible }) => visible).map(({ title }) => title);
        expect(Visible()).toEqual(["Error e of the measurement"]);

        lesson.SetHypothesis(false);
        expect(Visible()).toEqual(["Place of q on the line"]);
        expect(Labels(lesson)).toEqual(["x", "y", "z", "p", "b", "q", "Counterexample"]);
        expect(Panel(lesson)).toContain("A q is b, the same as A p. So an error of 0 % in b leaves an error of 100 % in the solution.");
        expect(Panel(lesson)).toContain("A now sends (1, 0, −1) to zero.");
        expect(Panel(lesson)).toContain("No number times 0 % gives this error, so no limit exists. The theorem is still true");
        expect(Panel(lesson)).toContain("counterexample to another claim: “Every matrix has a limit on the growth of an error.”");
        expect(Panel(lesson)).toContain("Here the hypothesis is also necessary.");
        expect(Numbers(lesson)).toBe("Error of b: 0 %\nError of the solution: 100 %\nCondition number: none, the smallest factor is 0\nq (2, 0, 0)\nRow 1 of A (0, 0.75, 0)\nRow 2 of A (0.75, 0, 0.75)\nRow 3 of A (0.75, 0, 0.75)");
        const flat = [0, 0.75, 0, 0.75, 0, 0.75, 0.75, 0, 0.75];
        const [p, b] = [Point(1, 0, 1), Point(0, 1.5, 1.5)];
        for (const step of [-1.5, -0.5, 0.25, 1.5])
        {
            Put(lesson, 0.15, 0, 0, step);
            const q = Arrows("input").map(({ to }) => to)[1]!;
            expect(Far(q, Plus(p, Point(step, 0, -step)))).toBeLessThan(1e-9);
            expect(Far(ImageOf(flat, q), b)).toBeLessThan(1e-9);
            expect(NumbersIn(Panel(lesson).split("leaves an error of")[1]!)[0]).toBeCloseTo(100 * Far(p, q) / Size(p), 1);
            const line = Scene().links.find(({ look }) => look === "lost")!;
            expect(Size(Cross(Plus(line.to, Times(-1, line.from)), Plus(q, Times(-1, line.from))))).toBeLessThan(1e-9);
            expect(Size(Plus(line.to, Times(-1, line.from)))).toBeGreaterThan(Far(p, q));
        }
        Put(lesson, 0.15, 0, 0, 0);
        expect(Panel(lesson)).toContain("Move q away from p, along the line.");
        expect(Labels(lesson)).not.toContain("Counterexample");
        lesson.SetHypothesis(true);
        expect(Visible()).toEqual(["Error e of the measurement"]);
        expect(Labels(lesson)).toContain("d");
    });

    it("shows code for the matrix of the scene", () =>
    {
        const rows = [...lesson.text.keep.code.matchAll(/\{ (.*?)f, (.*?)f, (.*?)f \}/g)].map((row) => row.slice(1).map(Number));
        AdvanceTo(lesson, "test");
        expect(rows.flat()).toEqual(MatrixOf(ToState(lesson.Values())).map((entry) => expect.closeTo(entry, 9)));
    });

    it("does not test the claim without its hypothesis", () =>
    {
        AdvanceTo(lesson, "test");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “A has an inverse” on. This step tests the claim.");
    });

    it("shows the worst case of each check", () =>
    {
        let withoutDivision = 0;
        for (const seed of Seeds(200))
        {
            const review = new ConditioningLesson(5);
            review.StartReview(seed, seed + 1);
            const { prompt, fact, right } = review.Runner().OpenQuestion()!;
            review.Commit(0);
            expect(Labels(review)).toEqual(["x", "y", "z", "p", "b", "e", "d"]);
            expect(review.Controls().some(({ visible }) => visible)).toBe(false);

            const state = ToState(review.Values());
            const [before, after, growth] = NumbersIn(Numbers(review)) as [number, number, number];
            const [largest, smallest, quotient] = NumbersIn(Numbers(review).split("\n")[3]!) as [number, number | undefined, number | undefined];
            // The numbers of a division that the learner reads fit together.
            expect(quotient ?? largest).toBe(growth);
            if (smallest !== undefined)
                expect(largest / smallest).toBeCloseTo(growth, 2.9);
            else
                ++withoutDivision;
            expect(growth).toBeCloseTo(Growth(MatrixOf(state), state.arrows[0], state.error), 2.9);
            if (prompt.includes("Can the error"))
                expect([before, after, growth]).toEqual([NumbersIn(prompt)[3], NumbersIn(fact)[3], NumbersIn(fact)[2]]);
            else if (prompt.includes("For which"))
                expect([before, after]).toEqual([10, 10 * NumbersIn(fact.split(`condition number of ${right === 1 ? "B" : "A"} is`)[1]!)[2]!]);
            else
            {
                expect(Size(state.error)).toBeCloseTo(0.1, 9);
                expect(Size(Solve(MatrixOf(state), state.error))).toBeCloseTo(NumbersIn(fact).at(-1)!, 2.9);
            }
        }
        expect(withoutDivision > 0 && withoutDivision < 60).toBe(true);
    });

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([3376052225, 366634613]);
    });
});
