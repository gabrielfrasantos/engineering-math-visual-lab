import { beforeEach, describe, expect, it } from "vitest";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { OrderLesson } from "../src/order/OrderLesson";
import { fixedArrows, fixedSent, fixedTotals, PoseCheck, PosePrediction } from "../src/order/Questions";
import { Apply, Follow, OrdersAgree, OrdersApart, SecondAxis, type State, ToState, ToTurns, type Turn } from "../src/order/Turns";
import { InWords } from "../src/shapes/Place";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

type Quaternion = readonly [w: number, x: number, y: number, z: number];

const Point = (x: number, y: number, z: number): Vector3 => ({ x, y, z });
const zAxis = Point(0, 0, 1);
const xAxis = Point(1, 0, 0);
const Dot = (u: Vector3, v: Vector3) => u.x * v.x + u.y * v.y + u.z * v.z;
const Far = (u: Vector3, v: Vector3) => Math.hypot(u.x - v.x, u.y - v.y, u.z - v.z);
const Lean = (first: number, second: number, apart: number): State => ({ first, second, apart, progress: 2, axis: zAxis, towards: xAxis });

// The reference for a turn, and for one turn after another: unit quaternions.
function ToQuaternion(axis: Vector3, degrees: number): Quaternion
{
    const half = degrees * Math.PI / 360;
    const size = Math.sin(half) / Math.hypot(axis.x, axis.y, axis.z);
    return [Math.cos(half), size * axis.x, size * axis.y, size * axis.z];
}

function Multiply([a, b, c, d]: Quaternion, [w, x, y, z]: Quaternion): Quaternion
{
    return [a * w - b * x - c * y - d * z, a * x + b * w + c * z - d * y, a * y - b * z + c * w + d * x, a * z + b * y - c * x + d * w];
}

function Move(turn: Quaternion, { x, y, z }: Vector3): Vector3
{
    const [w, a, b, c] = turn;
    const [, ...moved] = Multiply(Multiply(turn, [0, x, y, z]), [w, -a, -b, -c]);
    return Point(...moved);
}

// The angle between "first u, then v" and "first v, then u".
function ReferenceApart(u: Vector3, first: number, v: Vector3, second: number): number
{
    const [a, b] = [ToQuaternion(u, first), ToQuaternion(v, second)];
    const [one, two] = [Multiply(b, a), Multiply(a, b)];
    const cosine = Math.min(1, Math.abs(one[0] * two[0] + one[1] * two[1] + one[2] * two[2] + one[3] * two[3]));
    return 2 * Math.acos(cosine) * 180 / Math.PI;
}

function PointsIn(text: string): Vector3[]
{
    return [...text.matchAll(/\((−?[\d.]+), (−?[\d.]+), (−?[\d.]+)\)/g)].map((match) => Point(...(match.slice(1).map((number) => Number(number.replace("−", "-"))) as [number, number, number])));
}

function DegreesIn(text: string): number[]
{
    return [...text.matchAll(/(−?[\d.]+)°/g)].map((match) => Number(match[1]!.replace("−", "-")));
}

function RightText({ question }: PosedQuestion): string
{
    return question.answers[question.right]!.text;
}

describe("a turn", () =>
{
    it("moves points like the quaternion of the reference", () =>
    {
        for (const axis of [zAxis, xAxis, Point(1, 1, 1), Point(-1, 0, 2)])
            for (const degrees of [-330, -90, 0, 15, 90, 180, 270])
                for (const point of [Point(1, 0, 0), Point(0, 1, 0), Point(0.3, -2, 1)])
                    expect(Far(Apply({ axis, degrees }, point), Move(ToQuaternion(axis, degrees), point))).toBeLessThan(1e-12);
    });

    it("goes against the clock, seen from the tip of its axis", () =>
    {
        expect(Far(Apply({ axis: zAxis, degrees: 90 }, xAxis), Point(0, 1, 0))).toBeLessThan(1e-12);
    });

    it("follows the first turn before the second one", () =>
    {
        const turns: Turn[] = [{ axis: zAxis, degrees: 90 }, { axis: xAxis, degrees: 90 }];
        const ends = [0, 0.5, 1, 1.5, 2].map((progress) => Follow(turns, xAxis, progress));
        const half = Math.SQRT1_2;
        [Point(1, 0, 0), Point(half, half, 0), Point(0, 1, 0), Point(0, half, half), Point(0, 0, 1)].forEach((point, i) => expect(Far(ends[i]!, point)).toBeLessThan(1e-12));
    });

    it("has its second axis at the asked angle, on the side of the second arrow", () =>
    {
        for (const apart of [15, 45, 90, 135, 165])
        {
            const axis = SecondAxis({ ...Lean(0, 0, apart), axis: Point(1, 0, 1), towards: Point(0, 1, 0) });
            expect(Math.acos(Dot(axis, Point(Math.SQRT1_2, 0, Math.SQRT1_2))) * 180 / Math.PI).toBeCloseTo(apart, 9);
            expect(axis.y).toBeGreaterThan(0);
        }
    });

    it("ends as far from the other order as the reference says", () =>
    {
        const angles = [-360, -180, -90, -15, 0, 15, 60, 90, 180, 270, 360];
        for (const first of angles)
            for (const second of angles)
                for (const apart of [0, 15, 60, 90, 165])
                {
                    const state = Lean(first, second, apart);
                    const reference = ReferenceApart(zAxis, first, ToTurns(state)[1].axis, second);
                    expect(OrdersApart(state)).toBeCloseTo(reference, 4);
                    // The known cases: one axis, a turn that moves nothing, two half turns about perpendicular axes.
                    const agrees = apart === 0 || first % 360 === 0 || second % 360 === 0 || (apart === 90 && Math.abs(first) === 180 && Math.abs(second) === 180);
                    expect(OrdersAgree(state), JSON.stringify(state)).toBe(agrees);
                }
    });
});

