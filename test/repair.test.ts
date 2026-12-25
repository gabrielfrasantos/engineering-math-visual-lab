import { beforeEach, describe, expect, it } from "vitest";
import { MakeLessons } from "../src/catalogue/Catalogue";
import type { Problem } from "../src/problem/Problem";
import { Paragraphs } from "../src/progress/ProblemWords";
import { RepairProblem } from "../src/repair/RepairProblem";
import { Cross, Dot, SamePoint, TripleProduct, Unit } from "../src/shapes/Arrows";
import { ToPoint } from "../src/shapes/Place";
import { RightTo, Seeds, ThirdNumber, WrongTo } from "./Helpers";
import { ExpectVoice } from "./Voice";

const NoReturn = () => undefined;
let problem: Problem;

beforeEach(() => (problem = new RepairProblem()));

function Text(each = problem): string
{
    return Paragraphs(each, NoReturn).map((paragraph) => paragraph.text).join("\n");
}

function Numbers(each = problem): string
{
    return each.ReadOuts().map((readOut) => readOut.text).join("\n");
}

// The third coordinates of u and v, as the learner reads them.
function Slopes(each: Problem): number[]
{
    return ["u", "v"].map((name) => ThirdNumber(each, name));
}

function ToNumbers(text: string, name: string): number[]
{
    const found = new RegExp(`^${name} \\((.*)\\)$`, "m").exec(text);
    return found![1]!.split(", ").map((word) => Number(word.replace("−", "-")));
}

function GoTo(place: number, each = problem): void
{
    while (each.Place() < place)
    {
        each.Commit(RightTo(each));
        each.Next();
    }
}

function AnswerWith(start: string, each = problem): void
{
    const task = each.Task()!;
    if (task.way !== "pick")
        throw new Error("This step has no answers to pick");
    each.Commit([task.question.answers.findIndex((answer) => answer.text.startsWith(start))]);
}

