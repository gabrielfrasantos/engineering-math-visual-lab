#include "lab/quantifier/QuantifierLesson.hpp"
#include <gmock/gmock.h>

namespace
{
    using namespace lab::quantifier;
    using lab::lesson::Step;
    using testing::HasSubstr;
    using testing::Not;

    class TestQuantifierLesson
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

        QuantifierLesson lesson{ 5 };
    };
}

TEST_F(TestQuantifierLesson, is_the_second_lesson_of_the_foundations)
{
    EXPECT_EQ(lesson.Text().track, "Foundations");
    EXPECT_EQ(lesson.Text().place, 2u);
    EXPECT_EQ(lesson.Text().claim.kind, "Proposition");
}

TEST_F(TestQuantifierLesson, the_claim_explains_each_symbol)
{
    for (const auto* symbol : { "∀ ", "p ", "∈ ", "Box ", "Ball ", "r ", "“Some” " })
        EXPECT_THAT(lesson.Text().claim.legend, testing::Contains(testing::StartsWith(symbol)));
}

TEST_F(TestQuantifierLesson, hides_every_point_while_a_question_is_open)
{
    for (const auto step : { Step::claim, Step::predict, Step::check })
    {
        AdvanceTo(step);
        std::vector<std::string> visible;
        for (const auto& group : lesson.Controls())
            if (group.visible)
                visible.push_back(group.title);
        EXPECT_THAT(visible, testing::ElementsAre("Ball"));
        EXPECT_EQ(Numbers(), "Points: hidden\n");
    }
    lesson.Commit(0);
    for (const auto& group : lesson.Controls())
        EXPECT_TRUE(group.visible);
}

TEST_F(TestQuantifierLesson, the_test_step_says_what_proves_and_what_ends_each_claim)
{
    AdvanceTo(Step::test);

    EXPECT_THAT(Panel(), HasSubstr("“Every point is in the ball” needs all points. One point outside ends it."));
    EXPECT_THAT(Panel(), HasSubstr("“Some point is outside the ball” needs one point outside. Only an argument that every point is inside ends it."));
    EXPECT_THAT(Panel(), HasSubstr("The opposite of “every point is in” is “some point is out”, not “no point is in”."));
}

TEST_F(TestQuantifierLesson, the_test_step_shows_the_points_of_the_question)
{
    AdvanceTo(Step::test);

    EXPECT_THAT(Numbers(), HasSubstr("Random: 100 of 100 in the ball"));
    EXPECT_THAT(Numbers(), HasSubstr("Point in the ball: yes"));
    EXPECT_THAT(Numbers(), HasSubstr("“Every point is in the ball”: not broken here"));
    EXPECT_THAT(Numbers(), HasSubstr("“Some point is outside the ball”: not shown here"));
    ASSERT_TRUE(lesson.SetValue(4, 200.0f) && lesson.SetValue(5, 99.0f));
    EXPECT_THAT(Numbers(), HasSubstr("Random: 200 of 200 in the ball"));
}

TEST_F(TestQuantifierLesson, the_task_ends_at_a_corner)
{
    AdvanceTo(Step::test);
    EXPECT_THAT(Panel(), HasSubstr("The point is 0.539 from the centre. Another point of the box is farther."));
    Put(1.0f, 1.0f, 0.9f);
    EXPECT_THAT(Panel(), HasSubstr("Another point of the box is farther."));
    Put(-1.0f, 1.0f, -1.0f);
    EXPECT_THAT(Panel(), HasSubstr("The point is at a corner, 1.732 from the centre. No point of the box is farther. The ball reaches 1.8, so this one point decides for all."));
    lesson.SetHypothesis(false);
    EXPECT_THAT(Panel(), HasSubstr("Switch “the ball reaches the corners” on."));
}

TEST_F(TestQuantifierLesson, the_radius_agrees_with_the_hypothesis)
{
    AdvanceTo(Step::breaking);
    EXPECT_FALSE(lesson.SetValue(3, 1.7f));
    EXPECT_TRUE(lesson.SetValue(3, 2.0f));
    lesson.SetHypothesis(false);
    EXPECT_FLOAT_EQ(lesson.Values()[3], 1.7f);
    EXPECT_FALSE(lesson.SetValue(3, 1.8f));
    EXPECT_TRUE(lesson.SetValue(3, 1.0f));
    lesson.SetHypothesis(true);
    EXPECT_FLOAT_EQ(lesson.Values()[3], 1.8f);
}

