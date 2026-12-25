import { beforeEach, describe, expect, it } from "vitest";
import { MakeLessons } from "../src/catalogue/Catalogue";
import type { Lesson } from "../src/lesson/Lesson";
import { steps } from "../src/lesson/Runner";
import { Progress } from "../src/progress/Progress";
import { EmptyRecord, Read, type Record, Write } from "../src/progress/Record";
import { recordKey, Session, setAsideKey, type Shelf } from "../src/progress/Session";
import { AdvanceTo } from "./Helpers";

const text = `engineering-math-visual-lab-progress 3
open determinant
lesson determinant test open 5 1 1 6 2 -
lesson implication complete complete 0 4294967295 2 77 12 0
problem repair 2 open 9 55 1 -0.5,1,0.25
problem sensor 0 complete 0 3
attempt implication predict 0 2 wrong 1766500000
attempt implication check 77 0 right 1766500100
attempt implication review 78 1 wrong 1767104900
step repair 2 quantifier 9 -0.5,1,0.25 right 1767105000
end 10
`;
const record: Record = {
    openLesson: "determinant",
    bookmarks: new Map([
        ["implication", { step: "complete", completed: true, prediction: { seed: 0, fingerprint: 4294967295, chosen: 2 }, check: { seed: 77, fingerprint: 12, chosen: 0 } }],
        ["determinant", { step: "test", completed: false, prediction: { seed: 5, fingerprint: 1, chosen: 1 }, check: { seed: 6, fingerprint: 2 } }]
    ]),
    problems: new Map([
        ["repair", { place: 2, completed: false, seed: 9, fingerprint: 55, answers: [[1], [-0.5, 1, 0.25]] }],
        ["sensor", { place: 0, completed: true, seed: 0, fingerprint: 3, answers: [] }]
    ]),
    attempts: [
        { lesson: "implication", step: "predict", seed: 0, chosen: 2, right: false, time: 1766500000 },
        { lesson: "implication", step: "check", seed: 77, chosen: 0, right: true, time: 1766500100 },
        { lesson: "implication", step: "review", seed: 78, chosen: 1, right: false, time: 1767104900 },
        { problem: "repair", place: 1, lesson: "quantifier", step: "problem", seed: 9, answer: [-0.5, 1, 0.25], right: true, time: 1767105000 }
    ]
};

