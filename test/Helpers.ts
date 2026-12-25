import type { Lesson } from "../src/lesson/Lesson";
import type { Step } from "../src/lesson/Runner";
import type { Problem } from "../src/problem/Problem";

export function AdvanceTo(lesson: Lesson, step: Step): void
{
    while (lesson.Runner().Current() !== step)
        if (!lesson.Next() && !lesson.Commit(0))
            throw new Error(`The lesson never reaches ${step}`);
}

// Visits every step, the proof included, until the lesson is complete.
export function Walk(lesson: Lesson, answer: number, visit: () => void): void
{
    do
        visit();
    while (lesson.OpenProof() || lesson.Next() || lesson.Commit(answer));
}

export function Panel(lesson: Lesson): string
{
    return lesson.Paragraphs().map((paragraph) => paragraph.text).join("\n");
}

export function Numbers(lesson: Lesson): string
{
    return lesson.ReadOuts(lesson.Values()).map((readOut) => readOut.text).join("\n");
}

export function Labels(lesson: Lesson): string[]
{
    return lesson.BuildScene(lesson.Values()).labels.map((label) => label.text);
}

// Everything beside the text of the step.
export function Shown(lesson: Lesson): string
{
    return JSON.stringify(lesson.BuildScene(lesson.Values())) + Numbers(lesson) + lesson.Banner();
}

export function Put(lesson: Lesson, ...values: number[]): boolean
{
    return values.every((value, i) => lesson.SetValue(i, value));
}

export function Seeds(count: number): number[]
{
    return Array.from({ length: count }, (_, i) => i);
}

// The right answer to the open step. A step that sets numbers must read u, v and w: it takes w = u + v.
export function RightTo(problem: Problem): number[]
{
    const task = problem.Task();
    if (task === undefined)
        return [];
    if (task.way === "pick")
        return [task.question.right];
    if (task.way === "order")
        return task.lines.map((_, line) => line);
    return [1, 1, ThirdNumber(problem, "u") + ThirdNumber(problem, "v")];
}

export function ThirdNumber(problem: Problem, name: string): number
{
    const text = problem.ReadOuts().map((readOut) => readOut.text).find((each) => each.startsWith(`${name} (`))!;
    return Number(text.slice(0, -1).split(", ")[2]!.replace("−", "-"));
}

// A wrong answer to the open step.
export function WrongTo(problem: Problem): number[]
{
    const task = problem.Task();
    if (task === undefined)
        return [];
    return task.way === "pick" ? [(task.question.right + 1) % task.question.answers.length] : [...task.start];
}
