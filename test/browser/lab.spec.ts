import { expect, type Locator, type Page, test } from "@playwright/test";
import { MakeLessons } from "../../src/catalogue/Catalogue";
import { recordKey, Session } from "../../src/progress/Session";
import { AdvanceTo } from "../Helpers";

const titles = ["If … then", "Every and some", "Axioms and definitions", "Theorem to corollary", "Three ways to prove", "A matrix moves space", "Order matters", "Determinant", "Rank and null space", "Solving equations", "Projection", "Eigenvectors", "Turn, stretch, turn", "Conditioning"];
const errors: string[] = [];

test.beforeEach(async ({ page }) =>
{
    errors.length = 0;
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/");
    await expect(page.locator("#step")).toContainText("Step 1 of 7");
});

test.afterEach(() => expect(errors).toEqual([]));

// The row of a final problem names lessons too, so the title of the row must match.
function RowOf(page: Page, title: string): Locator
{
    return page.locator("#lessonList button").filter({ has: page.locator("span", { hasText: `· ${title}` }) });
}

async function OpenLesson(page: Page, title: string): Promise<void>
{
    await page.click("#openLessons");
    await RowOf(page, title).click();
    await expect(page.locator("#place")).toContainText(title);
}

async function Advance(page: Page): Promise<void>
{
    if (await page.locator("#answers").isVisible())
    {
        await expect(page.locator("#primary")).toBeDisabled();
        await page.locator("#answer0").check();
    }
    await page.click("#primary");
}

async function GoTo(page: Page, step: string): Promise<void>
{
    while (!(await page.locator("#step").textContent())!.includes(step))
        await Advance(page);
}

async function ExpectNoSidewaysScroll(page: Page): Promise<void>
{
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
}

for (const title of titles)
    test(`the learner completes ${title}`, async ({ page }) =>
    {
        await OpenLesson(page, title);
        for (const step of ["Claim", "Predict", "Test", "Break", "Keep", "Check", "Complete"])
        {
            await expect(page.locator("#step")).toContainText(step);
            await expect(page.locator("#step")).toBeInViewport();
            await expect(page.locator("#primary")).toBeInViewport();
            await ExpectNoSidewaysScroll(page);
            if (step === "Complete")
                break;
            await Advance(page);
        }
        await page.click("#openLessons");
        await expect(RowOf(page, title)).toContainText("complete");
        await page.click("#closeLessons");
        await expect(page.locator("#lessons")).toBeHidden();
    });

test("a product, an image and a part stay on one line", async ({ page }) =>
{
    await OpenLesson(page, "Theorem to corollary");
    expect(await page.locator("#paragraphs").evaluate((element) => element.textContent)).toContain("(u\u00a0·\u00a0v)²");
    await OpenLesson(page, "Eigenvectors");
    expect(await page.locator("#paragraphs").evaluate((element) => element.textContent)).toContain("A\u00a0u = λ₁ u");
    await OpenLesson(page, "Conditioning");
    await GoTo(page, "Test");
    expect(await page.locator("#paragraphs").evaluate((element) => element.textContent)).toContain("from 7.1\u00a0% to 14.1\u00a0%");
});

test("the learner breaks the claim and reads the proof", async ({ page }) =>
{
    await OpenLesson(page, "Determinant");
    await GoTo(page, "Break");
    await expect(page.locator("#banner")).toBeHidden();
    await page.locator("#hypothesis input").uncheck();
    await expect(page.locator("#banner")).toContainText("“linear” is off");
    await expect(page.locator("#numbers")).toContainText("Cube B: × 1.5");
    await page.click("#secondary");
    await expect(page.locator("#step")).toContainText("Prove");
    await expect(page.locator("#paragraphs")).toContainText("Sketch of the proof");
});

test("the controls of the matrix change the picked entry only", async ({ page }) =>
{
    await OpenLesson(page, "Determinant");
    await expect(page.locator("#entry4")).toBeDisabled();
    await GoTo(page, "Test");
    const before = await page.locator(".cell").allTextContents();
    await page.click("#entry4");
    await page.getByRole("button", { name: /^More:/ }).click();
    const after = await page.locator(".cell").allTextContents();

    expect(after[4]).toBe("1.1");
    expect(after.filter((text, i) => text !== before[i])).toEqual(["1.1"]);
    await page.locator("#entry4").press("ArrowDown");
    await expect(page.locator("#entry7")).toBeFocused();
    await expect(page.locator("#entry7")).toHaveAttribute("aria-checked", "true");
});

