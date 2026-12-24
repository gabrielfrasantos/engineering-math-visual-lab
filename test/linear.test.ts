import { beforeEach, describe, expect, it } from "vitest";
import { FormatNumber } from "../src/lesson/Format";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { LinearLesson } from "../src/linear/LinearLesson";
import { Apply, type Map3, Predict, ToState } from "../src/linear/Map";
import { FixedSign, PoseCheck, PosePrediction } from "../src/linear/Questions";
import { FromColumns, type Matrix, ToColumns } from "../src/shapes/Matrix";
import { InWords } from "../src/shapes/Place";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

const start = [2, 1, 1, 1, -1, 0, 0.5, 0.5, 0.5, 0, 0, 1, 0];
const quarterTurn = [0, -1, 0, 1, 0, 0, 0, 0, 1];
const Point = (x: number, y: number, z: number): Vector3 => ({ x, y, z });
const Minus = (a: Vector3, b: Vector3) => Point(a.x - b.x, a.y - b.y, a.z - b.z);
const Size = ({ x, y, z }: Vector3) => Math.hypot(x, y, z);
const Same = (a: Vector3, b: Vector3) => Size(Minus(a, b)) < 1e-9;

// The reference: the sum of the images, each one as many times as the arrow goes along its axis.
function Combine(images: readonly Vector3[], times: Vector3): Vector3
{
    const weights = [times.x, times.y, times.z];
    const sum = (axis: "x" | "y" | "z") => images.reduce((total, image, i) => total + weights[i]! * image[axis], 0);
    return Point(sum("x"), sum("y"), sum("z"));
}

function PointsIn(text: string): Vector3[]
{
    return [...text.matchAll(/\((−?[\d.]+), (−?[\d.]+), (−?[\d.]+)\)/g)].map((match) =>
    {
        const [x, y, z] = match.slice(1).map((number) => Number(number.replace("−", "-"))) as [number, number, number];
        return Point(x, y, z);
    });
}

function RightText({ question }: PosedQuestion): string
{
    return question.answers[question.right]!.text;
}

describe("a map", () =>
{
    const matrix: Matrix = [1, -1, 0, 0.5, 0.5, 0.5, 0, 0, 1];

    it("writes the three images as columns", () =>
    {
        const images = [Point(1, 2, 3), Point(4, 5, 6), Point(7, 8, 9)] as const;
        expect(FromColumns(images)).toEqual([1, 4, 7, 2, 5, 8, 3, 6, 9]);
        expect(ToColumns(FromColumns(images))).toEqual(images);
    });

    it("keeps the images of the basis arrows, whatever the lift", () =>
    {
        for (const lift of [0, 0.1, 0.5, 1])
            [Point(1, 0, 0), Point(0, 1, 0), Point(0, 0, 1)].forEach((arrow, i) => expect(Same(Apply({ matrix, lift }, arrow), ToColumns(matrix)[i]!)).toBe(true));
    });

    // The definition of linear, for sums and for multiples.
    it("is linear exactly when it does not lift the origin", () =>
    {
        const arrows = [Point(2, 1, 1), Point(-1, 0.5, 2), Point(0, 0, 0), Point(1, -1, 1)];
        const Keeps = (map: Map3) => arrows.every((u) => arrows.every((v) =>
            Same(Apply(map, Point(u.x + v.x, u.y + v.y, u.z + v.z)), Combine([Apply(map, u), Apply(map, v)], Point(1, 1, 0))) && Same(Apply(map, Point(2 * u.x, 2 * u.y, 2 * u.z)), Combine([Apply(map, u)], Point(2, 0, 0)))));
        expect([0, 0.1, 1].map((lift) => Keeps({ matrix, lift }))).toEqual([true, false, false]);
        expect(Apply({ matrix, lift: 0.5 }, Point(0, 0, 0))).toEqual(Point(0, 0, 0.5));
    });

    it("sends an arrow where the columns predict, or away from it by the lift", () =>
    {
        for (const arrow of [Point(2, 1, 1), Point(0, 0, 0), Point(1, -1, 1), Point(-2, 0.5, 0)])
        {
            const predicted = Combine(ToColumns(matrix), arrow);
            expect(Same(Predict({ matrix, lift: 0.5 }, arrow), predicted)).toBe(true);
            expect(Size(Minus(Apply({ matrix, lift: 0.5 }, arrow), predicted))).toBeCloseTo(0.5 * Math.abs(1 - arrow.x - arrow.y - arrow.z), 12);
        }
    });
});

