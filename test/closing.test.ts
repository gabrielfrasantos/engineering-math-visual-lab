import { beforeEach, describe, expect, it } from "vitest";
import { MakeLessons, MakeProblems } from "../src/catalogue/Catalogue";
import type { Lesson } from "../src/lesson/Lesson";
import type { Problem } from "../src/problem/Problem";
import { StateText } from "../src/progress/ProblemWords";
import { recordKey, Session } from "../src/progress/Session";
import { AdvanceTo, RightTo, WrongTo } from "./Helpers";

const day = 86400;
let texts: Map<string, string>;
let now: number;

interface Page
{
    session: Session;
    lessons: Lesson[];
    problem: Problem;
    // The final problem of Matrices.
    sensor: Problem;
}

function OpenPage(): Page
{
    const [lessons, problems] = [MakeLessons(3), MakeProblems()];
    const shelf = { Get: (key: string) => texts.get(key), Put: (key: string, text: string) => texts.set(key, text) !== undefined };
    const session = new Session(lessons, MakeLessons(4), shelf, { Seed: () => 7, Now: () => now }, problems);
    session.Start();
    return { session, lessons, problem: problems[0]!, sensor: problems[1]! };
}

function CompleteTrack({ session, lessons }: Page, track = "Foundations"): void
{
    for (const lesson of lessons.filter((each) => each.text.track === track))
        for (const step of ["predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            lesson.Commit(lesson.Runner().OpenQuestion()!.right);
            session.NoteAnswer(lesson);
        }
}

function Answer({ session, problem }: Page, answer: number[]): void
{
    problem.Commit(answer);
    session.NoteStep(problem);
    problem.Next();
    session.NoteOpen(problem);
}

beforeEach(() =>
{
    texts = new Map();
    now = 1766500000;
});

describe("the final problem in the progress", () =>
{
    it("opens when every lesson of its track is complete", () =>
    {
        const page = OpenPage();
        const titles = () => page.session.Missing(page.problem).map((lesson) => lesson.text.title);
        expect(StateText(page.problem, titles())).toBe("opens after If … then, Every and some, Axioms and definitions, Theorem to corollary, Three ways to prove");
        page.session.NoteOpen(page.problem);
        expect(page.session.OpenProblem()).toBeUndefined();
        CompleteTrack(page);
        expect(titles()).toEqual([]);
        expect(page.session.OpenProblem()).toBe(page.problem);
        expect(StateText(page.problem, [])).toBe("");
    });

    it("goes on where the learner stopped", () =>
    {
        const page = OpenPage();
        CompleteTrack(page);
        Answer(page, RightTo(page.problem));
        Answer(page, [2, -1, 0.5]);
        page.problem.Commit(RightTo(page.problem));
        page.session.NoteStep(page.problem);

        const next = OpenPage();
        expect(next.session.OpenProblem()).toBe(next.problem);
        expect([next.problem.Place(), next.problem.Screen()]).toEqual([2, "verdict"]);
        expect(next.problem.Mark()).toEqual(page.problem.Mark());
        expect(StateText(next.problem, [])).toBe("step 3 of 6");
        next.session.NoteOpen(next.lessons[2]!);
        expect(OpenPage().session.OpenProblem()).toBeUndefined();
    });

    it("brings the claims of the wrong steps back after one day, each one once", () =>
    {
        const page = OpenPage();
        CompleteTrack(page);
        now += 2 * day;
        for (const wrong of [false, true, false, true, true, false])
            Answer(page, (wrong ? WrongTo : RightTo)(page.problem));

        expect(page.lessons.slice(0, 5).map((lesson) => page.session.DaysUntilReview(lesson))).toEqual([5, 1, 5, 5, 1]);
        expect(page.problem.Missed()).toEqual(["quantifier", "proofs"]);
        now += day;
        expect(page.session.DueCount()).toBe(2);
        expect(StateText(page.problem, [])).toBe("complete");
    });

    it("keeps the numbers that the learner set when another page only opens a lesson", () =>
    {
        const page = OpenPage();
        CompleteTrack(page);
        Answer(page, RightTo(page.problem));
        page.problem.SetValue(0, 2);
        const other = OpenPage();
        other.session.NoteOpen(other.lessons[0]!);
        page.session.Follow();
        expect(page.problem.Draft()).toEqual([2, 0, 1]);

        AdvanceTo(other.lessons[7]!, "test");
        other.session.NoteAnswer(other.lessons[7]!);
        expect(page.session.Follow()).toBe(true);
        expect(page.problem.Draft()).toEqual([2, 0, 1]);

        other.problem.Commit([1, 1, 1]);
        other.session.NoteStep(other.problem);
        expect(page.session.Follow()).toBe(true);
        expect(page.problem.Screen()).toBe("verdict");
    });

    it("says so when an update changed its questions", () =>
    {
        const page = OpenPage();
        CompleteTrack(page);
        Answer(page, RightTo(page.problem));
        texts.set(recordKey, texts.get(recordKey)!.replace(/^(problem repair 1 open 0) \d+/m, "$1 1"));
        const next = OpenPage();
        expect(next.session.Notice()).toBe("These parts changed with an update and start again: Repair a false claim.");
        expect(next.problem.Place()).toBe(0);
    });

    it("keeps the two final problems apart", () =>
    {
        const page = OpenPage();
        CompleteTrack(page);
        expect(page.session.Missing(page.sensor)).toHaveLength(9);
        CompleteTrack(page, "Matrices");
        expect(page.session.Missing(page.sensor)).toEqual([]);
        now += 2 * day;
        Answer(page, RightTo(page.problem));
        const sensor = { ...page, problem: page.sensor };
        Answer(sensor, [-2.5, 0, 0.5]);
        Answer(sensor, RightTo(page.sensor));

        const next = OpenPage();
        expect(next.session.OpenProblem()).toBe(next.sensor);
        expect([next.problem.Mark(), next.sensor.Mark()]).toEqual([page.problem.Mark(), page.sensor.Mark()]);
        expect(next.sensor.Place()).toBe(2);
        expect(next.lessons.filter((lesson) => next.session.DaysUntilReview(lesson) === 1).map((lesson) => lesson.text.id)).toEqual(["linear"]);
    });

    it("closes and forgets its answers when the learner erases the progress", () =>
    {
        const page = OpenPage();
        CompleteTrack(page);
        Answer(page, RightTo(page.problem));
        page.session.Erase();
        expect(page.problem.Mark().answers).toEqual([]);
        expect(page.session.OpenProblem()).toBeUndefined();
    });
});
