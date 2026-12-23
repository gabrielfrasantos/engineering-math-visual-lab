#include "lab/implication/Example.hpp"
#include "lab/implication/Place.hpp"
#include "lab/implication/test/Reference.hpp"
#include <gmock/gmock.h>

namespace
{
    using namespace lab::implication;

    class TestPlace
        : public testing::Test
    {
    protected:
        static Point ToPoint(const reference::Tenths& tenths)
        {
            return MakePoint(static_cast<float>(tenths.x) / 10.0f, static_cast<float>(tenths.y) / 10.0f, static_cast<float>(tenths.z) / 10.0f);
        }

        static constexpr float tolerance{ 1e-5f };
    };
}

TEST_F(TestPlace, measures_the_distance_and_the_largest_size)
{
    const auto place = Locate(MakePoint(0.2f, -0.6f, 0.3f), 1.0f);

    EXPECT_NEAR(place.distance, 0.7f, tolerance);
    EXPECT_NEAR(place.reach, 0.6f, tolerance);
}

TEST_F(TestPlace, finds_the_same_place_as_whole_numbers_for_each_point_and_radius)
{
    for (int radius = 5; radius <= 16; ++radius)
        reference::ForEachPoint([radius](const reference::Tenths& tenths)
            {
                const auto place = Locate(ToPoint(tenths), static_cast<float>(radius) / 10.0f);
                ASSERT_EQ(place.inBall, reference::InBall(tenths, radius)) << tenths.x << " " << tenths.y << " " << tenths.z << " r " << radius;
                ASSERT_EQ(place.inBox, reference::InBox(tenths)) << tenths.x << " " << tenths.y << " " << tenths.z;
            });
}

TEST_F(TestPlace, no_point_breaks_the_claim_while_the_ball_fits)
{
    for (int radius = 5; radius <= 10; ++radius)
        reference::ForEachPoint([radius](const reference::Tenths& tenths)
            {
                ASSERT_TRUE(Judge(Locate(ToPoint(tenths), static_cast<float>(radius) / 10.0f)).claim);
            });
}

TEST_F(TestPlace, each_ball_that_does_not_fit_has_a_point_that_breaks_the_claim)
{
    for (int radius = 11; radius <= 16; ++radius)
    {
        const auto statements = Judge(Locate(MakePoint(static_cast<float>(radius) / 10.0f, 0.0f, 0.0f), static_cast<float>(radius) / 10.0f));
        EXPECT_FALSE(statements.claim) << radius;
    }
}

TEST_F(TestPlace, judges_the_four_statements_in_each_of_the_four_cases)
{
    struct Case
    {
        bool inBall;
        bool inBox;
        Statements expected;
    };

    for (const auto& [inBall, inBox, expected] : { Case{ true, true, { true, true, true, true } }, Case{ false, true, { true, false, false, true } },
             Case{ true, false, { false, true, true, false } }, Case{ false, false, { true, true, true, true } } })
    {
        const auto statements = Judge({ 0.0f, 0.0f, inBall, inBox });
        EXPECT_EQ(statements.claim, expected.claim) << inBall << inBox;
        EXPECT_EQ(statements.converse, expected.converse) << inBall << inBox;
        EXPECT_EQ(statements.inverse, expected.inverse) << inBall << inBox;
        EXPECT_EQ(statements.contrapositive, expected.contrapositive) << inBall << inBox;
    }
}

TEST_F(TestPlace, the_code_that_the_lesson_shows_proves_a_fault_but_never_health)
{
    EXPECT_EQ(RunExample(6.0f), Health::faulty);
    EXPECT_EQ(RunExample(-6.0f), Health::faulty);
    EXPECT_EQ(RunExample(1.0f), Health::unknown);
}