test("a double tap does not skip the verdict", async ({ page }) =>
{
    await GoTo(page, "Predict");
    await page.locator("#answer1").check();
    await page.locator("#primary").dblclick();
    await expect(page.locator("#step")).toContainText("Test");
    await expect(page.locator("#primary")).toBeEnabled();
    await expect(page.locator("#step")).toContainText("Test");
});

test("the keyboard works the scene, the limits and the dialogs", async ({ page }) =>
{
    const label = page.locator("#labels span", { hasText: /^y$/ });
    const before = (await label.boundingBox())!;
    for (const key of ["ArrowRight", "ArrowUp", "+", "Shift+ArrowLeft"])
    {
        const last = await label.evaluate((element) => element.style.translate);
        await page.locator("#scene canvas").press(key);
        await expect.poll(() => label.evaluate((element) => element.style.translate), key).not.toBe(last);
    }
    await page.click("#resetView");
    await expect.poll(async () => Math.abs((await label.boundingBox())!.x - before.x)).toBeLessThan(1);

    await GoTo(page, "Test");
    await page.locator("#value3").fill("0.9");
    const more = page.getByRole("button", { name: "More: Ball: radius" });
    await more.press("Enter");
    await expect(more).toHaveAttribute("aria-disabled", "true");
    await expect(more).toBeFocused();
    await more.press("Enter");
    await expect(page.locator("#value3")).toHaveValue("1");

    await page.click("#openProgress");
    await page.getByRole("button", { name: "Export" }).press("Enter");
    await expect(page.locator("#progressTitle")).toBeFocused();
});

test("the slider moves the point", async ({ page }) =>
{
    await GoTo(page, "Test");
    await page.locator("#value0").fill("1.2");
    await expect(page.locator("#numbers")).toContainText("In the box: no");
});

test("a new visit goes on where the learner stopped", async ({ page }) =>
{
    await OpenLesson(page, "Every and some");
    await GoTo(page, "Break");
    await page.reload();
    await expect(page.locator("#place")).toContainText("Every and some");
    await expect(page.locator("#step")).toContainText("Step 4 of 7: Break");
});

test("a second tab follows the first", async ({ page, context }) =>
{
    const second = await context.newPage();
    await second.goto("/");
    await expect(second.locator("#step")).toContainText("Claim");
    await GoTo(page, "Test");
    await expect(second.locator("#step")).toContainText("Test");
});

test("export, erase and import bring the progress back", async ({ page }) =>
{
    await GoTo(page, "Break");
    await page.click("#openProgress");
    await page.getByRole("button", { name: "Export" }).click();
    const record = await page.locator("#record").inputValue();
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Save as a file" }).click();
    expect((await download).suggestedFilename()).toBe("engineering-math-visual-lab-progress.txt");
    await page.getByRole("button", { name: "Close" }).click();

    await page.click("#openProgress");
    await page.getByRole("button", { name: "Erase" }).click();
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.locator("#step")).toContainText("Break");
    await page.click("#openProgress");
    await page.getByRole("button", { name: "Erase" }).click();
    await page.getByRole("button", { name: "Erase my progress" }).click();
    await expect(page.locator("#step")).toContainText("Claim");

    await page.click("#openProgress");
    await page.getByRole("button", { name: "Import" }).click();
    await page.locator("#record").fill("hello");
    await page.getByRole("button", { name: "Import" }).click();
    await expect(page.locator("#progress")).toContainText("Nothing changed.");
    await page.locator("#recordFile").setInputFiles({ name: "progress.txt", mimeType: "text/plain", buffer: Buffer.from(record) });
    await expect(page.locator("#record")).toHaveValue(record);
    await page.getByRole("button", { name: "Import" }).click();
    await page.getByRole("button", { name: "Replace my progress" }).click();
    await expect(page.locator("#step")).toContainText("Break");
    expect(await page.evaluate((key) => localStorage.getItem(key), recordKey)).toBe(record);
});

async function LoadRecord(page: Page, answers: string[]): Promise<void>
{
    const lines = ["engineering-math-visual-lab-progress 2", "open quantifier", ...answers.map((answer) => "attempt " + answer)];
    await LoadText(page, [...lines, `end ${lines.length}`, ""].join("\n"));
}

