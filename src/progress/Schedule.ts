import type { Attempt, ProblemAttempt } from "./Record";

const day = 24 * 60 * 60;
// In days. A right review answer leads to the next one.
const waits = [1, 3, 7, 21] as const;
const firstWait = 7;
// The wait of a claim that left the reviews.
const forever = Infinity;

export interface Entry
{
    // Undefined until the claim enters the reviews.
    wait?: number;
    // The time of the answer that started the wait.
    since: number;
    // The seed of the last check or review. Undefined until the lesson is complete.
    seed?: number;
}

function WaitAfter(wait: number | undefined, { step, right }: Attempt): number | undefined
{
    if (!right)
        return waits[0];
    if (step === "review")
        return waits.find((each) => each > (wait ?? 0)) ?? forever;
    return step === "check" ? wait ?? firstWait : wait;
}

function EntryAfter(entry: Entry, attempt: Attempt | ProblemAttempt): Entry
{
    if (attempt.step === "problem")
        return attempt.right ? entry : { ...entry, wait: waits[0], since: attempt.time };

    const wait = WaitAfter(entry.wait, attempt);
    const keepsWait = attempt.step === "predict" && attempt.right;
    const seed = attempt.step === "predict" ? entry.seed : attempt.seed;
    return { since: keepsWait ? entry.since : attempt.time, ...(wait === undefined ? {} : { wait }), ...(seed === undefined ? {} : { seed }) };
}

// The answers of the learner decide the schedule, so the record does not store it. The key is the lesson.
export function MakeSchedule(attempts: readonly (Attempt | ProblemAttempt)[]): Map<string, Entry>
{
    const schedule = new Map<string, Entry>();
    for (const attempt of attempts)
        schedule.set(attempt.lesson, EntryAfter(schedule.get(attempt.lesson) ?? { since: 0 }, attempt));
    return schedule;
}

function DueTime({ wait, since, seed }: Entry): number
{
    return wait === undefined || seed === undefined ? forever : since + wait * day;
}

// The lessons with a claim that is due, the oldest due date first.
export function Due(schedule: ReadonlyMap<string, Entry>, now: number): string[]
{
    const due = [...schedule].filter(([, entry]) => DueTime(entry) <= now);
    return due.sort(([, a], [, b]) => DueTime(a) - DueTime(b)).map(([lesson]) => lesson);
}

// 0 when the claim is due. Undefined when it does not come back.
export function DaysLeft(entry: Entry, now: number): number | undefined
{
    const time = DueTime(entry);
    return time === forever ? undefined : Math.max(0, Math.ceil((time - now) / day));
}
