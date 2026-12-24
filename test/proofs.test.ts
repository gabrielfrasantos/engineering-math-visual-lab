import { beforeEach, describe, expect, it } from "vitest";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { ProofsLesson } from "../src/proofs/ProofsLesson";
import { PoseCheck, PosePrediction } from "../src/proofs/Questions";
import { type Arrows, OnlyZeroReachesOrigin, Reach, type Recipe, ToRoutes } from "../src/proofs/Recipes";
import { BuildScene } from "../src/proofs/Scene";
import { InWords } from "../src/shapes/Place";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

const start = [1, 0, 1, 1, 1, 1, 0] as const;
interface Stops
{
    step: number;
    stops: number[];
}

const halves = [-1, -0.5, 0, 0.5, 1];
const Subtract = (from: Vector3, by: Vector3): Vector3 => ({ x: from.x - by.x, y: from.y - by.y, z: from.z - by.z });
const Size = ({ x, y, z }: Vector3) => Math.hypot(x, y, z);

// The reference: three arrows span a volume exactly when only (0, 0, 0) reaches the origin.
function Volume({ u, v, w }: Arrows): number
{
    return u.x * (v.y * w.z - v.z * w.y) - u.y * (v.x * w.z - v.z * w.x) + u.z * (v.x * w.y - v.y * w.x);
}

function RecipesIn(text: string): Recipe[]
{
    return [...text.matchAll(/\((−?[\d.]+), (−?[\d.]+), (−?[\d.]+)\)/g)].map((match) =>
    {
        const [x, y, z] = match.slice(1).map((number) => Number(number.replace("−", "-"))) as [number, number, number];
        return { x, y, z };
    });
}

function ForEachBuild(visit: (alongU: number, alongV: number, swap: number, lift: number) => void): void
{
    for (const alongU of halves)
        for (const alongV of halves)
            for (const swap of [0, 0.5, 1, 2])
                for (const lift of [0, 0.1, 0.6, 1])
                    visit(alongU, alongV, swap, lift);
}

describe("the recipes", () =>
{
    it("reach the sum of their legs", () =>
    {
        const { arrows } = ToRoutes([...start.slice(0, 6), 0.2]);
        const point = Reach(arrows, { x: 2, y: -1, z: 0.5 });
        expect(point.x).toBeCloseTo(2 * arrows.u.x - arrows.v.x + 0.5 * arrows.w.x, 12);
        expect(point.y).toBeCloseTo(2 * arrows.u.y - arrows.v.y + 0.5 * arrows.w.y, 12);
        expect(point.z).toBeCloseTo(2 * arrows.u.z - arrows.v.z + 0.5 * arrows.w.z, 12);
    });

    it("reach the same point while w is on the plane, and points apart by the lift otherwise", () =>
        ForEachBuild((alongU, alongV, swap, lift) =>
        {
            const { arrows, first, second, loop } = ToRoutes([1, -0.5, 2, swap, alongU, alongV, lift]);
            expect(Size(Subtract(Reach(arrows, second), Reach(arrows, first)))).toBeCloseTo(swap * lift, 12);
            expect(Size(Subtract(Subtract(second, first), loop))).toBeCloseTo(0, 12);
            expect(Size(loop) > 0).toBe(swap > 0);
        }));

    it("leave (0, 0, 0) alone at the origin exactly when the arrows span a volume", () =>
        ForEachBuild((alongU, alongV, swap, lift) =>
        {
            const routes = ToRoutes([1, 0, 1, swap, alongU, alongV, lift]);
            const volume = Math.abs(Volume(routes.arrows));
            expect(volume < 1e-9 || volume > 0.01).toBe(true);
            expect(OnlyZeroReachesOrigin(routes)).toBe(volume > 0.01);
        }));
});