describe("the text of a record", () =>
{
    it.each([1, 2])("reads a record of version %d, which has no final problems", (version) =>
    {
        const old = text.replace("progress 3", `progress ${version}`).replace(/^(problem|step) .*\n/gm, "").replace("end 10", "end 7");
        expect(Read(old)).toEqual({ status: "good", record: { ...record, problems: new Map(), attempts: record.attempts.slice(0, 3) } });
    });

    it("keeps every entry", () =>
    {
        expect(Write(record)).toBe(text);
        expect(Read(text)).toEqual({ status: "good", record });
        expect(Read(text.replaceAll("\n", "\r\n"))).toEqual({ status: "good", record });
        expect(Read(Write(EmptyRecord()))).toEqual({ status: "good", record: EmptyRecord() });
    });

    it("keeps each step", () =>
    {
        for (const step of steps)
        {
            const one = { ...EmptyRecord(), bookmarks: new Map([["a", { ...record.bookmarks.get("determinant")!, step }]]) };
            expect(Read(Write(one))).toEqual({ status: "good", record: one });
        }
    });

    it("is unreadable when it is cut at any place or lacks one line", () =>
    {
        for (let length = 0; length < text.length; ++length)
            expect(Read(text.slice(0, length)).status, String(length)).toBe("unreadable");
        const lines = text.split("\n").slice(0, -1);
        for (const line of lines)
            expect(Read(lines.filter((each) => each !== line).join("\n") + "\n").status, line).toBe("unreadable");
    });

    it.each(["lesson a nowhere open 0 0 - 0 0 -", "lesson a test maybe 0 0 0 0 0 -", "lesson a test open -1 0 0 0 0 -", "lesson a test open 4294967296 0 0 0 0 -", "lesson a test open 0x1 0 0 0 0 -",
        "lesson a test open 0 0 0 0 0", "lesson a test open 0 0 0 0 0 - 1", "lesson  test open 0 0 0 0 0 -", "attempt a test 0 0 right 0", "attempt a predict 0 0 perhaps 0", "attempt a predict 0 - right 0",
        "problem a 1 open 0", "problem a x open 0 0", "problem a 1 maybe 0 0 1", "problem a 1 open 0 0 1,", "problem a 1 open 0 0 1,a", "problem a 1 open 0 0 --1", "problem a 1 open 0 0 1e9", "problem  1 open 0 0",
        "step a 1 b 0 1 perhaps 0", "step a 0 b 0 1 right 0", "step a 1 b 0 1 right", "step a 1  0 1 right 0", "step a 1 b 0 1; right 0", "surprise", "", "end 1"])("is unreadable with the entry “%s”", (line) =>
    {
        expect(Read(`engineering-math-visual-lab-progress 1\nopen a\n${line}\nend 3\n`).status).toBe("unreadable");
    });

    it("holds one bookmark for each lesson", () =>
    {
        const line = "lesson a claim open 0 0 - 0 0 -\n";
        expect(Read(`engineering-math-visual-lab-progress 1\nopen a\n${line}end 3\n`).status).toBe("good");
        expect(Read(`engineering-math-visual-lab-progress 1\nopen a\n${line}${line}end 4\n`).status).toBe("unreadable");
    });

    it("holds one mark for each final problem", () =>
    {
        const line = "problem a 0 open 0 0\n";
        expect(Read(`engineering-math-visual-lab-progress 3\nopen a\n${line}end 3\n`).status).toBe("good");
        expect(Read(`engineering-math-visual-lab-progress 3\nopen a\n${line}${line}end 4\n`).status).toBe("unreadable");
    });

    it("tells a newer version, whatever follows", () =>
    {
        expect(Read("engineering-math-visual-lab-progress 4\nunknown things\n").status).toBe("newerVersion");
        expect(Read("engineering-math-visual-lab-progress 0\nopen -\nend 2\n").status).toBe("unreadable");
        expect(Read("something else 2\n").status).toBe("unreadable");
    });
});

function Answer(lesson: Lesson, answer: number): void
{
    while (lesson.Runner().OpenQuestion() === undefined)
        expect(lesson.Next()).toBe(true);
    expect(lesson.Commit(answer)).toBe(true);
}

describe("progress", () =>
{
    let lessons: Lesson[];
    let progress: Progress;
    beforeEach(() =>
    {
        lessons = MakeLessons(5);
        progress = new Progress(lessons);
    });

    it("notes each answer, also in a later round", () =>
    {
        const lesson = lessons[0]!;
        Answer(lesson, 0);
        progress.NoteAnswer(lesson, 100);
        Answer(lesson, 1);
        progress.NoteAnswer(lesson, 200);
        lesson.Repeat(8);
        Answer(lesson, 1);
        progress.NoteAnswer(lesson, 300);

        const { attempts } = progress.Current();
        expect(attempts.length).toBe(3);
        expect(attempts[0]).toEqual({ lesson: "implication", step: "predict", seed: 0, chosen: 0, right: false, time: 100 });
        expect(attempts[1]).toMatchObject({ step: "check", seed: 5, chosen: 1, time: 200 });
        expect(attempts[2]).toMatchObject({ step: "predict", chosen: 1, time: 300 });
    });

    it("names a lesson that starts again only when that ends an open round", () =>
    {
        AdvanceTo(lessons[7]!, "test");
        const saved = progress.Current();
        const mark = saved.bookmarks.get("determinant")!;
        const changed = { ...mark, check: { ...mark.check, fingerprint: mark.check.fingerprint ^ 1 } };

        expect(progress.Load({ ...saved, bookmarks: new Map([["determinant", changed]]) }, 3)).toEqual(["Determinant"]);
        const closed = { ...changed, step: "claim" as const, completed: true, prediction: { seed: 0, fingerprint: 0 } };
        expect(progress.Load({ ...saved, bookmarks: new Map([["determinant", closed]]) }, 3)).toEqual([]);
        expect(lessons[7]!.Completed()).toBe(true);
    });

    it("keeps the entries of a lesson that it does not know", () =>
    {
        const future = { ...EmptyRecord(), openLesson: "future", bookmarks: new Map([["future", record.bookmarks.get("determinant")!]]), attempts: [{ ...record.attempts[0]!, lesson: "future" }] };
        progress.Load(future, 3);

        expect(progress.OpenLesson()).toBe(lessons[0]);
        expect(progress.Current().bookmarks.get("future")).toEqual(record.bookmarks.get("determinant"));
        expect(progress.Current().attempts).toEqual(future.attempts);
    });
});

