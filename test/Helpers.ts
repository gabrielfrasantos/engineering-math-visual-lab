import type { Lesson } from "../src/lesson/Lesson";
import type { Step } from "../src/lesson/Runner";
import type { Problem } from "../src/problem/Problem";
import type { SetTask } from "../src/problem/Task";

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

// The right answer to the open step. The step of Foundations that sets w takes w = u + v, so that no step falls back to another w.
export function RightTo(problem: Problem): number[]
{
    const task = problem.Task();
    if (task === undefined)
        return [];
    if (task.way === "pick")
        return [task.question.right];
    if (task.way === "order")
        return task.lines.map((_, line) => line);
    return problem.text.id === "repair" ? [1, 1, ThirdNumber(problem, "u") + ThirdNumber(problem, "v")] : RightSetting(task);
}

// The search is slow, and equal prompts have equal answers.
const found = new Map<string, number[]>();

function RightSetting(task: SetTask): number[]
{
    const right = found.get(task.prompt) ?? AllSettings(task).find((values) => task.judge(values).right)!;
    found.set(task.prompt, right);
    return right;
}

// Every setting of the controls.
export function AllSettings({ group, start }: SetTask): number[][]
{
    const { minimum, maximum, step } = group;
    const values = Seeds((maximum - minimum) / step + 1).map((i) => minimum + i * step);
    return start.reduce<number[][]>((all) => all.flatMap((before) => values.map((value) => [...before, value])), [[]]);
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
