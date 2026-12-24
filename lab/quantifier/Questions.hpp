#pragma once

#include "lab/lesson/Question.hpp"
#include "lab/quantifier/Sample.hpp"
#include <cstdint>

namespace lab::quantifier
{
    // The largest radius in tenths that misses the corners, and the smallest that reaches them.
    inline constexpr float shortRadius{ 1.7f };
    inline constexpr float reachingRadius{ 1.8f };

    struct PosedQuestion
    {
        // The scene shows this corner after a check.
        Point corner;
        float radius{ reachingRadius };
        std::uint32_t count{ 100 };
        std::uint32_t drawing{ 1 };
        // The distance that a check compares with. Zero when the question is about the ball.
        float limit{ 0.0f };
        lesson::Question question;
    };

    [[nodiscard]] PosedQuestion PosePrediction(std::uint32_t seed);
    [[nodiscard]] PosedQuestion PoseCheck(std::uint32_t seed);
}