describe("the questions of Three ways to prove", () =>
{
    it("start with the numbers of the design", () =>
    {
        const { values, question } = PosePrediction(0);
        expect(values).toEqual(start);
        expect(question.prompt).toContain("The recipes (1, 0, 1) and (2, 1, 0) reach the same point. This point is not the origin. The recipe (0, 0, 0) reaches the origin. Which other recipe must reach it too?");
        expect(question.answers.map((answer) => answer.text)).toEqual(["(3, 1, 1).", "(1, 1, −1).", "No other recipe.", "Nobody can tell without the numbers of u, v and w."]);
        expect(Verdict(question, 0)).toBe("Wrong. You added the recipes. The sum goes twice as far as the point. Go to the point with (2, 1, 0) and back with (1, 0, 1). You are at the origin again. Together, this is (2, 1, 0) − (1, 0, 1) = (1, 1, −1).");
    });

    // The reference puts each recipe of the question on the arrows of the scene.
    it("predict the only listed recipe that reaches the origin", () =>
    {
        for (const seed of Seeds(500))
        {
            const { values, question } = PosePrediction(seed);
            const { arrows } = ToRoutes(values);
            const [one, two] = RecipesIn(question.prompt) as [Recipe, Recipe];
            expect(Size(Subtract(Reach(arrows, one), Reach(arrows, two)))).toBeCloseTo(0, 9);
            expect(Size(Reach(arrows, one))).toBeGreaterThan(0.2999);
            expect(Size(Reach(arrows, one))).toBeLessThan(2.1001);
            const [sum, difference] = question.answers.slice(0, 2).map((answer) => RecipesIn(answer.text)[0]!) as [Recipe, Recipe];
            expect(Size(Reach(arrows, sum))).toBeCloseTo(2 * Size(Reach(arrows, one)), 9);
            expect([Size(Reach(arrows, difference)) < 1e-9, Size(difference) > 0, question.right]).toEqual([true, true, 1]);
            expect(question.fact.endsWith(`${InWords(two)} − ${InWords(one)} = ${InWords(Subtract(two, one))}.`)).toBe(true);
        }
    });

    const Checks = (part: string) => Seeds(900).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));
    const RightText = ({ question }: PosedQuestion) => question.answers[question.right]!.text;

    // The reference: the pairs "different recipes for one point" and "another recipe for the origin" that a proof leaves possible.
    it("name the claim that the statements of a proof prove", () =>
    {
        const claims: Record<string, (a: boolean, b: boolean) => boolean> = { claim: (a, b) => !a || b, converse: (a, b) => !b || a };
        const holds: Record<string, (a: boolean, b: boolean) => boolean> = { 1: (a) => a, 2: (a) => !a, 3: (_, b) => b, 4: (_, b) => !b };
        const table = [[true, true], [true, false], [false, true], [false, false]] as const;
        const seen = new Set<string>();
        for (const posed of Checks("What does it prove?"))
        {
            const course = posed.question.prompt.match(/A proof supposes statements? (\d)(?: and (\d))? and reaches (?:statement (\d)|something impossible)/)!;
            const [supposed, reached] = [[course[1], course[2]].filter((each) => each !== undefined), course[3]];
            const left = table.map(([a, b]) => !(supposed.every((each) => holds[each!]!(a, b)) && (reached === undefined || !holds[reached]!(a, b))));
            const proved = Object.keys(claims).filter((name) => table.every(([a, b], i) => left[i] === claims[name]!(a, b)));
            expect(proved).toHaveLength(1);
            const right = RightText(posed);
            expect(right.startsWith("The claim")).toBe(proved[0] === "claim");
            if (proved[0] === "claim")
                expect(right).toBe(supposed.length === 2 ? "The claim, by contradiction." : supposed[0] === "1" ? "The claim, directly." : "The claim, by contrapositive.");
            seen.add(`${right} ${supposed.length}`);
            expect(posed.question.fact.includes("The converse is true for recipes")).toBe(proved[0] === "converse");
        }
        expect(seen.size).toBe(5);
    });

    it("name the wrong ways by what they suppose", () =>
    {
        for (const { question } of Checks("What does it prove?"))
            for (const { misconception } of question.answers.filter((answer) => answer.misconception !== ""))
            {
                const course = question.prompt.match(/supposes (statements? [\d and]+?) and reaches/)![1]!;
                const named = misconception.match(/supposes (statements? \d(?: and \d)?)/)![1]!;
                expect(named).not.toBe(course);
            }
    });

    // The reference doubles the recipe and puts both on the arrows of the scene.
    it.each([["Does this prove that", "Yes. #1, doubled, and #2 are two ways to one point.", "No. #1, doubled, is #2."], ["For these arrows, only (0, 0, 0)", "No.", "Yes."]])(
        "decide by the doubled recipe: %s", (part, whenDifferent, whenEqual) =>
        {
            const found = [0, 0];
            for (const posed of Checks(part))
            {
                const [once, other] = RecipesIn(posed.question.prompt.replace("only (0, 0, 0)", "")) as [Recipe, Recipe];
                const { arrows, first, second } = ToRoutes(posed.values);
                expect([Size(Subtract(Subtract(first, once), once)), Size(Subtract(second, other))]).toEqual([0, 0]);
                const equal = 2 * once.x === other.x && 2 * once.y === other.y && 2 * once.z === other.z;
                expect(RightText(posed)).toBe((equal ? whenEqual : whenDifferent).replace("#1", InWords(once)).replace("#2", InWords(other)));
                expect(posed.question.fact).toContain(`The scene shows ${InWords(first)} as its first recipe`);
                const samePoint = Size(Subtract(Reach(arrows, first), Reach(arrows, second))) < 1e-9;
                expect(samePoint).toBe(equal || part.startsWith("Does"));
                expect(Math.abs(Volume(arrows)) > 0.01).toBe(equal || !part.startsWith("Does"));
                expect(Size(Reach(arrows, once))).toBeGreaterThan(0.1);
                expect(posed.question.fact.startsWith(`Twice ${InWords(once)} is ${InWords(first)}. `)).toBe(true);
                if (!equal)
                    expect(posed.question.fact).toContain(InWords(Subtract(other, first)));
                found[Number(equal)]! += 1;
            }
            expect(Math.min(...found)).toBeGreaterThan(80);
        });

    // A recipe that is not doubled must not look different: the same kind of numbers, in the same range.
    it("give no sign of the answer in the size, the kind or the signs of the second recipe", () =>
    {
        const seen = [new Set<number>(), new Set<number>()];
        const signs = { same: 0, equal: 0, all: 0 };
        for (const { question } of [...Checks("Does this prove that"), ...Checks("For these arrows, only (0, 0, 0)")])
        {
            const [once, other] = RecipesIn(question.prompt.replace("only (0, 0, 0)", "")) as [Recipe, Recipe];
            const equal = Size(Subtract(Subtract(other, once), once)) === 0;
            signs.all += 1;
            signs.equal += Number(equal);
            signs.same += Number([[once.x, other.x], [once.y, other.y], [once.z, other.z]].every(([one, two]) => Math.sign(one!) === Math.sign(two!)));
            [other.x, other.y, other.z].forEach((number) => seen[Number(equal)]!.add(number));
        }
        // Most recipes that are not doubled keep the signs, so the learner must double.
        expect((signs.same - signs.equal) / (signs.all - signs.equal)).toBeGreaterThan(0.6);
        expect(seen.map((numbers) => [...numbers].sort((a, b) => a - b))).toEqual([[-2, -1, 0, 1, 2], [-2, -1, 0, 1, 2]]);
    });

    // No draw of seed 11557 is clear, so it gives the fixed set.
    it("keep both points off the origin and inside the start view", () =>
    {
        for (const { values, question } of [...Seeds(900), 11557].map(PoseCheck))
        {
            const { arrows, first, second } = ToRoutes(values);
            const ways = [first, second].map((recipe) => Size(Reach(arrows, recipe)));
            expect(Math.min(...ways)).toBeGreaterThan(0.2999);
            expect(Math.max(...ways)).toBeLessThan(2.1001);
            if (!question.prompt.includes("What does it prove?"))
                expect(Math.abs(second.z) === 1 || Math.abs(second.z) === 2).toBe(true);
        }
    });

    it("say when the numbers break the hypothesis", () =>
    {
        for (const { values, breaks } of Seeds(300).map(PoseCheck))
        {
            const { arrows, first, second } = ToRoutes(values);
            const different = Size(Subtract(first, second)) > 0;
            expect(breaks).toBe(!(different && Size(Subtract(Reach(arrows, first), Reach(arrows, second))) < 1e-9));
        }
    });
});

