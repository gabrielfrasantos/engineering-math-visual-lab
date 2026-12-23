#include "lab/implication/Questions.hpp"
#include "lab/implication/test/Reference.hpp"
#include "lab/lesson/Format.hpp"
#include <array>
#include <cmath>
#include <gmock/gmock.h>
#include <map>
#include <set>

namespace
{
    using namespace lab::implication;
    using testing::HasSubstr;

    class TestQuestions
        : public testing::Test
    {
    protected:
        // Reads the question as the learner does and searches the points for the answer.
        static std::string AnswerFromSearch(const PosedQuestion& posed)
        {
            const auto radius = static_cast<int>(std::lround(posed.radius * 10.0f));
            const auto& prompt = posed.question.prompt;
            const auto asksBall = prompt.find("Is it in the ball?") != std::string::npos;
            const auto outside = prompt.find("A point is outside the") != std::string::npos;
            EXPECT_THAT(prompt, HasSubstr(asksBall ? (outside ? "outside the box" : "is in the box") : (outside ? "outside the ball" : "is in the ball")));

            bool some = false;
            bool all = true;
            reference::ForEachPoint([&](const reference::Tenths& point)
                {
                    const auto inBall = reference::InBall(point, radius);
                    const auto inBox = reference::InBox(point);
                    if ((asksBall ? inBox : inBall) == outside)
                        return;
                    const auto yes = asksBall ? inBall : inBox;
                    some = some || yes;
                    all = all && yes;
                });
            return all ? "Always." : some ? "For some points, but not for all."
                                          : "Never.";
        }
    };
}

TEST_F(TestQuestions, the_first_prediction_uses_the_numbers_of_the_design)
{
    const auto posed = PosePrediction(0);
    const auto& question = posed.question;

    EXPECT_EQ(question.prompt, "The ball has radius 1 and fits in the box. A point is in the box. You do not see where. Is it in the ball?");
    EXPECT_EQ(question.answers[question.right].text, "For some points, but not for all.");
    EXPECT_EQ(lab::lesson::Verdict(question, 0), "Wrong. You read the claim backwards. The point (0.9, 0.9, 0.3) is in the box, but its distance from the centre is 1.308 and the radius is 1. "
                                                 "The centre is in both.");
}

TEST_F(TestQuestions, each_wrong_answer_of_the_check_names_its_own_misconception)
{
    const std::map<std::string, std::array<std::string, 3>> expected{
        { "outside the box", { "You treated the outside of the box as a part of the ball.", "You missed the contrapositive.", "" } },
        { "in the ball. You", { "", "You treated a promise for every point as a promise for some points.", "You treated the ball and the box as two separate places." } },
        { "outside the ball", { "You treated the box as all of space.", "", "You used the inverse. The claim says nothing about a point outside the ball." } }
    };

    for (std::uint32_t seed = 0; seed < 100; ++seed)
    {
        const auto question = PoseCheck(seed).question;
        for (const auto& [given, misconceptions] : expected)
        {
            if (question.prompt.find(given) == std::string::npos)
                continue;
            for (std::size_t i = 0; i < misconceptions.size(); ++i)
                EXPECT_EQ(question.answers.at(i).misconception, misconceptions[i]) << question.prompt;
        }
    }
}

TEST_F(TestQuestions, each_fact_of_the_check_agrees_with_its_radius)
{
    for (std::uint32_t seed = 0; seed < 100; ++seed)
    {
        const auto posed = PoseCheck(seed);
        const auto radius = lab::lesson::FormatNumber(posed.radius);
        const auto& prompt = posed.question.prompt;
        const auto& fact = posed.question.fact;
        if (prompt.find("outside the box") != std::string::npos)
        {
            EXPECT_EQ(fact, "A point outside the box is more than 1 from the centre. The ball ends at " + radius + ".");
        }
        else if (prompt.find("outside the ball") != std::string::npos)
        {
            EXPECT_THAT(fact, testing::AllOf(testing::StartsWith("The point ("), HasSubstr(") is outside the ball and in the box. The point ("), testing::EndsWith(") is outside both.")));
        }
        else
        {
            EXPECT_EQ(fact, "No point of the ball is more than " + radius + " from the centre. The walls are at 1.");
        }
    }
}

TEST_F(TestQuestions, a_search_of_the_points_finds_each_right_answer)
{
    for (std::uint32_t seed = 0; seed < 500; ++seed)
        for (const auto& posed : { PosePrediction(seed), PoseCheck(seed) })
            EXPECT_EQ(posed.question.answers.at(posed.question.right).text, AnswerFromSearch(posed)) << posed.question.prompt;
}

TEST_F(TestQuestions, the_first_prediction_always_reads_the_claim_backwards)
{
    for (std::uint32_t seed = 0; seed < 100; ++seed)
        EXPECT_THAT(PosePrediction(seed).question.prompt, HasSubstr("A point is in the box. You do not see where. Is it in the ball?"));
}

TEST_F(TestQuestions, the_check_asks_each_direction_with_each_answer)
{
    std::set<std::size_t> rights;
    std::set<std::string> endings;
    for (std::uint32_t seed = 0; seed < 100; ++seed)
    {
        const auto posed = PoseCheck(seed);
        rights.insert(posed.question.right);
        endings.insert(posed.question.prompt.substr(posed.question.prompt.find("A point")));
    }
    EXPECT_EQ(rights.size(), 3u);
    EXPECT_EQ(endings.size(), 3u);
    EXPECT_EQ(endings.count("A point is in the box. You do not see where. Is it in the ball?"), 0u);
}

TEST_F(TestQuestions, the_check_draws_each_radius_with_each_question)
{
    std::map<std::string, int> counts;
    for (std::uint32_t seed = 1; seed <= 1800; ++seed)
        ++counts[PoseCheck(seed).question.prompt];

    EXPECT_EQ(counts.size(), 18u);
    for (const auto& [prompt, count] : counts)
        EXPECT_GT(count, 50) << prompt;
}

TEST_F(TestQuestions, the_point_that_appears_after_the_answer_obeys_the_question)
{
    for (std::uint32_t seed = 0; seed < 500; ++seed)
        for (const auto& posed : { PosePrediction(seed), PoseCheck(seed) })
        {
            const auto place = Locate(posed.point, posed.radius);
            const auto& prompt = posed.question.prompt;
            EXPECT_LE(posed.radius, 1.0f);
            EXPECT_GE(std::abs(place.distance - posed.radius), 0.1f) << prompt;
            if (prompt.find("is in the box") != std::string::npos)
                EXPECT_TRUE(place.inBox && !place.inBall);
            else if (prompt.find("outside the box") != std::string::npos)
                EXPECT_FALSE(place.inBox || place.inBall);
            else if (prompt.find("is in the ball") != std::string::npos)
                EXPECT_TRUE(place.inBox && place.inBall);
            else
                EXPECT_TRUE(place.inBox && !place.inBall);
        }
}

TEST_F(TestQuestions, the_same_seed_gives_the_same_question)
{
    EXPECT_EQ(PoseCheck(7).question.prompt, PoseCheck(7).question.prompt);
    EXPECT_FLOAT_EQ(PoseCheck(7).radius, PoseCheck(7).radius);
}
