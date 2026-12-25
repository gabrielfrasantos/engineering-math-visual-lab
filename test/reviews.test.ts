import { beforeEach, describe, expect, it } from "vitest";
import { MakeLessons } from "../src/catalogue/Catalogue";
import type { Lesson } from "../src/lesson/Lesson";
import type { Attempt, ProblemAttempt } from "../src/progress/Record";
import { DaysLeft, Due, MakeSchedule } from "../src/progress/Schedule";
import { DueText, ReturnText, ReviewParagraphs } from "../src/progress/ReviewText";
import { Session, type Shelf } from "../src/progress/Session";
import { AdvanceTo, Labels, Panel, Seeds, Shown } from "./Helpers";

const day = 86400;
const start = 1766500000;

// Each word is one answer: the step, its result and the day.
function Answers(history: string, lesson = "implication"): Attempt[]
{
    return history.split(", ").map((entry, seed) =>
    {
        const [step, result, on] = entry.split(" ");
        return { lesson, step: step as Attempt["step"], seed, chosen: 0, right: result === "right", time: start + Number(on) * day };
    });
}

describe("the schedule of the reviews", () =>
{
    // The day on which the claim is due, by the table of the design.
    it.each([
        ["predict right 0, check right 0", 7],
        ["predict wrong 0, check right 0", 1],
        ["predict right 0, check wrong 0", 1],
        ["predict wrong 0, check right 5", 6],
        ["predict wrong 0, check right 0, review right 1", 4],
        ["predict wrong 0, check right 0, review right 1, review right 4", 11],
        ["predict wrong 0, check right 0, review right 1, review right 4, review right 11", 32],
        ["predict right 0, check right 0, review right 7", 28],
        ["predict right 0, check right 0, review right 9", 30],
        ["predict right 0, check right 0, review wrong 7", 8],
        ["predict right 0, check right 0, review right 7, review wrong 28", 29],
        ["predict right 0, check right 0, predict right 3", 7],
        ["predict right 0, check right 0, predict right 3, check right 3", 10],
        ["predict right 0, check right 0, predict wrong 3", 4],
        ["predict right 0, check right 0, review right 7, review right 28, predict wrong 40, check right 40", 41]
    ])("after “%s” the claim is due on day %d", (history, on) =>
    {
        const schedule = MakeSchedule(Answers(history));
        expect(Due(schedule, start + on * day - 1)).toEqual([]);
        expect(Due(schedule, start + on * day)).toEqual(["implication"]);
        expect(DaysLeft(schedule.get("implication")!, start + on * day - 1)).toBe(1);
        expect(DaysLeft(schedule.get("implication")!, start + (on - 2) * day)).toBe(2);
        expect(DaysLeft(schedule.get("implication")!, start + (on + 3) * day)).toBe(0);
    });

    it("lets a claim leave, and a right repeat of its lesson does not bring it back", () =>
    {
        const history = "predict right 0, check right 0, review right 7, review right 28";
        for (const each of [history, history + ", predict right 40, check right 40"])
        {
            const schedule = MakeSchedule(Answers(each));
            expect(Due(schedule, start + 10000 * day)).toEqual([]);
            expect(DaysLeft(schedule.get("implication")!, start)).toBeUndefined();
        }
    });

    it("brings a claim back after a wrong answer in a final problem, and a right one changes nothing", () =>
    {
        const step = (right: boolean, on: number): ProblemAttempt => ({ problem: "repair", place: 0, lesson: "implication", step: "problem", seed: 99, answer: [0], right, time: start + on * day });
        const lesson = Answers("predict right 0, check right 0, review right 7");
        const before = MakeSchedule(lesson).get("implication");

        expect(MakeSchedule([...lesson, step(true, 8)]).get("implication")).toEqual(before);
        const after = MakeSchedule([...lesson, step(false, 8), step(false, 8), step(true, 9)]).get("implication")!;
        expect(DaysLeft(after, start + 8 * day)).toBe(1);
        // The next review must differ from the last review, not from the final problem.
        expect(after.seed).toBe(before!.seed);
    });

    it("waits until the lesson is complete", () =>
    {
        expect(Due(MakeSchedule(Answers("predict wrong 0")), start + 100 * day)).toEqual([]);
    });

    it("keeps the claims apart and puts the oldest due date first", () =>
    {
        const attempts = [...Answers("check right 0", "a"), ...Answers("check wrong 2", "b"), ...Answers("check wrong 1", "c")];
        expect(Due(MakeSchedule(attempts), start + 3 * day)).toEqual(["c", "b"]);
        expect(Due(MakeSchedule(attempts), start + 7 * day)).toEqual(["c", "b", "a"]);
    });
});

