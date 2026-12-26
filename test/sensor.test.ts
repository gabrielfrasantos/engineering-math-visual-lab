import { beforeEach, describe, expect, it } from "vitest";
import { MakeLessons } from "../src/catalogue/Catalogue";
import type { Scene } from "../src/lesson/Scene";
import type { Problem } from "../src/problem/Problem";
import { Paragraphs } from "../src/progress/ProblemWords";
import { SensorProblem } from "../src/sensor/SensorProblem";
import { Clutter } from "../src/shapes/Clear";
import { AllSettings, RightTo, Seeds, WrongTo } from "./Helpers";
import { ExpectVoice } from "./Voice";

const steps = 9;
const repeats = Seeds(60);
let problem: Problem;

beforeEach(() => (problem = new SensorProblem()));

function Text(each = problem): string
{
    return Paragraphs(each, () => undefined).map((paragraph) => paragraph.text).join("\n");
}

function Numbers(each = problem): string
{
    return each.ReadOuts().map((readOut) => readOut.text).join("\n");
}

function ToNumber(word: string): number
{
    return Number(word.replace("−", "-"));
}

// The arrows in a text, in its order.
function ArrowsIn(text: string): number[][]
{
    return [...text.matchAll(/\(((?:−?[\d.]+, )+−?[\d.]+)\)/g)].map((found) => found[1]!.split(", ").map(ToNumber));
}

function GoTo(place: number, each = problem): void
{
    while (each.Place() < place)
    {
        each.Commit(RightTo(each));
        each.Next();
    }
}

function AnswerText(each = problem): string[]
{
    const task = each.Task()!;
    if (task.way !== "pick")
        throw new Error("This step has no answers to pick");
    return task.question.answers.map((answer) => answer.text);
}

function RightText(): string
{
    return AnswerText()[RightTo(problem)[0]!]!;
}

function Prompt(): string
{
    return Text().split("\nYour answer is final")[0]!;
}

function Dot(a: number[], b: number[]): number
{
    return a.reduce((sum, each, i) => sum + each * b[i]!, 0);
}

function Cross([a, b, c]: number[], [d, e, f]: number[]): number[]
{
    return [b! * f! - c! * e!, c! * d! - a! * f!, a! * e! - b! * d!];
}

function Volume(rows: number[][]): number
{
    return Dot(rows[0]!, Cross(rows[1]!, rows[2]!));
}

function Times(rows: number[][], arrow: number[]): number[]
{
    return rows.map((row) => Dot(row, arrow));
}

function ForRounds(test: () => void): void
{
    test();
    for (const seed of repeats)
    {
        problem.Repeat(seed);
        test();
    }
}

