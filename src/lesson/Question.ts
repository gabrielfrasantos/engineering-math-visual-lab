import { FormatNumber } from "./Format";

export interface Answer
{
    text: string;
    // Empty for the right answer.
    misconception: string;
}

export interface Question
{
    seed: number;
    prompt: string;
    answers: Answer[];
    right: number;
    fact: string;
}

// The values of the controls that belong to a question, and the question.
export interface PosedQuestion
{
    values: number[];
    question: Question;
    // True when the values break the hypothesis of the lesson. The scene shows this only after the answer.
    breaks?: boolean;
}

export function RightAnswer(answers: readonly Answer[]): number
{
    return answers.findIndex((answer) => answer.misconception === "");
}

// One step of the 32-bit FNV-1a hash for each byte, and one for the end of the text.
function Mix(hash: number, text: string): number
{
    const prime = 16777619;
    for (const byte of ToBytes(text))
        hash = Math.imul(hash ^ byte, prime);
    return Math.imul(hash, prime);
}

function ToBytes(text: string): number[]
{
    const bytes: number[] = [];
    for (const part of encodeURIComponent(text).matchAll(/%([0-9A-F]{2})|[^%]/g))
        bytes.push(part[1] === undefined ? part[0].charCodeAt(0) : parseInt(part[1], 16));
    return bytes;
}

// Equal for equal prompts, answers and numbers, on every device.
export function Fingerprint(posed: PosedQuestion): number
{
    const { question, values } = posed;
    let hash = Mix(2166136261, question.prompt);
    for (const answer of question.answers)
        hash = Mix(hash, answer.text);
    for (const value of values)
        hash = Mix(hash, FormatNumber(value));
    return Mix(hash, String(question.right)) >>> 0;
}

export function Verdict(question: Question, chosen: number): string
{
    if (chosen === question.right)
        return "Right. " + question.fact;

    return "Wrong. " + question.answers[chosen]!.misconception + " " + question.fact;
}
