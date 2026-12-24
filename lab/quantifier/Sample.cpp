#include "lab/quantifier/Sample.hpp"
#include <algorithm>
#include <random>

namespace lab::quantifier
{
    std::vector<Point> DrawPoints(std::uint32_t drawing, std::size_t count)
    {
        constexpr std::uint32_t places{ 201 };
        std::mt19937 random{ drawing };
        std::vector<Point> points(count);
        for (auto& point : points)
            for (std::size_t axis = 0; axis < 3; ++axis)
                point.at(axis, 0) = shapes::wall * (static_cast<float>(random() % places) / 100.0f - 1.0f);
        return points;
    }

    std::size_t CountInBall(const std::vector<Point>& points, float radius)
    {
        return static_cast<std::size_t>(std::count_if(points.begin(), points.end(), [radius](const Point& point)
            {
                return shapes::Locate(point, radius).inBall;
            }));
    }
}
