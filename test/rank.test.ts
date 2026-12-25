import { beforeEach, describe, expect, it } from "vitest";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { Apply, ImageSpan, LostArrow, NullSpan, type State, ToState } from "../src/rank/Flat";
import { fixedFolds, fixedPairs, fixedStates, PoseCheck, PosePrediction } from "../src/rank/Questions";
import { RankLesson } from "../src/rank/RankLesson";
import type { Matrix } from "../src/shapes/Matrix";
import { AdvanceTo, Labels, Numbers, Panel, Seeds } from "./Helpers";

const Point = (x: number, y: number, z: number): Vector3 => ({ x, y, z });
const List = ({ x, y, z }: Vector3) => [x, y, z] as const;
const Dot = (u: Vector3, v: Vector3) => u.x * v.x + u.y * v.y + u.z * v.z;
const Size = (u: Vector3) => Math.hypot(u.x, u.y, u.z);
// Without −0, which no screen shows.
const Plain = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const Far = (u: Vector3, v: Vector3) => Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z);
const IsZero = (u: Vector3) => Size(u) < 1e-9;

// The reference for a map: the sum of three columns, written out.
const Move = ([a, b, c, d, e, f, g, h, i]: Matrix, { x, y, z }: Vector3) => Point(a * x + b * y + c * z, d * x + e * y + f * z, g * x + h * y + i * z);
const Fold = (matrix: Matrix, { x, y, z }: Vector3) => Move(matrix, Point(x, Math.abs(y), Math.abs(z)));

// The reference for a rank: the size of the largest minor that is not 0.
function RankOf(matrix: Matrix): number
{
    const at = (row: number, column: number) => matrix[3 * (row % 3) + column % 3]!;
    const minor = (row: number, column: number) => at(row + 1, column + 1) * at(row + 2, column + 2) - at(row + 1, column + 2) * at(row + 2, column + 1);
    const determinant = [0, 1, 2].reduce((sum, column) => sum + at(0, column) * minor(0, column), 0);
    if (Math.abs(determinant) > 1e-9)
        return 3;
    if ([0, 1, 2].some((row) => [0, 1, 2].some((column) => Math.abs(minor(row, column)) > 1e-9)))
        return 2;
    return matrix.some((entry) => entry !== 0) ? 1 : 0;
}

const steps = [-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2];
const grid = steps.flatMap((x) => steps.flatMap((y) => steps.map((z) => Point(x, y, z))));

const matrices: Matrix[] = [
    [0, 0, 0, 0, 0, 0, 0, 0, 0], [1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 1, 1, 1, 1, 1, 1, 1, 1], [0, 0, 0, 0, 0, 2, 0, 0, 0], [0.5, -1, 0, 1, -2, 0, 0, 0, 1],
    [1, 2, 0, 0, 1, 1, 1, 3, 1], [2, -1, 0.5, -0.5, 2, 1, 1.5, 1, 1.5], [2, -1, 0.5, -0.5, 2, 1, 1.5, 1, 2], [0, 1, 1, 0, 1, 1, 0, 0, 0]
];

function PointsIn(text: string): Vector3[]
{
    return [...text.matchAll(/\((−?[\d.]+), (−?[\d.]+), (−?[\d.]+)\)/g)].map((match) => Point(...(match.slice(1).map((number) => Number(number.replace("−", "-"))) as [number, number, number])));
}

function RightText({ question }: PosedQuestion): string
{
    return question.answers[question.right]!.text;
}

const lostTexts = ["Only (0, 0, 0).", "A whole line of arrows.", "A whole plane of arrows."];

