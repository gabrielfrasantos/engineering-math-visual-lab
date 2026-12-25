import { beforeEach, describe, expect, it } from "vitest";
import { type PosedQuestion, Verdict } from "../src/lesson/Question";
import type { Vector3 } from "../src/lesson/Scene";
import { FittingTurn, ToState } from "../src/singular/Frame";
import { CaseOf, fixedCounts, fixedKinds, fixedStretchings, KindOf, LongestOf, PoseCheck, PosePrediction } from "../src/singular/Questions";
import { SingularLesson } from "../src/singular/SingularLesson";
import { FromImages } from "../src/shapes/Matrix";
import { AdvanceTo, Labels, Numbers, Panel, Put, Seeds } from "./Helpers";

type Three = [Vector3, Vector3, Vector3];
const Point = (x: number, y: number, z: number): Vector3 => ({ x, y, z });
const Dot = (a: Vector3, b: Vector3) => a.x * b.x + a.y * b.y + a.z * b.z;
const Plus = (a: Vector3, b: Vector3) => Point(a.x + b.x, a.y + b.y, a.z + b.z);
const Times = (c: number, a: Vector3) => Point(c * a.x, c * a.y, c * a.z);
const Size = (a: Vector3) => Math.hypot(a.x, a.y, a.z);
const Far = (a: Vector3, b: Vector3) => Size(Plus(a, Times(-1, b)));
const NumbersIn = (text: string) => [...text.matchAll(/−?\d+(\.\d+)?/g)].map(([number]) => Number(number.replace("−", "-")));
const RightText = ({ question }: PosedQuestion) => question.answers[question.right]!.text;
const axes: Three = [Point(1, 0, 0), Point(0, 1, 0), Point(0, 0, 1)];
const names = ["u", "v", "w"];
const pairs = [[0, 1], [0, 2], [1, 2]] as const;

// The reference for an image: a dot product with each row.
const ImageOf = (m: readonly number[], p: Vector3) => Point(...[0, 3, 6].map((i) => Dot(Point(m[i]!, m[i + 1]!, m[i + 2]!), p)) as [number, number, number]);
const AngleOf = (a: Vector3, b: Vector3) => Math.acos(Dot(a, b) / Size(a) / Size(b)) * 180 / Math.PI;
const CountOf = (images: Three) => pairs.filter(([i, j]) => Math.abs(Dot(images[i], images[j])) < 1e-9).length;

// The arrows and the images that the prompt names.
function Given(prompt: string): { arrows: Three; images: Three }
{
    const found = [...prompt.matchAll(/\((.*?)\) to \((.*?)\)/g)].map((match) => [match[1]!, match[2]!].map((text) => Point(...NumbersIn(text) as [number, number, number])));
    expect(found.length).toBe(3);
    return { arrows: found.map(([arrow]) => arrow) as Three, images: found.map(([, image]) => image) as Three };
}

// The largest factor of all arrows, from a walk over the ball.
function LargestFactor(m: readonly number[]): number
{
    let arrow = Point(0.48, 0.6, 0.64);
    for (let i = 0; i < 400; ++i)
    {
        const image = ImageOf(m, arrow);
        const back = Point(...[0, 1, 2].map((j) => m[j]! * image.x + m[j + 3]! * image.y + m[j + 6]! * image.z) as [number, number, number]);
        arrow = Times(1 / Size(back), back);
    }
    return Size(ImageOf(m, arrow));
}

function TurnBy(degrees: number): Three
{
    const angle = degrees * Math.PI / 180;
    return [Point(Math.cos(angle), Math.sin(angle), 0), Point(-Math.sin(angle), Math.cos(angle), 0), axes[2]];
}

function Shares(posed: readonly PosedQuestion[]): Map<string, number>
{
    const shares = new Map<string, number>();
    for (const each of posed)
        shares.set(RightText(each), (shares.get(RightText(each)) ?? 0) + 1 / posed.length);
    return shares;
}

