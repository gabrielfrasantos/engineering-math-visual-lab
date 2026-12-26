import { fixedNumbers } from "../lesson/Draw";
import type { ReadOut } from "../lesson/Lesson";
import { HashTexts } from "../lesson/Question";
import type { Scene, View } from "../lesson/Scene";
import { Fits, JudgeAnswer, type Judgement, type Task, TextsOf } from "./Task";

export interface ProblemText
{
    // Never reused, also not for a lesson: the record of the learner holds it.
    id: string;
    // The final problem opens when every lesson of this track is complete.
    track: string;
    title: string;
    // What the last screen says beside the count.
    closing: string;
    // What stays the same in a repeat.
    repeat: string;
}

// What a final problem needs to go on after a new start of the page.
export interface ProblemMark
{
    // The number of steps that the learner left behind.
    place: number;
    completed: boolean;
    seed: number;
    // Tells whether the seed still gives the questions that the learner saw.
    fingerprint: number;
    answers: number[][];
}

export interface ProblemAnswer
{
    place: number;
    lesson: string;
    seed: number;
    answer: number[];
    right: boolean;
}

export type Screen = "question" | "verdict" | "result";

// What all final problems share: the steps, the locks and the judge.
export abstract class Problem
{
    private seed = fixedNumbers;
    private place = 0;
    private completed = false;
    private answers: number[][] = [];
    private tasks: Task[];
    // The answer that the learner builds: numbers or the order of the lines.
    private draft: number[] = [];

    protected constructor(readonly text: ProblemText)
    {
        this.tasks = this.MakeTasks(this.seed, this.answers);
        this.UseDraft();
    }

    abstract ReadOuts(): ReadOut[];
    abstract StartView(): View;
    abstract BuildScene(): Scene;

    // The numbers that a repeat draws.
    protected abstract NumbersOf(seed: number): number[];
    // A task can use the answers before it, and only those.
    protected abstract MakeTasks(seed: number, answers: readonly number[][]): Task[];

    Count(): number
    {
        return this.tasks.length;
    }

    Place(): number
    {
        return this.place;
    }

    Screen(): Screen
    {
        if (this.place === this.tasks.length)
            return "result";
        return this.answers.length === this.place ? "question" : "verdict";
    }

    // Undefined on the last screen.
    Task(): Task | undefined
    {
        return this.tasks[this.place];
    }

    Draft(): readonly number[]
    {
        return this.draft;
    }

    // True when the learner moved a number or a line of the open question.
    HasDraft(): boolean
    {
        const task = this.Task();
        return this.Screen() === "question" && task !== undefined && task.way !== "pick" && String(this.draft) !== String(task.start);
    }

    // Stays true in a repeat.
    Completed(): boolean
    {
        return this.completed;
    }

    // Judges any answer to the current step, without a commit.
    Judge(answer: readonly number[]): Judgement
    {
        return JudgeAnswer(this.tasks[this.place]!, answer);
    }

    LastJudgement(): Judgement | undefined
    {
        return this.Screen() === "verdict" ? this.Judge(this.answers[this.place]!) : undefined;
    }

    LastAnswer(): ProblemAnswer | undefined
    {
        const place = this.answers.length - 1;
        const answer = this.answers[place];
        return answer && { place, lesson: this.tasks[place]!.lesson, seed: this.seed, answer, right: this.IsRight(place) };
    }

    RightCount(): number
    {
        return this.answers.filter((_, place) => this.IsRight(place)).length;
    }

    // The lessons with a wrong answer in this round, each one once.
    Missed(): string[]
    {
        const missed = this.answers.flatMap((_, place) => (this.IsRight(place) ? [] : [this.tasks[place]!.lesson]));
        return [...new Set(missed)];
    }

    // This and each method below return false, and change nothing, when the current screen does not allow them.
    SetValue(index: number, value: number): boolean
    {
        const task = this.Task();
        const next = this.draft.map((each, i) => (i === index ? value : each));
        if (task?.way !== "set" || this.Screen() !== "question" || next[index] === undefined || !Fits(task, next))
            return false;

        this.draft = next;
        return true;
    }

    MoveLine(from: number, direction: 1 | -1): boolean
    {
        const to = from + direction;
        const [line, other] = [this.draft[from], this.draft[to]];
        if (this.Task()?.way !== "order" || this.Screen() !== "question" || line === undefined || other === undefined)
            return false;

        this.draft = this.draft.with(from, other).with(to, line);
        return true;
    }

    Commit(answer: readonly number[]): boolean
    {
        const task = this.Task();
        if (task === undefined || this.Screen() !== "question" || !Fits(task, answer))
            return false;

        this.answers.push([...answer]);
        this.completed ||= this.answers.length === this.tasks.length;
        this.tasks = this.MakeTasks(this.seed, this.answers);
        this.UseDraft();
        return true;
    }

    Next(): boolean
    {
        if (this.Screen() !== "verdict")
            return false;

        ++this.place;
        this.UseDraft();
        return true;
    }

    // Starts again with numbers that differ from the last ones.
    Repeat(seed: number): void
    {
        const following = (current: number) => (current + 1) >>> 0;
        const before = String(this.NumbersOf(this.seed));
        let next = seed === fixedNumbers ? following(seed) : seed;
        while (String(this.NumbersOf(next)) === before)
            next = following(next);
        this.Use(next, 0, []);
    }

    // Forgets every answer and the completion.
    StartOver(): void
    {
        this.completed = false;
        this.Use(fixedNumbers, 0, []);
    }

    Mark(): ProblemMark
    {
        const answers = this.answers.map((answer) => [...answer]);
        return { place: this.place, completed: this.completed, seed: this.seed, fingerprint: this.Fingerprint(this.seed, this.tasks), answers };
    }

    // Starts again when a question changed since the mark. Returns false when that ends an open round.
    Resume(mark: ProblemMark): boolean
    {
        const tasks = this.MakeTasks(mark.seed, mark.answers);
        const { place, answers } = mark;
        const atScreen = place === tasks.length ? answers.length === place : place < tasks.length && (answers.length === place || answers.length === place + 1);
        if (!atScreen || !answers.every((answer, i) => Fits(tasks[i]!, answer)) || this.Fingerprint(mark.seed, tasks) !== mark.fingerprint)
        {
            this.StartOver();
            this.completed = mark.completed;
            return answers.length === 0 || place === tasks.length;
        }

        this.completed = mark.completed || answers.length === tasks.length;
        this.Use(mark.seed, place, answers.map((answer) => [...answer]));
        return true;
    }

    protected Seed(): number
    {
        return this.seed;
    }

    protected Answers(): readonly number[][]
    {
        return this.answers;
    }

    private IsRight(place: number): boolean
    {
        return JudgeAnswer(this.tasks[place]!, this.answers[place]!).right;
    }

    private Fingerprint(seed: number, tasks: readonly Task[]): number
    {
        return HashTexts([...this.NumbersOf(seed).map(String), ...tasks.flatMap(TextsOf)]);
    }

    private Use(seed: number, place: number, answers: number[][]): void
    {
        this.seed = seed;
        this.place = place;
        this.answers = answers;
        this.tasks = this.MakeTasks(seed, answers);
        this.UseDraft();
    }

    // The committed answer, or the start of an open question.
    private UseDraft(): void
    {
        const task = this.Task();
        const start = task === undefined || task.way === "pick" ? [] : task.start;
        this.draft = [...(this.answers[this.place] ?? start)];
    }
}
