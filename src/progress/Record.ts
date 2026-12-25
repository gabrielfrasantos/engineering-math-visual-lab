import type { Bookmark, BookmarkedQuestion } from "../lesson/Lesson";
import { type Step, steps } from "../lesson/Runner";
import type { ProblemAnswer, ProblemMark } from "../problem/Problem";

// One committed answer.
export interface Attempt
{
    lesson: string;
    step: "predict" | "check" | "review";
    seed: number;
    chosen: number;
    right: boolean;
    // In seconds since 1970, UTC.
    time: number;
}

// One committed answer in a final problem.
export interface ProblemAttempt extends ProblemAnswer
{
    problem: string;
    step: "problem";
    time: number;
}

export interface Record
{
    // The lesson or the final problem that was open last.
    openLesson: string;
    bookmarks: Map<string, Bookmark>;
    problems: Map<string, ProblemMark>;
    // In the order of the answers.
    attempts: (Attempt | ProblemAttempt)[];
}

export type ReadResult = { status: "good"; record: Record } | { status: "newerVersion" | "unreadable" };

const header = "engineering-math-visual-lab-progress";
// Version 1 has no reviews and version 2 has no final problems. An older page cannot read them, so it must see a newer number.
const version = 3;
const oldestVersion = 1;
const nothing = "-";
const largestWord = 0xffffffff;
const unreadable: ReadResult = { status: "unreadable" };

export function EmptyRecord(): Record
{
    return { openLesson: "", bookmarks: new Map(), problems: new Map(), attempts: [] };
}

function QuestionWords(question: BookmarkedQuestion): string
{
    return `${question.seed} ${question.fingerprint} ${question.chosen ?? nothing}`;
}

function BookmarkLine(id: string, mark: Bookmark): string
{
    return `lesson ${id} ${mark.step} ${mark.completed ? "complete" : "open"} ${QuestionWords(mark.prediction)} ${QuestionWords(mark.check)}`;
}

function ProblemLine(id: string, { place, completed, seed, fingerprint, answers }: ProblemMark): string
{
    return ["problem", id, place, completed ? "complete" : "open", seed, fingerprint, ...answers.map(String)].join(" ");
}

function AttemptLine(attempt: Attempt | ProblemAttempt): string
{
    if (attempt.step === "problem")
        return `step ${attempt.problem} ${attempt.place + 1} ${attempt.lesson} ${attempt.seed} ${String(attempt.answer)} ${attempt.right ? "right" : "wrong"} ${attempt.time}`;
    return `attempt ${attempt.lesson} ${attempt.step} ${attempt.seed} ${attempt.chosen} ${attempt.right ? "right" : "wrong"} ${attempt.time}`;
}

function InOrder<Mark>(marks: ReadonlyMap<string, Mark>): [string, Mark][]
{
    return [...marks].sort(([a], [b]) => (a < b ? -1 : 1));
}

// Plain text, one entry per line. The last line counts the lines before it, so a cut record is unreadable.
export function Write(record: Record): string
{
    const lines = [
        `${header} ${version}`,
        `open ${record.openLesson === "" ? nothing : record.openLesson}`,
        ...InOrder(record.bookmarks).map(([id, mark]) => BookmarkLine(id, mark)),
        ...InOrder(record.problems).map(([id, mark]) => ProblemLine(id, mark)),
        ...record.attempts.map(AttemptLine)
    ];
    return [...lines, `end ${lines.length}`].join("\n") + "\n";
}

function ToNumber(word: string | undefined, largest = largestWord): number | undefined
{
    if (word === undefined || !/^\d+$/.test(word))
        return undefined;
    const value = Number(word);
    return value <= largest ? value : undefined;
}

function ToQuestion(words: readonly string[]): BookmarkedQuestion | undefined
{
    const seed = ToNumber(words[0]);
    const fingerprint = ToNumber(words[1]);
    const chosen = ToNumber(words[2]);
    if (seed === undefined || fingerprint === undefined || (chosen === undefined && words[2] !== nothing))
        return undefined;
    return chosen === undefined ? { seed, fingerprint } : { seed, fingerprint, chosen };
}