describe("the dimensions of a map", () =>
{
    it("have the rank of the reference, and add to 3 for each linear map", () =>
    {
        for (const matrix of matrices)
        {
            expect(ImageSpan(matrix).length).toBe(RankOf(matrix));
            expect(NullSpan(matrix, false).length).toBe(3 - RankOf(matrix));
        }
    });

    it("come from perpendicular arrows of length 1 that lie in the image or go to the origin", () =>
    {
        for (const matrix of matrices)
        {
            const [image, lost] = [ImageSpan(matrix), NullSpan(matrix, false)];
            for (const span of [image, lost])
                span.forEach((u, i) => span.forEach((v, j) => expect(Dot(u, v)).toBeCloseTo(i === j ? 1 : 0, 9)));
            for (const arrow of lost)
                expect(IsZero(Move(matrix, arrow))).toBe(true);
            // Every image is the sum of its parts along the arrows of the image.
            for (const point of grid.filter((_, i) => i % 37 === 0))
            {
                const moved = Move(matrix, point);
                const parts = image.reduce((sum, each) => sum + Dot(each, moved) ** 2, 0);
                expect(parts).toBeCloseTo(Dot(moved, moved), 9);
            }
        }
    });

    it("write the lost arrow in the shortest whole numbers", () =>
    {
        expect(List(LostArrow([1, 0, 1, 0, 1, 1, 0, 0, 0]))).toEqual([1, 1, -1]);
        // The first number that is not 0 is positive, whatever the order of the rows.
        for (const matrix of [[2, -1, 0, 1, 0, 1, 0, 0, 0], [1, 0, 1, 2, -1, 0, 0, 0, 0], [-1, 0, -1, 0, 0, 0, 2, -1, 0]] as const)
            expect(List(LostArrow(matrix))).toEqual([1, 2, -1]);
        expect(Plain(List(LostArrow([1, 0, 0, 0, 1, 1, 0, 0, 0])))).toEqual([0, 1, -1]);
        expect(Plain(List(LostArrow([1, 0, 0, 0, -1, -1, 0, 0, 0])))).toEqual([0, 1, -1]);
    });

    it("follow the fold of the reference", () =>
    {
        for (const matrix of matrices)
            for (const point of grid.filter((_, i) => i % 11 === 0))
            {
                expect(Apply(matrix, true, point)).toEqual(Fold(matrix, point));
                expect(Apply(matrix, false, point)).toEqual(Move(matrix, point));
            }
    });
});

// The folded maps that the learner sees lose as much as the lesson says.
function ExpectFold({ matrix, arrow }: State, kept: number): void
{
    const lost = grid.filter((point) => IsZero(Fold(matrix, point)));
    expect(RankOf(matrix)).toBe(kept);
    expect(NullSpan(matrix, true).length).toBe(kept === 2 ? 0 : 1);
    expect(lost).toEqual(kept === 2 ? [Point(0, 0, 0)] : steps.map((x) => Point(x, 0, 0)));
    expect(IsZero(Fold(matrix, arrow))).toBe(false);
    expect(arrow.y !== 0 || arrow.z !== 0).toBe(true);
    expect(Size(Fold(matrix, arrow))).toBeLessThanOrEqual(3);
}

describe("the fixed sets of Rank and null space", () =>
{
    it("have the answer that they stand for", () =>
    {
        for (const [kept, { matrix, arrow }] of Object.entries(fixedStates))
        {
            expect(RankOf(matrix)).toBe(Number(kept));
            expect(IsZero(Move(matrix, arrow))).toBe(false);
        }
        for (const [kept, state] of Object.entries(fixedFolds))
            ExpectFold(state, Number(kept));
        for (const [fate, { state, u, v, images, recipe }] of Object.entries(fixedPairs))
        {
            expect([u, v].map((arrow) => Move(state.matrix, arrow))).toEqual(images);
            expect(recipe[2] !== 0 ? "open" : IsZero(Move(state.matrix, state.arrow)) ? "always" : "never").toBe(fate);
        }
    });
});

