import type { Lesson } from "../lesson/Lesson";
import { PlaceOf } from "../lesson/Runner";
import type { Session } from "../progress/Session";
import { AskToKeep } from "./BrowserShelf";
import { ControlPanel } from "./ControlPanel";
import { Find, Make, MakeButton } from "./Elements";
import { LessonPanel } from "./LessonPanel";
import { ProgressDialog } from "./ProgressDialog";
import type { Stage } from "./Stage";

const moveMilliseconds = 1200;
const moveHint = "The scene moves to the new numbers. The path is not part of the claim.";

function StateOf(lesson: Lesson): string
{
    if (lesson.Completed())
        return "complete";
    const place = PlaceOf(lesson.Runner().Current());
    return place === 0 ? "" : `step ${place + 1} of 7`;
}

// Shows one lesson and leads the learner through its steps.
export class LessonPage
{
    private readonly main = Find("#lab");
    private readonly banner = Find("#banner");
    private readonly hint = Find("#hint");
    private readonly notice = Find("#notice");
    private readonly lessonDialog = Find<HTMLDialogElement>("#lessons");
    private readonly panel = new LessonPanel(() => this.Advance(), () => this.OpenProof());
    private readonly controls = new ControlPanel((index, value) => this.Change(this.lesson.SetValue(index, value)), (holds) => this.Change(this.lesson.SetHypothesis(holds)));
    private readonly reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    private stage: Stage | undefined;
    private turnHint = this.hint.textContent;
    private move = 0;
    private lesson: Lesson;

    constructor(private readonly lessons: readonly Lesson[], private readonly session: Session, private readonly seed: () => number)
    {
        const progress = new ProgressDialog(session, (lesson) => this.Open(lesson));
        Find("#openLessons").addEventListener("click", () => this.OpenLessonList());
        Find("#openProgress").addEventListener("click", () => progress.Open());
        Find("#closeLessons").addEventListener("click", () => this.lessonDialog.close());
        Find("#resetView").addEventListener("click", () => this.stage?.ResetView());
        Find("button", this.notice).addEventListener("click", () =>
        {
            session.DismissNotice();
            this.ShowNotice();
        });
        Find("#controls").hidden = Find("#actions").hidden = false;

        this.lesson = session.Start();
        this.controls.UseLesson(this.lesson);
        this.ShowStep();
        this.ShowNotice();
    }

    // The text works before the 3D scene is there, and without it.
    UseStage(stage: Stage): void
    {
        this.stage = stage;
        stage.UseView(this.lesson.StartView());
        this.Draw(this.lesson.Values());
    }

    // The learner found out how to turn the scene.
    HideHint(): void
    {
        this.turnHint = "";
        if (this.hint.textContent !== moveHint)
            this.hint.textContent = "";
    }

    TellMissingStage(reason: string): void
    {
        this.hint.textContent = reason;
        Find("#scene canvas").tabIndex = -1;
        Find("#resetView").hidden = true;
    }

    // Another page of the same browser can have saved new progress.
    Follow(): void
    {
        if (!this.session.Follow())
            return;
        this.ShowStep();
        this.ShowNotice();
    }

    private Open(lesson: Lesson): void
    {
        this.lesson = lesson;
        this.controls.UseLesson(lesson);
        this.stage?.UseView(lesson.StartView());
        this.ShowStep();
        this.EndStep();
    }

    private EndStep(): void
    {
        this.panel.FocusStep();
        this.session.NoteOpen(this.lesson);
        this.ShowNotice();
    }

    private OpenProof(): void
    {
        if (!this.lesson.OpenProof())
            return;
        this.ShowStep();
        this.EndStep();
    }

    private Advance(): void
    {
        const { lesson } = this;
        const hypothesisHeld = lesson.HypothesisHolds();
        const from = [...(lesson.ShowsResult() ? lesson.Values() : lesson.RestValues())];
        if (lesson.Runner().OpenQuestion() !== undefined)
        {
            const answer = this.panel.ChosenAnswer();
            if (answer === undefined || !lesson.Commit(answer))
                return;
            this.session.NoteAnswer(lesson);
            AskToKeep();
        }
        else if (!lesson.Next())
            lesson.Repeat(this.seed());

        this.ShowStep();
        // A move away from a broken hypothesis would show the claim fail while the hypothesis is on.
        if (hypothesisHeld === lesson.HypothesisHolds())
            this.MoveFrom(from);
        this.EndStep();
    }

    private Change(changed: boolean): void
    {
        if (!changed)
            return;
        this.StopMove();
        this.panel.ShowParagraphs(this.lesson);
        this.controls.Show(this.lesson);
        this.Draw(this.lesson.Values());
    }

    private ShowStep(): void
    {
        this.StopMove();
        this.main.dataset["step"] = this.lesson.Runner().Current();
        this.panel.ShowStep(this.lesson);
        this.controls.Show(this.lesson);
        this.Draw(this.lesson.Values());
    }

    private ShowNotice(): void
    {
        const text = this.session.Notice();
        Find("p", this.notice).textContent = text;
        this.notice.hidden = text === "";
    }

    private Draw(shown: readonly number[]): void
    {
        const banner = this.lesson.Banner();
        this.banner.textContent = banner;
        this.banner.hidden = banner === "";
        this.controls.ShowNumbers(this.lesson, shown);
        this.stage?.Show(this.lesson.BuildScene(shown));
    }

    private MoveFrom(from: readonly number[]): void
    {
        const { lesson } = this;
        if (this.stage === undefined || this.reducedMotion.matches || !lesson.ShowsResult() || from.every((value, i) => value === lesson.Values()[i]))
            return;

        this.hint.textContent = moveHint;
        const start = performance.now();
        const Frame = (now: number) =>
        {
            const progress = Math.min(1, Math.max(0, (now - start) / moveMilliseconds));
            this.Draw(lesson.Between(from, progress));
            if (progress < 1)
                this.move = requestAnimationFrame(Frame);
            else
                this.StopMove();
        };
        this.Draw(from);
        this.move = requestAnimationFrame(Frame);
    }

    private StopMove(): void
    {
        cancelAnimationFrame(this.move);
        if (this.hint.textContent === moveHint)
            this.hint.textContent = this.turnHint;
    }

    private OpenLessonList(): void
    {
        const tracks = Map.groupBy(this.lessons, (lesson) => lesson.text.track);
        const lists = [...tracks].map(([track, lessons]) => Make("section", {}, Make("h3", { textContent: track }), ...lessons.map((lesson) => this.MakeLessonButton(lesson))));
        Find("#lessonList").replaceChildren(...lists);
        this.lessonDialog.showModal();
    }

    private MakeLessonButton(lesson: Lesson): HTMLButtonElement
    {
        const button = MakeButton("", () =>
        {
            this.lessonDialog.close();
            this.Open(lesson);
        });
        button.append(Make("span", { textContent: `${lesson.text.place} · ${lesson.text.title}` }), Make("small", { textContent: StateOf(lesson) }));
        button.ariaCurrent = String(lesson === this.lesson);
        return button;
    }
}
