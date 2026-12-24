import { beforeEach, describe, expect, it } from "vitest";
import { FormatNumber } from "../src/lesson/Format";
import { Verdict } from "../src/lesson/Question";
import { type CornerQuestion, PoseCheck, PosePrediction } from "../src/quantifier/Questions";
import { QuantifierLesson } from "../src/quantifier/QuantifierLesson";
import { CountInBall, DrawPoints } from "../src/quantifier/Sample";
import { BuildScene } from "../src/quantifier/Scene";
import { CornerDistance, InWords, Locate } from "../src/shapes/Place";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

// A box with five points. Each bit says whether a point has the property of the claim.
type Statement = (world: number) => boolean;

const Count = (world: number) => [0, 1, 2, 3, 4].filter((i) => (world >> i) & 1).length;
const AtLeastOne: Statement = (world) => Count(world) >= 1;
const Most: Statement = (world) => Count(world) >= 3;
const Every: Statement = (world) => Count(world) === 5;
const SampleOfTwo: Statement = (world) => (world & 3) === 3;
const Follows = (known: Statement, result: Statement) => Seeds(32).every((world) => !known(world) || result(world));

// What an answer says about the points that have the property.
function MeaningOf(answer: string): Statement
{
    if (/^(One|At least one) point/.test(answer))
        return AtLeastOne;
    if (answer.startsWith("Most points"))
        return Most;
    if (/^(Every point|An argument that every point)/.test(answer))
        return Every;
    if (/^The \d+ random points /.test(answer))
        return SampleOfTwo;
    expect(answer).toBe("Nothing.");
    return () => true;
}

function RightOf(posed: CornerQuestion): Statement
{
    return MeaningOf(posed.question.answers[posed.question.right]!.text);
}

describe("random points", () =>
{
    it("start with the point that the desktop version draws", () =>
    {
        expect(DrawPoints(1, 1)).toEqual([{ x: 0.21, y: -0.02, z: -0.67 }]);
    });

    it("lie in the box, and a larger count keeps the earlier points", () =>
    {
        for (const drawing of Seeds(100).slice(1))
        {
            const many = DrawPoints(drawing, 200);
            expect(many.every((point) => Locate(point, 1).inBox)).toBe(true);
            expect(DrawPoints(drawing, 10)).toEqual(many.slice(0, 10));
        }
        expect(DrawPoints(1, 1)).not.toEqual(DrawPoints(2, 1));
    });

    it("are counted the same with whole numbers, which need no tolerance", () =>
    {
        const square = (value: number) => Math.round(value * 100) ** 2;
        for (const drawing of Seeds(21).slice(1))
            for (const tenths of Seeds(11).map((i) => i + 10))
            {
                const points = DrawPoints(drawing, 200);
                const expected = points.filter(({ x, y, z }) => square(x) + square(y) + square(z) <= 100 * tenths * tenths).length;
                expect(CountInBall(points, tenths / 10)).toBe(expected);
            }
    });

    it("miss the counterexample that a corner shows", () =>
    {
        for (const drawing of Seeds(100).slice(1))
            expect(CountInBall(DrawPoints(drawing, 200), 1.7)).toBe(200);
        for (const x of [-1, 1])
            for (const y of [-1, 1])
                for (const z of [-1, 1])
                    expect([Locate({ x, y, z }, 1.7).inBall, Locate({ x, y, z }, 1.8).inBall]).toEqual([false, true]);
    });

    it("are never farther than a corner", () =>
    {
        expect(CornerDistance()).toBeCloseTo(Math.sqrt(3), 12);
        const grid = Seeds(21).map((i) => (i - 10) / 10);
        for (const x of grid)
            for (const y of grid)
                for (const z of grid)
                    expect(Locate({ x, y, z }, 1).distance).toBeLessThanOrEqual(CornerDistance());
    });
});