function AddBookmark(words: readonly string[], record: Record): boolean
{
    const [, id, step, completion] = words;
    const prediction = ToQuestion(words.slice(4, 7));
    const check = ToQuestion(words.slice(7, 10));
    if (words.length !== 10 || !id || record.bookmarks.has(id) || !steps.includes(step as Step) || !prediction || !check)
        return false;
    if (completion !== "open" && completion !== "complete")
        return false;

    record.bookmarks.set(id, { step: step as Step, completed: completion === "complete", prediction, check });
    return true;
}

function AddAttempt(words: readonly string[], record: Record): boolean
{
    const [, lesson, step, , , result] = words;
    const seed = ToNumber(words[3]);
    const chosen = ToNumber(words[4]);
    const time = ToNumber(words[6], Number.MAX_SAFE_INTEGER);
    if (words.length !== 7 || !lesson || seed === undefined || chosen === undefined || time === undefined)
        return false;
    if ((step !== "predict" && step !== "check" && step !== "review") || (result !== "right" && result !== "wrong"))
        return false;

    record.attempts.push({ lesson, step, seed, chosen, right: result === "right", time });
    return true;
}

// Such as "-0.5,1,0.25".
function ToNumbers(word: string | undefined): number[] | undefined
{
    return word !== undefined && /^-?\d{1,9}(\.\d{1,9})?(,-?\d{1,9}(\.\d{1,9})?)*$/.test(word) ? word.split(",").map(Number) : undefined;
}

function AddProblem(words: readonly string[], record: Record): boolean
{
    const [, id, , completion] = words;
    const [place, seed, fingerprint] = [words[2], words[4], words[5]].map((word) => ToNumber(word));
    const answers = words.slice(6).map(ToNumbers).filter((answer) => answer !== undefined);
    if (!id || record.problems.has(id) || place === undefined || seed === undefined || fingerprint === undefined || answers.length !== words.length - 6)
        return false;
    if (completion !== "open" && completion !== "complete")
        return false;

    record.problems.set(id, { place, completed: completion === "complete", seed, fingerprint, answers });
    return true;
}

function AddStep(words: readonly string[], record: Record): boolean
{
    const [, problem, , lesson, , , result] = words;
    const [number, seed] = [ToNumber(words[2]), ToNumber(words[4])];
    const answer = ToNumbers(words[5]);
    const time = ToNumber(words[7], Number.MAX_SAFE_INTEGER);
    if (words.length !== 8 || !problem || !number || !lesson || seed === undefined || answer === undefined || time === undefined)
        return false;
    if (result !== "right" && result !== "wrong")
        return false;

    record.attempts.push({ problem, place: number - 1, lesson, step: "problem", seed, answer, right: result === "right", time });
    return true;
}

const readers: { [kind: string]: (words: readonly string[], record: Record) => boolean } = { lesson: AddBookmark, problem: AddProblem, attempt: AddAttempt, step: AddStep };

function AddEntry(line: string, record: Record): boolean
{
    const words = line.split(" ");
    const kind = words[0]!;
    return Object.hasOwn(readers, kind) && readers[kind]!(words, record);
}

function AddOpenLesson(line: string, record: Record): boolean
{
    const words = line.split(" ");
    if (words.length !== 2 || words[0] !== "open" || !words[1])
        return false;
    record.openLesson = words[1] === nothing ? "" : words[1];
    return true;
}

function VersionOf(line: string): number
{
    const words = line.split(" ");
    return words.length === 2 && words[0] === header ? ToNumber(words[1]) ?? 0 : 0;
}

export function Read(text: string): ReadResult
{
    const lines = text.replaceAll("\r\n", "\n").split("\n");
    const found = VersionOf(lines[0]!);
    if (found > version)
        return { status: "newerVersion" };

    const ending = lines.pop();
    if (found < oldestVersion || ending !== "" || lines.length < 3 || lines.at(-1) !== `end ${lines.length - 1}`)
        return unreadable;

    const record = EmptyRecord();
    const good = AddOpenLesson(lines[1]!, record) && lines.slice(2, -1).every((line) => AddEntry(line, record));
    return good ? { status: "good", record } : unreadable;
}
