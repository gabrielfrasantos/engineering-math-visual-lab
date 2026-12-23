#pragma once

#include <cstdint>

namespace lab::implication
{
    enum class Health : std::uint8_t
    {
        unknown,
        faulty
    };

    // Runs the code that the lesson shows.
    [[nodiscard]] Health RunExample(float reading);
}