async function LoadText(page: Page, record: string): Promise<void>
{
    await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [recordKey, record]);
    await page.reload();
}

// The record of a learner who has just completed every lesson.
function CompleteRecord(): string
{
    let record = "";
    const Put = (_: string, text: string) => (record = text) !== "";
    const lessons = MakeLessons(0);
    const session = new Session(lessons, [], { Get: () => undefined, Put }, { Seed: () => 1, Now: () => Math.floor(Date.now() / 1000) });
    session.Start();
    for (const lesson of lessons)
        for (const step of ["test", "complete"] as const)
        {
            session.NoteOpen(lesson);
            AdvanceTo(lesson, step);
            session.NoteAnswer(lesson);
        }
    return record;
}

test("the learner reviews the claims that are due and returns to the lesson", async ({ page }) =>
{
    await expect(page.locator("#due")).toBeHidden();
    await LoadRecord(page, ["implication check 3 0 wrong 1766500000", "axioms check 4 0 right 1766500000", "determinant predict 0 0 wrong 1766500000"]);
    await expect(page.locator("#due")).toContainText("2 claims are due. Do them first.");
    await expect(page.locator("#step")).toContainText("Step 1 of 7");
    await page.locator("#due button").click();

    for (const [place, title, next] of [["Review 1 of 2", "If … then", "Next review"], ["Review 2 of 2", "Axioms and definitions", "Back to the lesson"]] as const)
    {
        await expect(page.locator("#step")).toHaveText(place);
        await expect(page.locator("#place")).toContainText(title);
        await expect(page.locator("#due")).toBeHidden();
        await expect(page.locator("#step")).toBeInViewport();
        await ExpectNoSidewaysScroll(page);
        await Advance(page);
        await expect(page.locator("#step")).toHaveText(place);
        await expect(page.locator("#paragraphs .verdict")).toContainText(/^(Right|Wrong)\./);
        await expect(page.locator("#paragraphs")).toContainText("This claim comes back in");
        await expect(page.locator("#primary")).toHaveText(next);
        await page.click("#primary");
    }
    await expect(page.locator("#place")).toContainText("Every and some");
    await expect(page.locator("#step")).toContainText("Step 1 of 7");
    await expect(page.locator("#due")).toBeHidden();
    expect((await page.evaluate((key) => localStorage.getItem(key), recordKey))!.match(/review/g)).toHaveLength(2);
});

test("the lesson list keeps its titles whole beside the date of the review", async ({ page }) =>
{
    await page.setViewportSize({ width: 320, height: 568 });
    await LoadText(page, CompleteRecord());
    await page.click("#openLessons");
    await expect(page.locator("#lessonList small").filter({ hasText: "complete" })).toHaveText(titles.map(() => /^complete, back in [17] days?$/));
    for (const title of await page.locator("#lessonList button span").all())
        expect((await title.boundingBox())!.height).toBeLessThan(60);
});

const problemTitle = "Repair a false claim";

// Every lesson is complete and the final problem is open.
async function OpenFinalProblem(page: Page, title = problemTitle, track = "Foundations"): Promise<void>
{
    await LoadText(page, CompleteRecord());
    await page.click("#openLessons");
    await RowOf(page, title).click();
    await expect(page.locator("#place")).toHaveText(`Final problem · ${track}`);
}

async function PickAndGoOn(page: Page, answer: string): Promise<void>
{
    await expect(page.locator("#primary")).toBeDisabled();
    await page.locator("#answers label", { hasText: answer }).click();
    await page.click("#primary");
    await expect(page.locator("#paragraphs .verdict")).toBeVisible();
    await ExpectNoSidewaysScroll(page);
    await page.click("#primary");
}

test("the final problem stays closed until its track is complete", async ({ page }) =>
{
    await page.click("#openLessons");
    const row = RowOf(page, problemTitle);
    await expect(row).toBeDisabled();
    await expect(row).toContainText("opens after If … then, Every and some");
    await row.focus();
    await expect(row).toBeFocused();
    await row.press("Enter");
    await expect(page.locator("#lessons")).toBeVisible();
    expect(await page.locator("#lessons").evaluate((dialog) => dialog.scrollWidth - dialog.clientWidth)).toBeLessThanOrEqual(0);
});

