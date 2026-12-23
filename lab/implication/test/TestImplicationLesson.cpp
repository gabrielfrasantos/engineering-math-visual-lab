#include "lab/implication/ImplicationLesson.hpp"
#include <gmock/gmock.h>

namespace
{
    using namespace lab::implication;
    using lab::lesson::Step;
    using testing::HasSubstr;
    using testing::Not;

    class TestImplicationLesson
        : public testing::Test
    {
    protected:
        void AdvanceTo(Step step)
        {
            while (lesson.Runner().Current() != step)
                ASSERT_TRUE(lesson.Next() || lesson.Commit(0));
        }

        void Put(float x, float y, float z)
        {
            ASSERT_TRUE(lesson.SetValue(0, x) && lesson.SetValue(1, y) && lesson.SetValue(2, z));
        }

        std::string Panel() const
        {
            std::string all;
            for (const auto& paragraph : lesson.Paragraphs())
                all += paragraph.text + "\n";
            return all;
        }

        std::string Numbers() const
        {
            std::string all;
            for (const auto& readOut : lesson.ReadOuts(lesson.Values()))
                all += readOut.text + "\n";
            return all;
        }

        ImplicationLesson lesson{ 5 };
    };
}

TEST_F(TestImplicationLesson, opens_the_foundations_track)
{
    EXPECT_EQ(lesson.Text().track, "Foundations");
    EXPECT_EQ(lesson.Text().place, 1u);
    EXPECT_EQ(lesson.Text().claim.kind, "Proposition");
    EXPECT_EQ(lesson.Text().claim.hypotheses.size(), 2u);
}

TEST_F(TestImplicationLesson, the_claim_explains_each_symbol)
{
    AdvanceTo(Step::claim);
    for (const auto* symbol : { "p ", "∈ ", "Ball ", "Box ", "r ", "The size of a number ", "⇒ " })
        EXPECT_THAT(lesson.Text().claim.legend, testing::Contains(testing::StartsWith(symbol)));
}

TEST_F(TestImplicationLesson, hides_the_point_while_a_question_is_open)
{
    for (const auto step : { Step::claim, Step::predict, Step::check })
    {
        AdvanceTo(step);
        EXPECT_FALSE(lesson.Controls().front().visible);
        EXPECT_EQ(Numbers(), "Point: hidden\n");
    }
    lesson.Commit(0);
    EXPECT_TRUE(lesson.Controls().front().visible);
}

TEST_F(TestImplicationLesson, the_test_step_names_the_three_neighbours)
{
    AdvanceTo(Step::test);

    EXPECT_THAT(Panel(), HasSubstr("Converse: if a point is in the box, it is in the ball."));
    EXPECT_THAT(Panel(), HasSubstr("Inverse: if a point is not in the ball, it is not in the box."));
    EXPECT_THAT(Panel(), HasSubstr("Contrapositive: if a point is not in the box, it is not in the ball."));
}

TEST_F(TestImplicationLesson, the_numbers_judge_each_statement_at_the_point)
{
    AdvanceTo(Step::test);
    Put(0.9f, 0.9f, 0.3f);

    EXPECT_THAT(Numbers(), HasSubstr("In the ball: no"));
    EXPECT_THAT(Numbers(), HasSubstr("Distance 1.308. Radius 1."));
    EXPECT_THAT(Numbers(), HasSubstr("In the box: yes"));
    EXPECT_THAT(Numbers(), HasSubstr("Largest size 0.9. Walls at 1."));
    EXPECT_THAT(Numbers(), HasSubstr("Ball ⇒ box: not broken here"));
    EXPECT_THAT(Numbers(), HasSubstr("Converse: broken here"));
    EXPECT_THAT(Numbers(), HasSubstr("Inverse: broken here"));
    EXPECT_THAT(Numbers(), HasSubstr("Contrapositive: not broken here"));
}

