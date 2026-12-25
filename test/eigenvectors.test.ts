import { beforeEach, describe, expect, it } from "vitest";
import { EigenvectorsLesson } from "../src/eigenvectors/EigenvectorsLesson";
import { fixedEntries, fixedKinds, fixedStretching, PoseCheck, PosePrediction, startState } from "../src/eigenvectors/Questions";
import { AngleOff, DirectionsOf, FactorOf, FromDirections, type State, ToState } from "../src/eigenvectors/Stretch";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import type { Matrix } from "../src/shapes/Matrix";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

const Point = (x: number, y: number, z: number): Vector3 => ({ x, y, z });
const Dot = (a: Vector3, b: Vector3) => a.x * b.x + a.y * b.y + a.z * b.z;
const Times = (c: number, a: Vector3) => Point(c * a.x, c * a.y, c * a.z);
const Far = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const Size = (a: Vector3) => Math.hypot(a.x, a.y, a.z);
const ToNumber = (text: string) => Number(text.replace("−", "-"));
const NumbersIn = (text: string) => [...text.matchAll(/−?\d+(\.\d+)?/g)].map(([number]) => ToNumber(number));
const RightText = ({ question }: PosedQuestion) => question.answers[question.right]!.text;
// Turns −0 into 0.
const Plain = (numbers: readonly number[]) => numbers.map((number) => number + 0);

// The reference for the image: the sum of the columns, each one times a number of the arrow.
function ImageOf(m: readonly number[], p: Vector3): Vector3
{
    const [first, second, third] = [0, 1, 2].map((i) => Point(m[i]!, m[i + 3]!, m[i + 6]!)) as [Vector3, Vector3, Vector3];
    return Point(p.x * first.x + p.y * second.x + p.z * third.x, p.x * first.y + p.y * second.y + p.z * third.y, p.x * first.z + p.y * second.z + p.z * third.z);
}

const IsMirrored = (m: readonly number[]) => [[1, 3], [2, 6], [5, 7]].every(([a, b]) => Math.abs(m[a!]! - m[b!]!) < 1e-9);

// The reference for the line: every number of the image is the same multiple. Undefined when they differ.
function MultipleOf(m: readonly number[], p: Vector3): number | undefined
{
    const image = ImageOf(m, p);
    const [along, moved] = ([["x"], ["y"], ["z"]] as const).map(([axis]) => [p[axis], image[axis]] as const).find(([number]) => number !== 0) ?? [0, 0];
    return along !== 0 && Far(image, Times(moved / along, p)) < 1e-9 ? moved / along : undefined;
}

// The places that the learner can give p, apart from the origin.
const halves = [-1, -0.5, 0, 0.5, 1];
const places = halves.flatMap((x) => halves.flatMap((y) => halves.map((z) => Point(x, y, z)))).filter((p) => Size(p) > 0);

// The lines on which the learner finds an image, one arrow for each.
function LinesOf(m: readonly number[]): Vector3[]
{
    const found: Vector3[] = [];
    for (const p of places.filter((each) => MultipleOf(m, each) !== undefined))
        if (found.every((each) => Math.abs(Dot(each, p)) < Size(each) * Size(p) - 1e-9))
            found.push(p);
    return found;
}

function ExpectSpread(posed: readonly PosedQuestion[], kinds: number, least: number, prompts: number): void
{
    const counts = new Map<string, number>();
    for (const each of posed)
    {
        const kind = RightText(each).replace(/−?\d+(\.\d+)?/g, "#");
        counts.set(kind, (counts.get(kind) ?? 0) + 1);
    }
    expect(counts.size).toBe(kinds);
    expect(Math.min(...counts.values()) / posed.length).toBeGreaterThan(least);
    expect(new Set(posed.map(({ question }) => question.prompt)).size).toBeGreaterThan(prompts);
}