describe("the questions of Every and some", () =>
{
    it("start with the numbers of the design", () =>
    {
        const { question } = PosePrediction(0);
        const fact = "One point in the ball proves “at least one”. The same 100 points are also in a ball of radius 1.7, but the corner (1, 1, 1) is not: its distance is 1.732.";

        expect(question.prompt).toBe("The ball has radius 1.8. A computer drew 100 random points of the box. All 100 are in the ball. What do these 100 points alone prove?");
        expect(question.answers[question.right]?.text).toBe("At least one point of the box is in the ball.");
        expect(Verdict(question, 0)).toBe("Wrong. You treated examples as a proof. " + fact);
        expect(Verdict(question, 1)).toBe("Wrong. You treated a sample as a count of all points. " + fact);
        expect(Verdict(question, 3)).toBe("Wrong. You missed what one example proves. " + fact);
    });

    it("ask in the prediction for the strongest result of the sample", () =>
    {
        const posed = PosePrediction(1);
        expect(Follows(SampleOfTwo, RightOf(posed))).toBe(true);
        for (const answer of posed.question.answers)
            if (Follows(SampleOfTwo, MeaningOf(answer.text)))
                expect(Follows(RightOf(posed), MeaningOf(answer.text))).toBe(true);
    });

    const Checks = (part: string) => Seeds(900).map(PoseCheck).filter(({ question }) => question.prompt.includes(part));
    const LimitOf = ({ question }: CornerQuestion) => Number(question.prompt.match(/(?:at most|farther than) ([\d.]+) from the centre\.”/)![1]);
    const RightText = ({ question }: CornerQuestion) => question.answers[question.right]!.text;
    const farthest = Math.sqrt(3);

    it.each([
        ["“Every point of the box is at most", (limit: number) => limit > farthest, "It is true. An argument about every point shows it.", "It is false. One point shows it."],
        ["“Some point of the box is farther", (limit: number) => limit < farthest, "It is true. One point shows it.", "It is false. An argument about every point shows it."]
    ] as const)("settle the claim %s by the corner", (claim, IsTrue, whenTrue, whenFalse) =>
    {
        const asked = Checks(claim).filter(({ question }) => question.prompt.endsWith("Is the claim true, and what shows it?"));
        const found = [true, false].map((value) => asked.filter((posed) => IsTrue(LimitOf(posed)) === value));
        for (const [posed, text] of [[found[0]!, whenTrue], [found[1]!, whenFalse]] as const)
        {
            expect(posed.length).toBeGreaterThan(80);
            for (const each of posed)
                expect(RightText(each)).toBe(text);
        }
        for (const posed of asked)
        {
            const limit = LimitOf(posed);
            expect(Math.abs(limit - farthest)).toBeGreaterThan(0.05);
            expect(posed.question.fact.startsWith(`The corner ${InWords(posed.numbers.corner)} is 1.732 from the centre, ${limit < farthest ? "farther than" : "within"} ${FormatNumber(limit)}.`)).toBe(true);
            expect(posed.question.fact.includes("No point of the box is farther than a corner")).toBe(limit > farthest);
            expect(posed.question.fact.includes("This one point")).toBe(limit < farthest);
            expect(posed.numbers.radius).toBe(limit);
        }
    });

    it("count the random points of the scene, and let one counterexample decide", () =>
    {
        const asked = Checks("What do these points alone show?");
        for (const posed of asked)
        {
            const { drawing, count } = posed.numbers;
            const limit = LimitOf(posed);
            const near = DrawPoints(drawing, count).filter(({ x, y, z }) => Math.hypot(x, y, z) <= limit + 1e-9).length;
            expect(posed.question.prompt).toContain(`A computer drew ${count} random points of the box. ${near} of them are at most`);
            expect(RightText(posed)).toBe(near < count ? "The claim is false." : "Neither. These points leave the claim open.");
            expect(posed.numbers.radius).toBe(limit);
            if (near < count)
                expect(posed.question.fact).toBe(`Counterexamples among the ${count} points: ${count - near}. One is enough.`);
            else
                expect(posed.question.fact.endsWith(limit < farthest ? `farther than ${FormatNumber(limit)}. This one point ends the claim.` : "so an argument proves the claim.")).toBe(true);
        }
        expect(new Set(asked.map(LimitOf)).size).toBe(6);
    });

    it("state facts that agree with their numbers", () =>
    {
        for (const seed of Seeds(500))
            for (const [{ numbers }, inBall] of [[PosePrediction(seed), true], [PoseCheck(seed), undefined]] as const)
            {
                const place = Locate(numbers.corner, numbers.radius);
                expect([place.reach, place.distance, place.inBall]).toEqual([1, CornerDistance(), inBall ?? numbers.radius > farthest]);
                expect(CountInBall(DrawPoints(numbers.drawing, numbers.count), 1.7)).toBe(numbers.count);
            }
    });
});

