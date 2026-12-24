import { Random } from "./Random";

export const fixedNumbers = 0;
export const maximumDraws = 20;

export function Pick<T>(random: Random, values: readonly [T, ...T[]]): T
{
    return values[random.Below(values.length)]!;
}

export function DrawNumbers<Numbers>(seed: number, draw: (random: Random) => Numbers, accept: (numbers: Numbers) => boolean, fallback: Numbers): Numbers
{
    if (seed === fixedNumbers)
        return fallback;

    const random = new Random(seed);
    for (let attempt = 0; attempt < maximumDraws; ++attempt)
    {
        const numbers = draw(random);
        if (accept(numbers))
            return numbers;
    }
    return fallback;
}
