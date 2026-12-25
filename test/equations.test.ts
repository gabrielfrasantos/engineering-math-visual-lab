import { beforeEach, describe, expect, it } from "vitest";
import { EquationsLesson } from "../src/equations/EquationsLesson";
import { IsOn, LineOf, type Plane3, SharedBy, type State, type Three, ToPlanes, ToState } from "../src/equations/Planes";
import { FixedTrial, fixedStates, PoseCheck, PosePrediction } from "../src/equations/Questions";
import { InWords } from "../src/equations/Words";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { AdvanceTo, Labels, Numbers, Panel, Seeds } from "./Helpers";

const Point = (x: number, y: number, z: number): Vector3 => ({ x, y, z });
const Far = (u: Vector3, v: Vector3) => Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z);
const Miss = ({ factors: { x, y, z }, right }: Plane3, at: Vector3) => Math.abs(x * at.x + y * at.y + z * at.z - right);
const OnAll = (planes: Three<Plane3>, at: Vector3) => planes.every((plane) => Miss(plane, at) < 1e-9);

type Row = [number, number, number, number];

// The reference: elimination row by row. Returns "point", "line", "none" or "plane".
function Reference(planes: readonly Plane3[]): { kind: string; at?: Vector3 }
{
    const rows = planes.map(({ factors: { x, y, z }, right }): Row => [x, y, z, right]);
    let rank = 0;
    for (let column = 0; column < 3; ++column)
    {
        const pivot = rows.findIndex((row, i) => i >= rank && Math.abs(row[column]!) > 1e-9);
        if (pivot < 0)
            continue;
        [rows[rank], rows[pivot]] = [rows[pivot]!, rows[rank]!];
        const top = rows[rank]!.map((each) => each / rows[rank]![column]!) as Row;
        rows.forEach((row, i) => rows[i] = i === rank ? top : row.map((each, j) => each - row[column]! * top[j]!) as Row);
        ++rank;
    }
    if (rows.slice(rank).some((row) => Math.abs(row[3]) > 1e-9))
        return { kind: "none" };
    return rank === 3 ? { kind: "point", at: Point(rows[0]![3], rows[1]![3], rows[2]![3]) } : { kind: rank === 2 ? "line" : "plane" };
}

function DeterminantOf([a, b, c, d, e, f, g, h, i]: readonly number[]): number
{
    return a! * e! * i! + b! * f! * g! + c! * d! * h! - c! * e! * g! - b! * d! * i! - a! * f! * h!;
}

const ToNumber = (text: string) => Number(text.replace("−", "-"));

// Reads "x − 2y = 1".
function ReadPlane(text: string): Plane3
{
    const factors = Point(0, 0, 0);
    const [left, right] = text.split(" = ") as [string, string];
    for (const [, sign, size, axis] of left.matchAll(/(−?) ?([\d.]*)([xyz])/g))
        factors[axis as "x" | "y" | "z"] = (sign === "−" ? -1 : 1) * Number(size === "" ? 1 : size);
    return { factors, right: ToNumber(right) };
}

function PlanesIn(prompt: string): Three<Plane3>
{
    return [...prompt.matchAll(/Plane \d is ([^.]*)\./g)].map((match) => ReadPlane(match[1]!)) as unknown as Three<Plane3>;
}

function PointsIn(text: string): Vector3[]
{
    return [...text.matchAll(/\((−?[\d.]+), (−?[\d.]+), (−?[\d.]+)\)/g)].map((match) => Point(ToNumber(match[1]!), ToNumber(match[2]!), ToNumber(match[3]!)));
}

function RightText({ question }: PosedQuestion): string
{
    return question.answers[question.right]!.text;
}

// The planes that the scene shows for a question.
const Shown = (posed: PosedQuestion) => ToPlanes(ToState(posed.values), posed.breaks === true);
const Plain = <T>(value: T): T => JSON.parse(JSON.stringify(value));

const kindTexts = { point: "Exactly one point.", none: "No point.", line: "A whole line." };

