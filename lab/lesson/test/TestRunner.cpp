#include "lab/lesson/Runner.hpp"
#include <gmock/gmock.h>

namespace
{
    using lab::lesson::Step;

    class TestRunner
        : public testing::Test
    {
    protected:
        static lab::lesson::Question MakeQuestion(std::uint32_t seed)
        {
            return { seed, "Pick.", { { "A", "" }, { "B", "You guessed B." } }, 0, "It is A." };
        }

        void AdvanceTo(Step step)
        {
            while (runner.Current() != step)
                ASSERT_TRUE(runner.Next() || runner.Commit(0));
        }

        lab::lesson::Runner runner{ MakeQuestion(1), MakeQuestion(2) };
    };
}

TEST_F(TestRunner, visits_the_steps_in_order_without_the_proof)
{
    EXPECT_EQ(runner.Current(), Step::claim);
    EXPECT_TRUE(runner.Next());
    EXPECT_EQ(runner.Current(), Step::predict);
    EXPECT_TRUE(runner.Commit(0));
    EXPECT_EQ(runner.Current(), Step::test);
    EXPECT_TRUE(runner.Next());
    EXPECT_EQ(runner.Current(), Step::breaking);
    EXPECT_TRUE(runner.Next());
    EXPECT_EQ(runner.Current(), Step::keep);
    EXPECT_TRUE(runner.Next());
    EXPECT_EQ(runner.Current(), Step::check);
    EXPECT_TRUE(runner.Commit(0));
    EXPECT_EQ(runner.Current(), Step::complete);
    EXPECT_FALSE(runner.Next());
}

TEST_F(TestRunner, proof_opens_from_the_break_step_only)
{
    EXPECT_FALSE(runner.OpenProof());
    AdvanceTo(Step::breaking);
    EXPECT_TRUE(runner.OpenProof());
    EXPECT_EQ(runner.Current(), Step::prove);
    EXPECT_TRUE(runner.Next());
    EXPECT_EQ(runner.Current(), Step::keep);
}

TEST_F(TestRunner, an_open_question_blocks_the_next_step)
{
    AdvanceTo(Step::predict);
    EXPECT_FALSE(runner.Next());
    EXPECT_EQ(runner.Current(), Step::predict);
}

TEST_F(TestRunner, controls_unlock_between_the_two_questions_only)
{
    const auto unlockedIn = [this](Step step)
    {
        AdvanceTo(step);
        return runner.ControlsUnlocked();
    };

    EXPECT_FALSE(unlockedIn(Step::claim));
    EXPECT_FALSE(unlockedIn(Step::predict));
    EXPECT_TRUE(unlockedIn(Step::test));
    EXPECT_TRUE(unlockedIn(Step::breaking));
    EXPECT_TRUE(unlockedIn(Step::keep));
    EXPECT_FALSE(unlockedIn(Step::check));
    EXPECT_FALSE(unlockedIn(Step::complete));
}

TEST_F(TestRunner, a_prediction_is_final)
{
    AdvanceTo(Step::predict);
    EXPECT_TRUE(runner.Commit(1));
    EXPECT_FALSE(runner.Commit(0));
    ASSERT_TRUE(runner.Prediction());
    EXPECT_EQ(runner.Prediction()->chosen, 1u);
    EXPECT_FALSE(runner.Prediction()->right);
    EXPECT_EQ(runner.Prediction()->seed, 1u);
}

TEST_F(TestRunner, rejects_an_answer_that_does_not_exist)
{
    AdvanceTo(Step::predict);
    EXPECT_FALSE(runner.Commit(2));
    EXPECT_EQ(runner.Current(), Step::predict);
    EXPECT_FALSE(runner.Prediction());
}

TEST_F(TestRunner, offers_a_question_only_while_it_is_open)
{
    EXPECT_EQ(runner.OpenQuestion(), nullptr);
    AdvanceTo(Step::predict);
    ASSERT_NE(runner.OpenQuestion(), nullptr);
    EXPECT_EQ(runner.OpenQuestion()->seed, 1u);
    AdvanceTo(Step::test);
    EXPECT_EQ(runner.OpenQuestion(), nullptr);
    AdvanceTo(Step::check);
    ASSERT_NE(runner.OpenQuestion(), nullptr);
    EXPECT_EQ(runner.OpenQuestion()->seed, 2u);
}

TEST_F(TestRunner, gives_each_verdict_after_its_commit)
{
    EXPECT_EQ(runner.LastVerdict(), "");
    AdvanceTo(Step::predict);
    runner.Commit(1);
    EXPECT_EQ(runner.LastVerdict(), "Wrong. You guessed B. It is A.");
    AdvanceTo(Step::complete);
    EXPECT_EQ(runner.LastVerdict(), "Right. It is A.");
    ASSERT_TRUE(runner.Check());
    EXPECT_TRUE(runner.Check()->right);
}