test("the learner does the final problem of Foundations", async ({ page }) =>
{
    await OpenFinalProblem(page);
    await expect(page.locator("#step")).toHaveText("Step 1 of 6: Say the claim");
    await expect(page.locator("#hypothesis")).toBeHidden();
    await PickAndGoOn(page, "then every point has a recipe");

    await expect(page.locator("#step")).toHaveText("Step 2 of 6: Break the claim");
    await expect(page.locator("#answers")).toBeHidden();
    await expect(page.locator("#primary")).toBeDisabled();
    await expect(page.locator("#numbers")).not.toContainText("recipe");
    await page.getByRole("button", { name: "More: w: x" }).click({ clickCount: 2 });
    await page.getByRole("button", { name: "More: w: y" }).click({ clickCount: 2 });
    await expect(page.locator("#numbers")).toContainText("w (1, 1, 1)");
    await page.click("#primary");
    await expect(page.locator("#paragraphs .verdict")).toContainText("Right. w = 1\u00a0·\u00a0u + 1\u00a0·\u00a0v");
    await expect(page.locator("#value0")).toBeHidden();
    await page.click("#primary");

    await PickAndGoOn(page, "Sums and multiples stay among them");
    // The next visit goes on here.
    await page.reload();
    await expect(page.locator("#step")).toHaveText("Step 4 of 6: Repair the claim");
    await PickAndGoOn(page, "No arrow is zero");

    await expect(page.locator("#step")).toHaveText("Step 5 of 6: Order the proof");
    await ExpectNoSidewaysScroll(page);
    await expect(page.locator("#primary")).toBeDisabled();
    for (const [place, start] of ["u is not zero", "v is not on", "w is not in", "Take any point", "q is on"].entries())
    {
        const up = page.getByRole("button", { name: `Up: ${start}` });
        while (!(await page.locator(".order li").nth(place).textContent())!.startsWith(start))
        {
            await up.press("Enter");
            await expect(up).toBeFocused();
        }
    }
    await expect(page.getByRole("button", { name: "Up: u is not zero" })).toHaveAttribute("aria-disabled", "true");
    await page.click("#primary");
    await expect(page.locator("#paragraphs .verdict")).toContainText("Right.");
    await page.click("#primary");
    await PickAndGoOn(page, "Every point has exactly one recipe");

    await expect(page.locator("#step")).toHaveText("Result");
    await expect(page.locator("#paragraphs")).toContainText("5 of 6 steps are right.");
    await expect(page.locator("#paragraphs")).toContainText("Three ways to prove: back in 1 day");
    await page.click("#openLessons");
    await expect(RowOf(page, problemTitle)).toContainText("complete");
    await page.click("#closeLessons");
    await page.getByRole("button", { name: "Repeat with new numbers" }).click();
    await expect(page.locator("#step")).toHaveText("Step 1 of 6: Say the claim");
});

async function SetAndGoOn(page: Page, values: number[], verdict: string): Promise<void>
{
    await expect(page.locator("#primary")).toBeDisabled();
    for (const [i, value] of values.entries())
        await page.locator(`#value${i}`).fill(String(value));
    await page.click("#primary");
    await expect(page.locator("#paragraphs .verdict")).toContainText(verdict);
    await ExpectNoSidewaysScroll(page);
    await page.click("#primary");
}

test("the learner does the final problem of Matrices", async ({ page }) =>
{
    await OpenFinalProblem(page, "Recover the true arrow", "Matrices");
    await expect(page.locator("#step")).toHaveText("Step 1 of 9: Read an arrow");
    await expect(page.locator("#labels")).toContainText("your reading");
    await SetAndGoOn(page, [3.5, 2.5, -1], "Right.");
    await PickAndGoOn(page, "A = S R");
    await PickAndGoOn(page, "Twice the volume, and space is mirrored");
    await PickAndGoOn(page, "(1, 0, 1), (0, 1, 1) and (1, 1, 0)");
    // The next visit goes on here.
    await page.reload();
    await expect(page.locator("#step")).toHaveText("Step 5 of 9: Recover the true arrow");
    await SetAndGoOn(page, [-2, 1, -1], "You undid the sensor, but not the turn of the mount.");
    await expect(page.locator("#value2")).toBeHidden();
    await SetAndGoOn(page, [0, -1.25], "Right.");
    await PickAndGoOn(page, "(1, 1, 0)");
    await PickAndGoOn(page, "2, 1 and 1.25");
    await PickAndGoOn(page, "Set 2");
    await expect(page.locator("#paragraphs")).toContainText("8 of 9 steps are right.");
    await expect(page.locator("#paragraphs")).toContainText("Solving equations: back in 1 day");
    await expect(page.locator("#labels")).toContainText("after the correction");
});

