import { describe, expect, it } from "vitest";
import { MakeLessons } from "../src/catalogue/Catalogue";
import { Verdict } from "../src/lesson/Question";
import { Labels, Numbers, Panel, Seeds, Shown, Walk } from "./Helpers";

const names = MakeLessons(5).map((lesson, i) => [lesson.text.id, i] as const);
const Lesson = (index: number, seed = 5) => MakeLessons(seed)[index]!;

function ExpectVoice(text: string): void
{
    expect(text).not.toMatch(/might|maybe|perhaps|almost|great(?!er)|amazing|please|feel free|not quite|let us|let's|!/i);
}

describe("the catalogue", () =>
{
    it("keeps the recommended order and the names that saved progress uses", () =>
    {
        expect(names.map(([id]) => id)).toEqual(["implication", "quantifier", "axioms", "corollary", "proofs", "linear", "order", "determinant", "rank", "equations", "projection", "eigenvectors", "singular", "conditioning"]);
        expect(new Set(MakeLessons(5).map((lesson) => lesson.text.track + lesson.text.place)).size).toBe(names.length);
    });
});

describe("a saved record", () =>
{
    // For seed 2: the prediction that the desktop version wrote, and the check since its numbers decide the answer. A change here restarts the lessons of every learner.
    it.each([[0, 243830442, 3336347295], [1, 1733863909, 752913866], [7, 3455378178, 3527061557]])("still fits lesson %i", (index, prediction, check) =>
    {
        const lesson = Lesson(index);
        lesson.Repeat(2);
        expect([lesson.Mark().prediction, lesson.Mark().check]).toEqual([{ seed: 2, fingerprint: prediction }, { seed: 2, fingerprint: check }]);
    });
});

// The contract that every lesson keeps. A new lesson joins these tests when it joins the catalogue.
describe.each(names)("the lesson %s", (_, index) =>
{
    it("holds every item of the contract", () =>
    {
        const { text } = Lesson(index);
        const { claim, breaking, keep } = text;
        for (const item of [text.title, text.track, claim.sentence, claim.conclusion, claim.symbols, breaking.hypothesis, breaking.task, text.proofGap, keep.sentence, keep.embeddedUse, keep.scope, keep.code])
            expect(item).not.toBe("");
        for (const list of [claim.hypotheses, claim.legend, text.proof])
            expect(list.length).toBeGreaterThan(0);
        for (const line of text.proof)
            expect(line.text !== "" && line.reason !== "").toBe(true);
        expect(keep.page?.address ?? "https://").toMatch(/^https:\/\//);
    });

    it("explains each letter and sign of its symbols", () =>
    {
        const { symbols, legend } = Lesson(index).text.claim;
        for (const sign of symbols.match(/[∀∈⇒]|\b[A-Z][a-z]+\b|\b[a-zA-Z]\b/g)!)
            expect(legend.some((line) => line.startsWith(sign)), sign).toBe(true);
    });

    it("has one value inside the limits for each control", () =>
    {
        const lesson = Lesson(index);
        Walk(lesson, 0, () =>
        {
            const limits = lesson.Controls().flatMap((group) => group.names.map(() => group));
            expect(limits.length).toBe(lesson.Values().length);
            lesson.Values().forEach((value, i) => expect(value >= limits[i]!.minimum && value <= limits[i]!.maximum).toBe(true));
        });
    });

    it("names a misconception for each wrong answer, in the voice of the app", () =>
    {
        const lesson = Lesson(index);
        for (const seed of Seeds(30))
        {
            Walk(lesson, seed % 3, () =>
            {
                ExpectVoice([Panel(lesson), Numbers(lesson), lesson.Banner(), ...Labels(lesson)].join("\n"));
                lesson.SetHypothesis(false);
                ExpectVoice([Panel(lesson), Numbers(lesson), lesson.Banner(), ...Labels(lesson)].join("\n"));
                const question = lesson.Runner().OpenQuestion();
                question?.answers.forEach((answer, i) =>
                {
                    expect(answer.misconception === "").toBe(i === question.right);
                    ExpectVoice(answer.text + Verdict(question, i));
                });
                if (question)
                    expect(question.answers.length >= 3 && question.answers.length <= 5).toBe(true);
            });
            expect(lesson.Runner().Current()).toBe("complete");
            lesson.Repeat(seed);
        }
    });

    it("says that examples prove nothing, and names the hypothesis in its proof", () =>
    {
        const lesson = Lesson(index);
        const panels: string[] = [];
        Walk(lesson, 0, () => panels.push(Panel(lesson)));
        expect(panels[2]).toContain("Examples do not prove an “every” claim. The proof does.");
        expect(panels[4]).toContain("Sketch of the proof");
        expect(lesson.text.proof.some((line) => lesson.text.claim.hypotheses.some((hypothesis) => hypothesis.startsWith(line.reason.replace(/\.$/, ""))))).toBe(true);
    });

    it("shows no more during an open question than during the claim", () =>
    {
        const lesson = Lesson(index);
        const claim = [Labels(lesson), Numbers(lesson)];
        Walk(lesson, 0, () =>
        {
            if (lesson.Runner().Current() === "predict")
                expect([Labels(lesson), Numbers(lesson)]).toEqual(claim);
        });
    });

    // A check can hide a part that would show its answer. What it hides must not depend on the answer.
    it("shows the same parts during each check, and says nothing about the hypothesis", () =>
    {
        const lesson = Lesson(index);
        const claim = [Labels(lesson), Numbers(lesson)] as const;
        const shown = Seeds(100).map((seed) =>
        {
            const review = Lesson(index);
            review.StartReview(seed, seed + 1);
            expect(review.Banner()).toBe("");
            expect(claim[0]).toEqual(expect.arrayContaining(Labels(review)));
            expect(Numbers(review)).toBe(claim[1]);
            return JSON.stringify([Labels(review), review.Controls().map((group) => group.visible)]);
        });
        expect(new Set(shown).size).toBe(1);
    });

    it("survives a new start at each step", () =>
    {
        const lesson = Lesson(index);
        for (const seed of Seeds(10))
        {
            Walk(lesson, seed % 3, () =>
            {
                const resumed = Lesson(index, 99);
                expect(resumed.Resume(lesson.Mark())).toBe(true);
                expect(resumed.Mark()).toEqual(lesson.Mark());
                expect(resumed.Values()).toEqual(lesson.Values());
                expect(Panel(resumed) + Shown(resumed)).toBe(Panel(lesson) + Shown(lesson));
            });
            lesson.Repeat(seed);
        }
    });

    it("starts again and keeps the completion when a question changed", () =>
    {
        const lesson = Lesson(index);
        Walk(lesson, 0, () => undefined);
        const mark = lesson.Mark();
        const damaged = [
            { ...mark, prediction: { ...mark.prediction, fingerprint: mark.prediction.fingerprint + 1 } },
            { ...mark, check: { ...mark.check, fingerprint: mark.check.fingerprint + 1 } },
            { ...mark, check: { ...mark.check, chosen: 7 } }
        ];
        for (const each of damaged)
        {
            const resumed = Lesson(index, 99);
            // The round was over, so the learner loses nothing.
            expect(resumed.Resume(each)).toBe(true);
            expect([resumed.Runner().Current(), resumed.Completed()]).toEqual(["claim", true]);
            expect(resumed.Resume({ ...each, step: "check" })).toBe(false);
            expect([resumed.Runner().Current(), resumed.Completed()]).toEqual(["claim", true]);
        }
    });

    it("forgets everything on a new beginning", () =>
    {
        const lesson = Lesson(index);
        const claim = Shown(lesson);
        const { prediction, check } = lesson.Mark();
        Walk(lesson, 0, () => undefined);
        lesson.Repeat(3);
        lesson.Next();
        lesson.StartOver(5);

        expect([lesson.Runner().Current(), lesson.Completed(), Shown(lesson)]).toEqual(["claim", false, claim]);
        expect(lesson.Mark().prediction).toEqual(prediction);
        expect(lesson.Mark().check).toBeDefined();
        expect(check.chosen).toBeUndefined();
    });

    // The words of a question without its numbers. A learner who remembers them must still not know the answer.
    it("lets the numbers decide the right answer of each check", () =>
    {
        // The equation of a plane is a list of numbers too: x − y = 2 has the factors 1, −1 and 0.
        const Words = (text: string) => text.replace(/(Plane \d is )[^.]+/g, "$1#").replace(/−?\d+(\.\d+)?/g, "#");
        const rightAnswers = new Map<string, string[]>();
        for (const seed of Seeds(900))
        {
            const review = Lesson(index);
            review.StartReview(seed, seed + 1);
            const { prompt, answers, right } = review.Runner().OpenQuestion()!;
            rightAnswers.set(Words(prompt), [...(rightAnswers.get(Words(prompt)) ?? []), Words(answers[right]!.text)]);
        }
        for (const [words, given] of rightAnswers)
        {
            const most = Math.max(...given.map((answer) => given.filter((each) => each === answer).length));
            expect(most / given.length, words).toBeLessThan(0.67);
        }
    });

    it("never asks the same question twice in a row", () =>
    {
        const lesson = Lesson(index);
        let previous: string[] = [];
        for (const seed of [...Seeds(300), 0xffffffff, 0xffffffff])
        {
            const questions: string[] = [];
            Walk(lesson, 0, () =>
            {
                const question = lesson.Runner().OpenQuestion();
                if (question)
                    questions.push(JSON.stringify([lesson.Values(), question.prompt]));
            });
            expect(questions.length).toBe(2);
            questions.forEach((question, i) => expect(question).not.toBe(previous[i]));
            previous = questions;
            lesson.Repeat(seed);
            expect(lesson.Runner().Current()).toBe("claim");
        }
    });
});