describe("the directions of a matrix", () =>
{
    const symmetric = Seeds(300).map(PosePrediction).map(({ values }) => values.slice(3) as unknown as Matrix);
    const entries = Seeds(600).map(PoseCheck).map(({ values }) => values.slice(3) as unknown as Matrix).filter(IsMirrored);

    it("are three perpendicular arrows of length 1 that the matrix only stretches", () =>
    {
        for (const matrix of [...symmetric, ...entries, [2, 0, 0, 0, 2, 0, 0, 0, 2] as const])
        {
            const directions = DirectionsOf(matrix);
            expect(directions.length).toBe(3);
            directions.forEach(({ arrow, factor }, i) =>
            {
                expect(Far(ImageOf(matrix, arrow), Times(factor, arrow))).toBeLessThan(1e-9);
                directions.forEach((other, j) => expect(Dot(arrow, other.arrow)).toBeCloseTo(i === j ? 1 : 0, 9));
            });
        }
    });

    it("give the matrix back", () =>
    {
        for (const matrix of entries)
            FromDirections(DirectionsOf(matrix) as [never, never, never]).forEach((entry, i) => expect(entry).toBeCloseTo(matrix[i]!, 9));
    });

    it("agree with the reference for each place of p", () =>
    {
        expect(FactorOf(startState.matrix, Point(0, 0, 0))).toBeUndefined();
        for (const matrix of [...symmetric.slice(0, 20), ...entries.slice(0, 20)])
            for (const p of places)
            {
                const factor = MultipleOf(matrix, p);
                factor === undefined ? expect(FactorOf(matrix, p)).toBeUndefined() : expect(FactorOf(matrix, p)).toBeCloseTo(factor, 9);
                const image = ImageOf(matrix, p);
                expect(AngleOff(matrix, p)).toBeCloseTo(Math.acos(Math.min(1, Math.abs(Dot(p, image)) / Size(p) / Size(image))) * 180 / Math.PI, 4);
            }
    });
});

describe("the fixed sets of Eigenvectors", () =>
{
    it("have the answer that they stand for", () =>
    {
        const { stays, leaves } = fixedStretching;
        expect(MultipleOf(FromDirections(stays.directions), stays.p)).toBeCloseTo(2, 9);
        expect(MultipleOf(FromDirections(leaves.directions), leaves.p)).toBeUndefined();
        expect([IsMirrored(fixedEntries.symmetric), IsMirrored(fixedEntries.other)]).toEqual([true, false]);
        expect(Object.values(fixedKinds).map((directions) => IsMirrored(FromDirections(directions)))).toEqual([true, true, false]);
        const facts = Object.values(fixedKinds).map(([u, v]) => [Dot(u.arrow, v.arrow) === 0, u.factor === v.factor]);
        expect(facts).toEqual([[true, false], [false, true], [false, false]]);
    });
});

describe("the prediction of Eigenvectors", () =>
{
    it("starts with the question of the design", () =>
    {
        const { question } = PosePrediction(0);
        expect(question.prompt).toBe("The matrix A has the rows (1.5, 0.5, 0), (0.5, 1.5, 0) and (0, 0, 0.5). It is symmetric. It sends (1, 0, 0) to (1.5, 0.5, 0), so this arrow leaves its line. How many perpendicular directions does A only stretch?");
        const turn = question.answers.findIndex(({ text }) => text === "One, its axis.");
        expect(Verdict(question, turn)).toBe("Wrong. You took the matrix for a quarter turn. That turn keeps one line only, but this matrix is no turn. A is symmetric, so it only stretches three perpendicular directions. Here the factors are 2, 1 and 0.5.");
        expect(question.answers.at(-1)!.text).toBe("Nobody can tell without a test of every direction.");
    });

    it("draws a symmetric matrix whose three directions the controls reach", () =>
    {
        const drawn = new Set<string>();
        for (const seed of Seeds(400))
        {
            const posed = PosePrediction(seed);
            const { p, matrix } = ToState(posed.values);
            const { prompt, fact } = posed.question;
            expect(IsMirrored(matrix)).toBe(true);
            expect(NumbersIn(prompt)).toEqual(Plain([...matrix, p.x, p.y, p.z, ...Object.values(ImageOf(matrix, p))]));
            expect(MultipleOf(matrix, p)).toBeUndefined();

            const lines = LinesOf(matrix);
            expect(lines.length).toBe(3);
            expect([Dot(lines[0]!, lines[1]!), Dot(lines[0]!, lines[2]!), Dot(lines[1]!, lines[2]!)].every((product) => Math.abs(product) < 1e-9)).toBe(true);
            const factors = lines.map((line) => MultipleOf(matrix, line)!).sort((a, b) => b - a);
            factors.forEach((factor, i) => expect(NumbersIn(fact)[i]).toBeCloseTo(factor, 9));
            // The stretched ball shows three different axes.
            expect(new Set(factors.map((factor) => Math.abs(factor).toFixed(6))).size).toBe(3);
            expect(RightText(posed)).toBe("Three.");
            drawn.add(posed.values.join());
        }
        expect(drawn.size).toBeGreaterThan(200);
    });
});