test("each question of the final problem of Matrices starts with its own view", async ({ page }) =>
{
    await OpenFinalProblem(page, "Recover the true arrow", "Matrices");
    const place = () => page.locator("#labels span", { hasText: /^z$/ }).evaluate((label) => (label as HTMLElement).style.translate);
    const turn = async () =>
    {
        const before = await place();
        await page.locator("#scene canvas").press("ArrowUp");
        await expect.poll(place).not.toBe(before);
        return place();
    };
    const expectStartView = async () =>
    {
        const now = await place();
        await page.click("#resetView");
        await page.waitForTimeout(100);
        expect(await place()).toBe(now);
    };
    await page.locator("#value0").fill("1");
    const turned = await turn();
    // The verdict keeps the view of the learner.
    await page.click("#primary");
    await expect(page.locator("#paragraphs .verdict")).toBeVisible();
    expect(await place()).toBe(turned);
    await page.click("#primary");
    await expect(page.locator("#step")).toContainText("Step 2 of 9");
    await expectStartView();
    for (const [step, answer] of [[3, "A = S R"], [4, "Twice the volume, and space is mirrored"]] as const)
    {
        await turn();
        await PickAndGoOn(page, answer);
        await expect(page.locator("#step")).toContainText(`Step ${step} of 9`);
        await expectStartView();
    }
});

test("a review during the final problem leads back to it", async ({ page }) =>
{
    await page.clock.install({ time: Date.now() });
    await OpenFinalProblem(page);
    await page.clock.fastForward(10 * 86400_000);
    await PickAndGoOn(page, "then some point has a recipe");
    await page.locator("#due button").click();
    await Advance(page);
    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.locator("#step")).toHaveText("Step 2 of 6: Break the claim");
});

async function Erase(page: Page): Promise<void>
{
    await page.click("#openProgress");
    await page.getByRole("button", { name: "Erase" }).click();
    await page.getByRole("button", { name: "Erase my progress" }).click();
}

for (const during of ["the final problem", "a review from it"])
    test(`an erase in another tab closes the final problem, during ${during}`, async ({ page, context }) =>
    {
        await OpenFinalProblem(page);
        const record = (await page.evaluate((key) => localStorage.getItem(key), recordKey))!;
        // Every claim is due: the answers are old.
        await LoadText(page, record.replace(/ \d{10}$/gm, " 1700000000"));
        await page.locator("#due button").click();
        await Advance(page);
        if (during === "the final problem")
            await page.getByRole("button", { name: "Stop" }).click();
        else
            await page.click("#primary");
        const second = await context.newPage();
        await second.goto("/");
        await Erase(second);
        await expect(page.locator("#place")).toContainText("Foundations 1 · If … then");
        await expect(page.locator("#step")).toContainText("Step 1 of 7");
        // The lesson is the one that the page saves, not the copy of the review.
        await GoTo(page, "Test");
        await page.reload();
        await expect(page.locator("#step")).toContainText("Step 3 of 7: Test");
    });

test("the learner stops after a review and does the rest later", async ({ page }) =>
{
    await LoadRecord(page, ["implication check 3 0 wrong 1766500000", "axioms check 4 0 wrong 1766500001"]);
    await page.locator("#due button").click();
    await Advance(page);
    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.locator("#place")).toContainText("Every and some");
    await expect(page.locator("#due")).toContainText("1 claim is due. Do it first.");
    await page.reload();
    await expect(page.locator("#due")).toContainText("1 claim is due. Do it first.");
});

test("the way back leads to the lesson, also when another claim becomes due", async ({ page }) =>
{
    await page.clock.install({ time: 1766500000_000 });
    await LoadRecord(page, ["implication check 3 0 wrong 1766400000", "axioms check 4 0 wrong 1766450000"]);
    await page.locator("#due button").click();
    await Advance(page);
    await expect(page.locator("#primary")).toHaveText("Back to the lesson");
    await page.clock.fastForward("24:00:00");
    await page.click("#primary");
    await expect(page.locator("#place")).toContainText("Every and some");
    await expect(page.locator("#step")).toContainText("Step 1 of 7");
    await expect(page.locator("#due")).toContainText("due.");
});

