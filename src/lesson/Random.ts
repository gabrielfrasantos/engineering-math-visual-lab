const size = 624;
const shift = 397;

// The 32-bit Mersenne Twister, so that a seed gives the same question on every device.
export class Random
{
    private readonly state = new Uint32Array(size);
    private index = size;

    constructor(seed: number)
    {
        this.state[0] = seed;
        for (let i = 1; i < size; ++i)
        {
            const previous = this.At(i - 1);
            this.state[i] = Math.imul(1812433253, previous ^ (previous >>> 30)) + i;
        }
    }

    Next(): number
    {
        if (this.index === size)
            this.Refill();

        let value = this.At(this.index++);
        value ^= value >>> 11;
        value ^= (value << 7) & 0x9d2c5680;
        value ^= (value << 15) & 0xefc60000;
        return (value ^ (value >>> 18)) >>> 0;
    }

    Below(limit: number): number
    {
        return this.Next() % limit;
    }

    private At(index: number): number
    {
        return this.state[index % size]!;
    }

    private Refill(): void
    {
        for (let i = 0; i < size; ++i)
        {
            const mixed = (this.At(i) & 0x80000000) | (this.At(i + 1) & 0x7fffffff);
            this.state[i] = this.At(i + shift) ^ (mixed >>> 1) ^ (mixed & 1 ? 0x9908b0df : 0);
        }
        this.index = 0;
    }
}

// Every bit of a seed turned round, as another seed.
export function Opposite(seed: number): number
{
    return ~seed >>> 0;
}