describe("the checks of Eigenvectors", () =>
{
    const all = Seeds(1500).map(PoseCheck);
    const Checks = (part: string) => all.filter(({ question }) => question.prompt.includes(part));
    const imageQuestion = "What does A do to p?";
    const entriesQuestion = "Does A have three perpendicular directions that it only stretches?";
    const directionsQuestion = "Is A symmetric?";

    it("ask three questions, and name the broken hypothesis", () =>
    {
        expect(Checks(imageQuestion).length + Checks(entriesQuestion).length + Checks(directionsQuestion).length).toBe(1500);
        for (const posed of all)
            expect(posed.breaks).toBe(!IsMirrored(posed.values.slice(3)));
    });

    it("compare an arrow with its image", () =>
    {
        const posed = Checks(imageQuestion);
        for (const each of posed)
        {
            const { p, matrix } = ToState(each.values);
            const { prompt, fact, answers } = each.question;
            expect(NumbersIn(prompt)).toEqual(Plain([...matrix, p.x, p.y, p.z]));
            const factor = MultipleOf(matrix, p);
            const image = ImageOf(matrix, p);
            // One number alone would always give a factor.
            expect([p.x, p.y, p.z].filter((number) => number !== 0).length).toBeGreaterThan(1);
            if (factor === undefined)
                expect(RightText(each)).toBe("It takes p off its line.");
            else
                expect(NumbersIn(RightText(each))[0]).toBeCloseTo(factor, 9);
            expect(fact.endsWith(factor === undefined ? "No factor takes p to this arrow." : "· p.")).toBe(true);
            // Each wrong factor tempts: it fits one number of p, or another direction.
            for (const { text, misconception } of answers.filter((answer) => answer.misconception !== "" && answer.text.includes("factor")))
            {
                const offered = NumbersIn(text)[0]!;
                const fitsOne = (["x", "y", "z"] as const).some((axis) => p[axis] !== 0 && Math.abs(image[axis] - offered * p[axis]) < 1e-9);
                expect(fitsOne).toBe(factor === undefined);
                expect(misconception).toBe(factor === undefined ? "You compared one number only. Every number of p needs the same factor." : "This factor belongs to another direction.");
            }
            const results = [...fact.matchAll(/= (−?[\d.]+)\. /g)].map((match) => ToNumber(match[1]!));
            [image.x, image.y, image.z].forEach((number, i) => expect(results[i]).toBeCloseTo(number, 9));
            expect(NumbersIn(fact.match(/So A p is \((.*?)\)/)![1]!)).toEqual(results);
        }
        ExpectSpread(posed, 2, 0.4, 300);
    });

    it("compare each entry with its mirror entry", () =>
    {
        const posed = Checks(entriesQuestion);
        const differing = new Set<string>();
        let onlySign = 0;
        for (const each of posed)
        {
            const matrix = each.values.slice(3);
            const { prompt, fact, answers } = each.question;
            expect(NumbersIn(prompt)).toEqual(Plain(matrix));
            expect(RightText(each) === "Yes.").toBe(IsMirrored(matrix));
            // The answers name no place, so the learner compares all three pairs.
            expect(answers.map(({ text }) => text)).toEqual(["Yes.", "No. An entry differs from its mirror entry.", "No. The entries on the diagonal differ."]);
            if (IsMirrored(matrix))
                continue;
            const [row, column] = NumbersIn(fact) as [number, number];
            const [entry, mirror] = [matrix[3 * row + column - 4]! + 0, matrix[3 * column + row - 4]! + 0];
            expect(entry).not.toBe(mirror);
            expect(NumbersIn(fact)).toEqual([row, column, entry, column, row, mirror]);
            // Only this pair differs, so no other answer is right.
            expect([[1, 3], [2, 6], [5, 7]].filter(([a, b]) => matrix[a!] !== matrix[b!]).length).toBe(1);
            differing.add(`${row} ${column}`);
            onlySign += Number(entry === -mirror);
        }
        expect(differing.size).toBe(3);
        expect(onlySign / posed.length).toBeGreaterThan(0.2);
        ExpectSpread(posed.filter(({ question }) => question.right === 0), 1, 0.99, 150);
        expect(posed.filter(({ question }) => question.right === 0).length / posed.length).toBeCloseTo(0.5, 1);
    });

    it("decide from given directions whether the matrix is symmetric", () =>
    {
        const posed = Checks(directionsQuestion);
        for (const each of posed)
        {
            const { p, matrix } = ToState(each.values);
            const given = [...each.question.prompt.matchAll(/([uvw]) \((.*?)\) to (−?[\d.]+) · \1/g)].map((match) =>
            {
                const [x, y, z] = NumbersIn(match[2]!) as [number, number, number];
                return { arrow: Point(x, y, z), factor: ToNumber(match[3]!) };
            });
            expect(given.length === 2 || given.length === 3).toBe(true);
            for (const { arrow, factor } of given)
                expect(Far(ImageOf(matrix, arrow), Times(factor, arrow))).toBeLessThan(1e-9);
            expect(Far(p, given[0]!.arrow)).toBeLessThan(1e-9);

            const [u, v, w] = given as [typeof given[0] & object, typeof given[0] & object, typeof given[0]];
            const fits = Dot(u.arrow, v.arrow) === 0 || u.factor === v.factor;
            expect(IsMirrored(matrix)).toBe(fits);
            expect(RightText(each)).toBe(!fits ? "No." : w === undefined ? "It can be. These numbers do not decide it." : "Yes.");
            expect(NumbersIn(each.question.fact)[0] ?? 0).toBe(fits && w !== undefined && Dot(u.arrow, v.arrow) === 0 ? 0 : Dot(u.arrow, v.arrow) + 0);
            if (w !== undefined)
                expect(Math.abs(Dot(w.arrow, u.arrow)) + Math.abs(Dot(w.arrow, v.arrow))).toBeLessThan(1e-9);
        }
        ExpectSpread(posed.filter(({ question }) => !question.prompt.includes(" w ")), 2, 0.4, 150);
        ExpectSpread(posed.filter(({ question }) => question.prompt.includes(" w ")), 2, 0.4, 150);
        const equalFactors = posed.filter(({ question }) => question.fact.includes("have the same factor")).length;
        expect(equalFactors / posed.length).toBeGreaterThan(0.18);
    });

    it("name the misconception of each wrong answer about the directions", () =>
    {
        const angle = "You did not test u and v for a right angle.";
        const same = "You did not compare the factors of u and v.";
        const fine = "The given arrows are perpendicular, so nothing speaks against it.";
        const outside = "You do not know what A does outside the plane of u and v.";
        const whole = "Three arrows that fill space decide the whole matrix.";
        const seen = new Set<string>();
        for (const { question } of Checks(directionsQuestion))
        {
            const isSame = question.fact.includes("have the same factor");
            const expected = [["", angle, angle], [isSame ? same : fine, "", outside], [isSame ? same : fine, whole, ""]][question.right]!;
            expect(question.answers.map(({ misconception }) => misconception)).toEqual(expected);
            seen.add(expected.join());
        }
        expect(seen.size).toBe(5);
    });
});

