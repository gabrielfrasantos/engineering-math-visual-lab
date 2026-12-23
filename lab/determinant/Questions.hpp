#pragma once

#include "lab/determinant/Maps.hpp"
#include "lab/lesson/Question.hpp"
#include <cstdint>

namespace lab::determinant
{
    struct PosedQuestion
    {
        Matrix map;
        lesson::Question question;
    };

    // "Does the volume grow, stay or shrink?" The volume factor is exactly 1 or at least 0.15 away from it.
    [[nodiscard]] PosedQuestion PosePrediction(std::uint32_t seed);

    // "What are the volume factor and the orientation?" The determinant is always negative.
    [[nodiscard]] PosedQuestion PoseCheck(std::uint32_t seed);
}
