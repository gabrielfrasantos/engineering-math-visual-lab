import type { Bookmark, Lesson } from "../lesson/Lesson";
import { EmptyRecord, type Record } from "./Record";
import { type Entry, MakeSchedule } from "./Schedule";

function IsAt(lesson: Lesson, mark: Bookmark): boolean
{
    return JSON.stringify(lesson.Mark()) === JSON.stringify(mark);
}

// Moves the state between the lessons and a record.
export class Progress
{
    private record = EmptyRecord();

    constructor(private readonly lessons: readonly Lesson[])
    {}

    // Returns the titles of the lessons that start again, because the record does not fit their questions.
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
            else if (!IsAt(lesson, mark) && !lesson.Resume(mark))
                startedAgain.push(lesson.text.title);
        }
        return startedAgain;
    }

    NoteOpen(lesson: Lesson): void
    {
        this.record.openLesson = lesson.text.id;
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

    // Keeps the entries of lessons that this page does not know.
    Current(): Record
    {
        for (const lesson of this.lessons)
            this.record.bookmarks.set(lesson.text.id, lesson.Mark());
        return this.record;
    }
}
