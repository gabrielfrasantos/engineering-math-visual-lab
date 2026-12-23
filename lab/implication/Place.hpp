#pragma once

#include "numerical/math/Geometry3D.hpp"

namespace lab::implication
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

    // Whether one point leaves each statement unbroken.
    struct Statements
    {
        bool claim{ true };
        bool converse{ true };
        bool inverse{ true };
        bool contrapositive{ true };
    };

    [[nodiscard]] Point MakePoint(float x, float y, float z);
    [[nodiscard]] Place Locate(const Point& point, float radius);
    [[nodiscard]] bool BallFits(float radius);
    [[nodiscard]] Statements Judge(const Place& place);
}