describe("the final problem of Foundations", () =>
{
    it("uses every lesson of its track", () =>
    {
        const track = MakeLessons(0).filter((lesson) => lesson.text.track === "Foundations").map((lesson) => lesson.text.id);
        const used = Seeds(problem.Count()).map((place) =>
        {
            GoTo(place);
            return problem.Task()!.lesson;
        });
        expect(used).toEqual(["implication", "quantifier", "axioms", "proofs", "proofs", "corollary"]);
        expect(new Set(used)).toEqual(new Set(track));
    });

    it("accepts exactly the arrows in the plane of u and v as a counterexample", () =>
    {
        const halves = Seeds(9).map((i) => i / 2 - 2);
        for (const seed of [0, 3, 4])
        {
            const drawn = new RepairProblem();
            if (seed > 0)
                drawn.Repeat(seed);
            GoTo(1, drawn);
            const [g, h] = Slopes(drawn) as [number, number];
            let inPlane = 0;
            for (const x of halves)
                for (const y of halves)
                    for (const z of halves)
                    {
                        const judgement = drawn.Judge([x, y, z]);
                        const flat = TripleProduct({ x: 1, y: 0, z: g }, { x: 0, y: 1, z: h }, { x, y, z }) === 0;
                        expect(judgement.right, String([seed, x, y, z])).toBe(flat);
                        inPlane += Number(flat);
                    }
            expect(inPlane).toBeGreaterThan(10);
        }
    });

    it("gives a recipe for a point outside the plane when the three arrows reach everything", () =>
    {
        GoTo(1);
        const [g, h] = Slopes(problem) as [number, number];
        for (const w of [[0, 0, 1], [2, 2, -2], [1, 0.5, -1.5], [-2, -2, 2]])
        {
            const { verdict } = problem.Judge(w);
            const [recipe, point] = [...verdict.matchAll(/\(([^)]*)\)/g)].map((found) => found[1]!.split(", ").map((word) => Number(word.replace("−", "-")))).slice(-2) as [number[], number[]];
            const end = [0, 1, 2].map((i) => recipe[0]! * [1, 0, g][i]! + recipe[1]! * [0, 1, h][i]! + recipe[2]! * w[i]!);
            expect(end, verdict).toEqual(point);
            expect(point[2]! - g * point[0]! - h * point[1]!).not.toBe(0);
            expect(point.slice(0, 2)).toEqual([0, 0]);
            expect(Math.abs(point[2]!)).toBeLessThanOrEqual(2);
        }
    });

    it.each([[[1, 1, 1], [1, 1, 1]], [[2, -1, 0.5], [2, -1, 0.5]], [[0, 0, 0], [1, 1, 1]], [[2, 0, 1], [1, 1, 1]], [[0, -1, -0.5], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]]])(
        "goes on from the answer %j with w %j", (answer, next) =>
        {
            GoTo(1);
            problem.Commit(answer);
            expect(ToNumbers(Numbers(), "w")).toEqual(answer);
            expect(/w = u \+ v = .*next steps use it|next steps use w = u \+ v = /.test(Text())).toBe(String(answer) !== String(next));
            problem.Next();
            expect(ToNumbers(Numbers(), "w")).toEqual(next);
            GoTo(3);
            expect(ToNumbers(Numbers(), "w")).toEqual(next);
            expect(Text()).not.toContain("recipe (");
        });

    it("has a counterexample that the weak hypotheses let through", () =>
    {
        for (const seed of Seeds(40))
        {
            problem.Repeat(seed);
            GoTo(3);
            const [u, v, w] = ["u", "v", "w"].map((name) => ToPoint(ToNumbers(Numbers(), name))) as [ReturnType<typeof ToPoint>, ReturnType<typeof ToPoint>, ReturnType<typeof ToPoint>];
            const zero = { x: 0, y: 0, z: 0 };
            for (const [a, b] of [[u, v], [v, w], [w, u]] as const)
                expect(SamePoint(Cross(a, b), zero)).toBe(false);
            expect(TripleProduct(u, v, w)).toBe(0);
            // The perpendicular hypothesis asks for too much: u, v and (0, 0, 1) reach everything.
            expect(Dot(u, { x: 0, y: 0, z: 1 }) !== 0 || Dot(v, { x: 0, y: 0, z: 1 }) !== 0).toBe(true);
        }
    });

    it("names the first line of the proof that lacks something", () =>
    {
        GoTo(4);
        const verdict = (order: number[]) => problem.Judge(order).verdict;
        expect(verdict([1, 0, 2, 3, 4])).toContain("Line 1, “v is not on that line”, needs");
        expect(verdict([0, 1, 3, 2, 4])).toContain("Line 3, “Take any point p”, needs");
        expect(verdict([0, 1, 2, 4, 3])).toContain("Line 4, “q is on the plane, so q is c u + d v”, needs");
        expect(verdict([0, 1, 2, 3, 4])).toMatch(/^Right\./);
    });

    it("gives the whole proof after the answer and not before", () =>
    {
        GoTo(4);
        expect(Text()).not.toContain("u is not zero");
        problem.Commit([4, 3, 2, 1, 0]);
        expect(Text()).toMatch(/^Wrong\./);
        expect(Text()).toMatch(/1\. u is not zero[^]*2\. v is not on[^]*3\. w is not in[^]*4\. Take any point[^]*5\. q is on the plane/);
        expect(Text()).toContain("sketch");
    });

    it("shows a point with its recipe after the proof", () =>
    {
        for (const seed of Seeds(12))
        {
            problem.Repeat(seed);
            GoTo(5);
            const [u, v, w, p, recipe] = ["u", "v", "w", "p", "Recipe of p"].map((name) => ToNumbers(Numbers(), name));
            expect([0, 1, 2].map((i) => recipe![0]! * u![i]! + recipe![1]! * v![i]! + recipe![2]! * w![i]!)).toEqual(p);
        }
    });

    it("names the misconception of each wrong pick", () =>
    {
        for (const [place, answers] of [[0, ["If every point", "If u, v and w are arrows in space, then some"]], [2, ["They are no", "They are a vector space with three"]], [3, ["No arrow", "No two", "The arrows are perp"]], [5, ["Every point has many", "The three arrows", "Any three"]]] as const)
            for (const answer of answers)
            {
                const each = new RepairProblem();
                GoTo(place, each);
                AnswerWith(answer, each);
                expect(Text(each)).toMatch(/^Wrong\. ./);
            }
    });

    it("starts with a view that shows the plane of u and v open", () =>
    {
        for (const seed of Seeds(60))
        {
            const [g, h] = Slopes(problem) as [number, number];
            const { azimuth, elevation } = problem.StartView();
            const towards = { x: Math.cos(elevation) * Math.cos(azimuth), y: Math.cos(elevation) * Math.sin(azimuth), z: Math.sin(elevation) };
            expect(Dot(towards, Unit({ x: -g, y: -h, z: 1 }))).toBeGreaterThan(0.5);
            problem.Repeat(seed);
        }
    });

    it("draws new arrows for a repeat, never the ones before", () =>
    {
        const seen = new Set<string>();
        for (const seed of Seeds(200))
        {
            const before = String(Slopes(problem));
            problem.Repeat(seed);
            expect(String(Slopes(problem))).not.toBe(before);
            expect(Slopes(problem)).not.toEqual([0, 0]);
            seen.add(String(Slopes(problem)));
        }
        expect(seen.size).toBe(24);
    });

    it("hides the result of each question", () =>
    {
        for (const place of Seeds(problem.Count()))
        {
            GoTo(place);
            const [scene, numbers] = [JSON.stringify(problem.BuildScene()), Numbers()];
            problem.Commit(RightTo(problem));
            if (place === 0)
                expect([JSON.stringify(problem.BuildScene()), Numbers()]).toEqual([scene, numbers]);
            else
                expect(JSON.stringify(problem.BuildScene())).not.toBe(scene);
        }
    });

    it("shows only the arrows until the learner knows more", () =>
    {
        const labels = () => problem.BuildScene().labels.map((label) => label.text).filter((text) => !/^[xyzuvw]$/.test(text));
        for (const [place, known] of [[0, []], [1, []], [2, ["plane"]], [3, ["plane"]], [4, []], [5, ["plane", "p", "q"]]] as const)
        {
            GoTo(place);
            if (place === 1)
                [1, 1, 1].forEach((value, i) => problem.SetValue(i, value));
            expect(labels(), String(place)).toEqual(known);
            expect(problem.ReadOuts().length).toBe(place === 5 ? 6 : 3);
        }
    });

    it("says the right result after each wrong answer", () =>
    {
        for (const [place, result] of [[0, "every point has a recipe"], [1, "w = u + v = (1, 1, 1)"], [2, "It is a vector space with two dimensions"], [3, "“only (0, 0, 0)”"], [4, "1. u is not zero"], [5, "every point has exactly one recipe"]] as const)
        {
            const each = new RepairProblem();
            GoTo(place, each);
            each.Commit(WrongTo(each));
            expect(Text(each)).toContain(result);
        }
    });

    it("keeps the voice and finite numbers on every screen", () =>
    {
        for (const seed of Seeds(30))
            for (const wrong of [false, true])
            {
                problem.Repeat(seed);
                do
                {
                    const task = problem.Task();
                    ExpectVoice([Text(), Numbers(), ...problem.BuildScene().labels.map((label) => label.text), task?.title ?? ""].join("\n"));
                    expect(JSON.stringify(problem.BuildScene())).not.toContain("null");
                    if (task?.way === "pick")
                        task.question.answers.forEach((answer) => ExpectVoice(answer.text + answer.misconception));
                } while (problem.Commit(wrong ? WrongTo(problem) : RightTo(problem)) || problem.Next());
                expect(problem.RightCount()).toBe(wrong ? 0 : 6);
            }
    });

    it("puts the right answers of the first round at different places", () =>
    {
        const places = [0, 2, 3, 5].map((place) =>
        {
            GoTo(place);
            return RightTo(problem)[0];
        });
        expect(new Set(places).size).toBeGreaterThan(2);
    });
});