describe("the fixed sets of Turn, stretch, turn", () =>
{
    it("have the answer that they stand for", () =>
    {
        expect(Object.values(fixedCounts).map((images) => CountOf([...images]))).toEqual([0, 1, 2, 3]);
        expect(Object.values(fixedKinds).map((images) => KindOf(images))).toEqual(["every", "these", "others"]);
        // One other length is enough, whichever image has it.
        for (const i of [0, 1, 2])
            expect(KindOf(axes.map((axis, j) => (i === j ? Times(2, axis) : axis)) as Three)).toBe("these");
        expect(Object.values(fixedStretchings).map((stretching) => CaseOf(stretching))).toEqual(["perpendicular", "third", "none"]);
        expect(Object.values(fixedStretchings).map((stretching) => LongestOf(stretching))).toEqual([2, 2, 3]);
    });

    it("leave no longest axis open", () =>
    {
        const { arrows, images } = fixedStretchings.none;
        const Outside = (factor: number) => LongestOf({ arrows, images: [images[0], images[1], Times(factor, images[2])] });
        // The largest factor in the plane of the slanted pair is 1.618, and the largest given one is 1.414.
        expect([1, 1.3, 1.5, 1.7, 1.8].map(Outside)).toEqual([3, 3, undefined, undefined, 2]);
        expect(LongestOf({ arrows, images: [images[0], Point(1, 1, 1), images[2]] })).toBeUndefined();
        expect(LongestOf({ arrows, images: [Point(0, 2, 0), Point(2, 0, 0), Point(0, 0, 1)] })).toBeUndefined();
    });
});

describe("the prediction of Turn, stretch, turn", () =>
{
    it("starts with the question of the design", () =>
    {
        const { question } = PosePrediction(0);
        expect(question.prompt).toBe("The matrix A sends u (1, 0, 0) to (0.4, −0.8, 0), v (0, 1, 0) to (0.8, 1.2, 0) and w (0, 0, 1) to (0, 0, 0.5). The angle between A u and A v is 119.7°. A w is perpendicular to both. Now u and v turn together about w, by up to 90°. At which turn are A u and A v perpendicular?");
        const none = question.answers.findIndex(({ text }) => text === "At no turn.");
        expect(Verdict(question, none)).toBe("Wrong. You took one pair of arrows for every pair. After 90°, u is in the old place of v, and v points against the old u. So the angle goes from 119.7° to 60.3°. It changes without jumps, so it is 90° on the way.");
        expect(question.answers.at(-1)!.text).toBe("Nobody can tell without a test of each turn.");
    });

    it("draws a matrix whose fitting turn is one step of the slider", () =>
    {
        const prompts = new Set<string>();
        const turns = new Set<number>();
        for (const seed of Seeds(400))
        {
            const posed = PosePrediction(seed);
            const { matrix, turn } = ToState(posed.values);
            const { arrows, images } = Given(posed.question.prompt);
            arrows.forEach((arrow, i) => expect(Far(ImageOf(matrix, arrow), images[i]!)).toBeLessThan(1e-9));
            expect(turn).toBe(0);
            expect(RightText(posed)).toBe("At some turn between 0° and 90°.");

            const [start, end] = NumbersIn(posed.question.fact).slice(1, 3) as [number, number];
            expect(NumbersIn(posed.question.prompt)[18]).toBe(start);
            expect(start).toBeCloseTo(AngleOf(images[0], images[1]), 1);
            expect(end).toBeCloseTo(AngleOf(images[1], Times(-1, images[0])), 1);
            expect(Math.abs(start - 90)).toBeGreaterThan(18);
            expect(Math.abs(Dot(images[0], images[2])) + Math.abs(Dot(images[1], images[2]))).toBeLessThan(1e-9);

            // One turn fits, and only one: the text calls no other turn right.
            const fits = Array.from({ length: 37 }, (_, i) => 2.5 * i).filter((each) => CountOf(TurnBy(each).map((arrow) => ImageOf(matrix, arrow)) as Three) === 3);
            expect(fits.length).toBe(1);
            expect(FittingTurn(ToState(posed.values))).toBeCloseTo(fits[0]!, 9);
            turns.add(fits[0]!);
            prompts.add(posed.question.prompt);
            // A mirror is no turn, so the text of the test step would be wrong.
            expect(Dot(Point(images[0].y * images[1].z - images[0].z * images[1].y, images[0].z * images[1].x - images[0].x * images[1].z, images[0].x * images[1].y - images[0].y * images[1].x), images[2])).toBeGreaterThan(0);
        }
        expect([...turns].sort()).toEqual([22.5, 45, 67.5]);
        expect(prompts.size).toBeGreaterThan(200);
    });
});

