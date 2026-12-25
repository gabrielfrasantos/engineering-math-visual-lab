import { beforeEach, describe, expect, it } from "vitest";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { type State, ToState } from "../src/projection/Drop";
import { ProjectionLesson } from "../src/projection/ProjectionLesson";
import { fixedClosest, fixedReports, PoseCheck, PosePrediction, startState } from "../src/projection/Questions";
import { AdvanceTo, Labels, Numbers, Panel, Seeds } from "./Helpers";

const Point = (x: number, y: number, z: number): Vector3 => ({ x, y, z });
const Dot = (a: Vector3, b: Vector3) => a.x * b.x + a.y * b.y + a.z * b.z;
const Minus = (a: Vector3, b: Vector3) => Point(a.x - b.x, a.y - b.y, a.z - b.z);
const Far = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const Normal = ({ u, v }: State) => Point(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x);
const InPlane = ({ u, v }: State, [s, t]: readonly [number, number]) => Point(s * u.x + t * v.x, s * u.y + t * v.y, s * u.z + t * v.z);

// The reference for the foot: walk from p against the normal arrow of the plane. No dot product with u or v.
function FootOf(state: State): Vector3
{
    const normal = Normal(state);
    const steps = Dot(state.p, normal) / Dot(normal, normal);
    return Point(state.p.x - steps * normal.x, state.p.y - steps * normal.y, state.p.z - steps * normal.z);
}

const ToNumber = (text: string) => Number(text.replace("−", "-"));
const NumbersIn = (text: string) => [...text.matchAll(/−?\d+(\.\d+)?/g)].map(([number]) => ToNumber(number));

function PointsIn(text: string): Vector3[]
{
    return [...text.matchAll(/\((−?[\d.]+), (−?[\d.]+), (−?[\d.]+)\)/g)].map((match) => Point(ToNumber(match[1]!), ToNumber(match[2]!), ToNumber(match[3]!)));
}

function RightText({ question }: PosedQuestion): string
{
    return question.answers[question.right]!.text;
}

// Where q stands after the answer.
const Landing = (posed: PosedQuestion) =>
{
    const state = ToState(posed.values);
    return posed.breaks === true ? InPlane(state, state.landing) : FootOf(state);
};

const Grid = (step: number) =>
{
    const places = Array.from({ length: 4 / step + 1 }, (_, i) => -2 + i * step);
    return places.flatMap((s) => places.map((t) => [s, t] as const));
};

describe("the fixed sets of Projection", () =>
{
    it("have the answer that they stand for", () =>
    {
        for (const [miss, state] of Object.entries(fixedClosest))
        {
            const error = Minus(state.p, InPlane(state, state.landing));
            expect([Dot(error, state.u) === 0, Dot(error, state.v) === 0]).toEqual([miss !== "u", miss !== "v"]);
            const isFoot = Far(InPlane(state, state.r), FootOf(state)) < 1e-9;
            expect(isFoot).toBe(miss !== "none");
        }
        expect(Far(InPlane(fixedReports.fits, fixedReports.fits.landing), FootOf(fixedReports.fits))).toBeLessThan(1e-9);
        expect(Far(InPlane(fixedReports.fails, fixedReports.fails.landing), FootOf(fixedReports.fails))).toBeCloseTo(0.9, 9);
    });
});

describe("the prediction of Projection", () =>
{
    it("starts with the question of the design", () =>
    {
        const { question } = PosePrediction(0);
        expect(question.prompt).toBe("The plane slants. A drop from p straight down reaches the plane at r, 2.5 from p. The perpendicular drop reaches it at q. Which point is closer to p?");
        expect(question.answers.map(({ text }) => text).sort()).toEqual(["q.", "r.", "Both are equally close.", "Nobody can tell without the angle of the plane."].sort());
        const below = question.answers.findIndex(({ text }) => text === "r.");
        expect(Verdict(question, below)).toBe("Wrong. You took “straight below” for “closest”. The plane slants, so a shorter way leads to the side. q is 1.5 from p, and r is 2.5. The error p − q is perpendicular to the plane, so q is closer to p than every other point of the plane is.");
    });

    it("draws a point r straight below p, and numbers that the controls reach", () =>
    {
        const drawn = new Set<string>();
        for (const seed of Seeds(400))
        {
            const posed = PosePrediction(seed);
            const state = ToState(posed.values);
            const [q, r] = [FootOf(state), InPlane(state, state.r)];
            expect([r.x - state.p.x, r.y - state.p.y].every((each) => Math.abs(each) < 1e-9)).toBe(true);
            expect(r.z).toBeLessThan(state.p.z);
            expect(NumbersIn(posed.question.prompt)[0]).toBeCloseTo(Far(state.p, r), 9);
            expect(NumbersIn(posed.question.fact)[0]).toBeCloseTo(Far(state.p, q), 9);
            expect(NumbersIn(posed.question.fact)[1]).toBeCloseTo(Far(state.p, r), 9);
            expect(RightText(posed)).toBe("q.");
            // r moves in tenths, and a point of this grid is q.
            for (const number of state.r)
                expect(Math.abs(number * 10 - Math.round(number * 10))).toBeLessThan(1e-9);
            expect(Grid(0.1).some((recipe) => Far(InPlane(state, recipe), q) < 1e-9)).toBe(true);
            // The break of the test step has a drop that is not perpendicular.
            expect(Far(InPlane(state, state.landing), q)).toBeGreaterThan(0.5);
            drawn.add(posed.values.join());
        }
        expect(drawn.size).toBeGreaterThan(250);
    });
});