describe("the prediction of Order matters", () =>
{
    it("starts with the numbers of the design", () =>
    {
        const { values, question } = PosePrediction(0);
        expect(values).toEqual([90, 30, 0, 2, 0, 0, 1, 1, 0, 0]);
        expect(question.prompt).toBe("Two boxes start in the same position and turn about the same axis. Box 1 turns by 90°, then by 30°. Box 2 turns by 30°, then by 90°. How far apart are the boxes at the end?");
        expect(question.answers.map(({ text }) => text).sort()).toEqual(["120° apart.", "60° apart.", "Nobody can tell without the axis.", "They end in the same position."]);
        const subtracted = question.answers.findIndex(({ text }) => text === "60° apart.");
        expect(Verdict(question, subtracted)).toBe("Wrong. You subtracted the turns. Each box makes both of them. Turns about one axis add: 90° + 30° = 120° and 30° + 90° = 120°.");
    });

    it("draws two turns about one axis that agree in both orders", () =>
    {
        const places = new Set<number>();
        for (const seed of Seeds(400))
        {
            const { values, question, breaks } = PosePrediction(seed);
            const state = ToState(values);
            expect(breaks).toBe(false);
            // Two equal turns would make “0° apart” a second right answer.
            expect(state.first).not.toBe(state.second);
            expect(ReferenceApart(state.axis, state.first, state.axis, state.second)).toBeLessThan(1e-4);
            expect(DegreesIn(question.prompt)).toEqual([state.first, state.second, state.second, state.first]);
            expect(new Set(question.answers.map(({ text }) => text)).size).toBe(4);
            expect(RightText(PosePrediction(seed))).toBe("They end in the same position.");
            places.add(question.right);
        }
        expect(places.size).toBe(3);
    });
});