describe("the checks of Turn, stretch, turn", () =>
{
    const all = Seeds(1500).map(PoseCheck);
    const Checks = (part: string) => all.filter(({ question }) => question.prompt.includes(part));
    const counts = Checks("How many of the three pairs of images are perpendicular?");
    const kinds = Checks("Which three perpendicular arrows stay perpendicular?");
    const longest = Checks("Where is the longest axis of the stretched ball?");

    it("ask three questions about the arrows and images that the scene shows", () =>
    {
        expect(counts.length + kinds.length + longest.length).toBe(1500);
        expect(Math.min(counts.length, kinds.length, longest.length)).toBeGreaterThan(400);
        for (const { question, values, breaks } of all)
        {
            const { arrows, images } = Given(question.prompt);
            const state = ToState(values);
            expect([state.turn, breaks]).toEqual([0, undefined]);
            expect(CountOf(arrows)).toBe(3);
            arrows.forEach((arrow, i) => expect(Far(arrow, state.arrows[i]!) + Far(ImageOf(state.matrix, arrow), images[i]!)).toBeLessThan(1e-9));
            expect(images.every((image) => Size(image) <= 2.6)).toBe(true);
        }
        expect(new Set(all.map(({ question }) => question.prompt)).size).toBeGreaterThan(1200);
    });

    it("count the right angles between the images", () =>
    {
        const words = ["None.", "One.", "Two.", "All three."];
        let withZero = 0;
        for (const each of counts)
        {
            const { images } = Given(each.question.prompt);
            const { fact, answers, right } = each.question;
            const hasZero = images.some((image) => Size(image) === 0);
            withZero += Number(hasZero);
            expect(answers.map(({ text }) => text)).toEqual(words);
            expect(right).toBe(CountOf(images));
            NumbersIn(fact.split(". ")[0]!).forEach((number, i) => expect(number).toBeCloseTo(Dot(images[pairs[i]![0]], images[pairs[i]![1]]), 2.9));
            expect(fact.includes("The zero arrow counts as perpendicular to every arrow.")).toBe(hasZero);
            expect(fact.endsWith("So u, v and w stay perpendicular.")).toBe(right === 3);
            answers.forEach(({ misconception }, i) =>
                expect(misconception).toBe(i === right ? "" : i > right ? "You counted a pair whose dot product is not 0." : hasZero && i === right - 2 ? "You left out the zero arrow." : "You missed a pair with the dot product 0."));
        }
        const shares = Shares(counts);
        expect(words.every((word) => shares.get(word)! > 0.14)).toBe(true);
        expect(withZero / counts.length).toBeGreaterThan(0.1);
    });

    function ExpectKindFact({ question: { prompt, fact, right }, values }: PosedQuestion): void
    {
        const { images } = Given(prompt);
        const { matrix } = ToState(values);
        const number = NumbersIn(fact)[0]!;
        if (right === 0)
            return expect(number).toBeCloseTo(Size(images[2]), 2.9);
        if (right === 2)
        {
            const [, first, second] = fact.match(/^\(A (\w)\) · \(A (\w)\)/)!;
            expect(number).toBeCloseTo(Dot(images[names.indexOf(first!)]!, images[names.indexOf(second!)]!), 2.9);
            return expect(number).not.toBe(0);
        }
        const [i, j] = fact.match(/(\w) \+ (\w)/)!.slice(1).map((name) => names.indexOf(name)) as [0, 1];
        const [square, , product] = NumbersIn(fact.split("product")[1]!);
        expect(square).toBeCloseTo(Dot(images[i], images[i]), 2.9);
        expect(product).toBeCloseTo(Dot(ImageOf(matrix, Plus(axes[i], axes[j])), ImageOf(matrix, Plus(axes[i], Times(-1, axes[j])))), 2.9);
    }

    it("tell which three perpendicular arrows stay perpendicular", () =>
    {
        const slanted: PosedQuestion[] = [];
        for (const each of kinds)
        {
            const { images } = Given(each.question.prompt);
            const { matrix } = ToState(each.values);
            const { answers, right } = each.question;
            const isRight = CountOf(images) === 3;
            // A matrix keeps every right angle if it keeps these: the axes, and the diagonals between them.
            const diagonals = pairs.map(([i, j]) => [Plus(axes[i], axes[j]), Plus(axes[i], Times(-1, axes[j]))] as const);
            const keepsAll = isRight && diagonals.every(([a, b]) => Math.abs(Dot(ImageOf(matrix, a), ImageOf(matrix, b))) < 1e-9);
            expect(right).toBe(keepsAll ? 0 : isRight ? 1 : 2);
            expect(answers[3]!.misconception).toBe("The claim promises three such arrows for every matrix.");
            const compare = "You did not compare the lengths of the images.";
            const angles = "You did not test the images for right angles.";
            const zero = "You found a dot product other than 0, but all three are 0.";
            expect(answers.slice(0, 3).map(({ misconception }) => misconception)).toEqual([["", compare, zero], [compare, "", zero], [angles, angles, ""]][right]);

            ExpectKindFact(each);
            if (right === 2)
                slanted.push(each);
        }
        expect([...Shares(kinds).values()].every((share) => share > 0.27)).toBe(true);
        // Equal lengths alone do not give the answer.
        const even = slanted.filter(({ question }) => Given(question.prompt).images.every((image, _, [first]) => Math.abs(Size(image) - Size(first!)) < 1e-9));
        expect(even.length / slanted.length).toBeGreaterThan(0.35);
    });

    // The numbers of the fact when two images are not perpendicular.
    function ExpectSlantedFact({ question, values }: PosedQuestion, factors: readonly number[], largest: number): void
    {
        const { fact, right } = question;
        const { images } = Given(question.prompt);
        const other = names.indexOf(fact.match(/A (\w) is perpendicular to both/)![1]!);
        const [i, j] = [0, 1, 2].filter((each) => each !== other) as [number, number];
        expect(NumbersIn(fact)[0]).toBeCloseTo(Dot(images[i]!, images[j]!), 2.9);
        expect(NumbersIn(fact)[0]).not.toBe(0);
        expect(Math.abs(Dot(images[i]!, images[other]!)) + Math.abs(Dot(images[j]!, images[other]!))).toBeLessThan(1e-9);
        expect(NumbersIn(fact).at(-1)).toBeCloseTo(factors[other]!, 2.9);
        if (right === 3)
            // No given arrow reaches the longest axis.
            return expect(Math.max(...factors)).toBeLessThan(largest - 1e-6);

        expect(other).toBe(right);
        const { arrows, matrix } = ToState(values);
        const inPlane = Array.from({ length: 1801 }, (_, step) => step * Math.PI / 1800).map((angle) =>
            Size(ImageOf(matrix, Plus(Times(Math.cos(angle) / Size(arrows[i]!), arrows[i]!), Times(Math.sin(angle) / Size(arrows[j]!), arrows[j]!)))));
        expect(NumbersIn(fact).at(-2)).toBeCloseTo(Math.max(...inPlane), 2.7);
    }

    it("find the longest axis of the stretched ball", () =>
    {
        const slanted: PosedQuestion[] = [];
        for (const each of longest)
        {
            const { arrows, images } = Given(each.question.prompt);
            const { fact, right } = each.question;
            const factors = images.map((image, i) => Size(image) / Size(arrows[i]!));
            const largest = LargestFactor(ToState(each.values).matrix);
            if (right !== 3)
                expect(factors[right]).toBeCloseTo(largest, 9);
            if (CountOf(images) < 3)
            {
                ExpectSlantedFact(each, factors, largest);
                slanted.push(each);
                continue;
            }
            expect(right).toBeLessThan(3);
            expect([...factors].sort((a, b) => a - b)[1]! * 1.1).toBeLessThan(largest);
            NumbersIn(fact).forEach((number, i) => expect(number).toBeCloseTo(factors[i]!, 2.9));
            expect(fact.endsWith(`belongs to ${names[right]}.`)).toBe(true);
        }
        expect([...Shares(longest).values()].every((share) => share > 0.18)).toBe(true);
        // Two images that are not perpendicular do not decide the answer.
        const none = Shares(slanted).get("On none of these lines.")!;
        expect(none > 0.33 && none < 0.67).toBe(true);
    });

    it("name the misconception of each wrong line", () =>
    {
        let trap = 0;
        for (const { question } of longest)
        {
            const { images } = Given(question.prompt);
            const right = question.right;
            images.forEach((image, i) =>
            {
                const isSlanted = images.some((other, j) => i !== j && Math.abs(Dot(image, other)) > 1e-9);
                const isLonger = right !== 3 && Size(image) > Size(images[right]!);
                trap += Number(isLonger && !isSlanted);
                if (i !== right)
                    expect(question.answers[i]!.misconception).toBe(isSlanted ? "You did not test the images for right angles."
                        : isLonger ? "You compared the lengths of the images only. Divide each one by the length of its arrow." : "Another arrow has a larger factor.");
            });
            if (right !== 3)
                expect(question.answers[3]!.misconception).toBe(CountOf(images) === 3 ? "All three dot products of the images are 0, so the images lie on the axes."
                    : `Only one pair of images is not perpendicular. The third image, A ${names[right]}, lies on an axis.`);
        }
        expect(trap / longest.length).toBeGreaterThan(0.03);
    });
});

