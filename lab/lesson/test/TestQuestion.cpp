#include "lab/lesson/Question.hpp"
#include <gmock/gmock.h>

namespace
{
    class TestQuestion
        : public testing::Test
    {
    protected:
        const lab::lesson::Question question{
            .seed = 7,
            .prompt = "Pick.",
            .answers = { { "A", "You judged by the edge." }, { "B", "" } },
            .right = 1,
            .fact = "The factor is 1."
        };
    };
}

TEST_F(TestQuestion, right_verdict_states_the_fact_only)
{
    EXPECT_EQ(lab::lesson::Verdict(question, 1), "Right. The factor is 1.");
}

TEST_F(TestQuestion, wrong_verdict_names_the_misconception_then_the_fact)
{
    EXPECT_EQ(lab::lesson::Verdict(question, 0), "Wrong. You judged by the edge. The factor is 1.");
}