describe("the prediction of A matrix moves space", () =>
{
    it("starts with the numbers of the design", () =>
    {
        const { values, question } = PosePrediction(0);
        expect(values).toEqual(start);
        expect(question.prompt).toBe("A linear map sends (1, 0, 0) to (1, 0.5, 0), (0, 1, 0) to (−1, 0.5, 0) and (0, 0, 1) to (0, 0.5, 1). Where does it send (2, 1, 1)?");
        expect(question.answers.map(({ text }) => text).sort()).toEqual(["(0, 1.5, 1).", "(1, 2, 1).", "(2, 0.5, 1).", "Nobody can tell from these three images."]);
        expect(Verdict(question, 3)).toBe("Wrong. You treated each arrow as a case of its own. " +
            "(2, 1, 1) is 2 · e₁ + 1 · e₂ + 1 · e₃, and a linear map keeps sums and multiples. Its image is 2 · (1, 0.5, 0) + 1 · (−1, 0.5, 0) + 1 · (0, 0.5, 1) = (1, 2, 1).");
    });

    it("marks the sum of the images, and no other listed point is right", () =>
    {
        const places = new Set<number>();
        for (const seed of Seeds(500))
        {
            const { question } = PosePrediction(seed);
            const [, first, , second, , third, arrow] = PointsIn(question.prompt) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
            const image = Combine([first, second, third], arrow);
            const points = question.answers.slice(0, 3).map((answer) => PointsIn(answer.text)[0]!);
            expect(points.map((point) => Same(point, image))).toEqual([0, 1, 2].map((i) => i === question.right));
            expect(new Set(points.map(InWords)).size).toBe(3);
            expect(points.some((point) => Same(point, Combine([first, second, third], Point(1, 1, 1))))).toBe(true);
            expect(points.some((point) => Same(point, Point(arrow.x * first.x, arrow.y * second.y, arrow.z * third.z)))).toBe(true);
            places.add(question.right);
        }
        expect(places.size).toBe(3);
    });
});