describe("the prediction of Rank and null space", () =>
{
    it("starts with the question of the design", () =>
    {
        const { values, question } = PosePrediction(0);
        expect(values).toEqual([1, 0, 1, 0, 1, 1, 0, 0, 0, 0, 1, 1]);
        expect(question.prompt).toBe("A linear map sends space onto a plane: the images of all arrows fill this plane. Which arrows does the map send to the origin?");
        expect(question.answers.map(({ text }) => text).sort()).toEqual([...lostTexts, "Nobody can tell without the matrix."].sort());
        const plane = question.answers.findIndex(({ text }) => text === lostTexts[2]);
        expect(Verdict(question, plane)).toBe("Wrong. You took what the map keeps for what it loses. The map keeps 2 of the 3 dimensions, so it loses 3 − 2 = 1. The arrows that go to the origin fill a line.");
    });

    it("draws a map that fits its words", () =>
    {
        const found = new Map<string, number>();
        for (const seed of Seeds(400))
        {
            const posed = PosePrediction(seed);
            const { matrix, arrow } = ToState(posed.values);
            const kept = posed.question.prompt.includes("onto a plane") ? 2 : 1;
            expect(RankOf(matrix)).toBe(kept);
            expect(IsZero(Move(matrix, arrow))).toBe(false);
            expect(RightText(posed)).toBe(lostTexts[3 - kept]);
            expect(posed.question.fact).toBe(`The map keeps ${kept} of the 3 dimensions, so it loses 3 − ${kept} = ${3 - kept}. The arrows that go to the origin fill a ${kept === 2 ? "line" : "plane"}.`);
            // The learner can reach a lost arrow with the controls.
            expect(grid.some((point) => !IsZero(point) && IsZero(Move(matrix, point)))).toBe(true);
            found.set(RightText(posed), (found.get(RightText(posed)) ?? 0) + 1);
        }
        expect(Math.min(...found.values())).toBeGreaterThan(130);
        expect(found.size).toBe(2);
    });
});

