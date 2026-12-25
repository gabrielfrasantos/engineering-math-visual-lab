import type { Lesson } from "../lesson/Lesson";
import type { Problem } from "../problem/Problem";
import { Words } from "../progress/ProblemWords";
import type { Session } from "../progress/Session";
import type { ControlPanel } from "./ControlPanel";
import type { LessonPanel, PanelView } from "./LessonPanel";
import { OrderList } from "./OrderList";

// Shows a final problem in the panels of a lesson.
export class ProblemView
{
    constructor(private readonly panel: LessonPanel, private readonly controls: ControlPanel, private readonly lessons: readonly Lesson[], private readonly session: Session)
    {}

    Show(problem: Problem): void
    {
        const answers = problem.Screen() === "question" ? this.MakeAnswers(problem) : undefined;
        const words = Words(problem, (id) => this.Returning(id));
        this.panel.Show({ ...words, place: `Final problem · ${problem.text.track}`, extras: [], ...(answers && { answers }) });
        if (problem.HasDraft())
            this.panel.AllowCommit();

        const task = problem.Task();
        // Each step has its own controls, or none.
        this.controls.Use(task?.way === "set" ? [task.group] : []);
        this.ShowControls(problem);
    }

    SetValue(problem: Problem, index: number, value: number): boolean
    {
        if (!problem.SetValue(index, value))
            return false;

        this.panel.AllowCommit();
        this.ShowControls(problem);
        return true;
    }

    // Returns false when the learner has no answer to commit.
    Commit(problem: Problem): boolean
    {
        const chosen = this.panel.ChosenAnswer();
        return problem.Commit(problem.Task()?.way === "pick" ? [chosen ?? -1] : problem.Draft());
    }

    private Returning(id: string): { title: string; days: number | undefined } | undefined
    {
        const lesson = this.lessons.find((each) => each.text.id === id);
        return lesson && { title: lesson.text.title, days: this.session.DaysUntilReview(lesson) };
    }

    private MakeAnswers(problem: Problem): PanelView["answers"]
    {
        const task = problem.Task();
        if (task?.way === "pick")
            return task.question.answers.map((answer) => answer.text);
        // The controls give the answer.
        return task?.way === "order" ? this.MakeOrder(problem, task.lines.map((line) => line.text)) : [];
    }

    private MakeOrder(problem: Problem, lines: readonly string[]): HTMLElement
    {
        return new OrderList(lines, problem.Draft(), (from, direction) =>
        {
            if (!problem.MoveLine(from, direction))
                return undefined;
            this.panel.AllowCommit();
            return problem.Draft();
        }).element;
    }

    private ShowControls(problem: Problem): void
    {
        const task = problem.Task();
        const groups = task?.way === "set" ? [task.group] : [];
        const unlocked = groups.length > 0 && problem.Screen() === "question";
        this.controls.Show({ groups, values: problem.Draft(), unlocked, lock: unlocked ? "Set the numbers. Then commit." : "", hypothesisHolds: true });
    }
}