describe("the scene of Every and some", () =>
{
    const Count = (texts: string[]) => texts.filter((text) => text === "Counterexample").length;
    const Texts = (at: number, radius: number, points = DrawPoints(1, 200)) => BuildScene({ x: at, y: at, z: at }, radius, points, true).labels.map((label) => label.text);

    it("marks one counterexample, however many points are outside", () =>
    {
        expect(CountInBall(DrawPoints(1, 200), 1)).toBeLessThan(199);
        expect(Count(Texts(1, 1.7))).toBe(1);
        expect(Count(Texts(0, 1))).toBe(1);
        expect(Count(Texts(1, 1))).toBe(1);
        expect(Count(Texts(1, 1.8))).toBe(0);
        expect(Texts(1, 1.8)).toContain("point");
    });

    it("draws every random point, and the outside ones as counterexamples", () =>
    {
        const points = DrawPoints(1, 200);
        const looks = BuildScene({ x: 0, y: 0, z: 0 }, 1, points, true).spheres.map((sphere) => sphere.look);

        expect(looks.filter((look) => look === "counterexample").length).toBe(200 - CountInBall(points, 1));
        // The points inside, and the point of the learner.
        expect(looks.filter((look) => look === "point").length).toBe(CountInBall(points, 1) + 1);
    });

    it("leaves no trace of hidden points", () =>
    {
        expect(BuildScene({ x: 1, y: 1, z: 1 }, 1.8, DrawPoints(1, 200), false)).toEqual(BuildScene({ x: 0, y: 0, z: 0 }, 1.8, [], false));
    });
});

