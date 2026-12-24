import { describe, expect, it } from "vitest";
import { DrawNumbers, fixedNumbers, Pick } from "../src/lesson/Draw";
import { FormatNumber } from "../src/lesson/Format";
import { Fingerprint, type Question, Verdict } from "../src/lesson/Question";
import { Random } from "../src/lesson/Random";
import { Runner, type Step } from "../src/lesson/Runner";
import { Seeds } from "./Helpers";

function MakeQuestion(seed: number): Question
{
    return { seed, prompt: "Pick.", answers: [{ text: "A", misconception: "" }, { text: "B", misconception: "You guessed B." }], right: 0, fact: "It is A." };
}

describe("random numbers", () =>
{
    it("follow the published reference of the 32-bit Mersenne Twister", () =>
    {
        const random = new Random(5489);
        const numbers = Array.from({ length: 10000 }, () => random.Next());

        expect(numbers[0]).toBe(3499211612);
        expect(numbers[9999]).toBe(4123659995);
    });
});

describe("a draw", () =>
{
    const die = (random: Random) => Pick(random, [1, 2, 3, 4, 5, 6]);

    it("gives the same numbers for the same seed", () =>
    {
        for (const seed of Seeds(50))
            expect(DrawNumbers(seed, die, () => true, 99)).toBe(DrawNumbers(seed, die, () => true, 99));
    });

    it("gives the fallback for the fixed seed", () =>
    {
        expect(DrawNumbers(fixedNumbers, die, () => true, 99)).toBe(99);
    });

    it("repeats until the numbers are accepted", () =>
    {
        const drawn = Seeds(50).slice(1).map((seed) => DrawNumbers(seed, die, (value) => value === 6, 99));

        expect(drawn.every((value) => value === 6 || value === 99)).toBe(true);
        expect(drawn.filter((value) => value === 6).length).toBeGreaterThan(40);
    });

    it("gives the fallback after twenty rejected draws", () =>
    {
        let draws = 0;

        expect(DrawNumbers(3, die, () => ++draws < 0, 99)).toBe(99);
        expect(draws).toBe(20);
    });
});

describe("a number on the screen", () =>
{
    it.each([[2, "2"], [0.5, "0.5"], [1.234, "1.234"], [100, "100"], [-1.5, "−1.5"], [-0.0001, "0"], [0, "0"], [10.0004, "10"]])("%d reads %s", (value, text) =>
    {
        expect(FormatNumber(value)).toBe(text);
    });

    it("rounds a tie up, whatever its binary form", () =>
    {
        expect((14.1365).toFixed(3)).toBe("14.136");
        expect(FormatNumber(14.1365)).toBe("14.137");
        expect(FormatNumber(-14.1365)).toBe("−14.137");
        expect(FormatNumber(1.7375)).toBe("1.738");
    });
});

describe("a question", () =>
{
    it("gives a right answer the fact only", () =>
    {
        expect(Verdict(MakeQuestion(1), 0)).toBe("Right. It is A.");
    });

    it("gives a wrong answer its misconception, then the fact", () =>
    {
        expect(Verdict(MakeQuestion(1), 1)).toBe("Wrong. You guessed B. It is A.");
    });

    it("has a fingerprint that changes with each part that the answer depends on", () =>
    {
        const posed = { values: [1, 2], question: MakeQuestion(1) };
        const [a, b] = posed.question.answers;
        const changed = [
            { ...posed, values: [1, 3] },
            { ...posed, question: { ...posed.question, prompt: "Pick one." } },
            { ...posed, question: { ...posed.question, right: 1 } },
            { ...posed, question: { ...posed.question, answers: [a!, { ...b!, text: "C" }] } },
            { ...posed, question: { ...posed.question, answers: [b!, a!] } }
        ];
        const prints = [posed, ...changed].map(Fingerprint);

        expect(new Set(prints).size).toBe(prints.length);
        expect(Fingerprint({ ...posed, question: MakeQuestion(9) })).toBe(prints[0]);
    });

    it("has the fingerprint of the published hash for text outside ASCII", () =>
    {
        // FNV-1a over the UTF-8 bytes of "é", with one empty step after each text and the final "0".
        const byStep = [0xc3, 0xa9, 0, 0x30, 0].reduce((hash, byte) => Math.imul(hash ^ byte, 16777619), 2166136261) >>> 0;

        expect(Fingerprint({ values: [], question: { ...MakeQuestion(1), prompt: "é", answers: [] } })).toBe(byStep);
    });
});