describe("the checks of Order matters", () =>
{
    const Checks = (part: string) => Seeds(1500).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));

    it("ask three questions", () =>
        expect(Checks("Do both orders give").length + Checks("Where does it end?").length + Checks("Which product sends").length).toBe(1500));

    it("name why two turns agree, or that they do not", () =>
    {
        const found = new Map<string, number>();
        for (const posed of Checks("Do both orders give"))
        {
            const [u, v] = PointsIn(posed.question.prompt) as [Vector3, Vector3];
            const [first, second] = DegreesIn(posed.question.prompt) as [number, number];
            const apart = ReferenceApart(u, first, v, second);
            const oneLine = Math.hypot(u.y * v.z - u.z * v.y, u.z * v.x - u.x * v.z, u.x * v.y - u.y * v.x) === 0;
            const right = RightText(posed);
            expect(right).toBe(oneLine ? "Yes. Both arrows lie on one axis." : apart < 1e-4 ? "Yes. These are two half turns about perpendicular axes." : "No.");
            expect(InWords(u)).not.toBe(InWords(v));
            expect(posed.breaks).toBe(!oneLine);

            // The scene ends where the turns of the question end.
            const turns = ToTurns(ToState(posed.values));
            const [a, b] = [ToQuaternion(u, first), ToQuaternion(v, second)];
            for (const point of [xAxis, zAxis])
            {
                expect(Far(Follow(turns, point), Move(Multiply(b, a), point))).toBeLessThan(1e-9);
                expect(Far(Follow([turns[1], turns[0]], point), Move(Multiply(a, b), point))).toBeLessThan(1e-9);
            }
            if (right === "No.")
                expect(DegreesIn(posed.question.fact).at(-1)).toBeCloseTo(apart, 0);
            found.set(right, (found.get(right) ?? 0) + 1);
        }
        expect(Math.min(...found.values())).toBeGreaterThan(100);
        expect(found.size).toBe(3);
    });

    it("ask about perpendicular axes with only one half turn", () =>
    {
        const kinds = new Set(Checks("Do both orders give").filter(({ question }) =>
        {
            const [u, v] = PointsIn(question.prompt) as [Vector3, Vector3];
            return Dot(u, v) === 0;
        }).map(({ question }) => DegreesIn(question.prompt).map((degrees) => degrees === 180).join()));
        expect([...kinds].sort()).toEqual(["false,false", "false,true", "true,false", "true,true"]);
    });

    it("state only true facts about the two arrows", () =>
    {
        for (const { question } of Checks("Do both orders give"))
        {
            const [u, v] = PointsIn(question.prompt) as [Vector3, Vector3];
            const factor = question.fact.match(/ = \(?(−?[\d.]+)\)? · \(/)?.[1];
            if (factor !== undefined)
            {
                const times = Number(factor.replace("−", "-"));
                expect(Far(v, Point(times * u.x, times * u.y, times * u.z))).toBe(0);
                expect(question.fact.includes("opposite directions")).toBe(times < 0);
                if (times < 0)
                    expect(question.fact).toContain(`so the second turn is −${DegreesIn(question.prompt)[1]!}° about the first arrow.`);
            }
            else
                expect(question.fact).toContain("is no multiple of");
            expect(/so the axes are perpendicular|The axes are perpendicular/.test(question.fact)).toBe(factor === undefined && Dot(u, v) === 0);
            const dot = question.fact.match(/ · \(?−?\d+\)? = (−?\d+), so the axes/)?.[1];
            if (dot !== undefined)
                expect(Number(dot.replace("−", "-"))).toBe(Dot(u, v));
        }
    });

    it("say where two turns about one axis end", () =>
    {
        const found = new Map<string, number>();
        for (const posed of Checks("Where does it end?"))
        {
            const [first, second] = DegreesIn(posed.question.prompt) as [number, number];
            const cosine = Math.cos((first + second) * Math.PI / 180);
            const right = RightText(posed);
            expect(right).toBe(cosine > 0.9999 ? "At its start." : cosine < -0.9999 ? "Half a turn from its start." : "At neither of these places.");
            expect(posed.question.fact).toContain(` = ${`${first + second}`.replace("-", "−")}°.`);
            expect(ToState(posed.values)).toMatchObject({ first, second, apart: 0, progress: 2 });
            found.set(right, (found.get(right) ?? 0) + 1);
        }
        expect(found.size).toBe(3);
        expect(Math.min(...found.values())).toBeGreaterThan(100);
    });

    it("draw many points for each product", () =>
    {
        const prompts = new Map<string, Set<string>>();
        for (const posed of Checks("Which product sends"))
            prompts.set(RightText(posed), (prompts.get(RightText(posed)) ?? new Set()).add(posed.question.prompt));
        // Only the points on one line fit both products.
        expect(prompts.get("Both products.")!.size).toBe(6);
        for (const right of ["B A.", "A B.", "Neither product."])
            expect(prompts.get(right)!.size).toBeGreaterThan(30);
    });

    it("name the product that sends one point to the other", () =>
    {
        const found = new Map<string, number>();
        for (const posed of Checks("Which product sends"))
        {
            const [from, to] = PointsIn(posed.question.prompt) as [Vector3, Vector3];
            const [a, b] = [ToQuaternion(zAxis, 90), ToQuaternion(xAxis, 90)];
            const [first, second] = [Far(Move(b, Move(a, from)), to) < 1e-9, Far(Move(a, Move(b, from)), to) < 1e-9];
            const right = RightText(posed);
            expect(right).toBe(first && second ? "Both products." : first ? "B A." : second ? "A B." : "Neither product.");
            const [afterA, afterBA, afterB, afterAB] = PointsIn(posed.question.fact) as [Vector3, Vector3, Vector3, Vector3];
            [[afterA, Move(a, from)], [afterBA, Move(b, Move(a, from))], [afterB, Move(b, from)], [afterAB, Move(a, Move(b, from))]].forEach(([given, expected]) => expect(Far(given!, expected!)).toBeLessThan(1e-9));
            expect(ToState(posed.values)).toMatchObject({ first: 90, second: 90, apart: 90 });
            found.set(right, (found.get(right) ?? 0) + 1);
        }
        expect(found.size).toBe(4);
        expect(Math.min(...found.values())).toBeGreaterThan(30);
    });
});

