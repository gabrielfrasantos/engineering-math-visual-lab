import type { Lesson, ReadOut } from "../lesson/Lesson";
import type { Scene } from "../lesson/Scene";
import { Problem } from "../problem/Problem";
import { DueText, ReviewParagraphs } from "../progress/ReviewText";
import type { Session } from "../progress/Session";
import { AskToKeep } from "./BrowserShelf";
import { ControlPanel, ControlsOf } from "./ControlPanel";
import { Find } from "./Elements";
import { LessonList } from "./LessonList";
import { LessonPanel, type StepWords, ViewOf, WordsOf } from "./LessonPanel";
import { ProblemView } from "./ProblemView";
import { ProgressDialog } from "./ProgressDialog";
import type { Stage } from "./Stage";

const moveMilliseconds = 1200;
const moveHint = "The scene moves to the new numbers. The path is not part of the claim.";

// A run of reviews. The learner returns to the lesson or the final problem after it.
interface Round
{
    from: Lesson | Problem;
    // The lesson behind the reviews. A review is a copy that the page does not save.
    lesson: Lesson;
    answered: number;
    // Decided at the last answer, so that the buttons do what they say.
    more: boolean;
}

function IsProblem(opened: Lesson | Problem): opened is Problem
{
    return opened instanceof Problem;
}

// Shows one lesson, one review or one final problem and leads the learner through its steps.
export class LessonPage
{
    private readonly main = Find("#lab");
    private readonly banner = Find("#banner");
    private readonly hint = Find("#hint");
    private readonly notice = Find("#notice");
    private readonly due = Find("#due");
    private readonly panel = new LessonPanel(() => this.Advance(), () => this.round === undefined ? this.OpenProof() : this.Open(this.round.from));
    private readonly controls = new ControlPanel((index, value) => this.SetValue(index, value), (holds) => this.Change(this.lesson.SetHypothesis(holds)));
    private readonly problemView: ProblemView;
    private readonly reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    private stage: Stage | undefined;
    private turnHint = this.hint.textContent;
    private move = 0;
    private lesson: Lesson;
    // Shown in place of the lesson.
    private problem: Problem | undefined;
    private round: Round | undefined;

    constructor(lessons: readonly Lesson[], problems: readonly Problem[], private readonly session: Session, private readonly seed: () => number)
    {
        this.problemView = new ProblemView(this.panel, this.controls, lessons, session);
        const progress = new ProgressDialog(session, (lesson) => this.Open(session.OpenProblem() ?? lesson));
        const list = new LessonList(lessons, problems, session, (chosen) => this.Open(chosen));
        Find("#openLessons").addEventListener("click", () => list.Open(this.problem ?? this.lesson));
        Find("#openProgress").addEventListener("click", () => progress.Open());
        Find("#resetView").addEventListener("click", () => this.stage?.ResetView());
        Find("button", this.due).addEventListener("click", () => this.OpenReview());
        Find("button", this.notice).addEventListener("click", () =>
        {
            session.DismissNotice();
            this.ShowNotice();
        });
        Find("#controls").hidden = Find("#actions").hidden = false;

        this.lesson = session.Start();
        this.Use(session.OpenProblem() ?? this.lesson);
        this.ShowStep();
        this.ShowNotice();
    }

    // The text works before the 3D scene is there, and without it.
    UseStage(stage: Stage): void
    {
        this.stage = stage;
        stage.UseView((this.problem ?? this.lesson).StartView());
        this.DrawStep();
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
        const view = JSON.stringify(this.problem?.StartView());
        const changed = this.session.Follow();
        this.ShowDue();
        if (!changed)
            return;
        this.ShowNotice();
        if (this.problem !== undefined && this.session.Missing(this.problem).length > 0)
            this.Open(this.lesson);
        // The other page went on in the final problem, and the start view depends on the step and its numbers.
        else if (this.problem !== undefined && view !== JSON.stringify(this.problem.StartView()))
            this.Show(this.problem);
        else if (this.round === undefined)
            this.ShowStep();
        else if (this.lesson.Runner().OpenQuestion() !== undefined && !this.session.IsDue(this.lesson))
            this.Open(this.round.from);
    }