describe("the final problem of Matrices", () =>
{
    it("uses each lesson of its track once, in the order of the track", () =>
    {
        const track = MakeLessons(0).filter((lesson) => lesson.text.track === "Matrices").map((lesson) => lesson.text.id);
        const used = Seeds(problem.Count()).map((place) =>
        {
            GoTo(place);
            return problem.Task()!.lesson;
        });
        expect(used).toEqual(track);
    });

    it("has exactly one right setting in each step that sets numbers", () =>
    {
        for (const seed of [0, 3, 4, 5])
            for (const place of [0, 4, 5])
            {
                const each = new SensorProblem();
                if (seed > 0)
                    each.Repeat(seed);
                GoTo(place, each);
                const task = each.Task()!;
                if (task.way !== "set")
                    throw new Error("This step sets numbers");
                expect(AllSettings(task).filter((values) => task.judge(values).right)).toHaveLength(1);
            }
    });

    it("reads the arrow as the recipe of the three readings", () => ForRounds(() =>
    {
        const arrows = ArrowsIn(Prompt());
        const [images, arrow] = [[arrows[1]!, arrows[3]!, arrows[5]!], arrows[6]!];
        const reading = [0, 1, 2].map((row) => Dot(images.map((image) => image[row]!), arrow));
        expect(RightTo(problem)).toEqual(reading);
        expect(reading).not.toEqual(arrow);
        expect(problem.Judge(arrow).verdict).toContain("This is the true arrow");
        const flipped = [reading[0]!, reading[1]!, -reading[2]!];
        if (String(flipped) !== String(arrow))
            expect(problem.Judge(flipped).verdict).toContain("The third number has the wrong sign");
        expect(problem.Judge([0, 0, 0]).verdict).toContain("Use the recipe");
    }));

    it("turns first and reads second", () => ForRounds(() =>
    {
        const columns = ArrowsIn(Numbers());
        GoTo(1);
        expect(RightText()).toBe("A = S R.");
        // The turn sends (1, 0, 0) and (0, 1, 0) to these arrows.
        const turned = Prompt().includes("from x to y") ? [[0, 1, 0], [-1, 0, 0]] : [[0, -1, 0], [1, 0, 0]];
        problem.Commit(RightTo(problem));
        const rows = ArrowsIn(Numbers()).slice(3);
        const sensor = [0, 1, 2].map((row) => columns.map((column) => column[row]!));
        [...turned, [0, 0, 1]].forEach((arrow, i) => expect(rows.map((row) => row[i])).toEqual(Times(sensor, arrow)));
        const [, first, , other] = ArrowsIn(Text().replace("S (R x)", ""));
        expect(first).toEqual(rows.map((row) => row[0]));
        expect(other).not.toEqual(first);
    }));

    it("measures the volume and its sign", () => ForRounds(() =>
    {
        GoTo(2);
        const volume = Volume(ArrowsIn(Numbers()));
        const factor = volume === 2 || volume === -2 ? "Twice" : `${Math.abs(volume)} times`;
        expect(RightText()).toBe(`${factor} the volume, and space is ${volume < 0 ? "" : "not "}mirrored.`);
        expect(new Set(AnswerText()).size).toBe(4);
        problem.Commit(RightTo(problem));
        expect(Numbers()).toContain(`det A = ${volume < 0 ? "−" : ""}${Math.abs(volume)}`);
        const [a, b, c, d, e] = [.../is \((.*) · (.*) − (.*) · (.*)\) · (\S*) =/.exec(Text())!].slice(1).map((word) => ToNumber(word.replace(/[()]/g, "")));
        expect((a! * b! - c! * d!) * e!).toBe(volume);
        expect(Text().includes("shows the axis: z")).toBe(volume < 0);
        expect(problem.BuildScene().spheres.map((sphere) => sphere.look)).toEqual([volume < 0 ? "insideOut" : "ball"]);
    }));

    it("accepts the only pose set that reaches three dimensions", () =>
    {
        GoTo(3);
        const sets = AnswerText().filter((text) => text.startsWith("(")).map((text) => ({ text, volume: Volume(ArrowsIn(text)) }));
        expect(sets.filter(({ volume }) => volume !== 0).map(({ text }) => text)).toEqual([RightText()]);
        expect(sets).toHaveLength(3);
    });

    it("shows the chosen poses, and their plane when they reach no more", () =>
    {
        for (const [start, plane] of [["(1, 0, 1), (0, 1, 1) and (1, 1, 0)", false], ["(1, 0, 1), (0, 1, 1) and (1, 1, 2)", true], ["(1, 0, 0), (0, 1, 0)", true], ["Every set", true]] as const)
        {
            const each = new SensorProblem();
            GoTo(3, each);
            each.Commit([AnswerText(each).findIndex((text) => text.startsWith(start))]);
            const labels = each.BuildScene().labels.map((label) => label.text);
            expect(labels.includes("plane"), start).toBe(plane);
            for (const pose of start.match(/\([^)]*\)/g) ?? [])
                expect(labels).toContain(pose);
        }
    });

    it("recovers the arrow whose reading is given", () => ForRounds(() =>
    {
        GoTo(4);
        const [reading, ...rows] = ArrowsIn(Prompt()) as [number[], ...number[][]];
        const right = RightTo(problem);
        expect(Times(rows, right)).toEqual(reading);
        expect(problem.Judge(reading).verdict).toContain("This is the reading");
        // The arrow after the turn: the sensor alone gives the same reading for it.
        const turned = AllSettings(problem.Task() as never).filter((values) => problem.Judge(values).verdict.includes("not the turn"));
        expect(turned).toHaveLength(1);
        const [x, y, z] = right as [number, number, number];
        expect([[-y, x, z], [y, -x, z]]).toContainEqual(turned[0]);
    }));

    it("shows the reading of a wrong arrow", () =>
    {
        GoTo(4);
        const rows = ArrowsIn(Numbers()).slice(0, 3);
        for (const wrong of [[1, 1, 1], [-4, 3.5, 0.5], [1, 2, 1]])
            expect(ArrowsIn(problem.Judge(wrong).verdict)[0]).toEqual(Times(rows, wrong));
    });

    it("takes the fit with the smallest sum of squares", () => ForRounds(() =>
    {
        GoTo(5);
        const readings = [...Numbers().matchAll(/gives (\S+)/g)].map((found) => ToNumber(found[1]!));
        const Squares = ([b, c]: number[]) => (readings[0]! - b!) ** 2 + (readings[1]! - b! - c!) ** 2 + (readings[2]! - c!) ** 2;
        const task = problem.Task()!;
        const settings = AllSettings(task as never);
        const [best, second] = settings.sort((one, other) => Squares(one) - Squares(other)) as [number[], number[]];
        expect(RightTo(problem)).toEqual(best);
        expect(Squares(second)).toBeGreaterThan(Squares(best));
        for (const wrong of [second, [1, 1], [-2, 2]])
            expect(problem.Judge(wrong).verdict).toContain(`add to ${String(Squares(wrong))}`);
        for (const [b, c] of [[readings[0]!, readings[2]!], [readings[0]!, readings[1]! - readings[0]!], [readings[1]! - readings[2]!, readings[2]!]])
            expect(problem.Judge([b!, c!]).verdict).toContain("meets two readings and misses the other one by 0.75");
        for (const [b, c] of [[1, 0], [best[0]! + 0.25, best[1]!]])
            expect(problem.Judge([b!, c!]).verdict).toContain("are not perpendicular to the plane of all fits");
        problem.Commit([1, 0]);
        problem.Next();
        GoTo(7);
        expect(ArrowsIn(Numbers())[2]).toEqual([0, ...best]);
    }));

    it("finds the direction with the largest squared error", () =>
    {
        const largest = new Set<string>();
        ForRounds(() =>
        {
            GoTo(6);
            const rows = ArrowsIn(Numbers());
            const Error = (text: string) =>
            {
                const [direction] = ArrowsIn(text) as [number[]];
                return Dot(direction, Times(rows, direction)) / Dot(direction, direction);
            };
            const sorted = AnswerText().sort((one, other) => Error(other) - Error(one));
            expect(RightText()).toBe(sorted[0]);
            expect(Error(sorted[0]!)).toBeGreaterThan(Error(sorted[1]!));
            expect(rows[0]![1]).toBe(rows[1]![0]);
            // The numbers beside each wrong direction are its error.
            for (const [i, text] of AnswerText().entries())
                if (text !== RightText())
                    expect(problem.Judge([i]).verdict).toMatch(new RegExp(`(by|is) ${String(Error(text))}\\. E only stretches three`));
            largest.add(sorted[0]!);
        });
        expect([...largest].sort()).toEqual(["(0, 0, 1).", "(1, 1, 0).", "(1, −1, 0)."]);
    });

    it("divides the length of each image by the length of its arrow", () => ForRounds(() =>
    {
        GoTo(7);
        const rows = ArrowsIn(Numbers());
        const pairs = ArrowsIn(Prompt());
        const factors = [0, 2, 4].map((i) =>
        {
            expect(pairs[i + 1]).toEqual(Times(rows, pairs[i]!));
            return Math.hypot(...pairs[i + 1]!) / Math.hypot(...pairs[i]!);
        });
        for (const [i, j] of [[1, 3], [1, 5], [3, 5]] as const)
            expect(Dot(pairs[i]!, pairs[j]!)).toBeCloseTo(0, 12);
        expect(RightText().match(/[\d.]*\d/g)!.map(Number)).toEqual(factors.map((factor) => expect.closeTo(factor, 3)));
        expect(new Set(AnswerText()).size).toBe(3);
        problem.Commit(RightTo(problem));
        expect(Text().includes("one factor is negative")).toBe(Volume(rows) < 0);
    }));

    it("takes the set with the smallest condition number, and no rule without a division finds it", () =>
    {
        const rounds = 300;
        const rules = new Map<string, number>();
        const Count = (rule: string, holds: boolean) => rules.set(rule, (rules.get(rule) ?? 0) + Number(holds));
        for (const round of Seeds(rounds))
        {
            if (round > 0)
                problem.Repeat(round);
            // Quicker than the right answers: no search.
            while (problem.Place() < 8)
            {
                problem.Commit(WrongTo(problem));
                problem.Next();
            }
            const texts = AnswerText();
            const sets = texts.map((text) => text.split(": ")[1]!.match(/[\d.]*\d/g)!.map(Number));
            const conditions = sets.map((set) => set[0]! / set[2]!);
            const best = RightTo(problem)[0]!;
            texts.forEach((text, i) => expect(text.startsWith(`Set ${i + 1}:`)).toBe(true));
            sets.forEach((set) => expect(set[0]! > set[1]! && set[1]! > set[2]!, String(set)).toBe(true));
            for (const i of [0, 1, 2].filter((each) => each !== best))
            {
                expect(conditions[i]).toBeGreaterThan(conditions[best]! + 0.5);
                expect(problem.Judge([i]).verdict).toContain(sets[i]![2]! < sets[best]![2]! ? "Small factors alone decide nothing" : `larger than the one of set ${best + 1}`);
            }
            for (const [name, factor] of [["largest", 0], ["smallest", 2]] as const)
            {
                const sorted = sets.map((set) => set[factor]!).sort((one, other) => one - other);
                [0, 1, 2].forEach((rank) => Count(`${name} factor, rank ${rank}`, sorted[rank] === sets[best]![factor]));
            }
            Count(`place ${best}`, true);
        }
        for (const [rule, count] of rules)
            expect(count / rounds, rule).toBeLessThan(0.65);
        expect(rules.size).toBe(9);
    });

    it("uses the numbers of the design in the first round", () =>
    {
        const right = Seeds(steps).map((place) =>
        {
            GoTo(place);
            return problem.Task()!.way === "set" ? RightTo(problem) : RightText();
        });
        expect(right).toEqual([[3.5, 2.5, -1], "A = S R.", "Twice the volume, and space is mirrored.", "(1, 0, 1), (0, 1, 1) and (1, 1, 0).", [1, 2, -1], [0, -1.25], "(1, 1, 0).", "2, 1 and 1.25.", "Set 2: 1.5, 1 and 0.5."]);
    });

    it("draws sensors that mirror space and sensors that do not, in both turns", () =>
    {
        const seen = new Set<string>();
        for (const seed of Seeds(200))
        {
            problem.Repeat(seed);
            const third = ArrowsIn(Numbers())[2]![2]!;
            GoTo(1);
            seen.add(`${third} ${/from . to ./.exec(Prompt())![0]}`);
        }
        expect([...seen].sort()).toEqual(["-1 from x to y", "-1 from y to x", "1 from x to y", "1 from y to x"]);
    });

    it("shows in each question only what the learner knows", () =>
    {
        const known = [
            ["S e₁", "S e₂", "S e₃", "true arrow", "your reading"], ["S e₁", "S e₂", "S e₃"], ["A e₁", "A e₂", "A e₃"], ["A e₁", "A e₂", "A e₃"], ["reading", "your arrow"],
            ["all fits", "p", "r"], ["(1, 1, 0)", "(1, −1, 0)", "(0, 0, 1)", "(1, 0, 0)"], ["u", "v", "w", "A u", "A v", "A w"], ["A e₁", "A e₂", "A e₃"]
        ];
        for (const [place, names] of known.entries())
        {
            GoTo(place);
            const scene = problem.BuildScene();
            expect(scene.labels.map((label) => label.text).slice(3), String(place)).toEqual(names);
            expect(problem.ReadOuts().filter((readOut) => readOut.strong).map((readOut) => readOut.text)).toEqual(place === 5 ? ["r (1, 1, 0)"] : []);
            problem.Commit(RightTo(problem));
            expect(problem.BuildScene()).not.toEqual(scene);
        }
    });

    it("draws the same plane of all fits for each closest fit", () =>
    {
        const sheets = new Set(Seeds(40).map((seed) =>
        {
            problem.Repeat(seed);
            GoTo(5);
            return JSON.stringify(problem.BuildScene().blocks);
        }));
        expect(sheets.size).toBe(1);
    });

    it("does not show the reading before the learner set it", () =>
    {
        expect([problem.Draft(), problem.HasDraft()]).toEqual([[0, 0, 0], false]);
        const labels = () => problem.BuildScene().labels.map((label) => label.text);
        expect(labels()).not.toContain("reading");
        problem.SetValue(0, 2);
        expect(problem.BuildScene().labels.find((label) => label.text === "your reading")!.at.x).toBe(2);
        problem.Commit(problem.Draft());
        expect(labels()).toEqual(expect.arrayContaining(["reading", "your reading"]));
    });

    it("gives one name to the true arrow and an equal reading", () =>
    {
        const names = () => problem.BuildScene().labels.map((label) => label.text).filter((text) => /true|your/.test(text));
        expect(names()).toEqual(["true arrow", "your reading"]);
        [2, 1, 1].forEach((value, i) => problem.SetValue(i, value));
        expect(names()).toEqual(["true arrow = your reading"]);
    });

    it("goes on from the right result after a wrong answer", () =>
    {
        const wrong = new SensorProblem();
        for (const place of Seeds(steps))
        {
            expect(Text(wrong)).toBe(Text());
            expect(Numbers(wrong), String(place)).toBe(Numbers());
            expect(wrong.BuildScene()).toEqual(problem.BuildScene());
            wrong.Commit(WrongTo(wrong));
            wrong.Next();
            GoTo(place + 1);
        }
        expect([problem.RightCount(), wrong.RightCount()]).toEqual([steps, 0]);
        expect(wrong.Missed()).toHaveLength(steps);
    });

    it("comes back at each screen", () =>
    {
        problem.Repeat(77);
        for (let going = true; going;)
        {
            const again = new SensorProblem();
            expect(again.Resume(JSON.parse(JSON.stringify(problem.Mark())))).toBe(true);
            expect(Text(again)).toBe(Text());
            expect(again.BuildScene()).toEqual(problem.BuildScene());
            going = problem.Commit(WrongTo(problem)) || problem.Next();
        }
        expect(problem.Screen()).toBe("result");
    });

    it("keeps the voice and finite numbers on every screen", () =>
    {
        for (const round of Seeds(30))
            for (const wrong of [false, true])
            {
                // The first round has the fixed numbers.
                if (round > 0)
                    problem.Repeat(round);
                else
                    problem = new SensorProblem();
                do
                {
                    const task = problem.Task();
                    const scene = problem.BuildScene();
                    ExpectVoice([Text(), Numbers(), ...scene.labels.map((label) => label.text), task?.title ?? ""].join("\n"));
                    expect(JSON.stringify(scene)).not.toContain("null");
                    expect(Text() + Numbers()).not.toMatch(/undefined|NaN|-\d/);
                    if (task?.way === "pick")
                        task.question.answers.forEach((answer) => ExpectVoice(answer.text + answer.misconception));
                } while (problem.Commit(wrong ? WrongTo(problem) : RightTo(problem)) || problem.Next());
                expect(problem.RightCount()).toBe(wrong ? 0 : steps);
            }
    });

    it("puts the right answers of the first round at different places", () =>
    {
        const places = [1, 2, 3, 6, 7, 8].map((place) =>
        {
            GoTo(place);
            return RightTo(problem)[0];
        });
        expect(new Set(places).size).toBe(4);
    });
});