describe("the checks of Projection", () =>
{
    const all = Seeds(1500).map(PoseCheck);
    const Checks = (part: string) => all.filter(({ question }) => question.prompt.includes(part));
    const closestQuestion = "Is q the point of the plane that is closest to p?";
    const reportQuestion = "Someone measures three distances.";
    const countQuestion = "How many points of the plane are";

    function ExpectSpread(posed: readonly PosedQuestion[], kinds: number, least: number, prompts: number): void
    {
        const counts = new Map<string, number>();
        for (const each of posed)
            counts.set(RightText(each), (counts.get(RightText(each)) ?? 0) + 1);
        expect(counts.size).toBe(kinds);
        expect(Math.min(...counts.values()) / posed.length).toBeGreaterThan(least);
        expect(new Set(posed.map(({ question }) => question.prompt)).size).toBeGreaterThan(prompts);
    }

    it("ask three questions", () =>
        expect(Checks(closestQuestion).length + Checks(reportQuestion).length + Checks(countQuestion).length).toBe(1500));

    it("keep every point inside the view and p outside the plane", () =>
    {
        for (const posed of all)
        {
            const state = ToState(posed.values);
            for (const point of [state.p, Landing(posed), InPlane(state, state.r)])
                expect(Far(point, Point(0, 0, 0))).toBeLessThanOrEqual(2.6 + 1e-9);
            expect(Math.abs(Dot(state.p, Normal(state)))).toBeGreaterThan(1e-9);
        }
    });

    it("test the error against both arrows", () =>
    {
        const posed = Checks(closestQuestion);
        for (const each of posed)
        {
            const [u, v, p, q] = PointsIn(each.question.prompt) as [Vector3, Vector3, Vector3, Vector3];
            const state = ToState(each.values);
            for (const [shown, held] of [[u, state.u], [v, state.v], [p, state.p], [q, Landing(each)]] as const)
                expect(Far(shown, held)).toBeLessThan(1e-9);
            const isClosest = Far(q, FootOf(state)) < 1e-9;
            const [withU, withV] = [Dot(Minus(p, q), u), Dot(Minus(p, q), v)];
            expect(RightText(each)).toBe(isClosest ? "Yes." : `No. p − q is not perpendicular to ${withU !== 0 ? "u" : "v"}.`);
            expect(isClosest ? withU === 0 && withV === 0 : (withU === 0) !== (withV === 0)).toBe(true);
            expect(each.breaks).toBe(!isClosest);
            const { fact } = each.question;
            expect(Far(PointsIn(fact)[0]!, Minus(p, q))).toBeLessThan(1e-9);
            for (const [name, arrow] of [["u", u], ["v", v]] as const)
            {
                const factors = NumbersIn(fact.match(new RegExp(`With ${name}: (.*?) =`))![1]!);
                const error = Minus(p, q);
                expect(factors).toEqual([error.x, arrow.x, error.y, arrow.y, error.z, arrow.z].map((number) => number + 0));
            }
            expect([fact.match(/With u: .* = (−?\d+)\. With v/)![1]!, fact.match(/With v: .* = (−?\d+)\. /)![1]!].map(ToNumber)).toEqual([withU + 0, withV + 0]);
            expect(fact.includes("q is the closest point.")).toBe(isClosest);
            expect(fact.includes("The scene shows the closest point as r.")).toBe(!isClosest);
            const r = InPlane(state, state.r);
            expect(Far(r, FootOf(state)) < 1e-9).toBe(!isClosest);
        }
        ExpectSpread(posed, 3, 0.28, 400);
    });

    it("compare the squares of three measured distances", () =>
    {
        const posed = Checks(reportQuestion);
        const longest = new Map<string, number>();
        for (const each of posed)
        {
            const state = ToState(each.values);
            const [q, r] = [Landing(each), InPlane(state, state.r)];
            const [pq, qr, pr] = NumbersIn(each.question.prompt) as [number, number, number];
            // The numbers have no hidden rounding.
            [Far(state.p, q), Far(q, r), Far(state.p, r)].forEach((distance, i) => expect(distance).toBeCloseTo([pq, qr, pr][i]!, 9));
            const fits = Math.abs(pq ** 2 + qr ** 2 - pr ** 2) < 1e-9;
            expect(RightText(each)).toBe(fits ? "It can be. The numbers fit, but they do not prove it." : "No.");
            expect(Far(q, FootOf(state)) < 1e-9).toBe(fits);
            expect(each.breaks).toBe(!fits);
            const [first, second, sum, longestShown, square] = each.question.fact.match(/^([\d.]+)² \+ ([\d.]+)² is ([\d.]+), and ([\d.]+)² is ([\d.]+)\. /)!.slice(1).map(Number) as [number, number, number, number, number];
            expect([first, second, longestShown]).toEqual([pq, qr, pr]);
            expect(sum).toBeCloseTo(pq ** 2 + qr ** 2, 9);
            expect(square).toBeCloseTo(pr ** 2, 9);
            expect(each.question.fact.includes("The scene shows a slanted drop with these three distances.")).toBe(!fits);
            expect(each.question.fact.includes("The scene shows one case that fits.")).toBe(fits);
            if (pr > Math.max(pq, qr))
                longest.set(RightText(each), (longest.get(RightText(each)) ?? 0) + 1);
        }
        ExpectSpread(posed, 2, 0.45, 40);
        // The longest distance must not show the answer.
        expect(longest.get("No.")! / longest.get("It can be. The numbers fit, but they do not prove it.")!).toBeGreaterThan(0.65);
    });

    it("count the points of the plane at one distance", () =>
    {
        const posed = Checks(countQuestion);
        for (const each of posed)
        {
            const state = ToState(each.values);
            const [q, r] = [FootOf(state), InPlane(state, state.r)];
            const [near, asked] = NumbersIn(each.question.prompt) as [number, number];
            const { fact } = each.question;
            expect(near).toBeCloseTo(Far(state.p, q), 9);
            expect(asked).toBeGreaterThan(0);
            expect(RightText(each)).toBe(asked < near ? "None." : asked === near ? "Exactly one." : "A whole circle of points.");
            expect(each.breaks).toBe(false);
            expect(Far(q, r) < 1e-9).toBe(asked === near);
            if (asked < near)
                expect(NumbersIn(fact)).toEqual([near]);
            if (asked <= near)
                continue;
            expect(asked).toBeCloseTo(Far(state.p, r), 9);
            const [way, from, first, second, root] = NumbersIn(fact) as [number, number, number, number, number];
            expect(way).toBeCloseTo(Far(q, r), 9);
            expect([from, first, second, root]).toEqual([asked, near, way, asked]);
            expect(first ** 2 + second ** 2).toBeCloseTo(root ** 2, 9);
        }
        ExpectSpread(posed, 3, 0.28, 40);
    });

    it("name the misconception of each wrong answer", () =>
    {
        const [squares, both, farther, shortest] = ["You did not compare the squares.", "You did not test both arrows.", "The closest point is q, and q is farther away than this.", "Only q has the shortest distance."];
        // For each right answer, the start of the misconception of every answer, in the order of the answers.
        const expected: Record<string, readonly string[]> = {
            "Yes.": ["", "The dot product of p − q and u is 0.", "The dot product of p − q and v is 0."],
            "No. p − q is not perpendicular to u.": [both, "", "The dot product of p − q and v is 0."],
            "No. p − q is not perpendicular to v.": [both, "The dot product of p − q and u is 0.", ""],
            "No.": ["", squares, squares],
            "It can be. The numbers fit, but they do not prove it.": [squares, "", "One point r tests one direction"],
            "None.": ["", farther, farther],
            "Exactly one.": ["You missed q itself.", "", shortest],
            "A whole circle of points.": ["You took the distance of q", "You found one such point.", ""]
        };
        const seen = new Set<string>();
        for (const posed of all)
        {
            const right = RightText(posed);
            const starts = expected[right]!;
            expect(posed.question.answers.map(({ misconception }, i) => misconception === "" ? "" : misconception.slice(0, starts[i]!.length)), right).toEqual(starts);
            seen.add(right);
        }
        expect(seen.size).toBe(8);
    });
});