TEST_F(TestImplicationLesson, the_task_judges_each_place_of_the_point)
{
    AdvanceTo(Step::test);
    Put(0.1f, 0.0f, 0.0f);
    EXPECT_THAT(Panel(), HasSubstr("The point is in both. No statement breaks here."));
    Put(0.9f, 0.9f, 0.3f);
    EXPECT_THAT(Panel(), HasSubstr("The claim says nothing about a point outside the ball, so this point does not break it."));
    Put(1.1f, 0.0f, 0.0f);
    EXPECT_THAT(Panel(), HasSubstr("The point left the box, so it is outside the ball."));
    lesson.SetHypothesis(false);
    EXPECT_THAT(Panel(), HasSubstr("Switch “the ball fits” on."));
}

TEST_F(TestImplicationLesson, the_radius_agrees_with_the_hypothesis)
{
    AdvanceTo(Step::breaking);
    EXPECT_FALSE(lesson.SetValue(3, 1.1f));
    EXPECT_TRUE(lesson.SetValue(3, 0.5f));

    lesson.SetHypothesis(false);
    EXPECT_GT(lesson.Values()[3], 1.0f);
    EXPECT_FALSE(lesson.SetValue(3, 1.0f));
    EXPECT_TRUE(lesson.SetValue(3, 1.6f));

    lesson.SetHypothesis(true);
    EXPECT_LE(lesson.Values()[3], 1.0f);
}

TEST_F(TestImplicationLesson, a_ball_that_does_not_fit_shows_a_counterexample)
{
    AdvanceTo(Step::breaking);
    EXPECT_THAT(Panel(), HasSubstr(lesson.Text().breaking.task));
    EXPECT_THAT(Panel(), HasSubstr("While the ball fits, no point is in the ball and outside the box."));
    lesson.SetHypothesis(false);

    EXPECT_THAT(Panel(), HasSubstr("The point is in the ball: its distance is 1.2 and the radius is 1.3. It is outside the box: the walls are at 1."));
    EXPECT_THAT(Panel(), HasSubstr("The claim no longer promises this. The proposition is still true: this ball does not fit."));
    EXPECT_THAT(Numbers(), HasSubstr("Ball ⇒ box: broken here"));
    EXPECT_THAT(lesson.Banner(), HasSubstr("“the ball fits” is off."));
}

TEST_F(TestImplicationLesson, a_broken_hypothesis_does_not_break_the_conclusion_at_each_point)
{
    AdvanceTo(Step::breaking);
    lesson.SetHypothesis(false);
    Put(0.5f, 0.0f, 0.0f);

    EXPECT_THAT(Panel(), HasSubstr("This point does not break “ball ⇒ box”. The claim still promises nothing."));
    EXPECT_THAT(Panel(), Not(HasSubstr("The claim no longer promises this.")));
}

TEST_F(TestImplicationLesson, a_hidden_point_starts_its_move_in_the_ball_that_the_learner_sees)
{
    AdvanceTo(Step::breaking);
    lesson.SetValue(3, 0.6f);

    EXPECT_EQ(lesson.RestValues(), (std::vector<float>{ 0.3f, 0.2f, 0.4f, 0.6f }));
}

TEST_F(TestImplicationLesson, the_broken_scene_stays_until_the_check)
{
    AdvanceTo(Step::breaking);
    lesson.SetHypothesis(false);
    lesson.OpenProof();
    EXPECT_FALSE(lesson.HypothesisHolds());
    EXPECT_FLOAT_EQ(lesson.Values()[3], 1.3f);
    lesson.Next();
    EXPECT_FALSE(lesson.HypothesisHolds());
    lesson.Next();
    EXPECT_TRUE(lesson.HypothesisHolds());
}

TEST_F(TestImplicationLesson, the_same_hypothesis_again_keeps_the_values)
{
    AdvanceTo(Step::breaking);
    lesson.SetHypothesis(false);
    Put(0.5f, 0.0f, 0.0f);
    lesson.SetHypothesis(false);

    EXPECT_FLOAT_EQ(lesson.Values()[0], 0.5f);
}
