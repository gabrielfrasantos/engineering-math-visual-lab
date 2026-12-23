#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <random>

namespace lab::lesson
{
    inline constexpr std::uint32_t fixedNumbers{ 0 };
    inline constexpr std::uint32_t maximumDraws{ 20 };

    template<class T, std::size_t N>
    [[nodiscard]] T Pick(std::mt19937& random, const std::array<T, N>& values)
    {
        return values[random() % N];
    }

    template<class Numbers, class Draw, class Accept>
    [[nodiscard]] Numbers DrawNumbers(std::uint32_t seed, const Draw& draw, const Accept& accept, const Numbers& fallback)
    {
        if (seed == fixedNumbers)
            return fallback;

        std::mt19937 random{ seed };
        for (std::uint32_t attempt = 0; attempt < maximumDraws; ++attempt)
        {
            const Numbers numbers = draw(random);
            if (accept(numbers))
                return numbers;
        }
        return fallback;
    }
}
