#include "lab/quantifier/Example.hpp"
#include "lab/quantifier/Sample.hpp"
#include <cmath>
#include <gmock/gmock.h>

namespace
{
    using namespace lab::quantifier;

    class TestSample
        : public testing::Test
    {
    protected:
        static int Hundredths(const Point& point, std::size_t axis)
        {
            return static_cast<int>(std::lround(point.at(axis, 0) * 100.0f));
        }

        // Whole numbers, so a point on the surface needs no tolerance.
        static bool InBall(const Point& point, int tenths)
        {
            int square = 0;
            for (std::size_t axis = 0; axis < 3; ++axis)
                square += Hundredths(point, axis) * Hundredths(point, axis);
            return square <= 100 * tenths * tenths;
        }
    };
}

TEST_F(TestSample, the_first_point_is_the_same_on_every_platform)
{
    const auto first = DrawPoints(1, 1).at(0);

    EXPECT_EQ(Hundredths(first, 0), 21);
    EXPECT_EQ(Hundredths(first, 1), -2);
    EXPECT_EQ(Hundredths(first, 2), -67);
}

TEST_F(TestSample, each_point_is_in_the_box)
{
    for (std::uint32_t drawing = 1; drawing <= 99; ++drawing)
        for (const auto& point : DrawPoints(drawing, 200))
            ASSERT_TRUE(lab::shapes::Locate(point, 1.0f).inBox);
}

TEST_F(TestSample, a_larger_count_keeps_the_points_that_the_learner_saw)
{
    const auto few = DrawPoints(7, 10);
    const auto many = DrawPoints(7, 200);

    ASSERT_EQ(few.size(), 10u);
    ASSERT_EQ(many.size(), 200u);
    for (std::size_t i = 0; i < few.size(); ++i)
        for (std::size_t axis = 0; axis < 3; ++axis)
            EXPECT_EQ(few[i].at(axis, 0), many[i].at(axis, 0));
}

TEST_F(TestSample, another_drawing_has_other_points)
{
    EXPECT_NE(Hundredths(DrawPoints(1, 1)[0], 0), Hundredths(DrawPoints(2, 1)[0], 0));
}

TEST_F(TestSample, counts_the_same_points_as_whole_numbers)
{
    for (std::uint32_t drawing = 1; drawing <= 20; ++drawing)
        for (int tenths = 10; tenths <= 20; ++tenths)
        {
            const auto points = DrawPoints(drawing, 200);
            const auto expected = std::count_if(points.begin(), points.end(), [tenths](const Point& point)
                {
                    return InBall(point, tenths);
                });
            EXPECT_EQ(CountInBall(points, static_cast<float>(tenths) / 10.0f), static_cast<std::size_t>(expected)) << drawing << " r " << tenths;
        }
}

TEST_F(TestSample, random_points_miss_the_counterexample_that_a_corner_shows)
{
    for (std::uint32_t drawing = 1; drawing <= 99; ++drawing)
        EXPECT_EQ(CountInBall(DrawPoints(drawing, 200), 1.7f), 200u) << drawing;
    for (const auto x : { -1.0f, 1.0f })
        for (const auto y : { -1.0f, 1.0f })
            for (const auto z : { -1.0f, 1.0f })
            {
                EXPECT_FALSE(lab::shapes::Locate(lab::shapes::MakePoint(x, y, z), 1.7f).inBall);
                EXPECT_TRUE(lab::shapes::Locate(lab::shapes::MakePoint(x, y, z), 1.8f).inBall);
            }
}

TEST_F(TestSample, no_point_of_the_box_is_farther_than_a_corner)
{
    EXPECT_NEAR(lab::shapes::CornerDistance(), std::sqrt(3.0f), 1e-6f);
    for (int x = -10; x <= 10; ++x)
        for (int y = -10; y <= 10; ++y)
            for (int z = -10; z <= 10; ++z)
                ASSERT_LE(lab::shapes::Locate(lab::shapes::MakePoint(static_cast<float>(x) / 10.0f, static_cast<float>(y) / 10.0f, static_cast<float>(z) / 10.0f), 1.0f).distance,
                    lab::shapes::CornerDistance());
}

TEST_F(TestSample, the_code_of_the_lesson_judges_the_corner)
{
    EXPECT_FALSE(RunExample(2.0f, 3.4f));
    EXPECT_TRUE(RunExample(2.0f, 3.5f));
}
