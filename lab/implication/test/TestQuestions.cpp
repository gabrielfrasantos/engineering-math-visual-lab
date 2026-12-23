#include "lab/implication/Questions.hpp"
#include "lab/implication/test/Reference.hpp"
#include <cmath>
#include <gmock/gmock.h>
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

TEST_F(TestQuestions, the_point_that_appears_after_the_answer_obeys_the_question)
{
    for (std::uint32_t seed = 0; seed < 500; ++seed)
        for (const auto& posed : { PosePrediction(seed), PoseCheck(seed) })
        {
            const auto place = Locate(posed.point, posed.radius);
            const auto& prompt = posed.question.prompt;
            EXPECT_TRUE(BallFits(posed.radius));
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
