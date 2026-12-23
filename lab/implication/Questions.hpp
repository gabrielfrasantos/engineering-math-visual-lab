#pragma once

#include "lab/implication/Place.hpp"
#include "lab/lesson/Question.hpp"
#include <cstdint>

namespace lab::implication
{
    struct PosedQuestion
    {
        // The scene shows this point after the answer.
        Point point;
        float radius{ wall };
        lesson::Question question;
    };

    [[nodiscard]] PosedQuestion PosePrediction(std::uint32_t seed);
    [[nodiscard]] PosedQuestion PoseCheck(std::uint32_t seed);
}
