// The binary form of a tie can lie just below it. This rounds a tie up, as on paper.
const tie = 1e-9;

export function FormatNumber(value: number): string
{
    const text = (Math.abs(value) + tie).toFixed(3).replace(/\.?0+$/, "");
    return value < 0 && text !== "0" ? "−" + text : text;
}
