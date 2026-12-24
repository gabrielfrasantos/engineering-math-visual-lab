#include "lab/determinant/DeterminantLesson.hpp"
#include "lab/determinant/Questions.hpp"
#include "lab/determinant/test/Reference.hpp"
#include <algorithm>
#include <cctype>
#include <gmock/gmock.h>
#include <sstream>

namespace
{
    using namespace lab::determinant;
    using lab::lesson::Step;
    using testing::HasSubstr;

    class TestDeterminantLesson
        : public testing::Test
    {
    protected:
        void AdvanceTo(Step step)
        {
            while (lesson.Runner().Current() != step)
                ASSERT_TRUE(lesson.Next() || lesson.Commit(0));
        }

        std::string Panel() const
        {
            std::string all;
            for (const auto& paragraph : lesson.Paragraphs())
                all += paragraph.text + "\n";
            return all;
        }

        std::vector<std::string> LabelsWithNumbers() const
        {
            ui::stage::Stage stage;
            lesson.BuildScene(stage, lesson.Values());
            std::vector<std::string> labels;
            for (const auto& label : stage.Labels())
                if (label.Text().find("×") != std::string_view::npos)
                    labels.emplace_back(label.Text());
            return labels;
        }

        static void ExpectVoice(const std::string& text)
        {
            auto lower = text;
            std::transform(lower.begin(), lower.end(), lower.begin(), [](unsigned char c)
                {
                    return static_cast<char>(std::tolower(c));
                });
            for (const auto* word : { "might", "maybe", "perhaps", "almost", "great", "amazing", "please", "feel free", "not quite", "let us", "let's", "!" })
                EXPECT_THAT(lower, testing::Not(HasSubstr(word)));
        }

        DeterminantLesson lesson{ 5 };
    };
}

TEST_F(TestDeterminantLesson, the_text_holds_every_item_of_the_contract)
{
    const auto& text = lesson.Text();

    EXPECT_EQ(text.title, "Determinant");
    EXPECT_EQ(text.place, 3u);
    EXPECT_FALSE(text.breaking.hypothesis.empty() || text.breaking.task.empty() || text.keep.pageTitle.empty());
    EXPECT_EQ(text.claim.kind, "Theorem");
    EXPECT_EQ(text.claim.hypotheses.size(), 1u);
    EXPECT_FALSE(text.claim.sentence.empty() || text.claim.conclusion.empty() || text.claim.symbols.empty());
    EXPECT_FALSE(text.keep.sentence.empty() || text.keep.embeddedUse.empty());
    EXPECT_THAT(text.keep.page, testing::StartsWith("https://"));
    EXPECT_THAT(text.keep.code, HasSubstr("solvers::LuDecomposition<float, 3>"));
    ASSERT_FALSE(text.proof.empty());
    for (const auto& line : text.proof)
        EXPECT_FALSE(line.text.empty() || line.reason.empty());
}

TEST_F(TestDeterminantLesson, the_claim_explains_each_symbol)
{
    const auto& claim = lesson.Text().claim;

    for (const auto* symbol : { "f ", "A ", "x ", "u and v ", "c ", "S ", "vol S ", "det A ", "|k| ", "⇒ " })
        EXPECT_THAT(claim.legend, testing::Contains(testing::StartsWith(symbol)));
    for (const auto& line : claim.legend)
        EXPECT_THAT(Panel(), HasSubstr(line));
}

TEST_F(TestDeterminantLesson, an_open_question_never_shows_its_answer)
{
    AdvanceTo(Step::predict);
    EXPECT_FALSE(lesson.ShowsResult());
    EXPECT_TRUE(LabelsWithNumbers().empty());
    AdvanceTo(Step::check);
    EXPECT_FALSE(lesson.ShowsResult());
    EXPECT_TRUE(LabelsWithNumbers().empty());
    AdvanceTo(Step::complete);
    EXPECT_TRUE(lesson.ShowsResult());
}

TEST_F(TestDeterminantLesson, controls_change_the_map_only_while_they_are_unlocked)
{
    EXPECT_FALSE(lesson.SetValue(0, 3.0f));
    EXPECT_FALSE(lesson.SetHypothesis(false));
    AdvanceTo(Step::test);
    EXPECT_TRUE(lesson.SetValue(0, 3.0f));
    EXPECT_FLOAT_EQ(lesson.Map().at(0, 0), 3.0f);
    EXPECT_TRUE(lesson.SetHypothesis(false));
    AdvanceTo(Step::check);
    EXPECT_TRUE(lesson.HypothesisHolds());
    EXPECT_FALSE(lesson.SetValue(0, 1.0f));
}

TEST_F(TestDeterminantLesson, rejects_an_entry_outside_the_controls)
{
    AdvanceTo(Step::test);

    EXPECT_FALSE(lesson.SetValue(9, 1.0f));
    EXPECT_FALSE(lesson.SetValue(0, DeterminantLesson::entryLimit + 0.1f));
}

