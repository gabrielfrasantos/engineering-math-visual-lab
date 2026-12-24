import type { Lesson } from "../lesson/Lesson";
import { PlaceOf } from "../lesson/Runner";
import { DueText, ReturnText, ReviewParagraphs } from "../progress/ReviewText";
import type { Session } from "../progress/Session";
import { AskToKeep } from "./BrowserShelf";
import { ControlPanel } from "./ControlPanel";
import { Find, Make, MakeButton } from "./Elements";
import { LessonPanel, type StepWords } from "./LessonPanel";
import { ProgressDialog } from "./ProgressDialog";
import type { Stage } from "./Stage";

const moveMilliseconds = 1200;
const moveHint = "The scene moves to the new numbers. The path is not part of the claim.";

function StateOf(lesson: Lesson, daysUntilReview: number | undefined): string
{
    if (lesson.Completed())
        return ["complete", ReturnText(daysUntilReview)].filter((text) => text !== "").join(", ");
    const place = PlaceOf(lesson.Runner().Current());
    return place === 0 ? "" : `step ${place + 1} of 7`;
}

// A run of reviews. The learner returns to the lesson after it.
interface Round
{
    lesson: Lesson;
    answered: number;
    // Decided at the last answer, so that the buttons do what they say.
    more: boolean;
}

// Shows one lesson or one review and leads the learner through its steps.
export class LessonPage
{
    private readonly main = Find("#lab");
    private readonly banner = Find("#banner");
    private readonly hint = Find("#hint");
    private readonly notice = Find("#notice");
    private readonly due = Find("#due");
    private readonly lessonDialog = Find<HTMLDialogElement>("#lessons");
    private readonly panel = new LessonPanel(() => this.Advance(), () => this.round === undefined ? this.OpenProof() : this.Open(this.round.lesson));
    private readonly controls = new ControlPanel((index, value) => this.Change(this.lesson.SetValue(index, value)), (holds) => this.Change(this.lesson.SetHypothesis(holds)));
    private readonly reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    private stage: Stage | undefined;
    private turnHint = this.hint.textContent;
    private move = 0;
    private lesson: Lesson;
    private round: Round | undefined;

    constructor(private readonly lessons: readonly Lesson[], private readonly session: Session, private readonly seed: () => number)
    {
        const progress = new ProgressDialog(session, (lesson) => this.Open(lesson));
        Find("#openLessons").addEventListener("click", () => this.OpenLessonList());
        Find("#openProgress").addEventListener("click", () => progress.Open());
        Find("#closeLessons").addEventListener("click", () => this.lessonDialog.close());
        Find("#resetView").addEventListener("click", () => this.stage?.ResetView());
        Find("button", this.due).addEventListener("click", () => this.OpenReview());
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
        const changed = this.session.Follow();
        this.ShowDue();
        if (!changed)
            return;
        this.ShowNotice();
        if (this.round === undefined)
            this.ShowStep();
        else if (this.lesson.Runner().OpenQuestion() !== undefined && !this.session.IsDue(this.lesson))
            this.Open(this.round.lesson);
    }

    private Open(lesson: Lesson): void
    {
        this.round = undefined;
        this.Show(lesson);
    }

    // Goes back to the lesson when no claim is due.
    private OpenReview(): void
    {
        const review = this.session.NextReview();
        if (review === undefined)
            return this.Open(this.round?.lesson ?? this.lesson);
        this.round ??= { lesson: this.lesson, answered: 0, more: false };
        this.Show(review);
    }

    private Show(lesson: Lesson): void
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
        if (this.round === undefined)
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
            this.NoteAnswer();
        }
        else if (this.round !== undefined)
            return this.round.more ? this.OpenReview() : this.Open(this.round.lesson);
        else if (!lesson.Next())
            lesson.Repeat(this.seed());

        this.ShowStep();
        // A move away from a broken hypothesis would show the claim fail while the hypothesis is on.
        if (hypothesisHeld === lesson.HypothesisHolds())
            this.MoveFrom(from);
        this.EndStep();
    }

    private NoteAnswer(): void
    {
        if (this.round === undefined)
            this.session.NoteAnswer(this.lesson);
        else
        {
            ++this.round.answered;
            this.session.NoteReview(this.lesson);
            this.round.more = this.session.DueCount() > 0;
        }
        AskToKeep();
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
        this.panel.ShowStep(this.lesson, this.round && this.ReviewWords(this.round));
        this.ShowDue();
        this.controls.Show(this.lesson);
        this.Draw(this.lesson.Values());
    }

    private ReviewWords({ answered, more }: Round): StepWords
    {
        const open = this.lesson.Runner().OpenQuestion() !== undefined;
        return {
            title: `Review ${answered + Number(open)} of ${answered + this.session.DueCount()}`,
            primary: open ? "Commit" : more ? "Next review" : "Back to the lesson",
            secondary: !open && more ? "Stop" : "",
            paragraphs: ReviewParagraphs(this.lesson, this.session.DaysUntilReview(this.lesson))
        };
    }

    private ShowDue(): void
    {
        const count = this.session.DueCount();
        Find("p", this.due).textContent = DueText(count);
        this.due.hidden = count === 0 || this.round !== undefined;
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
        button.append(Make("span", { textContent: `${lesson.text.place} · ${lesson.text.title}` }), Make("small", { textContent: StateOf(lesson, this.session.DaysUntilReview(lesson)) }));
        button.ariaCurrent = String(lesson === this.lesson);
        return button;
    }
}
