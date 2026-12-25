import { FormatNumber, ToFactor } from "../lesson/Format";
import { FromPoint } from "../shapes/Place";
import { Fitting, type Plane3, type State } from "./Planes";

// Such as "x − 2y = 1".
export function InWords({ factors, right }: Plane3): string
{
    let left = "";
    FromPoint(factors).forEach((factor, i) =>
    {
        if (factor === 0)
            return;
        const sign = left === "" ? (factor < 0 ? "−" : "") : factor < 0 ? " − " : " + ";
        const size = Math.abs(factor);
        left += sign + (size === 1 ? "" : FormatNumber(size)) + "xyz"[i]!;
    });
    return `${left} = ${FormatNumber(right)}`;
}

// Such as "plane 2 minus plane 1". At least one of the two numbers of the recipe is 1, and the other one is 1 or −1.
export function JoinInWords([s, t]: State["recipe"], first: string, second: string, signs: readonly [string, string] = ["plus", "minus"]): string
{
    if (s < 0)
        return `${second} ${signs[1]} ${first}`;
    return `${first} ${signs[t < 0 ? 1 : 0]} ${second}`;
}

// Why three planes with the determinant 0 share a line or nothing.
export function FitInWords(state: State): string
{
    const [first, second, third] = state.right;
    const sum = `${JoinInWords(state.recipe, ToFactor(first), ToFactor(second), ["+", "−"])} = ${FormatNumber(Fitting(state))}`;
    return `The right-hand sides give ${sum}, and plane 3 has ${FormatNumber(third)}. ${Fitting(state) === third ? "They fit" : "They do not fit"}`;
}
