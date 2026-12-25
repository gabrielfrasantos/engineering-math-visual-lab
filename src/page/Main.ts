import { MakeLessons, MakeProblems } from "../catalogue/Catalogue";
import { Session } from "../progress/Session";
import { browserShelf } from "./BrowserShelf";
import { Find } from "./Elements";
import { LessonPage } from "./LessonPage";
import type { Stage } from "./Stage";

function Seed(): number
{
    return crypto.getRandomValues(new Uint32Array(1))[0]!;
}

function Now(): number
{
    return Math.floor(Date.now() / 1000);
}

const lessons = MakeLessons(Seed());
const problems = MakeProblems();
const page = new LessonPage(lessons, problems, new Session(lessons, MakeLessons(Seed()), browserShelf, { Seed, Now }, problems), Seed);

function StartStage(StageType: typeof Stage): void
{
    try
    {
        page.UseStage(new StageType(Find("#scene canvas"), Find("#labels"), () => page.HideHint()));
    }
    catch (error)
    {
        console.error(error);
        page.TellMissingStage("This browser cannot draw the 3D scene. The lesson and its numbers still work.");
    }
}

document.documentElement.dataset["started"] = "yes";

addEventListener("storage", () => page.Follow());
document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && page.Follow());

// Three.js is large. The learner reads the claim while it loads.
import("./Stage").then(({ Stage }) => StartStage(Stage), (error: unknown) =>
{
    console.error(error);
    page.TellMissingStage("The 3D scene did not load. Load the page again. The lesson and its numbers still work.");
});
