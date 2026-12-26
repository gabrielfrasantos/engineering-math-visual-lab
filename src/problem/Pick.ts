import { type Answer, type Question, RightAnswer, Shuffle } from "../lesson/Question";
import type { PickTask } from "./Task";

// The same seed for two steps would put their right answers at the same place.
export function SeedOfStep(seed: number, place: number): number
{
    return (seed + place * 10007) >>> 0;
}

export function MakePick(seed: number, place: number, lesson: string, title: string, prompt: string, unshuffled: Answer[], fact: string): PickTask
{
    return MakeOrderedPick(seed, lesson, title, prompt, Shuffle(unshuffled, SeedOfStep(seed, place)), fact);
}

// For answers whose texts name their place.
export function MakeOrderedPick(seed: number, lesson: string, title: string, prompt: string, answers: Answer[], fact: string): PickTask
{
    const question: Question = { seed, prompt, answers, right: RightAnswer(answers), fact };
    return { way: "pick", lesson, title, question };
}