    private Open(opened: Lesson | Problem): void
    {
        this.lesson = this.round?.lesson ?? this.lesson;
        this.round = undefined;
        // Another page can have erased the lessons that opened the final problem.
        this.Show(IsProblem(opened) && this.session.Missing(opened).length > 0 ? this.lesson : opened);
    }

    // Goes back to the lesson when no claim is due.
    private OpenReview(): void
    {
        const review = this.session.NextReview();
        if (review === undefined)
            return this.Open(this.round?.from ?? this.problem ?? this.lesson);
        this.round ??= { from: this.problem ?? this.lesson, lesson: this.lesson, answered: 0, more: false };
        this.Show(review);
    }

    private Use(opened: Lesson | Problem): void
    {
        this.problem = IsProblem(opened) ? opened : undefined;
        if (IsProblem(opened))
            return;
        this.lesson = opened;
        this.controls.Use(opened.Controls(), opened.text.breaking.hypothesis);
    }

    private Show(opened: Lesson | Problem): void
    {
        this.Use(opened);
        this.stage?.UseView(opened.StartView());
        this.ShowStep();
        this.EndStep();
    }

    private EndStep(): void
    {
        this.panel.FocusStep();
        if (this.round === undefined)
            this.session.NoteOpen(this.problem ?? this.lesson);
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
        if (this.problem !== undefined)
            this.AdvanceProblem(this.problem);
        else
            this.AdvanceLesson(this.lesson);
    }

    // Returns true when the camera must go to the start view of the next question.
    private GoOn(problem: Problem): boolean
    {
        const before = JSON.stringify(problem.StartView());
        if (problem.Next())
            return JSON.stringify(problem.StartView()) !== before;
        problem.Repeat(this.seed());
        return true;
    }

    private AdvanceProblem(problem: Problem): void
    {
        if (problem.Screen() === "question")
        {
            if (!this.problemView.Commit(problem))
                return;
            this.session.NoteStep(problem);
            AskToKeep();
        }
        else if (this.GoOn(problem))
            return this.Show(problem);
        this.ShowStep();
        this.EndStep();
    }

    private AdvanceLesson(lesson: Lesson): void
    {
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
            return this.round.more ? this.OpenReview() : this.Open(this.round.from);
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
        this.panel.ShowParagraphs(ViewOf(this.lesson, WordsOf(this.lesson)));
        this.controls.Show(ControlsOf(this.lesson));
        this.Draw(this.lesson.Values());
    }

    private SetValue(index: number, value: number): void
    {
        if (this.problem === undefined)
            return this.Change(this.lesson.SetValue(index, value));
        if (this.problemView.SetValue(this.problem, index, value))
            this.DrawStep();
    }

    private ShowStep(): void
    {
        this.StopMove();
        this.ShowDue();
        if (this.problem !== undefined)
        {
            this.main.dataset["step"] = "problem";
            this.problemView.Show(this.problem);
        }
        else
        {
            this.main.dataset["step"] = this.lesson.Runner().Current();
            this.panel.Show(ViewOf(this.lesson, this.round === undefined ? WordsOf(this.lesson) : this.ReviewWords(this.round)));
            this.controls.Show(ControlsOf(this.lesson));
        }
        this.DrawStep();
    }

    private ReviewWords({ from, answered, more }: Round): StepWords
    {
        const open = this.lesson.Runner().OpenQuestion() !== undefined;
        return {
            title: `Review ${answered + Number(open)} of ${answered + this.session.DueCount()}`,
            primary: open ? "Commit" : more ? "Next review" : IsProblem(from) ? "Back to the final problem" : "Back to the lesson",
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

    private DrawStep(): void
    {
        if (this.problem === undefined)
            this.Draw(this.lesson.Values());
        else
            this.DrawParts("", this.problem.ReadOuts(), this.problem.BuildScene());
    }

    private Draw(shown: readonly number[]): void
    {
        this.DrawParts(this.lesson.Banner(), this.lesson.ReadOuts(shown), this.lesson.BuildScene(shown));
    }

    private DrawParts(banner: string, readOuts: ReadOut[], scene: Scene): void
    {
        this.banner.textContent = banner;
        this.banner.hidden = banner === "";
        this.controls.ShowNumbers(readOuts);
        this.stage?.Show(scene);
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
}
