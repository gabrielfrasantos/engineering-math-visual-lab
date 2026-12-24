#include "lab/lesson/Format.hpp"
#include "lab/quantifier/Questions.hpp"
#include <array>
#include <functional>
#include <gmock/gmock.h>
#include <map>

namespace
{
    using namespace lab::quantifier;
    using testing::HasSubstr;

    // A box with five points. Each bit says whether a point has the property of the claim.
    using World = unsigned;
    using Statement = std::function<bool(World)>;

    class TestQuestions
        : public testing::Test
    {
    protected:
        static int Count(World world)
        {
            int count = 0;
            for (unsigned i = 0; i < 5; ++i)
                count += static_cast<int>(world >> i & 1u);
            return count;
        }

        static bool Follows(const Statement& known, const Statement& result)
        {
            for (World world = 0; world < 32; ++world)
                if (known(world) && !result(world))
                    return false;
            return true;
        }

        static bool AtLeastOne(World world)
        {
            return Count(world) >= 1;
        }

        static bool Most(World world)
        {
            return Count(world) >= 3;
        }

        static bool Every(World world)
        {
            return Count(world) == 5;
        }

        static bool SampleOfTwo(World world)
        {
            return (world & 3u) == 3u;
        }

        static std::string TextOfRight(const PosedQuestion& posed)
        {
            return posed.question.answers.at(posed.question.right).text;
        }

        static bool Asks(const PosedQuestion& posed, const char* text)
        {
            return posed.question.prompt.find(text) != std::string::npos;
        }
    };
}

TEST_F(TestQuestions, the_first_prediction_uses_the_numbers_of_the_design)
{
    const auto posed = PosePrediction(0);
    const std::string fact = "One point in the ball proves “at least one”. The same 100 points are also in a ball of radius 1.7, but the corner (1, 1, 1) is not: its distance is 1.732.";

    EXPECT_EQ(posed.question.prompt, "The ball has radius 1.8. A computer drew 100 random points of the box. All 100 are in the ball. What do these 100 points alone prove?");
    EXPECT_EQ(TextOfRight(posed), "At least one point of the box is in the ball.");
    EXPECT_EQ(lab::lesson::Verdict(posed.question, 0), "Wrong. You treated examples as a proof. " + fact);
    EXPECT_EQ(lab::lesson::Verdict(posed.question, 1), "Wrong. You treated a sample as a count of all points. " + fact);
    EXPECT_EQ(lab::lesson::Verdict(posed.question, 3), "Wrong. You missed what one example proves. " + fact);
}

TEST_F(TestQuestions, the_prediction_asks_for_the_strongest_result_of_a_sample)
{
    EXPECT_FALSE(Follows(SampleOfTwo, Every));
    EXPECT_FALSE(Follows(SampleOfTwo, Most));
    EXPECT_TRUE(Follows(SampleOfTwo, AtLeastOne));
    for (std::uint32_t seed = 0; seed < 100; ++seed)
        EXPECT_EQ(TextOfRight(PosePrediction(seed)), "At least one point of the box is in the ball.");
}

TEST_F(TestQuestions, the_least_that_ends_or_proves_a_claim_is_one_point_in_every_small_world)
{
    const Statement noneHas = [](World world)
    {
        return !AtLeastOne(world);
    };
    // “Every point is near” is false when a point is far. “Some point is far” is true when a point is far.
    for (const Statement& shown : { Statement{ AtLeastOne }, Statement{ Most }, Statement{ Every } })
    {
        EXPECT_TRUE(Follows(shown, AtLeastOne));
        EXPECT_FALSE(Follows(shown, noneHas));
    }
    EXPECT_FALSE(Follows(AtLeastOne, Most));

    for (std::uint32_t seed = 0; seed < 300; ++seed)
    {
        const auto posed = PoseCheck(seed);
        if (Asks(posed, "What is the least"))
        {
            EXPECT_EQ(TextOfRight(posed), "One point of the box is farther than " + lab::lesson::FormatNumber(posed.limit) + ".") << posed.question.prompt;
        }
    }
}