describe("the lesson Turn, stretch, turn", () =>
{
    let lesson: SingularLesson;
    beforeEach(() =>
    {
        lesson = new SingularLesson(5);
    });

    const Scene = (shown = lesson) => shown.BuildScene(shown.Values());
    const Tips = (look: string, shown = lesson) => Scene(shown).arrows.filter((arrow) => arrow.look === look).map(({ to }) => to);
    const Ball = (shown = lesson) => Scene(shown).spheres.find(({ look }) => look === "ball");

    it("shows the arrows only while a question is open", () =>
    {
        for (const step of ["claim", "predict", "check"] as const)
        {
            AdvanceTo(lesson, step);
            expect(Numbers(lesson)).toBe("Images: hidden");
            expect(Labels(lesson)).toEqual(["x", "y", "z", "u", "v", "w"]);
            expect([Ball(), Scene().blocks.length, Tips("output").length]).toEqual([undefined, 0, 0]);
            expect(lesson.Controls().some(({ visible }) => visible)).toBe(false);
        }
    });

    it("shows the images as the edges of a box", () =>
    {
        AdvanceTo(lesson, "test");
        expect(Tips("input")).toEqual(axes);
        const images = Tips("output");
        expect(images).toEqual([Point(0.4, -0.8, 0), Point(0.8, 1.2, 0), Point(0, 0, 0.5)]);
        expect(Ball()!.axes).toEqual(images);
        const [box] = Scene().blocks;
        expect(box!.filled).toBe(false);
        box!.corners.forEach((corner, i) =>
        {
            const sum = images.reduce((total, image, bit) => (i & (1 << bit) ? Plus(total, image) : total), Point(0, 0, 0));
            expect(Far(corner, sum)).toBeLessThan(1e-9);
        });
        expect(Numbers(lesson)).toBe("A u and A v: 119.7°\nA u and A w: perpendicular\nA v and A w: perpendicular\nA u (0.4, −0.8, 0), length × 0.894\nA v (0.8, 1.2, 0), length × 1.442\nA w (0, 0, 0.5), length × 0.5\n" +
            "Row 1 of A (0.4, 0.8, 0)\nRow 2 of A (−0.8, 1.2, 0)\nRow 3 of A (0, 0, 0.5)");
        const start = lesson.BuildScene(lesson.RestValues());
        expect(start.arrows.filter(({ look }) => look === "output").map(({ to }) => to)).toEqual(axes);
    });

    it("turns the arrows, and names the turn that fits", () =>
    {
        for (const seed of Seeds(12))
        {
            if (seed > 0)
                lesson.Repeat(seed);
            AdvanceTo(lesson, "test");
            const { matrix } = ToState(lesson.Values());
            for (let turn = 0; turn <= 90; turn += 2.5)
            {
                expect(Put(lesson, turn)).toBe(true);
                TurnBy(turn).forEach((arrow, i) => expect(Far(Tips("input")[i]!, arrow) + Far(Tips("output")[i]!, ImageOf(matrix, arrow))).toBeLessThan(1e-9));
                const images = Tips("output") as Three;
                const fits = CountOf(images) === 3;
                expect(Panel(lesson).includes(`the three images are perpendicular. So A is a turn, a stretch and a turn`)).toBe(fits);
                if (fits)
                    NumbersIn(Panel(lesson).split("axes by")[1]!).slice(0, 3).forEach((factor, i) => expect(factor).toBeCloseTo(Size(images[i]!), 2.9));
                else
                {
                    const angle = NumbersIn(Panel(lesson).split("The angle between A u and A v is")[1]!)[0];
                    expect(angle).toBeCloseTo(AngleOf(images[0], images[1]), 1);
                    expect(angle).not.toBe(90);
                }
            }
        }
    });

    it("does not give the turn away in the test step", () =>
    {
        AdvanceTo(lesson, "test");
        Put(lesson, 10);
        lesson.SetHypothesis(false);
        expect(Panel(lesson)).toContain("Switch “you choose the arrows” on. This step tests the claim.");
        lesson.SetHypothesis(true);
        expect(lesson.Values()[0]).toBe(10);
    });

    it("breaks the claim with arrows that nobody chose", () =>
    {
        AdvanceTo(lesson, "break");
        expect(lesson.Values()[0]).toBeCloseTo(22.5, 9);
        expect(Panel(lesson)).toContain("You choose the turn 22.5°. It fits this matrix");
        expect(Labels(lesson)).not.toContain("Counterexample");
        Put(lesson, 30);
        expect(Panel(lesson)).toContain("The turn 30° does not fit");
        expect(Panel(lesson)).toContain("22.5° fits.");
        expect(Labels(lesson)).not.toContain("Counterexample");

        lesson.SetHypothesis(false);
        expect(lesson.Values()[0]).toBe(0);
        expect(Panel(lesson)).toContain("The arrows u and v are perpendicular, but the angle between A u and A v is 119.7°.");
        expect(Panel(lesson)).toContain("here at the turn 22.5°");
        const mark = Scene().spheres.find(({ look }) => look === "counterexample")!;
        expect(Far(mark.centre, Plus(...Tips("output").slice(0, 2) as [Vector3, Vector3]))).toBeLessThan(1e-9);

        Put(lesson, 22.5);
        expect(Panel(lesson)).toContain("One example does not prove that every three do.");
        expect(Labels(lesson)).not.toContain("Counterexample");
        lesson.SetHypothesis(true);
        expect(Panel(lesson)).toContain("It fits this matrix");
    });

    it("shows the case of each check, also when the matrix flattens an arrow", () =>
    {
        let flat = 0;
        for (const seed of Seeds(200))
        {
            const review = new SingularLesson(5);
            review.StartReview(seed, seed + 1);
            const { arrows, images } = Given(review.Runner().OpenQuestion()!.prompt);
            review.Commit(0);
            const kept = images.filter((image) => Size(image) > 0);
            arrows.forEach((arrow, i) => expect(Far(Tips("input", review)[i]!, arrow)).toBeLessThan(1e-9));
            kept.forEach((image, i) => expect(Far(Tips("output", review)[i]!, image)).toBeLessThan(1e-9));
            expect(Labels(review)).toEqual(["x", "y", "z", "u", "v", "w", "A u", "A v", "A w"]);
            expect(review.Controls().some(({ visible }) => visible)).toBe(false);
            Numbers(review).split("\n").slice(3, 6).forEach((line, i) => expect(NumbersIn(line)[3]).toBeCloseTo(Size(images[i]!) / Size(arrows[i]!), 2.9));
            expect(JSON.stringify(Scene(review)) + Numbers(review)).not.toMatch(/NaN|null|undefined/);

            const axesOfBall = Ball(review)!.axes!;
            const flattened = axesOfBall.map((axis, i) => Far(axis, ImageOf(ToState(review.Values()).matrix, axes[i]!)));
            const across = Math.max(...flattened);
            flat += Number(kept.length < 3);
            // A flat ball keeps a thickness that the eye does not see.
            expect(across > 1e-9).toBe(kept.length < 3);
            expect(across).toBeLessThan(0.02);
        }
        expect(flat).toBeGreaterThan(5);
    });

    it("gives a flat ball its thickness across the images", () =>
    {
        const review = new SingularLesson(5);
        const seed = Seeds(400).find((each) => Given(PoseCheck(each).question.prompt).images.some((image) => Size(image) === 0))!;
        review.StartReview(seed, seed + 1);
        review.Commit(0);
        const [a, b, c] = Ball(review)!.axes!;
        const volume = Dot(Point(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x), c);
        expect(Math.abs(volume)).toBeGreaterThan(1e-4);
    });

    it("finds the matrix of given images", () =>
    {
        const arrows: Three = [Point(1, 1, 0), Point(0, 0, 1), Point(1, -1, 0)];
        const images: Three = [Point(1, 0, 2), Point(0, 1.5, 0), Point(-1, 1, 0)];
        const matrix = FromImages(arrows, images);
        arrows.forEach((arrow, i) => expect(Far(ImageOf(matrix, arrow), images[i]!)).toBeLessThan(1e-9));
    });

    it("still fits seed 2 in a saved round", () =>
    {
        lesson.Repeat(2);
        expect([lesson.Mark().prediction.fingerprint, lesson.Mark().check.fingerprint]).toEqual([598384042, 4233012974]);
    });
});