describe("the verdicts of the checks", () =>
{
    // For each right answer, the start of the misconception of every answer, in the order of the answers.
    const expected: Record<string, readonly string[]> = {
        "Yes. Both arrows lie on one axis.": ["", "This needs two half turns", "You missed that one arrow is a multiple"],
        "Yes. These are two half turns about perpendicular axes.": ["You took two axes for one", "", "You took “the same axis” for the only way"],
        "No.": ["You took two axes for one", "This needs two half turns", ""],
        "At its start.": ["", "You took the sum of the turns for half a turn", "You missed that the sum is a multiple of 180°"],
        "Half a turn from its start.": ["You took the sum of the turns for a multiple of 360°", "", "You missed that the sum is a multiple of 180°"],
        "At neither of these places.": ["You took the sum of the turns for a multiple of 360°", "You took the sum of the turns for half a turn", ""],
        "B A.": ["", "You read the product from the left", "You did not follow the point", "You did not follow the point"],
        "A B.": ["You read the product from the left", "", "You did not follow the point", "You did not follow the point"],
        "Both products.": ["You stopped at one product", "You stopped at one product", "", "You did not follow the point"],
        "Neither product.": ["You did not follow the point", "You did not follow the point", "You did not follow the point", ""]
    };
    const ends: Record<string, string> = { "At its start.": "back at its start.", "Half a turn from its start.": "This is half a turn, with or without full turns of 360°.", "At neither of these places.": "ends at neither place." };

    it("name the misconception of each wrong answer", () =>
    {
        const seen = new Set<string>();
        for (const posed of Seeds(600).map(PoseCheck))
        {
            const right = RightText(posed);
            seen.add(right);
            posed.question.answers.forEach(({ misconception }, i) =>
            {
                expect(misconception === "").toBe(i === posed.question.right);
                expect(misconception.startsWith(expected[right]![i]!), `${right} ${misconception}`).toBe(true);
            });
            if (right in ends)
                expect(posed.question.fact.endsWith(ends[right]!)).toBe(true);
        }
        expect(seen.size).toBe(Object.keys(expected).length);
    });
});

describe("the fixed sets of Order matters", () =>
{
    it("have the answer that they stand for", () =>
    {
        for (const [wanted, { first, second, u, v }] of Object.entries(fixedArrows))
        {
            const oneLine = Math.abs(Math.abs(Dot(u, v)) - Math.sqrt(Dot(u, u) * Dot(v, v))) < 1e-9;
            expect(oneLine ? "axis" : ReferenceApart(u, first, v, second) < 1e-4 ? "half" : "none").toBe(wanted);
        }
        for (const [wanted, { first, second }] of Object.entries(fixedTotals))
            expect(Math.cos((first + second) * Math.PI / 180)).toBeCloseTo({ start: 1, half: -1, other: -Math.sqrt(0.75) }[wanted]!, 9);
        const [a, b] = [ToQuaternion(zAxis, 90), ToQuaternion(xAxis, 90)];
        for (const [wanted, { from, to }] of Object.entries(fixedSent))
        {
            const [first, second] = [Far(Move(b, Move(a, from)), to) < 1e-9, Far(Move(a, Move(b, from)), to) < 1e-9];
            expect(first && second ? "both" : first ? "BA" : second ? "AB" : "neither").toBe(wanted);
        }
    });
});