describe("the checks of A matrix moves space", () =>
{
    const Checks = (part: string) => Seeds(1500).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));

    it("ask three questions", () =>
        expect(Checks("Is the map linear?").length + Checks("positive, zero or negative?").length + Checks("Do these two images decide").length).toBe(1500));

    it("call a map possibly linear exactly when its fourth image fits", () =>
    {
        const found = [0, 0];
        for (const posed of Checks("Is the map linear?"))
        {
            const [, first, , second, , third, arrow, image] = PointsIn(posed.question.prompt) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
            const fits = Same(Combine([first, second, third], arrow), image);
            expect(RightText(posed)).toBe(fits ? "It can be linear. The four images fit, but they do not prove it." : "No. The last image does not fit the first three.");
            expect(posed.breaks).toBe(!fits);
            const { map } = ToState(posed.values);
            expect(Same(Apply(map, arrow), image)).toBe(true);
            expect(posed.question.fact).toContain(`= ${InWords(Combine([first, second, third], arrow))}.`);
            if (!fits)
                expect(posed.question.fact).toContain(`it lifts the origin to ${InWords(Apply(map, Point(0, 0, 0)))}.`);
            found[Number(fits)]! += 1;
        }
        expect(Math.min(...found)).toBeGreaterThan(180);
    });

    it("read the sign of the asked coordinate", () =>
    {
        const found = new Map<string, number>();
        for (const posed of Checks("positive, zero or negative?"))
        {
            const [, first, , second, , third, arrow] = PointsIn(posed.question.prompt) as [Vector3, Vector3, Vector3, Vector3, Vector3, Vector3, Vector3];
            const axis = posed.question.prompt.match(/Is the ([xyz]) of the image of/)![1] as "x" | "y" | "z";
            const value = Combine([first, second, third], arrow)[axis];
            expect(RightText(posed)).toBe(value > 0 ? "Positive." : value < 0 ? "Negative." : "Zero.");
            expect(posed.question.fact.endsWith(`= ${FormatNumber(value)}.`)).toBe(true);
            // Only a mistake that gives the chosen sign is named.
            const mistakes = { "You added the images once each.": first[axis] + second[axis] + third[axis], "You judged by the arrow. The map moves it.": arrow[axis] };
            for (const [misconception, sum] of Object.entries(mistakes))
                posed.question.answers.filter((answer) => answer.misconception === misconception).forEach(({ text }) => expect(text).toBe(sum > 0 ? "Positive." : sum < 0 ? "Negative." : "Zero."));
            found.set(axis + RightText(posed), (found.get(axis + RightText(posed)) ?? 0) + 1);
        }
        expect(found.size).toBe(9);
        expect(Math.min(...found.values())).toBeGreaterThan(30);
    });

    it("have a fixed set for each axis and sign", () =>
    {
        for (const axis of ["x", "y", "z"] as const)
            for (const wanted of [-1, 0, 1])
            {
                const { arrow, map } = FixedSign(axis, wanted);
                const image = Combine(ToColumns(map.matrix), arrow);
                expect(Math.sign(image[axis])).toBe(wanted);
                expect(Size(image)).toBeGreaterThan(0.4);
                expect(Size(image)).toBeLessThan(2.61);
            }
    });

    // The reference: three arrows in one plane span no volume, so the third one is a sum of multiples of the two others.
    it("decide an image exactly when the arrow is a sum of multiples of the known arrows", () =>
    {
        const found = [0, 0];
        for (const posed of Checks("Do these two images decide"))
        {
            const [known, image, other, otherImage, arrow] = PointsIn(posed.question.prompt) as [Vector3, Vector3, Vector3, Vector3, Vector3];
            const volume = known.x * (other.y * arrow.z - other.z * arrow.y) - known.y * (other.x * arrow.z - other.z * arrow.x) + known.z * (other.x * arrow.y - other.y * arrow.x);
            expect(RightText(posed).startsWith("Yes")).toBe(volume === 0);
            const { map } = ToState(posed.values);
            expect(Same(Predict(map, known), image) && Same(Predict(map, other), otherImage)).toBe(true);
            expect(Same(arrow, known) || Same(arrow, other)).toBe(false);
            // Neither answer shows in the zeros of the arrow: it always has one.
            expect([arrow.x, arrow.y, arrow.z].filter((times) => times === 0)).toHaveLength(1);
            if (volume === 0)
            {
                // The numbers in front of the two known arrows build the asked arrow.
                const recipe = posed.question.fact.split(". Its image")[0]!;
                const parts = [...recipe.matchAll(/\(?(−?\d+)\)? · (\([^)]*\))/g)].map((part) => ({ times: Number(part[1]!.replace("−", "-")), of: PointsIn(part[2]!)[0]! }));
                expect(parts.every(({ of }) => Same(of, known) || Same(of, other))).toBe(true);
                expect(Same(parts.reduce((sum, { times, of }) => Combine([sum, of], Point(1, times, 0)), Point(0, 0, 0)), arrow)).toBe(true);
                expect(Same(PointsIn(posed.question.fact).at(-1)!, Combine(ToColumns(map.matrix), arrow))).toBe(true);
            }
            else
            {
                const axis = (["x", "y", "z"] as const).find((each) => known[each] === 0 && other[each] === 0)!;
                expect(posed.question.fact).toContain(`${InWords(arrow)} goes ${FormatNumber(arrow[axis])} along the ${axis} axis.`);
                expect(posed.question.fact).toContain(`so nothing tells where e${{ x: "₁", y: "₂", z: "₃" }[axis]} goes.`);
            }
            found[Number(volume === 0)]! += 1;
        }
        expect(Math.min(...found)).toBeGreaterThan(180);
    });

    it("shows each image inside the start view, and off the origin", () =>
    {
        for (const { values } of [...Seeds(1500).map(PoseCheck), ...Seeds(500).map(PosePrediction)])
        {
            const { arrow, map } = ToState(values);
            const sizes = [Apply(map, arrow), Predict(map, arrow), ...ToColumns(map.matrix)].map(Size);
            expect(Math.min(...sizes)).toBeGreaterThan(0.4);
            expect(Math.max(...sizes)).toBeLessThan(2.61);
            expect(values.slice(3, 12).every((entry) => Math.abs(entry) <= 1)).toBe(true);
        }
    });

    it("state only true sums in their facts", () =>
    {
        let sums = 0;
        for (const { question } of Seeds(1500).map(PoseCheck))
            for (const [, left, right] of question.fact.matchAll(/((?:\(?−?[\d.]+\)? · \([^)]*,[^)]*\)(?: \+ )?)+) = (\([^)]*\))/g))
            {
                const parts = [...left!.matchAll(/\(?(−?[\d.]+)\)? · (\([^)]*,[^)]*\))/g)];
                const total = Combine(parts.map((part) => PointsIn(part[2]!)[0]!), Point(...(parts.map((part) => Number(part[1]!.replace("−", "-"))).concat(0, 0).slice(0, 3) as [number, number, number])));
                expect(Same(total, PointsIn(right!)[0]!), question.fact).toBe(true);
                ++sums;
            }
        expect(sums).toBeGreaterThan(600);
    });
});