describe("the lesson Projection", () =>
{
    let lesson: ProjectionLesson;
    beforeEach(() =>
    {
        lesson = new ProjectionLesson(5);
    });

    const Scene = (shown = lesson) => shown.BuildScene(shown.Values());
    const Sphere = (look: string, shown = lesson) => Scene(shown).spheres.filter((sphere) => sphere.look === look);
    const At = (name: string, shown = lesson) => Scene(shown).labels.find(({ text }) => text === name)!.at;
    const Current = (shown = lesson) => ToState(shown.Values());
    const SetR = (s: number, t: number) => [s, t].forEach((number, i) => expect(lesson.SetValue(i, number)).toBe(true));

    it("shows p and the plane only while a question is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Distance from p to q: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z", "plane", "u", "v", "p"]);
            expect([Scene().spheres.length, Scene().links.length, Scene().blocks.length]).toEqual([1, 0, 1]);
            expect(lesson.Controls().some(({ visible }) => visible)).toBe(false);
        }
    });

    it("draws the plane, the drop, the ball and the right angle", () =>
    {
        AdvanceTo(lesson, "test");
        const state = Current();
        const [p, q, r] = [state.p, FootOf(state), InPlane(state, state.r)];
        expect([Far(At("p"), p), Far(At("q"), q), Far(At("r"), r)].every((each) => each < 1e-9)).toBe(true);
        const [ball] = Sphere("ball");
        expect(Far(ball!.centre, p)).toBe(0);
        expect(ball!.radius).toBeCloseTo(1.5, 9);
        const Ends = (look: string) => Scene().links.filter((link) => link.look === look);
        expect(Ends("output").map(({ from, to }) => Far(from, q) + Far(to, p) < 1e-9)).toEqual([true]);
        expect(Ends("counterexample")).toEqual([]);
        // Two ways to r, and the two sides of a square at q.
        const [first, second, a, b] = Ends("point");
        expect(Far(first!.from, r) + Far(first!.to, p) + Far(second!.from, q) + Far(second!.to, r)).toBeLessThan(1e-9);
        expect([Far(a!.from, q), Far(b!.from, q), Far(a!.from, a!.to), Far(b!.from, b!.to)].every((each) => Math.abs(each - 0.18) < 1e-9)).toBe(true);
        expect(Far(a!.to, b!.to)).toBeLessThan(1e-9);
        for (const corner of Scene().blocks[0]!.corners)
            expect(Math.abs(Dot(corner, Normal(state)))).toBeLessThan(0.01);
        expect(Scene().arrows.filter(({ look }) => look === "input").map(({ to }) => to)).toEqual([state.u, state.v]);
    });

    it("draws the plane as far as q and r", () =>
    {
        for (const seed of Seeds(200))
        {
            const review = new ProjectionLesson(5);
            review.StartReview(seed, seed + 1);
            review.Commit(0);
            const [a, b, c] = Scene(review).blocks[0]!.corners as [Vector3, Vector3, Vector3];
            const names = Labels(review).includes("q and r") ? ["q and r"] : ["q", "r"];
            for (const name of names)
                for (const side of [b, c])
                {
                    const along = Dot(Minus(At(name, review), a), Minus(side, a)) / Far(a, side);
                    expect(along > 0.25 && along < Far(a, side) - 0.25).toBe(true);
                }
        }
    });

    it("moves r away from q", () =>
    {
        AdvanceTo(lesson, "test");
        const state = Current();
        const Way = (progress: number) =>
        {
            const { labels } = lesson.BuildScene(lesson.Between(lesson.RestValues(), progress));
            return Far(labels.find(({ text }) => text === "r" || text === "q and r")!.at, FootOf(state));
        };
        expect([0, 0.5, 1].map((progress) => Math.round(Way(progress) * 1e6) / 1e6)).toEqual([0, 1, 2]);
        expect(Numbers(lesson)).toBe("Distance from p to q: 1.5\nDistance from p to r: 2.5\n(p − q) · u: 0\n(p − q) · v: 0");
        lesson.SetHypothesis(false);
        expect(lesson.RestValues().slice(0, 2)).toEqual(state.landing);
    });

    it("lets the learner look for a closer point, which no place of the controls gives", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).toContain("p to q gives 2.25, and q to r gives 4. Their sum is 6.25, the square of p to r.");
        for (const [s, t] of Grid(0.5))
        {
            SetR(s, t);
            const [near, other] = Numbers(lesson).split("\n").map((line) => NumbersIn(line)[0]!) as [number, number];
            expect(other).toBeGreaterThan(near);
            const [a, b, c] = NumbersIn(Panel(lesson).match(/Square the distances: (.*)$/m)![1]!) as [number, number, number];
            expect(a + b).toBeCloseTo(c, 9);
        }
        SetR(0, -0.4);
        expect(Panel(lesson)).toContain("r is now at q.");
        expect(Labels(lesson)).toContain("q and r");
        expect(Scene().links.filter(({ look }) => look === "point").length).toBe(3);
        expect(Numbers(lesson)).toContain("Distance from p to q: 1.5\nDistance from p to r: 1.5");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “the error is perpendicular” on.");
    });

    it("breaks the claim with a slanted drop", () =>
    {
        AdvanceTo(lesson, "break");
        expect(Panel(lesson)).toContain("the ball around p through q touches the plane at q only.");
        lesson.SetHypothesis(false);
        const state = Current();
        const q = InPlane(state, state.landing);
        expect(Far(At("q"), q)).toBeLessThan(1e-9);
        expect(Sphere("ball")[0]!.radius).toBeCloseTo(1.7, 9);
        expect(Numbers(lesson)).toBe("Distance from p to q: 1.7\nDistance from p to r: 2.5\n(p − q) · u: −0.8\n(p − q) · v: 0");
        expect(Panel(lesson)).toContain("Move r into the ball.");
        expect(Panel(lesson)).not.toContain("counterexample");
        expect(Scene().links.filter(({ look }) => look === "counterexample").length).toBe(1);
        expect(Scene().links.filter(({ look }) => look === "output")).toEqual([]);
        // No right angle: only the two ways to r.
        expect(Scene().links.filter(({ look }) => look === "point").length).toBe(2);
        // The word is above the name of q.
        expect(Far(At("Counterexample"), Point(q.x, q.y, q.z + 0.6))).toBeLessThan(1e-9);
        expect(Sphere("counterexample").length).toBe(1);
        lesson.SetHypothesis(true);
        expect(Numbers(lesson)).toContain("Distance from p to q: 1.5");
        expect(Labels(lesson)).not.toContain("Counterexample");
    });

    it("says that q is not the closest point while r is inside the ball", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        const state = Current();
        const q = InPlane(state, state.landing);
        let closer = 0;
        for (const [s, t] of Grid(0.4))
        {
            SetR(s, t);
            const isCloser = Far(state.p, InPlane(state, [s, t])) < Far(state.p, q) - 1e-9;
            expect(Panel(lesson).includes("So q is not the closest point.")).toBe(isCloser);
            expect(Panel(lesson).includes("Move r into the ball.")).toBe(!isCloser);
            closer += Number(isCloser);
        }
        expect(closer).toBeGreaterThan(3);
        SetR(0, -0.4);
        expect(Panel(lesson)).toContain("r is 1.5 from p, and q is 1.7. So q is not the closest point.");
        expect(Panel(lesson)).toContain("Here the hypothesis is also necessary.");
    });

    it("shows the case of each check", () =>
    {
        for (const seed of Seeds(200))
        {
            const review = new ProjectionLesson(5);
            review.StartReview(seed, seed + 1);
            const { prompt } = review.Runner().OpenQuestion()!;
            review.Commit(0);
            const state = Current(review);
            const q = review.HypothesisHolds() ? FootOf(state) : InPlane(state, state.landing);
            const [pq, pr, withU, withV] = Numbers(review).split("\n").map((line) => NumbersIn(line)[0]!) as [number, number, number, number];
            expect(pq).toBeCloseTo(Far(state.p, q), 2);
            expect(pr).toBeCloseTo(Far(state.p, InPlane(state, state.r)), 2);
            expect(withU === 0 && withV === 0).toBe(review.HypothesisHolds());
            if (prompt.includes("Someone measures"))
                expect(NumbersIn(prompt).filter((_, i) => i !== 1)).toEqual([pq, pr]);
            expect(Labels(review)).not.toContain("Counterexample");
            const limits = review.Controls().flatMap(({ names, minimum, maximum }) => names.map(() => [minimum, maximum] as const));
            expect(review.Values().every((value, i) => value >= limits[i]![0] && value <= limits[i]![1])).toBe(true);
            expect(JSON.stringify(Scene(review)) + Numbers(review)).not.toMatch(/NaN|null|undefined/);
        }
    });

    it("starts with the numbers of the design", () =>
        expect(ToState(lesson.Values())).toEqual(startState));

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([1943839250, 2161982866]);
    });
});