describe("the lesson Order matters", () =>
{
    let lesson: OrderLesson;
    beforeEach(() =>
    {
        lesson = new OrderLesson(5);
    });

    it("hides the boxes while a question is open, and the axis while a check is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Angle between the boxes: hidden");
            expect(Labels(lesson)).toEqual(step === "check" ? ["x", "y", "z"] : ["x", "y", "z", "axis"]);
            expect(lesson.BuildScene(lesson.Values()).blocks).toHaveLength(1);
            expect(lesson.Controls().some((group) => group.visible)).toBe(false);
        }
    });

    it("moves both boxes from the start to the same end", () =>
    {
        AdvanceTo(lesson, "test");
        const Boxes = (progress: number) => lesson.BuildScene(lesson.Between(lesson.RestValues(), progress)).blocks.filter(({ filled }) => filled);
        expect(Boxes(0)).toHaveLength(1);
        expect(Boxes(0)[0]!.corners).toEqual(lesson.BuildScene(lesson.Values()).blocks[0]!.corners);
        expect(Boxes(0.5).map(({ look }) => look)).toEqual(["output", "otherOutput"]);
        expect(Boxes(1)).toHaveLength(1);
        // After one turn each, the boxes are 90° and 30° from the start.
        const Direction = (i: number) => Math.atan2(Boxes(0.5)[i]!.corners[1]!.y, Boxes(0.5)[i]!.corners[1]!.x) * 180 / Math.PI;
        expect([Direction(0), Direction(1)].map(Math.round)).toEqual([90, 30]);
        expect(Labels(lesson)).toEqual(["x", "y", "z", "axis", "both orders"]);
        expect(Numbers(lesson)).toBe("Angle between the boxes at the end: 0°\nBoth turns together: 120°");
    });

    it("ends the task only with two turns that move the box", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).toContain("The two turns add to 120°.");
        Put(lesson, 105, -105);
        expect(Panel(lesson)).toContain("The two turns add to 0°. The box is back at its start, in both orders.");
        Put(lesson, 210, 150);
        expect(Panel(lesson)).toContain("The two turns add to 360°. The box is back at its start, in both orders.");
        for (const turns of [[0, 0], [360, 0], [360, -360]])
        {
            Put(lesson, ...turns);
            expect(Panel(lesson)).toContain("each of these turns alone moves nothing");
        }
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “the same axis” on.");
    });

    it("breaks the claim with two axes, and shows the pair that agrees without the hypothesis", () =>
    {
        AdvanceTo(lesson, "break");
        expect(lesson.SetValue(2, 90)).toBe(false);
        lesson.SetHypothesis(false);
        Put(lesson, 90, 90);
        expect(Panel(lesson)).toContain("The two boxes end 120° apart.");
        expect(Labels(lesson)).toEqual(expect.arrayContaining(["first axis", "second axis", "first, then second", "second, then first", "Counterexample"]));
        expect(lesson.SetValue(2, 0)).toBe(false);
        Put(lesson, 180, -180);
        expect(Panel(lesson)).toContain("Two half turns about perpendicular axes agree in both orders. The claim does not promise this.");
        expect(Labels(lesson)).toContain("both orders");
        expect(Labels(lesson)).not.toContain("Counterexample");
        Put(lesson, 360, 75);
        expect(Panel(lesson)).toContain("One of the turns moves nothing");
        lesson.SetHypothesis(true);
        expect(ToState(lesson.Values()).apart).toBe(0);
    });

    it("marks no counterexample before the boxes reach their ends", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        expect(Labels(lesson)).toContain("Counterexample");
        lesson.SetValue(3, 1.5);
        expect(Labels(lesson)).not.toContain("Counterexample");
        expect(Panel(lesson)).toContain("apart.");
    });

    it("draws one box where both orders have the same place", () =>
    {
        const Filled = () => lesson.BuildScene(lesson.Values()).blocks.filter(({ filled }) => filled).length;
        AdvanceTo(lesson, "test");
        Put(lesson, 45, 45);
        lesson.SetValue(3, 0.7);
        expect([Filled(), Labels(lesson).at(-1)]).toEqual([1, "both orders"]);
        lesson.SetHypothesis(false);
        expect(Filled()).toBe(2);
        lesson.SetValue(3, 0);
        expect([Filled(), Labels(lesson).at(-1)]).toEqual([1, "start"]);
    });

    it("has two axes 90° apart for every axis that a repeat draws", () =>
    {
        for (const seed of Seeds(100))
        {
            lesson.Repeat(seed);
            AdvanceTo(lesson, "test");
            lesson.SetHypothesis(false);
            const state = ToState(lesson.Values());
            expect(OrdersApart(state)).toBeGreaterThan(1);
            expect(Dot(SecondAxis(state), state.axis)).toBeCloseTo(0, 9);
        }
    });

    it("calls no case of a check a counterexample", () =>
    {
        for (const seed of Seeds(300))
        {
            const review = new OrderLesson(5);
            review.StartReview(seed, seed + 1);
            review.Commit(0);
            const state = ToState(review.Values());
            expect(review.HypothesisHolds()).toBe(state.apart === 0);
            expect(Labels(review)).not.toContain("Counterexample");
            expect(Labels(review).includes("both orders")).toBe(OrdersAgree(state));
            expect(Numbers(review) + JSON.stringify(review.BuildScene(review.Values()))).not.toMatch(/NaN|null|undefined/);
        }
    });

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([602386487, 926706475]);
    });
});
