import type { Lesson } from "../lesson/Lesson";
import type { Problem } from "../problem/Problem";
import { Progress } from "./Progress";
import { EmptyRecord, Read, type Record, Write } from "./Record";
import { DaysLeft, Due } from "./Schedule";

// The storage of the browser. It never throws: it can be missing, full or erased.
export interface Shelf
{
    Get(key: string): string | undefined;
    // False when the browser did not keep the text.
    Put(key: string, text: string): boolean;
}

export interface Surroundings
{
    // A new 32-bit number each time.
    Seed(): number;
    // In seconds since 1970, UTC.
    Now(): number;
}

export type ImportCheck = "good" | "newerVersion" | "unreadable";

export const recordKey = "engineering-math-visual-lab-progress";
export const setAsideKey = recordKey + "-set-aside";

const newerVersion = "A newer version of this page wrote your progress. This version does not change it and does not save. Load the page again.";
const cannotSave = "This browser does not keep your progress. The page tries again at the next step. Export your progress before you close the page.";
const cannotSetAside = "The page could not read your saved progress and cannot keep a copy of it. The page does not save. The old record is under Progress.";
const setAside = "The page could not read your saved progress and starts empty. The old record is under Progress.";

// Decides what the page loads, saves and tells the learner about it.
export class Session
{
    private readonly progress: Progress;
    // The text that this page and the shelf last agreed on.
    private known: string | undefined;
    private maySave = true;
    private problem = "";
    private news = "";
    // A record that this page must not change and could not set aside.
    private untouched: string | undefined;

    // A review runs on its own copy of the lesson, so the learner keeps the place in the lesson.
    constructor(lessons: readonly Lesson[], private readonly reviews: readonly Lesson[], private readonly shelf: Shelf, private readonly surroundings: Surroundings, problems: readonly Problem[] = [])
    {
        this.progress = new Progress(lessons, problems);
    }

    // Returns the lesson to open.
    Start(): Lesson
    {
        const text = this.shelf.Get(recordKey);
        const result = text === undefined ? undefined : Read(text);
        if (result?.status === "newerVersion")
            this.StopSaving(newerVersion, text!);
        else if (result?.status === "unreadable")
            this.SetRecordAside(text!);

        this.known = text;
        this.Load(result?.status === "good" ? result.record : EmptyRecord());
        this.Save();
        return this.progress.OpenLesson();
    }

    // The final problem to open in place of the lesson. Undefined when a lesson was open last.
    OpenProblem(): Problem | undefined
    {
        return this.progress.OpenProblem();
    }

    // The lessons that the learner must complete before the final problem opens.
    Missing(problem: Problem): Lesson[]
    {
        return this.progress.Missing(problem);
    }

    NoteOpen(opened: Lesson | Problem): void
    {
        this.progress.NoteOpen(opened);
        this.Save();
    }

    NoteAnswer(lesson: Lesson): void
    {
        this.progress.NoteAnswer(lesson, this.surroundings.Now());
        this.Save();
    }

    NoteStep(problem: Problem): void
    {
        this.progress.NoteStep(problem, this.surroundings.Now());
        this.Save();
    }

    DueCount(): number
    {
        return this.DueReviews().length;
    }

    IsDue(review: Lesson): boolean
    {
        return this.DueReviews().includes(review);
    }

    // The claim with the oldest due date, with an open question. Undefined when no claim is due.
    NextReview(): Lesson | undefined
    {
        const review = this.DueReviews()[0];
        review?.StartReview(this.surroundings.Seed(), this.progress.Schedule().get(review.text.id)!.seed!);
        return review;
    }

    NoteReview(review: Lesson): void
    {
        this.progress.NoteReview(review, this.surroundings.Now());
        this.Save();
    }

    // 0 when the claim is due. Undefined when it does not come back.
    DaysUntilReview(lesson: Lesson): number | undefined
    {
        const entry = this.progress.Schedule().get(lesson.text.id);
        return entry && DaysLeft(entry, this.surroundings.Now());
    }

    // Takes over what another page of the same browser saved. Returns true when that changed something on this page.
    Follow(): boolean
    {
        const text = this.shelf.Get(recordKey);
        if (text === undefined || text === this.known || !this.maySave || this.HasSameAnswers(text))
            return false;

        const result = Read(text);
        if (result.status === "newerVersion")
            this.StopSaving(newerVersion, text);
        if (result.status !== "good")
            return result.status === "newerVersion";

        this.known = text;
        this.Load(result.record);
        return true;
    }

    Notice(): string
    {
        return [this.problem, this.news].filter((text) => text !== "").join(" ");
    }

    DismissNotice(): void
    {
        this.problem = "";
        this.news = "";
    }

    // False while a record that this page must not change is on the shelf.
    MayChange(): boolean
    {
        return this.maySave;
    }

    Export(): string
    {
        return Write(this.progress.Current());
    }

    // A record that the page found and did not take over, for the learner to copy.
    SetAside(): string | undefined
    {
        return this.untouched ?? (this.shelf.Get(setAsideKey) || undefined);
    }

    CheckImport(text: string): ImportCheck
    {
        return Read(text).status;
    }

    // Replaces all progress. Returns the lesson to open. Changes nothing when the text is not a good record.
    Import(text: string): Lesson
    {
        const result = Read(text);
        if (result.status === "good")
            this.Replace(result.record);
        return this.progress.OpenLesson();
    }

    Erase(): Lesson
    {
        this.shelf.Put(setAsideKey, "");
        this.Replace(EmptyRecord());
        return this.progress.OpenLesson();
    }

    private DueReviews(): Lesson[]
    {
        return Due(this.progress.Schedule(), this.surroundings.Now()).map((id) => this.reviews.find((review) => review.text.id === id)!);
    }

    private Replace(record: Record): void
    {
        this.news = "";
        this.Load(record);
        this.Save();
    }

    private Load(record: Record): void
    {
        const titles = this.progress.Load(record, this.surroundings.Seed());
        if (titles.length > 0)
            this.news = `These parts changed with an update and start again: ${titles.join(", ")}.`;
    }

    // An earlier record can be there already. It stays, above the new one.
    private SetRecordAside(text: string): void
    {
        const earlier = this.shelf.Get(setAsideKey) ?? "";
        const both = earlier.includes(text) ? earlier : earlier === "" ? text : `${earlier}\n${text}`;
        if (this.shelf.Put(setAsideKey, both))
            this.news = setAside;
        else
            this.StopSaving(cannotSetAside, text);
    }

    // Another page that only opened another lesson must not reset the controls of this page.
    private HasSameAnswers(text: string): boolean
    {
        const result = Read(text);
        if (result.status !== "good")
            return false;

        const current = this.progress.Current();
        return Write({ ...result.record, openLesson: current.openLesson }) === Write(current);
    }

    private StopSaving(reason: string, text: string): void
    {
        this.maySave = false;
        this.untouched = text;
        this.problem = reason;
    }

    private Save(): void
    {
        if (!this.maySave)
            return;

        const text = this.Export();
        const saved = this.shelf.Put(recordKey, text);
        if (saved)
            this.known = text;
        this.problem = saved ? "" : cannotSave;
    }
}
