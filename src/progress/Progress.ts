import type { Lesson } from "../lesson/Lesson";
import type { Problem } from "../problem/Problem";
import { EmptyRecord, type Record } from "./Record";
import { type Entry, MakeSchedule } from "./Schedule";

function Same(a: unknown, b: unknown): boolean
{
    return JSON.stringify(a) === JSON.stringify(b);
}

// Moves the state between the lessons, the final problems and a record.
export class Progress
{
    private record = EmptyRecord();

    constructor(private readonly lessons: readonly Lesson[], private readonly problems: readonly Problem[] = [])
    {}

    // Returns the titles of the lessons and final problems that start again, because the record does not fit their questions.
    Load(record: Record, seed: number): string[]
    {
        this.record = record;
        const startedAgain: string[] = [];
        for (const lesson of this.lessons)
        {
            const mark = record.bookmarks.get(lesson.text.id);
            if (mark === undefined)
                lesson.StartOver(seed);
            // A lesson with the same bookmark keeps its controls.
            else if (!Same(lesson.Mark(), mark) && !lesson.Resume(mark))
                startedAgain.push(lesson.text.title);
        }
        return [...startedAgain, ...this.LoadProblems(record)];
    }

    NoteOpen({ text }: Lesson | Problem): void
    {
        this.record.openLesson = text.id;
    }

    // Call after each commit.
    NoteAnswer(lesson: Lesson, time: number): void
    {
        const runner = lesson.Runner();
        const check = runner.Check();
        const attempt = check ?? runner.Prediction();
        if (attempt !== undefined)
            this.record.attempts.push({ lesson: lesson.text.id, step: check ? "check" : "predict", ...attempt, time });
    }

    // Call after each commit in a final problem.
    NoteStep(problem: Problem, time: number): void
    {
        const answer = problem.LastAnswer();
        if (answer !== undefined)
            this.record.attempts.push({ problem: problem.text.id, step: "problem", ...answer, time });
    }

    // Call after the commit of a review.
    NoteReview(review: Lesson, time: number): void
    {
        const attempt = review.Runner().Check();
        if (attempt !== undefined)
            this.record.attempts.push({ lesson: review.text.id, step: "review", ...attempt, time });
    }

    // Holds only lessons that this page knows.
    Schedule(): Map<string, Entry>
    {
        const known = new Set(this.lessons.map((lesson) => lesson.text.id));
        return MakeSchedule(this.record.attempts.filter((attempt) => known.has(attempt.lesson)));
    }

    // The lesson that was open last, or the first.
    OpenLesson(): Lesson
    {
        return this.lessons.find((lesson) => lesson.text.id === this.record.openLesson) ?? this.lessons[0]!;
    }

    // The final problem that was open last. Undefined when a lesson was.
    OpenProblem(): Problem | undefined
    {
        const problem = this.problems.find((each) => each.text.id === this.record.openLesson);
        return problem !== undefined && this.Missing(problem).length === 0 ? problem : undefined;
    }

    // The lessons that the learner must complete before the final problem opens.
    Missing(problem: Problem): Lesson[]
    {
        return this.lessons.filter((lesson) => lesson.text.track === problem.text.track && !lesson.Completed());
    }

    // Keeps the entries of lessons and final problems that this page does not know.
    Current(): Record
    {
        for (const lesson of this.lessons)
            this.record.bookmarks.set(lesson.text.id, lesson.Mark());
        for (const problem of this.problems)
            this.record.problems.set(problem.text.id, problem.Mark());
        return this.record;
    }

    private LoadProblems(record: Record): string[]
    {
        const startedAgain: string[] = [];
        for (const problem of this.problems)
        {
            const mark = record.problems.get(problem.text.id);
            if (mark === undefined)
                problem.StartOver();
            // The same mark keeps the numbers and the lines that the learner moved.
            else if (!Same(problem.Mark(), mark) && !problem.Resume(mark))
                startedAgain.push(problem.text.title);
        }
        return startedAgain;
    }
}