describe("the lesson A matrix moves space", () =>
{
    let lesson: LinearLesson;
    beforeEach(() =>
    {
        lesson = new LinearLesson(5);
    });

    it("shows arrows on a still floor, and no image, while a question is open", () =>
    {
        const Floor = () => lesson.BuildScene(lesson.Values()).links.filter(({ look }) => look !== "point");
        const floor = Floor();
        expect(floor.every(({ from, to, look }) => from.z === 0 && to.z === 0 && look === "input")).toBe(true);
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Image of p: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z", "e₁", "e₂", "e₃", "p"]);
            expect(Floor()).toEqual(floor);
            expect(lesson.Controls().some((group) => group.visible)).toBe(false);
        }
    });

    it("moves the floor from its place to its image", () =>
    {
        AdvanceTo(lesson, "test");
        const Floor = (values: readonly number[]) => lesson.BuildScene(values).links.filter(({ look }) => look === "output").map(({ from, to }) => [from, to]);
        const rest = Floor(lesson.RestValues());
        expect(rest).toHaveLength(10);
        expect(rest.flat().every(({ z }) => z === 0)).toBe(true);
        const { map } = ToState(lesson.Values());
        expect(Floor(lesson.Values())).toEqual(rest.map((line) => line.map((end) => Combine(ToColumns(map.matrix), end))));
        expect(ToState(lesson.RestValues()).arrow).toEqual(ToState(lesson.Values()).arrow);
    });

    it("measures the image, the prediction and the origin", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Numbers(lesson)).toBe("p (2, 1, 1)\nImage of p (1, 2, 1)\nThe columns predict (1, 2, 1)\nImage of the origin (0, 0, 0)");
        expect(Labels(lesson)).toEqual(["x", "y", "z", "f(e₁)", "f(e₂)", "f(e₃)", "f(p)"]);
    });

    it("ends the task with the quarter turn, and names the rows that stand in the columns", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).not.toContain("This is the quarter turn.");
        Put(lesson, 2, 1, 1, ...quarterTurn);
        expect(Panel(lesson)).toContain("This is the quarter turn.");
        expect(Numbers(lesson)).toContain("Image of p (−1, 2, 1)");
        Put(lesson, 2, 1, 1, 0, 1, 0, -1, 0, 0, 0, 0, 1);
        expect(Panel(lesson)).toContain("This turns the other way: it sends e₁ to (0, −1, 0).");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “linear” on.");
    });

    it("breaks the claim while the three images stay", () =>
    {
        AdvanceTo(lesson, "break");
        expect(lesson.SetValue(12, 0.5)).toBe(false);
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("The columns predict (1, 2, 1). The image of p is (1, 2, −0.5).");
        expect(Panel(lesson)).toContain("The map now lifts the origin to (0, 0, 0.5). The lift does not move the images of e₁, e₂ and e₃.");
        expect(Labels(lesson)).toEqual(expect.arrayContaining(["f(e₁)", "predicted", "f(p)", "Counterexample"]));
        expect(lesson.SetValue(12, 0)).toBe(false);
        lesson.SetHypothesis(true);
        expect(lesson.Values()).toEqual(start);
    });

    it("asks for another arrow when the broken map hits the prediction", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        Put(lesson, 1.5, -1, 0.5);
        expect(Panel(lesson)).toContain("The numbers of this arrow add to 1, so the columns still predict its image.");
        expect(Labels(lesson)).not.toContain("Counterexample");
        Put(lesson, 0, 0, 0);
        expect(Panel(lesson)).toContain("The columns predict (0, 0, 0). The image of p is (0, 0, 0.5).");
        expect(Labels(lesson)).toContain("Counterexample");
    });

    it("shows after a check the images of its question, and calls none a counterexample", () =>
    {
        for (const seed of Seeds(300))
        {
            const review = new LinearLesson(5);
            review.StartReview(seed, seed + 1);
            const { prompt } = review.Runner().OpenQuestion()!;
            review.Commit(0);
            const { map } = ToState(review.Values());
            expect(review.HypothesisHolds()).toBe(map.lift === 0);
            const images = prompt.includes("Do these two") ? [] : [1, 3, 5].map((i) => PointsIn(prompt)[i]!);
            images.forEach((image, i) => expect(ToColumns(map.matrix)[i]).toEqual(image));
            expect(Labels(review)).not.toContain("Counterexample");
            expect(Labels(review).includes("predicted")).toBe(map.lift !== 0);
        }
    });

    it("draws no arrow and no leg without a length", () =>
    {
        AdvanceTo(lesson, "test");
        for (const values of [[0, 0, 0, ...Array<number>(9).fill(0)], [0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1], [2, 1, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1]])
        {
            Put(lesson, ...values);
            const { arrows, links } = lesson.BuildScene(lesson.Values());
            expect(arrows.every(({ from, to }) => Size(Minus(to, from)) > 0)).toBe(true);
            expect(links.filter(({ look }) => look === "point").every(({ from, to }) => Size(Minus(to, from)) > 0)).toBe(true);
        }
    });

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([591399280, 2398570328]);
    });
});
