#include "lab/shapes/Place.hpp"
#include "lab/lesson/Format.hpp"
#include "numerical/math/Math.hpp"
#include <algorithm>

namespace lab::shapes
{
    namespace
    {
        // The points move in hundredths and the radius in tenths. Two different distances then differ by more than this.
        constexpr float onSurface{ 1e-5f };
    }

    Point MakePoint(float x, float y, float z)
    {
        return Point{ { x }, { y }, { z } };
    }

    Place Locate(const Point& point, float radius)
    {
        Place place;
        place.distance = math::VectorNorm(point);
        for (std::size_t axis = 0; axis < 3; ++axis)
            place.reach = std::max(place.reach, math::Abs(point.at(axis, 0)));
        place.inBall = place.distance <= radius + onSurface;
        place.inBox = place.reach <= wall + onSurface;
        return place;
    }

    float CornerDistance()
    {
        return math::VectorNorm(MakePoint(wall, wall, wall));
    }

    std::string InWords(const Point& point)
    {
        using lesson::FormatNumber;
        return "(" + FormatNumber(point.at(0, 0)) + ", " + FormatNumber(point.at(1, 0)) + ", " + FormatNumber(point.at(2, 0)) + ")";
    }
}