describe("three planes", () =>
{
    const states = Seeds(300).map((seed) => ToState(PosePrediction(seed).values));

    it("share what the elimination of the reference finds", () =>
    {
        const found = new Set<string>();
        for (const state of states)
            for (const broken of [false, true])
                for (const right of [state.right, [0, 0, 0], [1, 1, state.recipe[0] + state.recipe[1]], [0.5, -2, 1.5]] as const)
                {
                    const planes = ToPlanes({ ...state, right }, broken);
                    const shared = SharedBy(planes);
                    const reference = Reference(planes);
                    expect(shared.kind).toBe(reference.kind);
                    found.add(broken + shared.kind);
                    if (shared.kind === "point")
                        expect(Far(shared.at, reference.at!)).toBeLessThan(1e-9);
                    if (shared.kind === "line")
                        for (const step of [-2, 0, 1])
                            expect(OnAll(planes, Point(shared.at.x + step * shared.along.x, shared.at.y + step * shared.along.y, shared.at.z + step * shared.along.z))).toBe(true);
                }
        expect([...found].sort()).toEqual(["falsepoint", "trueline", "truenone"]);
    });

    it("share a line in pairs, with its point closest to the origin", () =>
    {
        const first = { factors: Point(1, 1, 0), right: 2 };
        const line = LineOf(first, { factors: Point(1, -1, 0), right: 0 })!;
        expect([Far(line.at, Point(1, 1, 0)), Math.abs(line.along.z)]).toEqual([0, 1]);
        expect(LineOf(first, { factors: Point(2, 2, 0), right: 1 })).toBeUndefined();
        expect(IsOn(first, Point(2, 0, 7))).toBe(true);
        expect(IsOn(first, Point(2, 0.5, 7))).toBe(false);
    });

    it("stand on the screen as equations", () =>
    {
        expect(InWords({ factors: Point(1, -2, 0), right: -1.5 })).toBe("x − 2y = −1.5");
        expect(InWords({ factors: Point(0, -1, 1), right: 0 })).toBe("−y + z = 0");
        expect(ReadPlane("−2x + y − z = −1")).toEqual({ factors: Point(-2, 1, -1), right: -1 });
    });
});

describe("the fixed sets of Solving equations", () =>
{
    it("have the answer that they stand for", () =>
    {
        for (const [kind, state] of Object.entries(fixedStates))
        {
            expect(Reference(ToPlanes(state, kind !== "point")).kind).toBe(kind);
            expect(DeterminantOf(state.matrix)).toBe(-2);
        }
        for (const missed of [-1, 0, 1, 2])
        {
            const { state, point } = FixedTrial(missed);
            expect(ToPlanes(state, false).map((plane) => Miss(plane, point) < 1e-9)).toEqual([0, 1, 2].map((i) => i !== missed));
        }
    });
});

describe("the prediction of Solving equations", () =>
{
    it("starts with the question of the design", () =>
    {
        const { values, question } = PosePrediction(0);
        expect(values).toEqual([1, 1, 0, 1, -1, 0, 1, 0, 1, 1, -1, 1, 1, 1]);
        expect(question.prompt).toBe("The equations of three planes have the determinant −2. While all right-hand sides are 0, the planes meet in the origin only. The right-hand sides become 1, −1 and 1. What do the planes share now?");
        expect(question.answers.map(({ text }) => text).sort()).toEqual([...Object.values(kindTexts), "Nobody can tell from these numbers."].sort());
        const none = question.answers.findIndex(({ text }) => text === kindTexts.none);
        expect(Verdict(question, none)).toBe("Wrong. You let a move of the planes end the meeting. A move ends it only if the determinant is 0. The determinant is −2, so every right-hand side gives exactly one point: here (0, 1, 1).");
    });

    it("draws planes that fit its words and the tasks of the next steps", () =>
    {
        const drawn = new Set<string>();
        for (const seed of Seeds(400))
        {
            const posed = PosePrediction(seed);
            const state = ToState(posed.values);
            const planes = Shown(posed);
            const [determinant, , ...right] = [...posed.question.prompt.matchAll(/−?\d+/g)].map(([text]) => ToNumber(text));
            expect(determinant).toBe(DeterminantOf(state.matrix));
            expect(determinant).not.toBe(0);
            expect(right).toEqual(Plain(state.right));
            expect(RightText(posed)).toBe(kindTexts.point);
            const at = PointsIn(posed.question.fact)[0]!;
            expect(OnAll(planes, at)).toBe(true);
            expect(Math.min(Far(at, Point(0, 0, 0)), Far(at, Point(1, 1, 0)))).toBeGreaterThan(0);
            // The controls reach the target of the test step.
            for (const { factors } of planes)
                expect(Math.abs(factors.x + factors.y)).toBeLessThanOrEqual(2);
            drawn.add(posed.values.join());
        }
        expect(drawn.size).toBeGreaterThan(300);
    });
});

