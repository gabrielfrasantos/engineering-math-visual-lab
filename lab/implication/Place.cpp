#include "lab/implication/Place.hpp"
#include "numerical/math/Math.hpp"
#include <algorithm>

namespace lab::implication
{
    namespace
    {
        // The controls move in tenths. Two different distances then differ by more than this.
        constexpr float onSurface{ 1e-4f };

        bool Implies(bool condition, bool result)
        {
            return !condition || result;
        }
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

    bool BallFits(float radius)
    {
        return radius <= wall + onSurface;
    }

    Statements Judge(const Place& place)
    {
        return { Implies(place.inBall, place.inBox), Implies(place.inBox, place.inBall), Implies(!place.inBall, !place.inBox), Implies(!place.inBox, !place.inBall) };
    }
}
