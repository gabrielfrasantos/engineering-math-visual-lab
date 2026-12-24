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

        // What an answer says about the points that have the property.
        static Statement MeaningOf(const std::string& answer)
        {
            const auto starts = [&answer](const char* words)
            {
                return answer.rfind(words, 0) == 0;
            };
            if (starts("One point") || starts("At least one point"))
                return AtLeastOne;
            if (starts("Most points"))
                return Most;
            if (starts("Every point") || starts("An argument that every point"))
                return Every;
            if (starts("The ") && answer.find(" random points ") != std::string::npos)
                return SampleOfTwo;
            EXPECT_EQ(answer, "Nothing.");
            return [](World)
            {
                return true;
            };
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

TEST_F(TestQuestions, the_prediction_asks_for_the_strongest_result_of_the_sample)
{
    for (std::uint32_t seed = 0; seed < 100; ++seed)
    {
        const auto posed = PosePrediction(seed);
        const auto right = MeaningOf(TextOfRight(posed));
        EXPECT_TRUE(Follows(SampleOfTwo, right));
        for (const auto& answer : posed.question.answers)
            if (Follows(SampleOfTwo, MeaningOf(answer.text)))
            {
                EXPECT_TRUE(Follows(right, MeaningOf(answer.text))) << answer.text;
            }
    }
}

TEST_F(TestQuestions, the_least_that_ends_or_proves_a_claim_follows_from_every_other_answer_that_does)
{
    int asked = 0;
    for (std::uint32_t seed = 0; seed < 300; ++seed)
    {
        const auto posed = PoseCheck(seed);
        if (!Asks(posed, "What is the least"))
            continue;
        ++asked;
        // “Every point is near” is false, and “some point is far” is true, exactly when one point is far.
        EXPECT_EQ(Asks(posed, "“Every point of the box is at most"), Asks(posed, "prove it false?"));
        EXPECT_EQ(Asks(posed, "“Some point of the box is farther"), Asks(posed, "prove it true?"));
        const auto right = MeaningOf(TextOfRight(posed));
        EXPECT_TRUE(Follows(right, AtLeastOne));
        for (const auto& answer : posed.question.answers)
        {
            EXPECT_THAT(answer.text, testing::EndsWith(" farther than " + lab::lesson::FormatNumber(posed.limit) + "."));
            EXPECT_TRUE(Follows(MeaningOf(answer.text), right)) << answer.text;
        }
    }
    EXPECT_GT(asked, 100);
}

TEST_F(TestQuestions, one_answer_alone_ends_a_some_claim)
{
    int asked = 0;
    for (std::uint32_t seed = 0; seed < 300; ++seed)
    {
        const auto posed = PoseCheck(seed);
        if (!Asks(posed, "“Some point of the box is outside the ball.”"))
            continue;
        ++asked;
        // The claim is false exactly when every point is in the ball.
        for (std::size_t i = 0; i < posed.question.answers.size(); ++i)
            EXPECT_EQ(Follows(MeaningOf(posed.question.answers[i].text), Every), i == posed.question.right) << posed.question.answers[i].text;
    }
    EXPECT_GT(asked, 50);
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