describe("the lesson Three ways to prove", () =>
{
    let lesson: ProofsLesson;
    beforeEach(() =>
    {
        lesson = new ProofsLesson(5);
    });

    it("hides the routes while a question is open, and w while a check is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Recipes: hidden");
            expect(Labels(lesson)).toEqual(step === "check" ? ["x", "y", "z", "u", "v"] : ["x", "y", "z", "u", "v", "w"]);
            expect(lesson.Controls().some((group) => group.visible)).toBe(false);
        }
    });

    it("measures both routes and the loop", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Numbers(lesson)).toBe(["First (1, 0, 1)", "It reaches (1.2, 0.6, −0.9).", "Second (2, 1, 0)", "It reaches (1.2, 0.6, −0.9).", "Second − first (1, 1, −1)", "It reaches the origin."].join("\n"));
        expect(Labels(lesson)).toEqual(expect.arrayContaining(["first", "second", "loop", "same point", "plane"]));
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        expect(Numbers(lesson)).toContain("It reaches (0, 0, −0.9), not the origin.");
    });

    it("ends the task when the first recipe is the loop, walked the other way", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).toContain("The second recipe is (2, 1, 0). The loop does not depend on the first recipe.");
        Put(lesson, -1, -1, 1);
        expect(Numbers(lesson)).toContain("Second (0, 0, 0)");
        expect(Panel(lesson)).toContain("The first recipe (−1, −1, 1) is not all zero, and it reaches the origin.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “two different recipes reach the same point” on.");
    });

    // A repeat draws other arrows. The sliders must still reach the end of the task.
    it("lets every repeat end its task", () =>
    {
        for (const seed of Seeds(200))
        {
            lesson.Repeat(seed);
            AdvanceTo(lesson, "test");
            const { loop } = ToRoutes(lesson.Values());
            expect(Put(lesson, -loop.x, -loop.y, -loop.z)).toBe(true);
            expect(Panel(lesson)).toContain("It is the loop, walked the other way.");
        }
    });

    it("gives the first recipe every step that a loop needs", () =>
    {
        AdvanceTo(lesson, "test");
        const [first, swap, build] = lesson.Controls().map(({ minimum, maximum, step }) => ({ step, stops: Array.from({ length: Math.round((maximum - minimum) / step) + 1 }, (_, i) => minimum + i * step) })) as [Stops, Stops, Stops];
        for (const times of swap.stops)
            for (const along of build.stops)
                expect([times, times * along].every((number) => Number.isInteger(number / first.step) && first.stops.includes(-number))).toBe(true);
    });

    it("lets the numbers end the task for every loop, and never makes the claim true while its hypothesis is off", () =>
    {
        AdvanceTo(lesson, "break");
        for (const holds of [true, false])
        {
            lesson.SetHypothesis(holds);
            for (const alongU of halves)
                for (const alongV of halves)
                    for (const swap of [0, 0.5, 1, 1.5, 2])
                        for (const lift of [0, 0.1, 1.2])
                        {
                            [swap, alongU, alongV, lift].forEach((value, i) => lesson.SetValue(3 + i, value));
                            const { arrows, first, second, loop } = ToRoutes(lesson.Values());
                            Put(lesson, -loop.x, -loop.y, -loop.z);
                            expect(Size(ToRoutes(lesson.Values()).second)).toBe(0);
                            const same = Size(Subtract(Reach(arrows, first), Reach(arrows, second))) < 1e-9;
                            expect(same && Size(loop) > 0).toBe(holds);
                            expect(Math.abs(Volume(arrows)) > 0.01).toBe(!holds);
                        }
        }
    });

    it("breaks the claim with arrows that only (0, 0, 0) brings to the origin", () =>
    {
        AdvanceTo(lesson, "break");
        expect(Panel(lesson)).toContain("the loop closes at the origin");
        expect(lesson.SetValue(3, 0) || lesson.SetValue(6, 0.1)).toBe(false);
        lesson.SetHypothesis(false);
        expect(lesson.Banner()).toBe("“two different recipes reach the same point” is off. The claim of the lesson promises nothing here.");
        expect(Panel(lesson)).toContain("The loop (1, 1, −1) ends at (0, 0, −0.9). It stays open: the two recipes reach different points.");
        expect(Labels(lesson)).toEqual(expect.arrayContaining(["Counterexample", "end 1", "end 2"]));
        expect(lesson.SetValue(3, 0)).toBe(true);
        expect(Panel(lesson)).toContain("The two recipes are equal, so the loop is only (0, 0, 0).");
        expect(lesson.SetValue(6, 0)).toBe(false);
        lesson.SetHypothesis(true);
        expect(lesson.Values()).toEqual([1, 0, 1, 0.5, 1, 1, 0]);
    });

    it("shows after a check the case of its question, and calls it no counterexample", () =>
    {
        for (const seed of Seeds(200))
        {
            const review = new ProofsLesson(5);
            review.StartReview(seed, seed + 1);
            review.Commit(0);
            const { arrows } = ToRoutes(review.Values());
            expect(review.HypothesisHolds()).toBe(Math.abs(Volume(arrows)) < 1e-9);
            expect(Labels(review)).not.toContain("Counterexample");
            expect(Numbers(review) + JSON.stringify(review.BuildScene(review.Values()))).not.toMatch(/NaN|undefined|null/);
        }
    });

    it("keeps the numbers of a check inside the limits of its controls", () =>
    {
        for (const seed of Seeds(300))
        {
            const review = new ProofsLesson(5);
            review.StartReview(seed, seed + 1);
            review.Commit(0);
            const limits = review.Controls().flatMap((group) => group.names.map(() => group));
            expect(limits.every(({ minimum, maximum }, i) => review.Values()[i]! >= minimum && review.Values()[i]! <= maximum)).toBe(true);
        }
    });

    it("proves the lemma three times", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.OpenProof();
        const headings = lesson.Paragraphs().filter((paragraph) => paragraph.style === "heading").map((paragraph) => paragraph.text);
        expect(headings).toEqual(["Sketch of the proof", "Directly", "By contrapositive", "By contradiction"]);
    });

    it("draws no leg without a length", () =>
        ForEachBuild((alongU, alongV, swap, lift) =>
        {
            const values = [0, 0, 0, swap, Math.sign(alongU), Math.sign(alongV), lift];
            const { arrows } = BuildScene(ToRoutes(values), { w: true, routes: true, counterexample: true });
            // The arrow w itself has length 0 when nothing builds it.
            const short = arrows.filter(({ from, to }) => Size(Subtract(to, from)) < 1e-9).length;
            expect(short).toBe(alongU === 0 && alongV === 0 && lift === 0 ? 1 : 0);
        }));

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([2120381827, 3212821087]);
    });
});