test("a review that another tab answers closes", async ({ page, context }) =>
{
    await LoadRecord(page, ["implication check 3 0 wrong 1766500000"]);
    const second = await context.newPage();
    await second.goto("/");
    for (const each of [page, second])
        await each.locator("#due button").click();
    await expect(page.locator("#step")).toHaveText("Review 1 of 1");
    await Advance(second);
    await expect(page.locator("#step")).toContainText("Step 1 of 7");
    await expect(page.locator("#due")).toBeHidden();
    await expect(second.locator("#step")).toHaveText("Review 1 of 1");
});

test("the lesson works in a browser without storage", async ({ page }) =>
{
    await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get: () => { throw new Error("blocked"); } }));
    await page.reload();
    await expect(page.locator("#notice")).toContainText("does not keep your progress");
    await GoTo(page, "Complete");
});

test("the lesson works in a browser without 3D", async ({ page }) =>
{
    await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
    await page.reload();
    await expect(page.locator("#hint")).toContainText("cannot draw the 3D scene");
    await GoTo(page, "Complete");
});

test("the scene has its labels and turns", async ({ page }) =>
{
    const label = page.locator("#labels span", { hasText: /^y$/ });
    await expect(label).toBeVisible();
    const before = await label.boundingBox();
    const box = (await page.locator("#scene canvas").boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => Math.abs((await label.boundingBox())!.x - before!.x)).toBeGreaterThan(10);
    await page.click("#resetView");
    await expect.poll(async () => Math.abs((await label.boundingBox())!.x - before!.x)).toBeLessThan(1);
});

test("the scene moves to the new numbers and ends there", async ({ page }) =>
{
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await expect(page.locator("#labels span").first()).toBeVisible();
    await OpenLesson(page, "Determinant");
    await GoTo(page, "Test");
    await expect(page.locator("#hint")).toContainText("The path is not part of the claim.");
    const corners = await page.evaluate(() => new Promise<number>((resolve) => requestAnimationFrame(() =>
        resolve([...document.querySelectorAll<HTMLElement>("#labels span")].filter((label) => label.style.translate === "").length))));
    expect(corners).toBe(0);
    await expect(page.locator("#hint")).toContainText("Drag to turn.");
    await expect(page.locator("#numbers")).toContainText("Determinant: 1");
});

// Two places beside the origin, in units on the screen: the first is only on the round ball, the second only on the stretched one.
async function DrawnPlaces(page: Page): Promise<boolean[]>
{
    const middle = async (name: string) =>
    {
        const box = (await page.locator("#labels span", { hasText: new RegExp(`^${name}$`) }).boundingBox())!;
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    };
    const [x, z, y] = [await middle("x"), await middle("z"), await middle("y")];
    const unit = (y.x - x.x) / 4.6;
    const pixel = async (right: number, down: number) =>
        (await page.screenshot({ clip: { x: Math.round(z.x + right * unit), y: Math.round(z.y + (2.7 + down) * unit), width: 1, height: 1 } })).toString("base64");
    const empty = await pixel(1.5, -1.5);
    return [await pixel(0.45, -0.7) !== empty, await pixel(0.95, 0.85) !== empty];
}

test("a matrix stretches the ball", async ({ page }) =>
{
    await page.emulateMedia({ reducedMotion: "reduce" });
    await OpenLesson(page, "Eigenvectors");
    await expect(page.locator("#labels")).toContainText("ball");
    await expect.poll(() => DrawnPlaces(page)).toEqual([true, false]);
    await GoTo(page, "Test");
    await expect(page.locator("#labels")).toContainText("A p");
    await expect.poll(() => DrawnPlaces(page)).toEqual([false, true]);
});

test("the lab fits the narrowest phone", async ({ page }) =>
{
    await page.setViewportSize({ width: 320, height: 568 });
    for (const title of titles)
    {
        await OpenLesson(page, title);
        await GoTo(page, "Test");
        await ExpectNoSidewaysScroll(page);
    }
});
