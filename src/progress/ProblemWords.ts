import type { Paragraph } from "../lesson/LessonText";
import { ReturnText } from "./ReviewText";
import type { Problem } from "../problem/Problem";
import { PromptOf } from "../problem/Task";

// The title of a lesson and the days until its claim comes back.
export type Returning = (lesson: string) => { title: string; days: number | undefined } | undefined;

function ResultParagraphs(problem: Problem, returning: Returning): Paragraph[]
{
    const { closing, repeat } = problem.text;
    const back = problem.Missed().map(returning).filter((each) => each !== undefined && each.days !== undefined);
    const lessons = back.map((each) => `${each!.title}: ${ReturnText(each!.days)}`).join("\n");
    return [
        { style: "verdict", text: `${problem.RightCount()} of ${problem.Count()} steps are right.` },
        ...(back.length === 0 ? [] : [{ style: "heading", text: "These claims come back" }, { style: "body", text: lessons }] satisfies Paragraph[]),
        { style: "heading", text: "Keep" },
        { style: "body", text: closing },
        { style: "note", text: repeat }
    ];
}

export function Paragraphs(problem: Problem, returning: Returning): Paragraph[]
{
    const task = problem.Task();
    if (task === undefined)
        return ResultParagraphs(problem, returning);

    const judgement = problem.LastJudgement();
    if (judgement !== undefined)
        return [{ style: "verdict", text: judgement.verdict }, ...judgement.notes.map((text): Paragraph => ({ style: "body", text }))];
    return [{ style: "body", text: PromptOf(task) }, { style: "note", text: "Your answer is final. After a wrong answer, the next step starts from the right result." }];
}

function PrimaryOf(problem: Problem): string
{
    if (problem.Screen() === "question")
        return "Commit";
    if (problem.Screen() === "result")
        return "Repeat with new numbers";
    return problem.Place() + 1 === problem.Count() ? "Show the result" : "Next step";
}

export function Words(problem: Problem, returning: Returning): { title: string; primary: string; secondary: string; paragraphs: Paragraph[] }
{
    const task = problem.Task();
    const title = task === undefined ? "Result" : `Step ${problem.Place() + 1} of ${problem.Count()}: ${task.title}`;
    return { title, primary: PrimaryOf(problem), secondary: "", paragraphs: Paragraphs(problem, returning) };
}

// For the list of the lessons. The missing lessons are the titles of the track that are not complete.
export function StateText(problem: Problem, missing: readonly string[]): string
{
    if (missing.length > 0)
        return `opens after ${missing.join(", ")}`;
    if (problem.Completed())
        return "complete";
    return problem.Mark().answers.length === 0 ? "" : `step ${problem.Place() + 1} of ${problem.Count()}`;
}