TEST_F(TestQuestions, only_an_argument_for_every_point_ends_a_some_claim)
{
    EXPECT_FALSE(Follows(AtLeastOne, Every));
    EXPECT_FALSE(Follows(SampleOfTwo, Every));

    for (std::uint32_t seed = 0; seed < 300; ++seed)
    {
        const auto posed = PoseCheck(seed);
        if (Asks(posed, "is outside the ball"))
        {
            EXPECT_EQ(TextOfRight(posed), "An argument that holds for every point of the box.");
        }
    }
}

TEST_F(TestQuestions, each_wrong_answer_of_the_check_names_its_own_misconception)
{
    const std::map<std::string, std::array<std::string, 3>> expected{
        { "prove it false", { "You read “not every” as “most are not”.", "", "You read “not every” as “none”." } },
        { "prove it true", { "", "You read “some” as “most”.", "You read “some” as “every”." } },
        { "What proves the claim false", { "You used one example against a “some” claim.", "You treated examples as a proof.", "" } }
    };

    std::map<std::string, int> seen;
    for (std::uint32_t seed = 0; seed < 100; ++seed)
    {
        const auto posed = PoseCheck(seed);
        for (const auto& [asked, misconceptions] : expected)
        {
            if (!Asks(posed, asked.c_str()))
                continue;
            ++seen[asked];
            for (std::size_t i = 0; i < misconceptions.size(); ++i)
                EXPECT_EQ(posed.question.answers.at(i).misconception, misconceptions[i]) << posed.question.prompt;
        }
    }
    EXPECT_EQ(seen.size(), 3u);
}

TEST_F(TestQuestions, each_fact_agrees_with_the_numbers_of_its_question)
{
    for (std::uint32_t seed = 0; seed < 500; ++seed)
        for (const auto& posed : { PosePrediction(seed), PoseCheck(seed) })
        {
            const auto points = DrawPoints(posed.drawing, posed.count);
            const auto corner = lab::shapes::InWords(posed.corner);
            const auto place = lab::shapes::Locate(posed.corner, posed.radius);
            EXPECT_FLOAT_EQ(place.reach, 1.0f);
            EXPECT_FLOAT_EQ(place.distance, lab::shapes::CornerDistance());
            EXPECT_TRUE(place.inBall);
            EXPECT_EQ(CountInBall(points, posed.radius), posed.count);
            EXPECT_EQ(CountInBall(points, 1.7f), posed.count);
            if (posed.limit > 0.0f)
            {
                EXPECT_THAT(posed.question.prompt, HasSubstr(" " + lab::lesson::FormatNumber(posed.limit) + " from the centre.”"));
                EXPECT_GE(place.distance - posed.limit, 0.03f);
                EXPECT_THAT(posed.question.fact, testing::StartsWith("The corner " + corner + " is 1.732 from the centre."));
            }
            else
            {
                EXPECT_THAT(posed.question.prompt, HasSubstr(std::to_string(posed.count)));
                EXPECT_THAT(posed.question.prompt, HasSubstr(lab::lesson::FormatNumber(posed.radius)));
            }
        }
}

TEST_F(TestQuestions, the_check_draws_each_limit_with_each_direction)
{
    std::map<std::string, int> counts;
    for (std::uint32_t seed = 1; seed <= 3000; ++seed)
        ++counts[PoseCheck(seed).question.prompt];

    // Eight limits in two directions, and three radii with four counts.
    EXPECT_EQ(counts.size(), 28u);
    for (const auto& [prompt, count] : counts)
        EXPECT_GT(count, 40) << prompt;
}

TEST_F(TestQuestions, the_same_seed_gives_the_same_question)
{
    EXPECT_EQ(PoseCheck(7).question.prompt, PoseCheck(7).question.prompt);
    EXPECT_EQ(PoseCheck(7).drawing, PoseCheck(7).drawing);
}