describe("the checks of Rank and null space", () =>
{
    const Checks = (part: string) => Seeds(1500).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));
    const lostQuestion = "Which arrows does it send";
    const fateQuestion = "Does it send";
    const reportQuestion = "Someone measures";

    function ExpectSpread(posed: readonly PosedQuestion[], least: number): void
    {
        const prompts = new Map<string, Set<string>>();
        for (const each of posed)
            prompts.set(RightText(each), (prompts.get(RightText(each)) ?? new Set()).add(each.question.prompt));
        expect(prompts.size).toBe(3);
        expect(Math.min(...[...prompts.values()].map((set) => set.size))).toBeGreaterThan(least);
    }

    it("ask three questions", () =>
        expect(Checks(lostQuestion).length + Checks(fateQuestion).length + Checks(reportQuestion).length).toBe(1500));

    it("count what a map loses from its three images", () =>
    {
        const posed = Checks(lostQuestion);
        for (const each of posed)
        {
            const [, u, , v, , w] = PointsIn(each.question.prompt) as Vector3[];
            const matrix: Matrix = [u!.x, v!.x, w!.x, u!.y, v!.y, w!.y, u!.z, v!.z, w!.z];
            const { fact } = each.question;
            expect(Plain(ToState(each.values).matrix)).toEqual(matrix);
            expect(RightText(each)).toBe(lostTexts[3 - RankOf(matrix)]);
            if (RankOf(matrix) === 3)
                expect(Number(fact.match(/determinant is (−?\d+)/)![1]!.replace("−", "-"))).toBe(Math.round(Dot(u!, Point(v!.y * w!.z - v!.z * w!.y, v!.z * w!.x - v!.x * w!.z, v!.x * w!.y - v!.y * w!.x))));
            if (RankOf(matrix) === 2)
                expect(IsZero(Move(matrix, PointsIn(fact).at(-1)!)) && !IsZero(PointsIn(fact).at(-1)!)).toBe(true);
            if (RankOf(matrix) === 1)
                expect(PointsIn(fact)).toEqual([u]);
        }
        ExpectSpread(posed, 40);
    });

    // An odd count of zeros, or two images along one line, would show the answer without a look at the signs.
    it("do not show a lost line by two images along one line, and mix both counts of zeros", () =>
    {
        const kinds = new Map<string, Set<number>>();
        for (const each of Checks(lostQuestion).filter((posed) => RightText(posed) !== lostTexts[2]))
        {
            const [, u, , v, , w] = PointsIn(each.question.prompt) as Vector3[];
            for (const [a, b] of [[u!, v!], [u!, w!], [v!, w!]] as const)
                expect(Math.abs(Dot(a, b))).toBeLessThan(Size(a) * Size(b) - 1e-9);
            // With an odd count of odd numbers, a map always keeps three dimensions.
            expect([u!, v!, w!].flatMap(List).filter((number) => number % 2 !== 0).length % 2).toBe(0);
            const zeros = [u!, v!, w!].flatMap(List).filter((number) => number === 0).length;
            kinds.set(RightText(each), (kinds.get(RightText(each)) ?? new Set()).add(zeros));
        }
        const [only, line] = [kinds.get(lostTexts[0]!)!, kinds.get(lostTexts[1]!)!];
        expect([...only].filter((zeros) => line.has(zeros)).length).toBeGreaterThan(1);
    });

    it("decide whether an arrow goes to the origin from two images", () =>
    {
        const posed = Checks(fateQuestion);
        for (const each of posed)
        {
            const [u, imageU, v, imageV, arrow] = PointsIn(each.question.prompt) as [Vector3, Vector3, Vector3, Vector3, Vector3];
            const state = ToState(each.values);
            // The scene shows a linear map with the two images of the question.
            expect(Plain([Move(state.matrix, u), Move(state.matrix, v), state.arrow])).toEqual([imageU, imageV, arrow]);
            const volume = Dot(arrow, Point(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x));
            const right = volume !== 0 ? "The two images do not decide it." : IsZero(Move(state.matrix, arrow)) ? "Yes." : "No.";
            expect(RightText(each)).toBe(right);
            expect(each.question.fact).toContain("The scene shows one linear map with these two images.");
            if (volume === 0)
                expect(PointsIn(each.question.fact).at(-1)).toEqual(Plain(Move(state.matrix, arrow)));
        }
        ExpectSpread(posed, 100);
    });

    it("compare the two numbers of a report with 3", () =>
    {
        const reports = new Set<string>();
        for (const each of Checks(reportQuestion))
        {
            const [kept, lost] = each.question.prompt.match(/\d/g)!.map(Number) as [number, number];
            const state = ToState(each.values);
            expect(RightText(each)).toBe(kept + lost === 3 ? "It can be linear. The numbers fit, but they do not prove it." : "No.");
            expect(each.question.fact.startsWith(`${kept} + ${lost} = ${kept + lost}`)).toBe(true);
            expect(each.breaks).toBe(kept + lost !== 3);
            if (kept + lost === 3)
                expect(RankOf(state.matrix)).toBe(kept);
            else
                ExpectFold(state, kept);
            reports.add(`${kept} ${lost}`);
        }
        expect([...reports].sort()).toEqual(["1 1", "1 2", "2 0", "2 1", "3 0"]);
    });

    it("name the misconception of each wrong answer", () =>
    {
        const missedSum = "You missed that one image is a sum";
        const keptForLost = "You took what the map keeps";
        // For each right answer, the start of the misconception of every answer, in the order of the answers.
        const expected: Record<string, readonly string[]> = {
            [lostTexts[0]!]: ["", "You took one image for a sum", "You took the three images for multiples"],
            [lostTexts[1]!]: [missedSum, "", keptForLost],
            [lostTexts[2]!]: [missedSum, keptForLost, ""],
            "Yes.": ["", "You missed that the images cancel", "You did not try to build"],
            "The two images do not decide it.": ["You missed one axis", "You missed one axis", ""],
            "It can be linear. The numbers fit, but they do not prove it.": ["You did not add", "", "You read the claim backwards"]
        };
        const no = { [fateQuestion]: ["The images do not cancel", "", "You did not try to build"], [reportQuestion]: ["", "You did not add", "You read the claim backwards"] };
        const seen = new Set<string>();
        for (const kind of [lostQuestion, fateQuestion, reportQuestion])
            for (const posed of Checks(kind))
            {
                const right = RightText(posed);
                const starts = right === "No." ? no[kind as keyof typeof no] : expected[right]!;
                posed.question.answers.forEach(({ misconception }, i) => expect(misconception === "" ? "" : misconception.slice(0, starts[i]!.length), right).toBe(starts[i]));
                seen.add(kind + right);
            }
        expect(seen.size).toBe(8);
    });
});