describe("the checks of Solving equations", () =>
{
    const Checks = (part: string) => Seeds(1500).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));
    const countQuestion = "What do the three planes share?";
    const determinantQuestion = "How many points do they share?";
    const pointQuestion = "Do all three share the point";

    function Shares(posed: readonly PosedQuestion[]): number[]
    {
        const counts = new Map<string, number>();
        for (const each of posed)
            counts.set(RightText(each), (counts.get(RightText(each)) ?? 0) + 1);
        return [...counts.values()].map((count) => count / posed.length);
    }

    it("ask three questions", () =>
        expect(Checks(countQuestion).length + Checks(determinantQuestion).length + Checks(pointQuestion).length).toBe(1500));

    it("keep the planes and their common part inside the view", () =>
    {
        for (const posed of Seeds(1500).map(PoseCheck))
        {
            const planes = Shown(posed);
            const { at } = Reference(planes);
            if (at !== undefined)
                expect(Far(at, Point(0, 0, 0))).toBeLessThanOrEqual(2.3);
            for (const { factors, right } of planes)
            {
                expect(Math.abs(right) / Far(factors, Point(0, 0, 0))).toBeLessThanOrEqual(1.5);
                expect(Math.abs(right)).toBeLessThanOrEqual(2);
            }
            if (Reference(planes).kind === "none")
                for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as const)
                    expect(Far(LineOf(planes[i], planes[j])!.at, Point(0, 0, 0))).toBeLessThanOrEqual(2.3);
        }
    });

    it("count what three planes share", () =>
    {
        const posed = Checks(countQuestion);
        for (const each of posed)
        {
            const planes = PlanesIn(each.question.prompt);
            const { kind, at } = Reference(planes);
            const { fact } = each.question;
            expect(Plain(Shown(each))).toEqual(planes);
            expect(RightText(each)).toBe(kindTexts[kind as keyof typeof kindTexts]);
            expect(each.breaks).toBe(kind !== "point");
            if (kind === "point")
            {
                expect(Far(PointsIn(fact)[0]!, at!)).toBeLessThan(1e-9);
                expect(ToNumber(fact.match(/determinant is (−?\d+)/)![1]!)).toBe(DeterminantOf(planes.flatMap(({ factors: { x, y, z } }) => [x, y, z])));
                continue;
            }
            // The fact names a true sum of the left sides, and the sum of the right-hand sides.
            const [, first, word, second] = fact.match(/plane 3 is the left side of plane (\d) (plus|minus) the left side of plane (\d), so the determinant is 0\./)!;
            const sign = word === "plus" ? 1 : -1;
            const [p, q] = [planes[Number(first) - 1]!, planes[Number(second) - 1]!];
            for (const axis of ["x", "y", "z"] as const)
                expect(p.factors[axis] + sign * q.factors[axis]).toBe(planes[2].factors[axis]);
            const [, a, operation, b, sum, given] = fact.match(/give \(?(−?\d+)\)? ([+−]) \(?(−?\d+)\)? = (−?\d+), and plane 3 has (−?\d+)\./)!;
            expect([a, b, sum, given].map((text) => ToNumber(text!))).toEqual([p.right, q.right, p.right + sign * q.right, planes[2].right]);
            expect(operation).toBe(sign > 0 ? "+" : "−");
            expect(fact.includes("They fit, so the planes share a whole line.")).toBe(kind === "line");
            expect(fact.includes("They do not fit, so the planes share no point.")).toBe(kind === "none");
        }
        expect(Math.min(...Shares(posed))).toBeGreaterThan(0.28);
        expect(new Set(posed.map(({ question }) => question.prompt)).size).toBeGreaterThan(400);
    });

    // Right-hand sides that fit must not show the answer without a look at the left sides.
    it("mix fitting right-hand sides into the planes with one common point", () =>
    {
        const Fits = ([p, q, r]: Three<Plane3>) => [p.right + q.right, p.right - q.right, q.right - p.right].includes(r.right);
        const points = Checks(countQuestion).filter((posed) => RightText(posed) === kindTexts.point).map(({ question }) => Fits(PlanesIn(question.prompt)));
        const share = points.filter(Boolean).length / points.length;
        expect(share).toBeGreaterThan(0.7);
        expect(share).toBeLessThan(0.95);
    });

    it("decide from the determinant and one point", () =>
    {
        const posed = Checks(determinantQuestion);
        const kinds = new Set<string>();
        for (const each of posed)
        {
            const { prompt, fact } = each.question;
            const planes = Shown(each);
            const determinant = ToNumber(prompt.match(/determinant (−?\d+)/)![1]!);
            const { kind } = Reference(planes);
            expect(determinant).toBe(DeterminantOf(planes.flatMap(({ factors: { x, y, z } }) => [x, y, z])));
            const known = PointsIn(prompt)[0];
            expect(prompt.includes("You do not know more.")).toBe(known === undefined);
            if (known !== undefined)
                expect(OnAll(planes, known)).toBe(true);
            expect(RightText(each)).toBe(determinant !== 0 ? "Exactly one." : known !== undefined ? "More than one." : "These numbers do not decide it.");
            expect(each.breaks).toBe(determinant === 0);
            if (determinant !== 0)
                expect(OnAll(planes, PointsIn(fact)[0]!)).toBe(true);
            kinds.add(`${determinant !== 0} ${known !== undefined} ${kind}`);
        }
        expect([...kinds].sort()).toEqual(["false false line", "false false none", "false true line", "true false point", "true true point"]);
    });

    it("test one point on each plane", () =>
    {
        const posed = Checks(pointQuestion);
        for (const each of posed)
        {
            const planes = PlanesIn(each.question.prompt);
            const point = PointsIn(each.question.prompt)[0]!;
            const { fact } = each.question;
            expect(Plain(Shown(each))).toEqual(planes);
            const missed = planes.flatMap((plane, i) => (Miss(plane, point) < 1e-9 ? [] : [i]));
            expect(missed.length).toBeLessThan(2);
            expect(RightText(each)).toBe(missed.length === 0 ? "Yes." : `No. It misses the ${["first", "second", "third"][missed[0]!]} plane.`);
            // Each sum of the fact is true.
            const sums = [...fact.matchAll(/((?:\(?−?\d\)? · \(?−?\d\)?(?: \+ )?)+) = (−?\d+)/g)];
            expect(sums.length).toBe(3);
            sums.forEach(([, left, value], i) =>
            {
                const sum = left!.split(" + ").reduce((total, product) => total + product.split(" · ").reduce((result, factor) => result * ToNumber(factor.replace(/[()]/g, "")), 1), 0);
                expect(sum).toBeCloseTo(ToNumber(value!), 9);
                expect(ToNumber(value!) === planes[i]!.right).toBe(!missed.includes(i));
            });
            if (missed.length === 1)
            {
                expect(fact).toContain(`Plane ${missed[0]! + 1} needs ${InWords(planes[missed[0]!]!).split(" = ")[1]}.`);
                expect(Far(PointsIn(fact).at(-1)!, Reference(planes).at!)).toBeLessThan(1e-9);
            }
            else
                expect(fact).toContain("All three fit.");
        }
        expect(Math.min(...Shares(posed))).toBeGreaterThan(0.2);
        expect(Shares(posed).length).toBe(4);
    });

    it("name the misconception of each wrong answer", () =>
    {
        const missedSum = "You missed that the left side of plane 3";
        const onlyLeft = "You compared the left sides only.";
        const [needsOther, onlyZero] = ["The planes share exactly one point only if", "Only the determinant 0"];
        // For each right answer, the start of the misconception of every answer, in the order of the answers.
        const expected: Record<string, readonly string[]> = {
            [kindTexts.point]: ["", "The planes miss each other only if", "The planes share a whole line only if"],
            [kindTexts.none]: [missedSum, "", onlyLeft + " The right-hand sides do not fit."],
            [kindTexts.line]: [missedSum, onlyLeft + " The right-hand sides fit too.", ""],
            "Exactly one.": ["", onlyZero, onlyZero, "You asked for more"],
            "More than one.": [needsOther, "", "You missed the point", "The known point rules out"],
            "These numbers do not decide it.": [needsOther, "You missed that the right-hand sides can fail", "You missed that the right-hand sides can fit", ""],
            "Yes.": ["", "The point is on the first", "The point is on the second", "The point is on the third"],
            "No. It misses the first plane.": ["You did not test", "", "The point is on the second", "The point is on the third"],
            "No. It misses the second plane.": ["You did not test", "The point is on the first", "", "The point is on the third"],
            "No. It misses the third plane.": ["You did not test", "The point is on the first", "The point is on the second", ""]
        };
        const seen = new Set<string>();
        for (const posed of Seeds(1500).map(PoseCheck))
        {
            const right = RightText(posed);
            const starts = expected[right]!;
            expect(posed.question.answers.map(({ misconception }, i) => misconception === "" ? "" : misconception.slice(0, starts[i]!.length)), right).toEqual(starts);
            seen.add(right);
        }
        expect(seen.size).toBe(10);
    });
});

