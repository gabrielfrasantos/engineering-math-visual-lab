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

TEST_F(TestQuestion, a_fingerprint_changes_with_each_part_that_the_answer_depends_on)
{
    const lab::lesson::Question original{ 1, "Pick.", { { "A", "" }, { "B", "You guessed B." } }, 0, "It is A." };
    auto prompt = original;
    prompt.prompt = "Pick one.";
    auto answer = original;
    answer.answers[1].text = "C";
    auto right = original;
    right.right = 1;
    auto shifted = original;
    shifted.prompt = "Pick.A";
    shifted.answers[0].text = "";
    auto wording = original;
    wording.fact = "The answer is A.";

    const std::vector<float> numbers{ 3.0f, -1.0f };
    const auto expected = lab::lesson::Fingerprint(original, numbers);
    for (const auto& changed : { prompt, answer, right, shifted })
        EXPECT_NE(lab::lesson::Fingerprint(changed, numbers), expected) << changed.prompt;
    for (const auto& changed : { std::vector<float>{ -1.0f, 3.0f }, std::vector<float>{ 3.0f, 1.0f }, std::vector<float>{ 3.0f } })
        EXPECT_NE(lab::lesson::Fingerprint(original, changed), expected);
    EXPECT_EQ(lab::lesson::Fingerprint(wording, numbers), expected);
}