describe("the lesson Rank and null space", () =>
{
    let lesson: RankLesson;
    beforeEach(() =>
    {
        lesson = new RankLesson(5);
    });

    const SetMatrix = (...entries: number[]) => entries.forEach((entry, i) => expect(lesson.SetValue(i, entry)).toBe(true));
    const SetArrow = (...numbers: number[]) => numbers.forEach((number, i) => expect(lesson.SetValue(9 + i, number)).toBe(true));
    const Looks = () => lesson.BuildScene(lesson.Values());

    it("shows only the dots at their places while a question is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Dimensions lost: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z"]);
            const { spheres, blocks, links } = Looks();
            expect([spheres.length, blocks.length, links.length]).toEqual([125, 0, 0]);
            expect(new Set(spheres.map(({ centre }) => JSON.stringify(centre))).size).toBe(125);
            expect(lesson.Controls().some(({ visible }) => visible)).toBe(false);
        }
    });

    it("moves the dots from their places onto the plane", () =>
    {
        AdvanceTo(lesson, "test");
        const Heights = (progress: number) => Math.max(...lesson.BuildScene(lesson.Between(lesson.RestValues(), progress)).spheres.map(({ centre }) => Math.abs(centre.z)));
        expect([0, 0.5, 1].map(Heights)).toEqual([1, 0.5, 0]);
        expect(Numbers(lesson)).toBe("Dimensions kept: 2\nDimensions lost: 1\np (0, 1, 1)\nf(p) (1, 2, 0)");
    });

    it("draws the origin, a line or a plane for what the map loses, and what it keeps", () =>
    {
        AdvanceTo(lesson, "test");
        const Drawn = () =>
        {
            const { spheres, blocks, links } = Looks();
            const parts = [...spheres, ...blocks, ...links].map(({ look }) => look);
            return ["lost", "lostPlane", "plane"].map((look) => parts.filter((each) => each === look).length).concat(links.filter(({ look }) => look === "output").length);
        };
        expect(Drawn()).toEqual([1, 0, 1, 0]);
        expect(Looks().links.filter(({ look }) => look === "lost").every(({ from, to }) => IsZero(Move(ToState(lesson.Values()).matrix, from)) && IsZero(Move(ToState(lesson.Values()).matrix, to)))).toBe(true);
        // The orange line stands on top and the blue plane below, so their labels do not meet.
        const place = (text: string) => Looks().labels.find((label) => label.text === text)!.at;
        expect(place("null space").z).toBeGreaterThan(1);
        expect(place("image").z).toBeCloseTo(0, 9);

        SetMatrix(1, 1, -1, 1, 1, -1, 0, 0, 0);
        expect(Drawn()).toEqual([0, 1, 0, 1]);
        for (const { corners } of Looks().blocks)
            for (const { x, y, z } of corners)
                expect(Math.abs(x + y - z)).toBeLessThan(0.02);
        // A square of side 3.3, not a strip.
        const [corner, next, other] = Looks().blocks[0]!.corners as [Vector3, Vector3, Vector3];
        expect([Far(corner, next), Far(corner, other), Far(next, other)].map((each) => Math.round(each * 10) / 10)).toEqual([3.3, 3.3, 4.7]);

        SetMatrix(1, 0, 0, 0, 0, 0, 0, 1, 0);
        expect(place("image").z).toBeLessThan(-1);

        SetMatrix(1, 0, 0, 0, 1, 0, 0, 0, 1);
        expect(Drawn()).toEqual([1, 0, 0, 0]);
        expect(Labels(lesson)).toContain("null space");
        expect(Labels(lesson)).not.toContain("image");
    });

    it("leads from a lost arrow to a map that loses nothing", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).toContain("The map does not send p to the origin.");
        SetArrow(0, 0, 0);
        expect(Panel(lesson)).toContain("Every linear map sends (0, 0, 0) to the origin.");
        SetArrow(-0.5, -0.5, 0.5);
        expect(Panel(lesson)).toContain("Now change the matrix until only (0, 0, 0) goes to the origin.");
        SetMatrix(1, 0, 1, 0, 1, 1, 0, 0, 0.5);
        expect(Panel(lesson)).toContain("Only (0, 0, 0) goes to the origin. The map loses 0 dimensions and keeps 3.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “linear” on.");
    });

    it("breaks the claim with one fixed matrix", () =>
    {
        AdvanceTo(lesson, "break");
        SetMatrix(2, 1, 0, 0, 1, 0, 1, 1, 1);
        lesson.SetHypothesis(false);
        const state = ToState(lesson.Values());
        ExpectFold(state, 2);
        expect(Panel(lesson)).toContain("The map keeps 2 dimensions and loses 0. Together, this is 2 and not 3.");
        expect(Numbers(lesson)).toContain("Dimensions kept: 2\nDimensions lost: 0");
        expect(lesson.Controls().map(({ visible }) => visible)).toEqual([false, true]);
        // The null space of the matrix is no longer lost, and the image is only a part of a plane.
        expect(Labels(lesson)).toContain("lost");
        expect(Labels(lesson)).not.toContain("image");
        expect(Looks().blocks).toEqual([]);
        expect([...Looks().spheres, ...Looks().links].filter(({ look }) => look === "lost")).toMatchObject([{ centre: { x: 0, y: 0, z: 0 } }]);
        // The dots stand where the fold and the matrix send them.
        const places = Looks().spheres.filter(({ look }) => look === "output").map(({ centre }) => centre);
        const lattice = grid.filter((point) => List(point).every((number) => Math.abs(number) <= 1));
        expect(places).toHaveLength(125);
        const Sorted = (points: readonly Vector3[]) => points.map((point) => JSON.stringify(point)).sort();
        expect(Sorted(places)).toEqual(Sorted(lattice.map((point) => Fold(state.matrix, point))));
        // The formula on the screen is the map of the scene.
        expect(Panel(lesson)).toContain("It sends (x, y, z) to (x + |z|, |y| + |z|, 0).");
        for (const point of grid)
            expect(Fold(state.matrix, point)).toEqual(Point(point.x + Math.abs(point.z), Math.abs(point.y) + Math.abs(point.z), 0));
        lesson.SetHypothesis(true);
        expect(lesson.Controls().map(({ visible }) => visible)).toEqual([true, true]);
        expect(Numbers(lesson)).toContain("Dimensions kept: 2\nDimensions lost: 1");
    });

    it("shows two arrows with one image whose difference does not go to the origin", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        const { matrix } = ToState(lesson.Values());
        for (const point of grid.filter((_, i) => i % 5 === 0))
        {
            SetArrow(...List(point));
            const shared = Panel(lesson).match(/^p (\(.*\)) and q (\(.*\)) share one image\..*This map sends it to (\(.*\))\.$/m);
            expect(shared === null).toBe(point.y === 0 && point.z === 0);
            expect(Labels(lesson).includes("q")).toBe(shared !== null);
            if (shared === null)
            {
                expect(Panel(lesson)).toContain("Move p away from the x axis.");
                continue;
            }
            const [p, q, sent] = shared.slice(1).map((text) => PointsIn(text)[0]!) as [Vector3, Vector3, Vector3];
            expect(Fold(matrix, p)).toEqual(Fold(matrix, q));
            expect(PointsIn(Numbers(lesson))).toEqual([p, Fold(matrix, p)]);
            expect(Fold(matrix, Point(p.x - q.x, p.y - q.y, p.z - q.z))).toEqual(sent);
            expect(IsZero(sent)).toBe(false);
        }
    });

    it("shows the case of each check", () =>
    {
        for (const seed of Seeds(200))
        {
            const review = new RankLesson(5);
            review.StartReview(seed, seed + 1);
            const prompt = review.Runner().OpenQuestion()!.prompt;
            review.Commit(0);
            expect(Labels(review)).not.toContain("Counterexample");
            expect(JSON.stringify(review.BuildScene(review.Values())) + Numbers(review)).not.toMatch(/NaN|null[^ ]|undefined/);
            expect(Labels(review)).toContain(review.HypothesisHolds() ? "null space" : "lost");
            const [kept, lost] = prompt.match(/kept: (\d)\. Dimensions lost: (\d)/)?.slice(1) ?? [];
            if (kept !== undefined)
                expect(Numbers(review)).toContain(`Dimensions kept: ${kept}\nDimensions lost: ${lost}`);
        }
    });

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([1010793693, 1692672111]);
    });
});
