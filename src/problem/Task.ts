import type { ControlGroup } from "../lesson/Lesson";
import { type Question, Verdict } from "../lesson/Question";

export interface Judgement
{
    right: boolean;
    verdict: string;
    // What the learner reads after the verdict.
    notes: string[];
}

interface TaskBase
{
    // The lesson whose claim comes back after a wrong answer.
    lesson: string;
    title: string;
}

export interface PickTask extends TaskBase
{
    way: "pick";
    question: Question;
}

// The learner sets numbers with the controls.
export interface SetTask extends TaskBase
{
    way: "set";
    prompt: string;
    group: ControlGroup;
    // Never a right answer.
    start: number[];
    judge: (values: readonly number[]) => Judgement;
}

export interface ProofStep
{
    text: string;
    // What the line takes from the line before it. Empty for the first line.
    needs: string;
}

// The learner puts the lines of a proof in order.
export interface OrderTask extends TaskBase
{
    way: "order";
    prompt: string;
    // In the right order. Each line needs the one before it, so no other order is a proof.
    lines: ProofStep[];
    // Never the right order.
    start: number[];
    gap: string;
}

export type Task = PickTask | SetTask | OrderTask;

export function PromptOf(task: Task): string
{
    return task.way === "pick" ? task.question.prompt : task.prompt;
}

function IsOnControls(value: number, { minimum, maximum, step }: ControlGroup): boolean
{
    return value >= minimum && value <= maximum && Number.isInteger((value - minimum) / step);
}

// True for an answer that the learner can give. It can be wrong.
export function Fits(task: Task, answer: readonly number[]): boolean
{
    switch (task.way)
    {
        case "pick":
            return answer.length === 1 && task.question.answers[answer[0]!] !== undefined;
        case "set":
            return answer.length === task.start.length && answer.every((value) => IsOnControls(value, task.group));
        case "order":
            return answer.length === task.lines.length && task.lines.every((_, line) => answer.includes(line));
    }
}

function FirstSentence(text: string): string
{
    return text.slice(0, text.indexOf("."));
}

function JudgeOrder({ lines, gap }: OrderTask, order: readonly number[]): Judgement
{
    const notes = ["The proof:", ...lines.map((line, i) => `${i + 1}. ${line.text}`), gap];
    const place = order.findIndex((line, i) => line !== i);
    if (place < 0)
        return { right: true, verdict: "Right. Each line uses only what the lines above it give.", notes };

    const line = lines[order[place]!]!;
    return { right: false, verdict: `Wrong. Line ${place + 1}, “${FirstSentence(line.text)}”, needs ${line.needs}. No line above it gives that.`, notes };
}

export function JudgeAnswer(task: Task, answer: readonly number[]): Judgement
{
    switch (task.way)
    {
        case "pick":
            return { right: answer[0] === task.question.right, verdict: Verdict(task.question, answer[0]!), notes: [] };
        case "set":
            return task.judge(answer);
        case "order":
            return JudgeOrder(task, answer);
    }
}

// All that the learner reads or changes in the question of a task.
export function TextsOf(task: Task): string[]
{
    switch (task.way)
    {
        case "pick":
            return [task.question.prompt, ...task.question.answers.map((answer) => answer.text), String(task.question.right)];
        case "set":
            return [task.prompt, ...[task.group.minimum, task.group.maximum, task.group.step, ...task.start].map(String)];
        case "order":
            return [task.prompt, ...task.lines.map((line) => line.text), ...task.start.map(String)];
    }
}
