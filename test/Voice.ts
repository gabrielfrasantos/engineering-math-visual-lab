import { expect } from "vitest";

export function ExpectVoice(text: string): void
{
    expect(text).not.toMatch(/might|maybe|perhaps|almost|great(?!er)|amazing|please|feel free|not quite|let us|let's|!/i);
}