describe("the words of the reviews", () =>
{
    it("count in words that fit the number", () =>
    {
        expect(DueText(1)).toBe("1 claim is due. Do it first.");
        expect(DueText(2)).toBe("2 claims are due. Do them first.");
        expect([0, 1, 3, undefined].map(ReturnText)).toEqual(["due now", "back in 1 day", "back in 3 days", ""]);
    });
});

class MemoryShelf implements Shelf
{
    readonly texts = new Map<string, string>();

    Get(key: string): string | undefined
    {
        return this.texts.get(key);
    }

    Put(key: string, value: string): boolean
    {
        this.texts.set(key, value);
        return true;
    }
}

describe("a review", () =>
{
    let now: number;
    let seed: number;
    let shelf: MemoryShelf;
    let lessons: Lesson[];
    let session: Session;

    function Open(): void
    {
        lessons = MakeLessons(5);
        session = new Session(lessons, MakeLessons(5), shelf, { Seed: () => ++seed, Now: () => now });
        session.Start();
    }

    function Complete(lesson: Lesson, right: boolean): void
    {
        while (lesson.Next() || lesson.Runner().OpenQuestion() !== undefined)
        {
            const question = lesson.Runner().OpenQuestion();
            if (question === undefined)
                continue;
            lesson.Commit(right ? question.right : (question.right + 1) % question.answers.length);
            session.NoteAnswer(lesson);
        }
    }

    beforeEach(() =>
    {
        now = start;
        seed = 10;
        shelf = new MemoryShelf();
        Open();
    });

    it("asks nothing before a claim is due", () =>
    {
        Complete(lessons[0]!, true);
        now += 7 * day - 1;
        expect([session.DueCount(), session.NextReview()]).toEqual([0, undefined]);
        now += 1;
        expect(session.DueCount()).toBe(1);
        expect(session.NextReview()?.text.id).toBe("implication");
    });

    it("asks the check question with other numbers and hides the result", () =>
    {
        for (const i of lessons.keys())
        {
            shelf = new MemoryShelf();
            Open();
            const lesson = lessons[i]!;
            Complete(lesson, false);
            now += day;
            let last = lesson.Mark().check;
            for (const _ of Seeds(40))
            {
                const review = session.NextReview()!;
                expect(review.text.id).toBe(lessons[i]!.text.id);
                expect(review.Runner().Current()).toBe("check");
                expect(review.ShowsResult()).toBe(false);
                expect(review.Mark().check.fingerprint).not.toBe(last.fingerprint);
                last = review.Mark().check;
                const question = review.Runner().OpenQuestion()!;
                review.Commit((question.right + 1) % question.answers.length);
                session.NoteReview(review);
                now += day;
            }
            const review = session.NextReview()!;
            review.Commit(review.Runner().OpenQuestion()!.right);
            session.NoteReview(review);
            expect(session.DueCount()).toBe(0);
        }
    });

    it("never repeats the last check, also when the draw does", () =>
    {
        for (const lesson of lessons)
        {
            shelf = new MemoryShelf();
            Open();
            const own = lessons.find((each) => each.text.id === lesson.text.id)!;
            Complete(own, false);
            const { check } = own.Mark();
            now += day;
            seed = check.seed - 1;
            const review = session.NextReview()!;
            expect(review.Mark().check.fingerprint).not.toBe(check.fingerprint);

            const last = review.Mark().check;
            review.Commit((review.Runner().OpenQuestion()!.right + 1) % 3);
            session.NoteReview(review);
            now += day;
            seed = last.seed - 1;
            expect(session.NextReview()!.Mark().check.fingerprint).not.toBe(last.fingerprint);
        }
    });

    it("ignores the answers to a lesson that this page does not know, and keeps them", () =>
    {
        const text = "engineering-math-visual-lab-progress 2\nopen -\nattempt future check 1 0 wrong 1766500000\nend 3\n";
        session.Import(text);
        now += 2 * day;
        expect([session.DueCount(), session.NextReview()]).toEqual([0, undefined]);
        expect(session.Export()).toContain("attempt future check 1 0 wrong 1766500000");
    });

    it("changes nothing in the lesson", () =>
    {
        const lesson = lessons[2]!;
        Complete(lesson, false);
        lesson.Repeat(77);
        lesson.Next();
        const before = [Panel(lesson), Shown(lesson), JSON.stringify(lesson.Mark())];
        now += day;
        const review = session.NextReview()!;
        review.Commit(0);
        session.NoteReview(review);
        expect([Panel(lesson), Shown(lesson), JSON.stringify(lesson.Mark())]).toEqual(before);
    });

    it("keeps its answers for the next visit", () =>
    {
        Complete(lessons[0]!, true);
        Complete(lessons[1]!, false);
        now += 7 * day;
        expect(session.DueCount()).toBe(2);
        const review = session.NextReview()!;
        expect(review.text.id).toBe("quantifier");
        review.Commit(review.Runner().OpenQuestion()!.right);
        session.NoteReview(review);

        Open();
        expect(session.DueCount()).toBe(1);
        expect(lessons.slice(0, 3).map((lesson) => session.DaysUntilReview(lesson))).toEqual([0, 3, undefined]);
    });

    it("says the verdict, the claim, the takeaway and the return", () =>
    {
        Complete(lessons[0]!, true);
        for (const [right, wait, words] of [[true, 7, "This claim comes back in 21 days."], [false, 21, "This claim comes back in 1 day."], [true, 1, "This claim comes back in 3 days."],
            [true, 3, "This claim comes back in 7 days."], [true, 7, "This claim comes back in 21 days."], [true, 21, "This claim leaves the reviews. A wrong answer in its lesson brings it back."]] as const)
        {
            now += wait * day;
            const review = session.NextReview()!;
            expect(ReviewParagraphs(review, undefined).map((each) => each.text)).toEqual([review.Runner().OpenQuestion()!.prompt, "Do not open the lesson first. Your answer is final."]);
            const question = review.Runner().OpenQuestion()!;
            review.Commit(right ? question.right : (question.right + 1) % question.answers.length);
            session.NoteReview(review);
            const texts = ReviewParagraphs(review, session.DaysUntilReview(review)).map((each) => each.text);
            expect(texts[0]).toMatch(right ? /^Right\./ : /^Wrong\./);
            expect(texts).toContain(review.text.claim.sentence);
            expect(texts).toContain(review.text.keep.sentence);
            expect(texts.at(-1)).toBe(words);
            expect(Labels(review).length).toBeGreaterThan(3);
        }
        now += 1000 * day;
        expect(session.DueCount()).toBe(0);
    });

    it("leaves the controls of another page alone", () =>
    {
        Complete(lessons[0]!, false);
        const [other, otherSession] = [lessons[7]!, session];
        AdvanceTo(other, "break");
        other.SetHypothesis(false);
        otherSession.NoteOpen(other);
        now += day;
        Open();
        const review = session.NextReview()!;
        review.Commit(0);
        session.NoteReview(review);

        expect(otherSession.Follow()).toBe(true);
        expect(otherSession.DueCount()).toBe(session.DueCount());
        expect(other.HypothesisHolds()).toBe(false);
    });

    it("forgets the schedule when the learner erases the progress", () =>
    {
        Complete(lessons[0]!, false);
        now += day;
        session.Erase();
        expect(session.DueCount()).toBe(0);
    });
});
