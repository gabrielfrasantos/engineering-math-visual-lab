#pragma once

#include <cstdlib>

namespace lab::implication::reference
{
    // Whole tenths, so a point on the surface needs no tolerance. The controls also move in tenths.
    struct Tenths
    {
        int x{ 0 };
        int y{ 0 };
        int z{ 0 };
    };

    inline bool InBall(const Tenths& point, int radius)
    {
        return point.x * point.x + point.y * point.y + point.z * point.z <= radius * radius;
    }

    inline bool InBox(const Tenths& point)
    {
        return std::abs(point.x) <= 10 && std::abs(point.y) <= 10 && std::abs(point.z) <= 10;
    }

    template<class Visit>
    void ForEachPoint(const Visit& visit)
    {
        for (int x = -15; x <= 15; ++x)
            for (int y = -15; y <= 15; ++y)
                for (int z = -15; z <= 15; ++z)
                    visit(Tenths{ x, y, z });
    }
}
