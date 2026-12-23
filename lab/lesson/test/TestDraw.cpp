#include "lab/lesson/Draw.hpp"
#include <gmock/gmock.h>

namespace
{
    class TestDraw
        : public testing::Test
    {
    protected:
        static std::uint32_t Die(std::mt19937& random)
        {
            return lab::lesson::Pick(random, std::array<std::uint32_t, 6>{ 1, 2, 3, 4, 5, 6 });
        }

        static constexpr std::uint32_t fallback{ 99 };
    };
}

TEST_F(TestDraw, same_seed_gives_the_same_numbers)
{
    const auto any = [](std::uint32_t)
    {
        return true;
    };

    for (std::uint32_t seed = 1; seed < 50; ++seed)
        EXPECT_EQ(lab::lesson::DrawNumbers(seed, Die, any, fallback), lab::lesson::DrawNumbers(seed, Die, any, fallback));
}

TEST_F(TestDraw, fixed_seed_gives_the_fallback_without_a_draw)
{
    const auto any = [](std::uint32_t)
    {
        return true;
    };

    EXPECT_EQ(lab::lesson::DrawNumbers(lab::lesson::fixedNumbers, Die, any, fallback), fallback);
}

TEST_F(TestDraw, redraws_until_the_numbers_are_accepted)
{
    const auto isSix = [](std::uint32_t value)
    {
        return value == 6;
    };

    std::uint32_t sixes = 0;
    for (std::uint32_t seed = 1; seed < 50; ++seed)
    {
        const auto drawn = lab::lesson::DrawNumbers(seed, Die, isSix, fallback);
        EXPECT_TRUE(drawn == 6 || drawn == fallback);
        sixes += drawn == 6 ? 1 : 0;
    }
    EXPECT_GT(sixes, 40u);
}

TEST_F(TestDraw, gives_the_fallback_after_twenty_rejected_draws)
{
    std::uint32_t draws = 0;
    const auto reject = [&draws](std::uint32_t)
    {
        ++draws;
        return false;
    };

    EXPECT_EQ(lab::lesson::DrawNumbers(3, Die, reject, fallback), fallback);
    EXPECT_EQ(draws, 20u);
}
