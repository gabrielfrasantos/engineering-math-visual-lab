// The binary form of a tie can lie just below it. This rounds a tie up, as on paper.
const tie = 1e-9;

export function FormatDigits(value: number, digits: number): string
{
    const text = (Math.abs(value) + tie).toFixed(digits).replace(/\.?0+$/, "");
    return value < 0 && text !== "0" ? "−" + text : text;
}

// Takes one argument only, so that it fits array.map().
export function FormatNumber(value: number): string
{
    return FormatDigits(value, 3);
}

// A negative factor stands in brackets, as on paper.
export function ToFactor(value: number): string
{
    return value < 0 ? `(${FormatNumber(value)})` : FormatNumber(value);
}

// Such as 2 · e₁ + 1 · e₂, without the parts that are 0.
export function SumInWords(times: readonly number[], parts: readonly string[]): string
{
    return times.map((each, i) => ({ each, part: parts[i]! })).filter(({ each }) => each !== 0).map(({ each, part }) => `${ToFactor(each)} · ${part}`).join(" + ");
}
