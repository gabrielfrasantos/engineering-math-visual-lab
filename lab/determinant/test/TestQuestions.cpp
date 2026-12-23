#include "lab/determinant/Questions.hpp"
#include "lab/determinant/test/Reference.hpp"
#include "lab/lesson/Format.hpp"
#include <cmath>
#include <gmock/gmock.h>
#include <set>

namespace
{
    using namespace lab::determinant;
    using lab::lesson::FormatNumber;
    using testing::HasSubstr;

    constexpr std::uint32_t seeds{ 2000 };

    class TestQuestions
        : public testing::Test
    {
    protected:
        static void ExpectOneRightAnswer(const lab::lesson::Question& question)
        {
            ASSERT_LT(question.right, question.answers.size());
            std::set<std::string> texts;
            for (std::size_t i = 0; i < question.answers.size(); ++i)
            {
                EXPECT_EQ(question.answers[i].misconception.empty(), i == question.right) << question.prompt;
                texts.insert(question.answers[i].text);
            }
            EXPECT_EQ(texts.size(), question.answers.size()) << question.prompt;
        }
    };
}

TEST_F(TestQuestions, the_first_prediction_uses_the_numbers_of_the_design)
{
    const auto posed = PosePrediction(0);

    EXPECT_TRUE(SameMap(posed.map, Matrix{ { 2.0f, 1.0f, 0.0f }, { 0.0f, 1.0f, 0.0f }, { 0.0f, 0.0f, 0.5f } }));
    EXPECT_EQ(posed.question.answers[posed.question.right].text, "It stays the same.");
    EXPECT_EQ(lab::lesson::Verdict(posed.question, 0),
        "Wrong. You judged by the longest edge. Everything below the diagonal is zero, so the volume factor is the product of the diagonal: 2 × 1 × 0.5 = 1. "
        "The slant changes no volume.");
}

TEST_F(TestQuestions, prediction_marks_the_answer_that_the_reference_gives)
{
    std::set<std::size_t> rightAnswers;
    for (std::uint32_t seed = 0; seed < seeds; ++seed)
    {
        const auto posed = PosePrediction(seed);
        const auto factor = test::ReferenceDeterminant(posed.map);
        const auto expected = std::abs(factor - 1.0) < 1e-6 ? 1u : factor > 1.0 ? 0u
                                                                                : 2u;
        ExpectOneRightAnswer(posed.question);
        EXPECT_EQ(posed.question.right, expected) << "seed " << seed;
        EXPECT_TRUE(expected == 1u || std::abs(factor - 1.0) >= 0.149) << "seed " << seed;
        EXPECT_THAT(posed.question.fact, HasSubstr("= " + FormatNumber(static_cast<float>(factor)) + "."));
        rightAnswers.insert(posed.question.right);
    }
    EXPECT_EQ(rightAnswers.size(), 3u);
}

TEST_F(TestQuestions, check_marks_the_answer_that_the_reference_gives)
{
    std::set<std::size_t> rightAnswers;
    for (std::uint32_t seed = 0; seed < seeds; ++seed)
    {
        const auto posed = PoseCheck(seed);
        const auto determinant = test::ReferenceDeterminant(posed.map);
        ExpectOneRightAnswer(posed.question);
        EXPECT_LT(determinant, 0.0);
        EXPECT_EQ(posed.question.answers[posed.question.right].text,
            "Factor " + FormatNumber(static_cast<float>(-determinant)) + ". Inside out.");
        rightAnswers.insert(posed.question.right);
    }
    EXPECT_EQ(rightAnswers.size(), 4u);
}

TEST_F(TestQuestions, every_entry_fits_the_controls_exactly)
{
    for (std::uint32_t seed = 0; seed < seeds; ++seed)
        for (const auto& map : { PosePrediction(seed).map, PoseCheck(seed).map })
            for (std::size_t row = 0; row < 3; ++row)
                for (std::size_t column = 0; column < 3; ++column)
                {
                    const auto tenths = map.at(row, column) * 10.0f;
                    EXPECT_NEAR(tenths, std::round(tenths), 1e-4f);
                    EXPECT_LE(std::abs(map.at(row, column)), 3.0f);
                }
}

TEST_F(TestQuestions, same_seed_gives_the_same_question)
{
    for (std::uint32_t seed = 0; seed < 50; ++seed)
    {
        EXPECT_TRUE(SameMap(PosePrediction(seed).map, PosePrediction(seed).map));
        EXPECT_EQ(PoseCheck(seed).question.right, PoseCheck(seed).question.right);
        EXPECT_EQ(PoseCheck(seed).question.prompt, PoseCheck(seed).question.prompt);
    }
}

TEST_F(TestQuestions, each_product_of_the_diagonal_states_its_condition)
{
    for (std::uint32_t seed = 0; seed < 50; ++seed)
        for (const auto& question : { PosePrediction(seed).question, PoseCheck(seed).question })
            EXPECT_THAT(question.fact, HasSubstr("Everything below the diagonal is zero, so"));
}

TEST_F(TestQuestions, the_prompt_never_states_the_determinant)
{
    for (std::uint32_t seed = 0; seed < 50; ++seed)
    {
        EXPECT_THAT(PosePrediction(seed).question.prompt, testing::Not(HasSubstr("eterminant")));
        EXPECT_THAT(PoseCheck(seed).question.prompt, testing::Not(HasSubstr("eterminant")));
    }
}