describe("the lesson Solving equations", () =>
{
    let lesson: EquationsLesson;
    beforeEach(() =>
    {
        lesson = new EquationsLesson(5);
    });

    const SetRight = (...numbers: number[]) => numbers.forEach((number, i) => expect(lesson.SetValue(9 + i, number)).toBe(true));
    const Scene = () => lesson.BuildScene(lesson.Values());
    const Links = (look: string) => Scene().links.filter((link) => link.look === look);
    const Spheres = () => Scene().spheres.filter(({ look }) => look === "point");
    const Current = (): State => ToState(lesson.Values());

    it("shows two of the three planes while a question is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Common points: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z", "plane 1", "plane 2"]);
            expect(Scene().blocks.map(({ look }) => look)).toEqual(["plane", "secondPlane"]);
            expect([Links("point"), Links("counterexample"), Spheres()]).toEqual([[], [], []]);
            expect(lesson.Controls().some(({ visible }) => visible)).toBe(false);
        }
    });

    it("draws each plane, the lines of the pairs and the common point", () =>
    {
        AdvanceTo(lesson, "test");
        SetRight(0.5, 0.5, -0.5);
        const planes = ToPlanes(Current(), false);
        const { blocks, labels } = Scene();
        expect(blocks.map(({ look }) => look)).toEqual(["plane", "secondPlane", "thirdPlane"]);
        planes.forEach((plane, i) =>
        {
            for (const corner of blocks[i]!.corners)
                expect(Miss(plane, corner)).toBeLessThan(0.01);
            // A square of side 3.4 around the point of the plane closest to the origin.
            const [a, b, c, d] = blocks[i]!.corners as [Vector3, Vector3, Vector3, Vector3];
            expect([Far(a, b), Far(a, c), Far(b, c)].map((each) => Math.round(each * 10) / 10)).toEqual([3.4, 3.4, 4.8]);
            const middle = Point((a.x + d.x) / 2, (a.y + d.y) / 2, (a.z + d.z) / 2);
            const { x, y, z } = plane.factors;
            const square = x * x + y * y + z * z;
            expect(Far(middle, Point(plane.right * x / square, plane.right * y / square, plane.right * z / square))).toBeLessThan(0.01);
            expect(Miss(plane, labels.find(({ text }) => text === `plane ${i + 1}`)!.at)).toBeLessThan(1e-9);
        });
        const lines = Links("point");
        expect(lines.map(({ from, to }) => planes.map((plane) => Miss(plane, from) + Miss(plane, to) < 1e-9))).toEqual([[true, true, false], [true, false, true], [false, true, true]]);
        expect(lines.every(({ from, to }) => Math.abs(Far(from, to) - 4.2) < 1e-9)).toBe(true);
        expect(Spheres().map(({ centre }) => OnAll(planes, centre))).toEqual([true]);
        expect(Labels(lesson)).toContain("common point");
    });

    it("keeps the names of the planes apart", () =>
    {
        const { azimuth, elevation } = lesson.StartView();
        const Screen = ({ x, y, z }: Vector3) => [y * Math.cos(azimuth) - x * Math.sin(azimuth), z * Math.cos(elevation) - (x * Math.cos(azimuth) + y * Math.sin(azimuth)) * Math.sin(elevation)] as const;
        for (const seed of Seeds(200))
        {
            const review = new EquationsLesson(5);
            review.StartReview(seed, seed + 1);
            review.Commit(0);
            const places = review.BuildScene(review.Values()).labels.filter(({ text }) => text.startsWith("plane")).map(({ at }) => Screen(at));
            for (const [i, j] of [[0, 1], [0, 2], [1, 2]] as const)
                expect(Math.hypot(places[i]![0] - places[j]![0], places[i]![1] - places[j]![1])).toBeGreaterThan(0.4);
        }
    });

    // A point or a line beside the drawn planes would contradict the text.
    it("draws each plane as far as the points that it shares", () =>
    {
        function ExpectReach(shown: EquationsLesson): void
        {
            const planes = ToPlanes(ToState(shown.Values()), !shown.HypothesisHolds());
            const { blocks, spheres, links, labels } = shown.BuildScene(shown.Values());
            const marks = [...spheres.map(({ centre }) => centre), ...links.map(({ from, to }) => Point((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2))];
            planes.forEach((plane, i) =>
            {
                const [a, b, c] = blocks[i]!.corners as [Vector3, Vector3, Vector3];
                const name = labels.find(({ text }) => text === `plane ${i + 1}`)!.at;
                expect(Math.min(...blocks[i]!.corners.map((corner) => Far(corner, name)))).toBeCloseTo(0.15 * Math.SQRT2, 2);
                for (const mark of marks.filter((each) => Miss(plane, each) < 1e-9 && (Reference(planes).kind !== "point" || OnAll(planes, each))))
                    for (const side of [b, c])
                    {
                        const farthest = Far(a, side) - 0.25;
                        const along = ((mark.x - a.x) * (side.x - a.x) + (mark.y - a.y) * (side.y - a.y) + (mark.z - a.z) * (side.z - a.z)) / Far(a, side);
                        expect(along > 0.25 && along < farthest).toBe(true);
                    }
            });
        }

        for (const seed of Seeds(200))
        {
            const review = new EquationsLesson(5);
            review.StartReview(seed, seed + 1);
            review.Commit(0);
            ExpectReach(review);
        }
        AdvanceTo(lesson, "test");
        for (const holds of [true, false])
        {
            lesson.SetHypothesis(holds);
            for (const right of [[2, -2, 2], [-2, -2, 2], [2, 2, -2], [0.5, 1.5, 2]])
            {
                SetRight(...right);
                ExpectReach(lesson);
            }
        }
    });

    it("moves the planes from the origin and turns none of them", () =>
    {
        AdvanceTo(lesson, "test");
        const At = (progress: number) => lesson.BuildScene(lesson.Between(lesson.RestValues(), progress)).spheres.find(({ look }) => look === "point")!.centre;
        expect([0, 0.5, 1].map((progress) => Far(At(progress), Point(0, progress, progress)) < 1e-9)).toEqual([true, true, true]);
        expect(Numbers(lesson)).toBe("Determinant: −2\nCommon points: one\nPlane 1: x + y = 1\nPlane 2: x − y = −1\nPlane 3: x + z = 1");
    });

    it("leads the common point to the target", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).toContain("Move the common point to (1, 1, 0).");
        expect(Panel(lesson)).toContain("The planes meet in (0, 1, 1).");
        SetRight(2, 0, 1);
        expect(Panel(lesson)).toContain("The planes meet in (1, 1, 0) and in no other point.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “determinant not zero” on.");
    });

    it("lets the learner change the right-hand sides only", () =>
    {
        AdvanceTo(lesson, "test");
        for (const holds of [true, false])
        {
            lesson.SetHypothesis(holds);
            expect(lesson.Controls().filter(({ visible }) => visible).map(({ title }) => title)).toEqual(["Right-hand sides"]);
        }
    });

    it("breaks the claim with a tube, and then with a shared line", () =>
    {
        AdvanceTo(lesson, "break");
        expect(Panel(lesson)).toContain("While the determinant is −2");
        lesson.SetHypothesis(false);
        const tube = Panel(lesson);
        expect(tube).toContain("The planes share no point.");
        expect(tube).toContain("The left side of plane 3 is now the left side of plane 1 plus the left side of plane 2, so the determinant is 0.");
        expect(tube).toContain("The right-hand sides give 1 + (−1) = 0, and plane 3 has 1. They do not fit, so no point that planes 1 and 2 share is on plane 3.");
        expect(tube).toContain("look along the thin lines");
        expect(tube).toContain("until the planes share a whole line.");
        expect(Numbers(lesson)).toBe("Determinant: 0\nCommon points: none\nPlane 1: x + y = 1\nPlane 2: x − y = −1\nPlane 3: 2x = 1");
        // Three parallel lines and no common point.
        const lines = Links("point");
        expect(lines.map(({ from, to }) => [Math.abs(from.x - to.x) < 1e-9, Math.abs(from.y - to.y) < 1e-9])).toEqual([[true, true], [true, true], [true, true]]);
        expect(Spheres()).toEqual([]);

        SetRight(1, 0, 1);
        const line = Panel(lesson);
        expect(line).toContain("The planes share a whole line, not exactly one point.");
        expect(line).toContain("They fit, so each point that planes 1 and 2 share is also on plane 3.");
        expect(line).toContain("until the planes share no point.");
        expect(line).not.toContain("thin lines");
        expect(Numbers(lesson)).toContain("Common points: a whole line");
        expect(Links("point")).toEqual([]);
        const planes = ToPlanes(Current(), true);
        expect(Links("counterexample").map(({ from, to }) => OnAll(planes, from) && OnAll(planes, to) && Far(from, to) > 4)).toEqual([true]);
        const name = Scene().labels.find(({ text }) => text === "shared line")!.at;
        expect(OnAll(planes, name) && Far(name, Links("counterexample")[0]!.from) < 4.2 && Far(name, Links("counterexample")[0]!.to) < 4.2).toBe(true);

        lesson.SetHypothesis(true);
        expect(Numbers(lesson)).toContain("Determinant: −2\nCommon points: one");
    });

    it("shows the case of each check", () =>
    {
        const words = { point: "one", none: "none", line: "a whole line" };
        for (const seed of Seeds(200))
        {
            const review = new EquationsLesson(5);
            review.StartReview(seed, seed + 1);
            review.Commit(0);
            const limits = review.Controls().flatMap(({ names, minimum, maximum }) => names.map(() => [minimum, maximum] as const));
            expect(review.Values().every((value, i) => value >= limits[i]![0] && value <= limits[i]![1])).toBe(true);
            const planes = ToPlanes(ToState(review.Values()), !review.HypothesisHolds());
            const kind = Reference(planes).kind as keyof typeof words;
            expect(Numbers(review)).toContain(`Common points: ${words[kind]}\n`);
            expect(Labels(review).includes("common point")).toBe(kind === "point");
            expect(Labels(review).includes("shared line")).toBe(kind === "line");
            expect(JSON.stringify(review.BuildScene(review.Values())) + Numbers(review)).not.toMatch(/NaN|null|undefined/);
        }
    });

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([1624155136, 2726414227]);
    });
});