class TestShelf implements Shelf
{
    readonly texts = new Map<string, string>();
    readonly full = new Set<string>();
    puts = 0;

    Get(key: string): string | undefined
    {
        return this.texts.get(key);
    }

    Put(key: string, value: string): boolean
    {
        ++this.puts;
        if (this.full.has(key))
            return false;
        this.texts.set(key, value);
        return true;
    }
}

describe("a session", () =>
{
    let shelf: TestShelf;
    let seed: number;
    const Open = () =>
    {
        const lessons = MakeLessons(5);
        return { lessons, session: new Session(lessons, MakeLessons(5), shelf, { Seed: () => ++seed, Now: () => 1766500000 }) };
    };
    beforeEach(() =>
    {
        shelf = new TestShelf();
        seed = 10;
    });

    it("goes on where the learner stopped", () =>
    {
        const first = Open();
        expect(first.session.Start()).toBe(first.lessons[0]);
        const lesson = first.lessons[7]!;
        first.session.NoteOpen(lesson);
        Answer(lesson, 0);
        first.session.NoteAnswer(lesson);

        const second = Open();
        expect(second.session.Start()).toBe(second.lessons[7]);
        expect(second.lessons[7]!.Mark()).toEqual(lesson.Mark());
        expect(second.session.Notice()).toBe("");
        expect(second.session.Export()).toBe(first.session.Export());
        expect(second.session.Export()).toContain("attempt determinant predict 0 0 wrong 1766500000");
    });

    it("tells at once that the browser does not keep progress, and tries again", () =>
    {
        shelf.full.add(recordKey);
        const { lessons, session } = Open();
        session.Start();
        expect(session.Notice()).toContain("This browser does not keep your progress.");
        shelf.full.clear();
        session.NoteOpen(lessons[1]!);
        expect(session.Notice()).toBe("");
        expect(shelf.Get(recordKey)).toBe(session.Export());
    });

    it("sets an unreadable record aside and lets the learner copy it", () =>
    {
        shelf.texts.set(recordKey, text.slice(0, 60));
        const { session } = Open();
        session.Start();
        expect(session.Notice()).toContain("could not read your saved progress");
        expect(session.SetAside()).toBe(text.slice(0, 60));
        expect(Read(shelf.Get(recordKey)!).status).toBe("good");
        session.DismissNotice();
        expect(session.Notice()).toBe("");
        expect(session.SetAside()).toBeDefined();
        session.Erase();
        expect(session.SetAside()).toBeUndefined();
    });

    it("keeps an earlier unreadable record beside a new one", () =>
    {
        for (const damaged of ["first damage", "second damage", "second damage"])
        {
            shelf.texts.set(recordKey, damaged);
            Open().session.Start();
        }
        expect(shelf.Get(setAsideKey)).toBe("first damage\nsecond damage");
    });

    it("does not overwrite an unreadable record that it cannot set aside", () =>
    {
        shelf.texts.set(recordKey, "damaged");
        shelf.full.add(setAsideKey);
        const { lessons, session } = Open();
        session.Start();
        session.NoteOpen(lessons[1]!);
        expect(shelf.Get(recordKey)).toBe("damaged");
        expect(session.Notice()).toContain("The page does not save.");
        expect(session.SetAside()).toBe("damaged");
        expect(session.MayChange()).toBe(false);
    });

    it("does not change the record of a newer version", () =>
    {
        const newer = "engineering-math-visual-lab-progress 4\nunknown things\n";
        shelf.texts.set(recordKey, newer);
        const { lessons, session } = Open();
        session.Start();
        session.NoteOpen(lessons[1]!);
        expect(shelf.Get(recordKey)).toBe(newer);
        expect(session.Notice()).toContain("A newer version of this page");
        expect(session.SetAside()).toBe(newer);
        expect(session.MayChange()).toBe(false);
    });

    it("takes over what another page saves, without saving again", () =>
    {
        const one = Open();
        const two = Open();
        one.session.Start();
        two.session.Start();
        one.session.Follow();
        expect(one.session.Follow()).toBe(false);

        Answer(two.lessons[0]!, 0);
        two.session.NoteAnswer(two.lessons[0]!);
        const puts = shelf.puts;
        expect(one.session.Follow()).toBe(true);
        expect(one.lessons[0]!.Mark()).toEqual(two.lessons[0]!.Mark());
        expect(one.session.Export()).toBe(two.session.Export());
        expect(one.session.Follow()).toBe(false);
        expect(shelf.puts).toBe(puts);
    });

    it("keeps its controls when another page only opens another lesson", () =>
    {
        const one = Open();
        one.session.Start();
        AdvanceTo(one.lessons[0]!, "test");
        one.session.NoteOpen(one.lessons[0]!);
        const two = Open();
        two.session.Start();
        one.lessons[0]!.SetValue(0, 0.5);
        two.session.NoteOpen(two.lessons[1]!);

        expect(one.session.Follow()).toBe(false);
        expect(one.lessons[0]!.Values()[0]).toBe(0.5);
    });

    it("keeps its progress when the shelf loses or damages the record", () =>
    {
        const { lessons, session } = Open();
        session.Start();
        AdvanceTo(lessons[0]!, "test");
        for (const lost of [undefined, "damaged"])
        {
            if (lost === undefined)
                shelf.texts.clear();
            else
                shelf.texts.set(recordKey, lost);
            expect(session.Follow()).toBe(false);
            expect(lessons[0]!.Runner().Current()).toBe("test");
        }
        session.NoteOpen(lessons[0]!);
        expect(shelf.Get(recordKey)).toBe(session.Export());
    });

    it("stops saving when a newer version of the page saves", () =>
    {
        const { lessons, session } = Open();
        session.Start();
        const newer = "engineering-math-visual-lab-progress 4\n";
        shelf.texts.set(recordKey, newer);
        expect(session.Follow()).toBe(true);
        session.NoteOpen(lessons[1]!);
        expect(shelf.Get(recordKey)).toBe(newer);
    });

    it("imports a good record and refuses every other text", () =>
    {
        const other = Open();
        other.session.Start();
        Answer(other.lessons[1]!, 2);
        other.session.NoteAnswer(other.lessons[1]!);
        other.session.NoteOpen(other.lessons[1]!);
        const exported = other.session.Export();

        shelf = new TestShelf();
        const { lessons, session } = Open();
        session.Start();
        const before = session.Export();
        expect([session.CheckImport("hello"), session.CheckImport("engineering-math-visual-lab-progress 4\n"), session.CheckImport(exported)]).toEqual(["unreadable", "newerVersion", "good"]);
        session.Import("hello");
        expect(session.Export()).toBe(before);
        expect(session.Import(exported)).toBe(lessons[1]);
        expect(shelf.Get(recordKey)).toBe(exported);
    });

    it("erases every answer", () =>
    {
        const { lessons, session } = Open();
        session.Start();
        AdvanceTo(lessons[1]!, "complete");
        session.NoteAnswer(lessons[1]!);
        session.NoteOpen(lessons[1]!);
        expect(session.Erase()).toBe(lessons[0]);
        expect([lessons[1]!.Completed(), lessons[1]!.Runner().Current()]).toEqual([false, "claim"]);
        expect(shelf.Get(recordKey)).not.toContain("attempt");
    });
});
