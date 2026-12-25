import type { Lesson } from "../lesson/Lesson";
import { PlaceOf } from "../lesson/Runner";
import type { Problem } from "../problem/Problem";
import { StateText } from "../progress/ProblemWords";
import { ReturnText } from "../progress/ReviewText";
import type { Session } from "../progress/Session";
import { Find, Make, MakeButton } from "./Elements";

function StateOf(lesson: Lesson, daysUntilReview: number | undefined): string
{
    if (lesson.Completed())
        return ["complete", ReturnText(daysUntilReview)].filter((text) => text !== "").join(", ");
    const place = PlaceOf(lesson.Runner().Current());
    return place === 0 ? "" : `step ${place + 1} of 7`;
}

// Every lesson and final problem with its state.
export class LessonList
{
    private readonly dialog = Find<HTMLDialogElement>("#lessons");

    constructor(private readonly lessons: readonly Lesson[], private readonly problems: readonly Problem[], private readonly session: Session,
        private readonly open: (chosen: Lesson | Problem) => void)
    {
        Find("#closeLessons").addEventListener("click", () => this.dialog.close());
    }

    Open(current: Lesson | Problem): void
    {
        const tracks = Map.groupBy(this.lessons, (lesson) => lesson.text.track);
        const lists = [...tracks].map(([track, lessons]) => Make("section", {}, Make("h3", { textContent: track }),
            ...lessons.map((lesson) => this.MakeRow(lesson, `${lesson.text.place} · ${lesson.text.title}`, StateOf(lesson, this.session.DaysUntilReview(lesson)), current)),
            ...this.problems.filter((problem) => problem.text.track === track).map((problem) => this.MakeProblemRow(problem, current))));
        Find("#lessonList").replaceChildren(...lists);
        this.dialog.showModal();
    }

    private MakeProblemRow(problem: Problem, current: Lesson | Problem): HTMLButtonElement
    {
        const missing = this.session.Missing(problem).map((lesson) => lesson.text.title);
        const row = this.MakeRow(problem, `Final problem · ${problem.text.title}`, StateText(problem, missing), current);
        // A disabled button cannot get the focus, and then the keyboard never reaches the names of the missing lessons.
        row.ariaDisabled = String(missing.length > 0);
        return row;
    }

    private MakeRow(target: Lesson | Problem, title: string, state: string, current: Lesson | Problem): HTMLButtonElement
    {
        const button = MakeButton("", () =>
        {
            if (button.ariaDisabled === "true")
                return;
            this.dialog.close();
            this.open(target);
        });
        button.append(Make("span", { textContent: title }), Make("small", { textContent: state }));
        button.ariaCurrent = String(target === current);
        return button;
    }
}