describe("the lesson Eigenvectors", () =>
{
    let lesson: EigenvectorsLesson;
    beforeEach(() =>
    {
        lesson = new EigenvectorsLesson(5);
    });

    const Scene = (shown = lesson) => shown.BuildScene(shown.Values());
    const Ball = (shown = lesson) => Scene(shown).spheres.find(({ look }) => look === "ball")!;
    const Current = (shown = lesson): State => ToState(shown.Values());
    const At = (name: string) => Scene().labels.find(({ text }) => text === name)!.at;
    const factorLabels = (shown = lesson) => Labels(shown).filter((text) => text.startsWith("×"));

    it("shows a round ball and p only while a question is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("A p: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z", "p", "ball"]);
            expect([Ball().radius, Ball().axes, Scene().links.length]).toEqual([1, undefined, 0]);
            expect(lesson.Controls().some(({ visible }) => visible)).toBe(false);
        }
    });

    it("stretches the ball, and names no direction in the test step", () =>
    {
        AdvanceTo(lesson, "test");
        const [x, y, z] = Ball().axes!;
        expect([x, y, z]).toEqual([Point(1.5, 0.5, 0), Point(0.5, 1.5, 0), Point(0, 0, 0.5)]);
        expect(factorLabels()).toEqual([]);
        expect(Scene().arrows.filter(({ look }) => look === "output").map(({ to }) => to)).toEqual([Point(1.5, 0.5, 0)]);
        expect(Numbers(lesson)).toBe("p (1, 0, 0)\nA p (1.5, 0.5, 0)\nA p is 18.4° off the line of p\nRow 1 of A (1.5, 0.5, 0)\nRow 2 of A (0.5, 1.5, 0)\nRow 3 of A (0, 0, 0.5)");

        const start = lesson.BuildScene(lesson.RestValues()).spheres.find(({ look }) => look === "ball")!;
        expect(start.axes).toEqual([Point(1, 0, 0), Point(0, 1, 0), Point(0, 0, 1)]);
    });

    it("tells the learner when p is an eigenvector, for each place of p", () =>
    {
        for (const seed of [0, 1, 2, 3, 4, 5, 6, 7])
        {
            if (seed > 0)
                lesson.Repeat(seed);
            AdvanceTo(lesson, "test");
            const { matrix } = Current();
            for (const p of places)
            {
                Put(lesson, p.x, p.y, p.z);
                const factor = MultipleOf(matrix, p);
                expect(Panel(lesson).includes("So p is an eigenvector of A")).toBe(factor !== undefined);
                expect(Panel(lesson).includes("The minus sign")).toBe(factor !== undefined && factor < 0);
                expect(Panel(lesson).includes("The ball shows the way")).toBe(factor === undefined);
                const [line] = Scene().links;
                expect([line!.look, Scene().links.length]).toEqual([factor === undefined ? "point" : "output", 1]);
                expect(Math.abs(Dot(line!.to, p))).toBeCloseTo(Size(line!.to) * Size(p), 9);
                // No angle on the screen says 0 while the text says that p leaves its line.
                if (factor === undefined)
                    expect(NumbersIn(Numbers(lesson).split("\n")[2]!)[0]).toBeGreaterThan(1);
            }
        }
    });

    it("handles the zero arrow", () =>
    {
        AdvanceTo(lesson, "test");
        Put(lesson, 0, 0, 0);
        expect(Panel(lesson)).toContain("The zero arrow has no direction. Change p.");
        expect(Numbers(lesson)).toContain("p has no direction");
        expect(Scene().links).toEqual([]);
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        Put(lesson, 0, 0, 0);
        expect(Panel(lesson)).toContain("The zero arrow has no direction.");
        expect(Labels(lesson)).not.toContain("Counterexample");
        expect(JSON.stringify(Scene()) + Numbers(lesson)).not.toMatch(/NaN|null|undefined/);
    });

    it("shows three perpendicular lines, and one line for the turn", () =>
    {
        AdvanceTo(lesson, "break");
        expect(factorLabels().sort()).toEqual(["× 0.5", "× 1", "× 2"]);
        expect(Panel(lesson)).toContain("The factors are 2, 1 and 0.5.");
        const lines = Scene().links.filter(({ look }) => look === "output").map(({ to }) => to);
        expect(lines.length).toBe(3);
        expect(Math.abs(Dot(lines[0]!, lines[1]!)) + Math.abs(Dot(lines[0]!, lines[2]!)) + Math.abs(Dot(lines[1]!, lines[2]!))).toBeLessThan(1e-9);
        for (const label of factorLabels())
            expect(MultipleOf(startState.matrix, At(label))).toBeCloseTo(NumbersIn(label)[0]!, 9);

        lesson.SetHypothesis(false);
        expect(factorLabels()).toEqual(["× 1"]);
        expect(Math.abs(At("× 1").z)).toBeGreaterThan(2);
        expect(Numbers(lesson)).toContain("Row 1 of A (0, −1, 0)\nRow 2 of A (1, 0, 0)\nRow 3 of A (0, 0, 1)");
        lesson.SetHypothesis(true);
        expect(factorLabels().length).toBe(3);
    });

    it("breaks the claim: the turn keeps its axis only", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        for (const p of places)
        {
            Put(lesson, p.x, p.y, p.z);
            const isOnAxis = p.x === 0 && p.y === 0;
            // Seen from above, the image is the arrow turned by 90° against the clock.
            const image = Point(-p.y, p.x, p.z);
            expect(Far(Scene().arrows.find(({ look }) => look === "output")!.to, image)).toBeLessThan(1e-9);
            expect(Panel(lesson).includes("p lies on the axis.")).toBe(isOnAxis);
            expect(Panel(lesson).includes("Look for a second line that the turn keeps.")).toBe(isOnAxis);
            expect(Panel(lesson).includes("This turn is a counterexample to another claim")).toBe(!isOnAxis);
            expect(Panel(lesson).includes("So it keeps no line but its axis.")).toBe(!isOnAxis);
            expect(Labels(lesson).includes("Counterexample")).toBe(!isOnAxis);
            const angle = Math.acos(Math.min(1, Math.abs(Dot(p, image)) / Dot(p, p))) * 180 / Math.PI;
            if (!isOnAxis)
                expect(NumbersIn(Panel(lesson))[0]).toBeCloseTo(angle, 1);
        }
    });

    it("asks for the hypothesis in the test step", () =>
    {
        AdvanceTo(lesson, "test");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “symmetric” on. This step tests the claim.");
    });

    it("shows the case of each check", () =>
    {
        for (const seed of Seeds(200))
        {
            const review = new EigenvectorsLesson(5);
            review.StartReview(seed, seed + 1);
            review.Commit(0);
            const { p, matrix } = Current(review);
            expect(review.HypothesisHolds()).toBe(IsMirrored(matrix));
            expect(factorLabels(review).length).toBe(IsMirrored(matrix) ? 3 : 0);
            // The factors of a symmetric matrix add to the sum of its diagonal.
            if (IsMirrored(matrix))
                expect(factorLabels(review).reduce((sum, label) => sum + NumbersIn(label)[0]!, 0)).toBeCloseTo(matrix[0] + matrix[4] + matrix[8], 2);
            expect(Labels(review)).not.toContain("Counterexample");
            expect(Far(Scene(review).arrows.find(({ look }) => look === "output")!.to, ImageOf(matrix, p))).toBeLessThan(1e-9);
            expect(Ball(review).axes!.map(({ x }) => x)).toEqual(matrix.slice(0, 3));
            const limits = review.Controls().flatMap(({ names, minimum, maximum }) => names.map(() => [minimum, maximum] as const));
            expect(review.Values().every((value, i) => value >= limits[i]![0] && value <= limits[i]![1])).toBe(true);
            expect(JSON.stringify(Scene(review)) + Numbers(review)).not.toMatch(/NaN|null|undefined/);
        }
    });

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([1827265695, 948888917]);
    });
});