TEST_F(TestQuantifierLesson, the_broken_step_keeps_the_random_points_of_the_learner)
{
    AdvanceTo(Step::breaking);
    ASSERT_TRUE(lesson.SetValue(4, 150.0f) && lesson.SetValue(5, 42.0f));
    lesson.SetHypothesis(false);

    EXPECT_EQ(lesson.Values(), (std::vector<float>{ 1.0f, 1.0f, 1.0f, 1.7f, 150.0f, 42.0f }));
}

TEST_F(TestQuantifierLesson, a_corner_ends_the_claim_that_all_random_points_obey)
{
    AdvanceTo(Step::breaking);
    EXPECT_THAT(Panel(), HasSubstr(lesson.Text().breaking.task));
    lesson.SetHypothesis(false);

    EXPECT_THAT(Panel(), HasSubstr("100 of 100 random points are in the ball. The point (1, 1, 1) is outside: its distance is 1.732 and the radius is 1.7."));
    EXPECT_THAT(Panel(), HasSubstr("The claim no longer promises this. The proposition is still true: this ball does not reach the corners."));
    EXPECT_THAT(Panel(), HasSubstr("“For every radius, every point of the box is in the ball.”"));
    EXPECT_THAT(Numbers(), HasSubstr("“Every point is in the ball”: broken here"));
    EXPECT_THAT(Numbers(), HasSubstr("“Some point is outside the ball”: shown here"));
    EXPECT_THAT(lesson.Banner(), HasSubstr("“the ball reaches the corners” is off."));
}

TEST_F(TestQuantifierLesson, a_random_point_outside_also_ends_the_claim)
{
    AdvanceTo(Step::breaking);
    lesson.SetHypothesis(false);
    Put(0.0f, 0.0f, 0.0f);
    lesson.SetValue(3, 1.0f);

    EXPECT_THAT(Panel(), HasSubstr("Random points outside the ball: "));
    EXPECT_THAT(Panel(), HasSubstr("One is enough."));
    EXPECT_THAT(Numbers(), HasSubstr("“Every point is in the ball”: broken here"));
}

TEST_F(TestQuantifierLesson, agreeing_points_do_not_rescue_the_claim)
{
    AdvanceTo(Step::breaking);
    lesson.SetHypothesis(false);
    Put(0.0f, 0.0f, 0.0f);

    EXPECT_THAT(Panel(), HasSubstr("Every point that you see is in the ball. The corners are still outside, so “every point is in the ball” is still false."));
    EXPECT_THAT(Panel(), Not(HasSubstr("The claim no longer promises this.")));
}

TEST_F(TestQuantifierLesson, only_the_point_moves_when_the_points_appear)
{
    AdvanceTo(Step::check);
    const auto rest = lesson.RestValues();

    EXPECT_EQ(std::vector<float>(rest.begin(), rest.begin() + 3), (std::vector<float>{ 0.3f, 0.2f, 0.4f }));
    EXPECT_EQ(std::vector<float>(rest.begin() + 3, rest.end()), std::vector<float>(lesson.Values().begin() + 3, lesson.Values().end()));
}

TEST_F(TestQuantifierLesson, the_embedded_use_computes_its_corner)
{
    EXPECT_THAT(lesson.Text().keep.embeddedUse, HasSubstr("The corner (2, 2, 2) gives 3.464 g"));
}

TEST_F(TestQuantifierLesson, a_move_never_passes_through_other_drawings)
{
    AdvanceTo(Step::test);
    ASSERT_TRUE(lesson.SetValue(4, 200.0f) && lesson.SetValue(5, 57.0f) && lesson.SetValue(0, 0.7f));
    const auto from = lesson.Values();
    lesson.Next();

    EXPECT_NEAR(lesson.Between(from, 0.0f)[0], 0.7f, 1e-6f);
    EXPECT_NEAR(lesson.Between(from, 0.5f)[0], 0.5f, 1e-6f);
    EXPECT_EQ(lesson.Between(from, 1.0f), lesson.Values());
    for (const auto progress : { 0.0f, 0.3f, 0.9f })
    {
        EXPECT_EQ(lesson.Between(from, progress)[4], 100.0f);
        EXPECT_EQ(lesson.Between(from, progress)[5], 1.0f);
    }
}

TEST_F(TestQuantifierLesson, the_numbers_beside_the_last_verdict_judge_no_claim)
{
    for (std::uint32_t seed = 1; seed < 20; ++seed)
    {
        AdvanceTo(Step::complete);
        EXPECT_THAT(Numbers(), HasSubstr("Distance 1.732."));
        EXPECT_THAT(Numbers(), Not(HasSubstr("here")));
        lesson.Repeat(seed);
    }
}
