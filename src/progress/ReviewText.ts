import type { Lesson } from "../lesson/Lesson";
import type { Paragraph } from "../lesson/LessonText";

function InDays(days: number): string
{
    return days === 1 ? "in 1 day" : `in ${days} days`;
}

export function DueText(count: number): string
{
    return count === 1 ? "1 claim is due. Do it first." : `${count} claims are due. Do them first.`;
}

// For the list of the lessons.
export function ReturnText(days: number | undefined): string
{
    if (days === undefined)
        return "";
    return days === 0 ? "due now" : `back ${InDays(days)}`;
}

// The days say when the claim comes back after the answer.
export function ReviewParagraphs(review: Lesson, days: number | undefined): Paragraph[]
{
    const question = review.Runner().OpenQuestion();
    if (question !== undefined)
        return [{ style: "body", text: question.prompt }, { style: "note", text: "Do not open the lesson first. Your answer is final." }];

    const { claim, keep } = review.text;
    return [
        { style: "verdict", text: review.Runner().LastVerdict() },
        { style: "heading", text: "The claim" },
        { style: "body", text: claim.sentence },
        { style: "heading", text: "Keep" },
        { style: "body", text: keep.sentence },
        { style: "note", text: days === undefined ? "This claim leaves the reviews. A wrong answer in its lesson brings it back." : `This claim comes back ${InDays(days)}.` }
    ];
}