describe("the lesson Every and some", () =>
{
    let lesson: QuantifierLesson;
    beforeEach(() =>
    {
        lesson = new QuantifierLesson(5);
    });

    it("hides every point while a question is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            // The ball of a check would show whether it reaches the corners.
            expect(lesson.Controls().filter((group) => group.visible).map((group) => group.title)).toEqual(step === "check" ? [] : ["Ball"]);
            expect(lesson.BuildScene(lesson.Values()).spheres.length).toBe(step === "check" ? 0 : 1);
            expect(Numbers(lesson)).toBe("Points: hidden");
        }
        lesson.Commit(0);
        expect(lesson.Controls().every((group) => group.visible)).toBe(true);
    });

    it("shows the points of the question in the test step", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Numbers(lesson)).toBe(["Random: 100 of 100 in the ball", "Point in the ball: yes", "Distance 0.539. Radius 1.8.",
            "“Every point is in the ball”: not broken here", "“Some point is outside the ball”: not shown here"].join("\n"));
        expect(lesson.SetValue(4, 200) && lesson.SetValue(5, 99)).toBe(true);
        expect(Numbers(lesson)).toContain("Random: 200 of 200 in the ball");
    });

    it("ends the task at a corner", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Panel(lesson)).toContain("The point is 0.539 from the centre. Another point of the box is farther.");
        Put(lesson, 1, 1, 0.9);
        expect(Panel(lesson)).toContain("Another point of the box is farther.");
        Put(lesson, -1, 1, -1);
        expect(Panel(lesson)).toContain("The point is at a corner, 1.732 from the centre. No point of the box is farther. The ball reaches 1.8, so this one point decides for all.");
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “the ball reaches the corners” on.");
    });

    it("keeps the radius in agreement with the hypothesis, and the random points of the learner", () =>
    {
        AdvanceTo(lesson, "break");
        expect(lesson.SetValue(3, 1.7)).toBe(false);
        expect(lesson.SetValue(4, 150) && lesson.SetValue(5, 42)).toBe(true);
        lesson.SetHypothesis(false);
        expect(lesson.Values()).toEqual([1, 1, 1, 1.7, 150, 42]);
        expect(lesson.SetValue(3, 1.8)).toBe(false);
        lesson.SetHypothesis(true);
        expect(lesson.Values()).toEqual([1, 1, 1, 1.8, 150, 42]);
    });

    it("ends with a corner the claim that all random points obey", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);

        expect(Panel(lesson)).toContain("100 of 100 random points are in the ball. The point (1, 1, 1) is outside: its distance is 1.732 and the radius is 1.7.");
        expect(Panel(lesson)).toContain("The proposition is still true: this ball does not reach the corners.");
        expect(Panel(lesson)).toContain("“For every radius, every point of the box is in the ball.”");
        expect(Numbers(lesson)).toContain("“Every point is in the ball”: broken here\n“Some point is outside the ball”: shown here");
    });

    it("also accepts a random point outside, and does not let agreeing points rescue the claim", () =>
    {
        AdvanceTo(lesson, "break");
        lesson.SetHypothesis(false);
        Put(lesson, 0, 0, 0);
        expect(Panel(lesson)).toContain("The corners are still outside, so “every point is in the ball” is still false.");
        expect(Panel(lesson)).not.toContain("The claim no longer promises this.");
        lesson.SetValue(3, 1);
        expect(Panel(lesson)).toMatch(/Random points outside the ball: \d+ of 100\. One is enough\./);
    });

    it("never moves through other drawings", () =>
    {
        AdvanceTo(lesson, "test");
        expect(lesson.SetValue(4, 200) && lesson.SetValue(5, 57) && lesson.SetValue(0, 0.7)).toBe(true);
        const from = [...lesson.Values()];
        lesson.Next();

        expect(lesson.Between(from, 0.5)[0]).toBeCloseTo(0.5, 9);
        expect(lesson.Between(from, 1)).toEqual(lesson.Values());
        for (const progress of [0, 0.3, 0.9])
            expect(lesson.Between(from, progress).slice(4)).toEqual([100, 1]);
    });

    it("judges no claim beside the last verdict", () =>
    {
        AdvanceTo(lesson, "complete");
        expect(Numbers(lesson)).toContain("Distance 1.732.");
        expect(Numbers(lesson)).not.toContain("here");
        expect(lesson.RestValues()).toEqual([0.3, 0.2, 0.4, ...lesson.Values().slice(3)]);
    });

    it("shows after a check the ball of its claim, and the points that the question counted", () =>
    {
        for (const seed of Seeds(200))
        {
            const review = new QuantifierLesson(5);
            review.StartReview(seed, seed + 1);
            const { prompt } = review.Runner().OpenQuestion()!;
            review.Commit(0);
            const limit = Number(prompt.match(/(?:at most|farther than) ([\d.]+) from the centre/)![1]);
            expect(review.Values()[3]).toBe(limit);
            expect(review.HypothesisHolds()).toBe(limit > Math.sqrt(3));
            const labels = Labels(review);
            expect(labels.includes("Example")).toBe(limit < Math.sqrt(3) && prompt.includes("“Some point"));
            expect(labels.includes("Counterexample")).toBe(limit < Math.sqrt(3) && prompt.includes("“Every point"));
            const looks = review.BuildScene(review.Values()).spheres.map((sphere) => sphere.look);
            expect(looks.includes("counterexample")).toBe(labels.includes("Counterexample"));
            const counted = prompt.match(/drew (\d+) random points of the box\. (\d+) of them/);
            if (counted)
                expect(Numbers(review)).toContain(`Random: ${counted[2]} of ${counted[1]} in the ball`);
        }
    });

    it("calls the corner a counterexample in the break step, whatever the check asks", () =>
    {
        for (const seed of Seeds(20))
        {
            const other = new QuantifierLesson(seed);
            AdvanceTo(other, "break");
            other.SetHypothesis(false);
            expect(Labels(other)).toContain("Counterexample");
        }
    });

    it("computes the corner of its embedded use", () =>
    {
        expect(lesson.text.keep.embeddedUse).toContain("The corner (2, 2, 2) gives 3.464 g and does not fit.");
    });
});
