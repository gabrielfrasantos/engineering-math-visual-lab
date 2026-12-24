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