TEST_F(TestDeterminantLesson, the_task_needs_a_flat_box_without_a_zero_on_the_diagonal)
{
    AdvanceTo(Step::test);
    EXPECT_FALSE(lesson.TaskDone());

    lesson.SetValue(8, 0.0f);
    EXPECT_FALSE(lesson.TaskDone());
    EXPECT_THAT(Panel(), HasSubstr("a zero on the diagonal"));

    lesson.SetValue(8, 1.0f);
    lesson.SetValue(3, 2.0f);
    EXPECT_TRUE(lesson.TaskDone());
    EXPECT_THAT(Panel(), HasSubstr("The box is flat. The determinant is 0."));
}

TEST_F(TestDeterminantLesson, the_test_step_says_that_examples_prove_nothing)
{
    AdvanceTo(Step::test);

    EXPECT_THAT(Panel(), HasSubstr("Examples do not prove an “every” claim. The proof does."));
}

TEST_F(TestDeterminantLesson, the_break_step_starts_from_the_map_that_changes_nothing)
{
    AdvanceTo(Step::test);
    lesson.SetValue(0, 0.0f);
    lesson.SetHypothesis(false);
    AdvanceTo(Step::breaking);

    EXPECT_TRUE(SameMap(lesson.Map(), Identity()));
    EXPECT_TRUE(lesson.HypothesisHolds());
    EXPECT_EQ(LabelsWithNumbers().size(), 2u);
    EXPECT_TRUE(lesson.Banner().empty());
}

TEST_F(TestDeterminantLesson, a_broken_hypothesis_removes_the_guarantee)
{
    AdvanceTo(Step::breaking);
    lesson.SetHypothesis(false);

    EXPECT_THAT(Panel(), HasSubstr("Cube A: 0.5. Cube B: 1.5. No single number describes this map."));
    EXPECT_THAT(Panel(), HasSubstr("The claim no longer promises this."));
    EXPECT_THAT(Panel(), HasSubstr("The theorem is still true: this map is not linear."));
    EXPECT_THAT(lesson.Banner(), HasSubstr("linear"));
}

TEST_F(TestDeterminantLesson, a_broken_hypothesis_does_not_always_break_the_conclusion)
{
    AdvanceTo(Step::breaking);
    lesson.SetHypothesis(false);
    lesson.SetValue(0, 0.0f);

    EXPECT_THAT(Panel(), HasSubstr("too small to compare"));
    EXPECT_THAT(Panel(), testing::Not(HasSubstr("No single number")));
}

TEST_F(TestDeterminantLesson, the_proof_is_labelled_as_a_sketch_and_names_the_hypothesis)
{
    AdvanceTo(Step::breaking);
    ASSERT_TRUE(lesson.OpenProof());

    EXPECT_THAT(Panel(), HasSubstr("sketch"));
    EXPECT_THAT(Panel(), HasSubstr("The map is linear."));
}

TEST_F(TestDeterminantLesson, a_repeat_uses_new_numbers)
{
    for (std::uint32_t seed = 0; seed < 300; ++seed)
    {
        const auto prediction = [this]()
        {
            AdvanceTo(Step::test);
            return lesson.Map();
        };
        const auto check = [this]()
        {
            AdvanceTo(Step::complete);
            return lesson.Map();
        };
        const auto previousPrediction = prediction();
        const auto previousCheck = check();

        lesson.Repeat(seed);
        EXPECT_EQ(lesson.Runner().Current(), Step::claim);
        EXPECT_FALSE(SameMap(prediction(), previousPrediction)) << "seed " << seed;
        EXPECT_FALSE(SameMap(check(), previousCheck)) << "seed " << seed;
        lesson.Repeat(seed);
    }
}

TEST_F(TestDeterminantLesson, every_verdict_follows_the_voice)
{
    for (std::uint32_t seed = 0; seed < 30; ++seed)
        for (const auto& question : { PosePrediction(seed).question, PoseCheck(seed).question })
        {
            ExpectVoice(question.prompt);
            for (std::size_t answer = 0; answer < question.answers.size(); ++answer)
                ExpectVoice(lab::lesson::Verdict(question, answer));
        }
}

TEST_F(TestDeterminantLesson, every_text_follows_the_voice)
{
    for (std::uint32_t seed = 0; seed < 30; ++seed)
    {
        for (std::size_t answer = 0; answer < 3; ++answer)
        {
            lesson.Repeat(seed);
            do
            {
                ExpectVoice(Panel());
                if (const auto* question = lesson.Runner().OpenQuestion())
                    for (const auto& option : question->answers)
                        ExpectVoice(option.text);
                lesson.SetHypothesis(false);
                ExpectVoice(Panel());
                ExpectVoice(lesson.Banner());
            } while (lesson.OpenProof() || lesson.Next() || lesson.Commit(answer));
            EXPECT_EQ(lesson.Runner().Current(), Step::complete);
        }
    }
}
