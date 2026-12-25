import { beforeEach, describe, expect, it } from "vitest";
import type { Problem } from "../src/problem/Problem";
import { Paragraphs, Words } from "../src/progress/ProblemWords";
import { RepairProblem } from "../src/repair/RepairProblem";
import { RightTo, Seeds, WrongTo } from "./Helpers";

const Returns = (title: string) => ({ title, days: 1 });
let problem: Problem;
beforeEach(() => (problem = new RepairProblem()));

function Go(steps: number, answer = RightTo): void
{
    for (let i = 0; i < steps; ++i)
    {
        problem.Commit(answer(problem));
        problem.Next();
    }
}

describe("a final problem", () =>
{
    it("goes from question to verdict to the next question and ends with the result", () =>
    {
        for (const place of Seeds(6))
        {
            expect([problem.Place(), problem.Screen()]).toEqual([place, "question"]);
            expect(problem.Next()).toBe(false);
            expect(problem.Commit(RightTo(problem))).toBe(true);
            expect([problem.Place(), problem.Screen()]).toEqual([place, "verdict"]);
            expect(problem.Commit([0])).toBe(false);
            expect(problem.Completed()).toBe(place === 5);
            expect(problem.Next()).toBe(true);
        }
        expect([problem.Place(), problem.Screen(), problem.Task()]).toEqual([6, "result", undefined]);
        expect(problem.Next()).toBe(false);
    });

    it("refuses an answer that does not fit the step", () =>
    {
        for (const answer of [[], [3], [-1], [0.5], [0, 1]])
            expect(problem.Commit(answer), String(answer)).toBe(false);
        Go(1);
        for (const answer of [[0, 0], [0, 0, 2.5], [0, 0, 0.25], [0, 0, NaN]])
            expect(problem.Commit(answer), String(answer)).toBe(false);
        Go(3);
        for (const answer of [[0, 1, 2, 3], [0, 1, 2, 3, 3], [0, 1, 2, 3, 5]])
            expect(problem.Commit(answer), String(answer)).toBe(false);
        expect(problem.Screen()).toBe("question");
    });

    it("moves numbers only while the step asks for them", () =>
    {
        expect(problem.SetValue(0, 1)).toBe(false);
        Go(1);
        expect(problem.Draft()).toEqual([0, 0, 1]);
        expect(problem.HasDraft()).toBe(false);
        expect(problem.SetValue(0, 1.5)).toBe(true);
        expect(problem.HasDraft()).toBe(true);
        expect(problem.SetValue(0, 2.5)).toBe(false);
        expect(problem.SetValue(3, 0)).toBe(false);
        expect(problem.MoveLine(0, 1)).toBe(false);
        expect(problem.Draft()).toEqual([1.5, 0, 1]);
        problem.Commit(problem.Draft());
        expect(problem.HasDraft()).toBe(false);
        expect(problem.SetValue(0, 1)).toBe(false);
        expect(problem.Draft()).toEqual([1.5, 0, 1]);
    });

    it("moves lines one place and starts in a wrong order", () =>
    {
        // Of 600 random orders, five are the right one.
        for (const seed of Seeds(600))
        {
            problem.Repeat(seed);
            Go(4);
            expect(problem.Draft()).not.toEqual([0, 1, 2, 3, 4]);
            expect([...problem.Draft()].sort()).toEqual([0, 1, 2, 3, 4]);
        }
        const [first, second, ...rest] = problem.Draft();
        expect(problem.MoveLine(0, -1)).toBe(false);
        expect(problem.MoveLine(4, 1)).toBe(false);
        expect(problem.MoveLine(1, -1)).toBe(true);
        expect(problem.Draft()).toEqual([second, first, ...rest]);
        expect(problem.MoveLine(0, 1)).toBe(true);
        expect(problem.Draft()).toEqual([first, second, ...rest]);
    });

    it("comes back at each screen", () =>
    {
        problem.Repeat(77);
        for (let going = true; going;)
        {
            const mark = problem.Mark();
            const again = new RepairProblem();
            expect(again.Resume(JSON.parse(JSON.stringify(mark)))).toBe(true);
            expect(again.Mark()).toEqual(mark);
            expect(Words(again, Returns)).toEqual(Words(problem, Returns));
            expect(again.BuildScene()).toEqual(problem.BuildScene());
            going = problem.Commit(WrongTo(problem)) || problem.Next();
        }
        expect(problem.Screen()).toBe("result");
    });

    it("starts again when a question changed or the mark does not fit", () =>
    {
        Go(2);
        const mark = problem.Mark();
        const bad = [{ ...mark, fingerprint: mark.fingerprint + 1 }, { ...mark, answers: mark.answers.slice(1) }, { ...mark, answers: [[9], [1, 1, 1]] }, { ...mark, answers: [] }, { ...mark, place: 7 }, { ...mark, place: 6 }];
        for (const each of bad)
        {
            const again = new RepairProblem();
            expect(again.Resume({ ...each, completed: true })).toBe(each.place === 6 || each.answers.length === 0);
            expect([again.Place(), again.Screen(), again.Completed()]).toEqual([0, "question", true]);
        }
    });

    it("keeps its completion in a repeat and forgets it when it starts over", () =>
    {
        Go(6);
        problem.Repeat(5);
        expect([problem.Completed(), problem.Place(), problem.RightCount()]).toEqual([true, 0, 0]);
        problem.StartOver();
        expect(problem.Completed()).toBe(false);
        expect(problem.Mark()).toEqual(new RepairProblem().Mark());
    });

    it("counts the right answers and names each missed lesson once", () =>
    {
        Go(3);
        Go(2, WrongTo);
        Go(1);
        expect(problem.RightCount()).toBe(4);
        expect(problem.Missed()).toEqual(["proofs"]);
        const text = Paragraphs(problem, (id) => (id === "proofs" ? { title: "Three ways to prove", days: 1 } : undefined)).map((each) => each.text).join("\n");
        expect(text).toContain("4 of 6 steps are right.");
        expect(text.match(/Three ways to prove: back in 1 day/g)).toHaveLength(1);
        expect(text).toContain("linearly independent");
        expect(text).toContain("the right answer stays the same");
    });

    it("has buttons that say what they do", () =>
    {
        const primary = () => Words(problem, () => undefined).primary;
        expect(primary()).toBe("Commit");
        problem.Commit(RightTo(problem));
        expect(primary()).toBe("Next step");
        problem.Next();
        Go(4);
        problem.Commit(RightTo(problem));
        expect(primary()).toBe("Show the result");
        problem.Next();
        expect(primary()).toBe("Repeat with new numbers");
        expect(Words(problem, () => undefined).title).toBe("Result");
    });
});
