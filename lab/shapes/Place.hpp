#pragma once

#include "numerical/math/Geometry3D.hpp"
#include <string>

namespace lab::shapes
{
    using Point = math::Vector3<float>;

    // The box and the ball share their centre, the origin.
    inline constexpr float wall{ 1.0f };

    struct Place
    {
        float distance{ 0.0f };
        // The largest size of the three coordinates.
        float reach{ 0.0f };
        bool inBall{ false };
        bool inBox{ false };
    };

    [[nodiscard]] Point MakePoint(float x, float y, float z);
    [[nodiscard]] Place Locate(const Point& point, float radius);
    // No point of the box is farther from the centre.
    [[nodiscard]] float CornerDistance();
    [[nodiscard]] std::string InWords(const Point& point);
}