describe("the runner", () =>
{
    const Make = () => new Runner(MakeQuestion(1), MakeQuestion(2));

    function At(step: Step): Runner
    {
        const runner = Make();
        while (runner.Current() !== step)
            expect(runner.Next() || runner.Commit(0)).toBe(true);
        return runner;
    }

    it("visits the steps in order without the proof", () =>
    {
        const runner = Make();
        const visited = [runner.Current()];
        while (runner.Next() || runner.Commit(0))
            visited.push(runner.Current());

        expect(visited).toEqual(["claim", "predict", "test", "break", "keep", "check", "complete"]);
    });

    it("opens the proof from the break step only", () =>
    {
        expect(Make().OpenProof()).toBe(false);
        const runner = At("break");
        expect(runner.OpenProof()).toBe(true);
        expect(runner.Current()).toBe("prove");
        expect(runner.Next()).toBe(true);
        expect(runner.Current()).toBe("keep");
    });

    it("does not go on while a question is open", () =>
    {
        for (const step of ["predict", "check"] as const)
        {
            const runner = At(step);
            expect(runner.Next()).toBe(false);
            expect(runner.Current()).toBe(step);
        }
    });

    it("unlocks the controls between the two questions only", () =>
    {
        const unlocked = (["claim", "predict", "test", "break", "keep", "check", "complete"] as const).filter((step) => At(step).ControlsUnlocked());

        expect(unlocked).toEqual(["test", "break", "keep"]);
    });

    it("keeps a prediction", () =>
    {
        const runner = At("predict");
        expect(runner.Commit(1)).toBe(true);
        expect(runner.Commit(0)).toBe(false);
        expect(runner.Prediction()).toEqual({ seed: 1, chosen: 1, right: false });
        expect(runner.LastVerdict()).toBe("Wrong. You guessed B. It is A.");
    });

    it("rejects an answer that does not exist", () =>
    {
        const runner = At("predict");
        expect(runner.Commit(2)).toBe(false);
        expect(runner.Commit(-1)).toBe(false);
        expect(runner.Current()).toBe("predict");
        expect(runner.Prediction()).toBeUndefined();
    });

    it("offers a question only while it is open", () =>
    {
        expect(Make().OpenQuestion()).toBeUndefined();
        expect(At("predict").OpenQuestion()?.seed).toBe(1);
        expect(At("test").OpenQuestion()).toBeUndefined();
        expect(At("check").OpenQuestion()?.seed).toBe(2);
    });

    it("resumes with the answers that the step needs", () =>
    {
        const runner = Make();
        expect(runner.Resume("keep", 1, undefined)).toBe(true);
        expect(runner.Current()).toBe("keep");
        expect(runner.LastVerdict()).toBe("Wrong. You guessed B. It is A.");
        expect(runner.Resume("complete", 1, 0)).toBe(true);
        expect(runner.LastVerdict()).toBe("Right. It is A.");
        expect(runner.Resume("predict", undefined, undefined)).toBe(true);
        expect(runner.Prediction() ?? runner.Check()).toBeUndefined();
    });

    it("refuses to resume with answers that do not fit the step", () =>
    {
        const runner = Make();
        expect(runner.Resume("test", undefined, undefined)).toBe(false);
        expect(runner.Resume("predict", 0, undefined)).toBe(false);
        expect(runner.Resume("check", 0, 0)).toBe(false);
        expect(runner.Resume("complete", 0, undefined)).toBe(false);
        expect(runner.Resume("test", 2, undefined)).toBe(false);
        expect(runner.Resume("complete", 0, 2)).toBe(false);
        expect(runner.Current()).toBe("claim");
    });
});
