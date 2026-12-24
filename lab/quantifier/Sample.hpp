#pragma once

#include "lab/shapes/Place.hpp"
#include <cstddef>
#include <cstdint>
#include <vector>

namespace lab::quantifier
{
    using shapes::Point;

    // The first points of a drawing do not depend on the count.
    [[nodiscard]] std::vector<Point> DrawPoints(std::uint32_t drawing, std::size_t count);
    [[nodiscard]] std::size_t CountInBall(const std::vector<Point>& points, float radius);
}