describe("the start view of a step", () =>
{
    it("keeps the names on the screen and shows each arrow", () =>
    {
        // Half of the screen of a phone, in parts of the distance to the target.
        const half = 0.5;
        for (const round of Seeds(60))
        {
            if (round > 0)
                problem.Repeat(round);
            do
            {
                const view = problem.StartView();
                const { azimuth, elevation, distance } = view;
                const towards = [Math.cos(elevation) * Math.cos(azimuth), Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation)];
                const scene = problem.BuildScene();
                const name = String([round, problem.Place()]);
                for (const { at } of scene.labels)
                    expect(Math.hypot(...Cross([at.x, at.y, at.z], towards)) / (distance - Dot([at.x, at.y, at.z], towards)), name).toBeLessThan(half);
                for (const { from, to } of scene.arrows)
                {
                    const along = [to.x - from.x, to.y - from.y, to.z - from.z];
                    expect(Math.hypot(...Cross(along, towards)) / Math.hypot(...along), name).toBeGreaterThan(0.25);
                }
                expect(Clutter(scene, view), name).toBeLessThan(2);
            } while (problem.Commit(RightTo(problem)) || problem.Next());
        }
    });

    it("stays the same from the question to the verdict, also after a wrong answer", () =>
    {
        for (const place of Seeds(steps))
        {
            GoTo(place);
            const view = problem.StartView();
            problem.Commit(place % 2 === 0 ? WrongTo(problem) : RightTo(problem));
            expect(problem.StartView()).toEqual(view);
        }
    });

    it("belongs to the numbers and the step on the screen", () =>
    {
        for (const seed of Seeds(12))
        {
            problem.Repeat(seed);
            for (const place of [0, 4])
            {
                GoTo(place);
                const again = new SensorProblem();
                again.Resume(problem.Mark());
                expect(problem.StartView()).toEqual(again.StartView());
            }
            GoTo(steps);
            problem.StartOver();
            problem.StartView();
        }
    });

    it("counts names that hide each other and arrows that point at the learner", () =>
    {
        const view = { azimuth: 0, elevation: 0, distance: 10, target: { x: 0, y: 0, z: 0 } };
        const Labels = (...labels: Scene["labels"]): Scene => ({ spheres: [], links: [], arrows: [], blocks: [], labels });
        const at = (y: number, z: number) => ({ x: 0, y, z });
        expect(Clutter(Labels({ text: "a", at: at(0, 0) }, { text: "b", at: { x: 5, y: 0, z: 0 } }), view)).toBe(1);
        expect(Clutter(Labels({ text: "a", at: at(0, 0) }, { text: "b", at: at(0, 1) }), view)).toBe(0);
        expect(Clutter(Labels({ text: "a", at: at(0, 0) }, { text: "b", at: at(1, 0) }), view)).toBe(0);
        // A name beside its mark stands above it, so it leaves the line of the other name.
        expect(Clutter(Labels({ text: "a", at: at(0, 0) }, { text: "b", at: at(0, 0), beside: true }), view)).toBe(0);
        const Arrow = (to: Scene["arrows"][0]["to"]): Scene => ({ ...Labels(), arrows: [{ from: at(0, 0), to, radius: 0.1, look: "input" }] });
        expect(Clutter(Arrow({ x: 1, y: 0, z: 0 }), view)).toBe(1);
        expect(Clutter(Arrow(at(1, 0)), view)).toBe(0);
    });

    it("shows the planes open", () =>
    {
        for (const [place, normals] of [[3, [[1, 1, -1], [0, 0, 1]]], [5, [[1, -1, 1]]]] as const)
        {
            GoTo(place);
            const { azimuth, elevation } = problem.StartView();
            const towards = [Math.cos(elevation) * Math.cos(azimuth), Math.cos(elevation) * Math.sin(azimuth), Math.sin(elevation)];
            for (const normal of normals)
                expect(Math.abs(Dot([...normal], towards)) / Math.hypot(...normal)).toBeGreaterThan(0.3);
        }
    });
});
