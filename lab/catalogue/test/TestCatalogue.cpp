#include "lab/catalogue/Catalogue.hpp"
#include <algorithm>
#include <cctype>
#include <gmock/gmock.h>
#include <set>

namespace
{
    using lab::lesson::Lesson;
    using lab::lesson::Step;
    using testing::HasSubstr;
    using testing::Not;

    // The contract that every lesson keeps. A new lesson joins these tests when it joins the catalogue.
    class TestCatalogue
        : public testing::Test
    {
    protected:
        static void ExpectVoice(const std::string& text)
        {
            auto lower = text;
            std::transform(lower.begin(), lower.end(), lower.begin(), [](unsigned char c)
                {
                    return static_cast<char>(std::tolower(c));
                });
            for (const auto* word : { "might", "maybe", "perhaps", "almost", "great", "amazing", "please", "feel free", "not quite", "let us", "let's", "!" })
                EXPECT_THAT(lower, Not(HasSubstr(word)));
        }

        static std::string Panel(const Lesson& lesson)
        {
            std::string all;
            for (const auto& paragraph : lesson.Paragraphs())
                all += paragraph.text + "\n";
            return all;
        }

        static std::string Shown(const Lesson& lesson)
        {
            ui::stage::Stage stage;
            lesson.BuildScene(stage, lesson.Values());
            std::string all;
            for (const auto& label : stage.Labels())
                all += std::string{ label.Text() } + "\n";
            for (const auto& readOut : lesson.ReadOuts(lesson.Values()))
                all += readOut.text + "\n";
            return all + lesson.Banner();
        }

        template<class Visit>
        static void Walk(Lesson& lesson, std::size_t answer, const Visit& visit)
        {
            do
                visit();
            while (lesson.OpenProof() || lesson.Next() || lesson.Commit(answer));
            EXPECT_EQ(lesson.Runner().Current(), Step::complete);
        }

        lab::catalogue::Catalogue catalogue{ 5 };
    };
}

TEST_F(TestCatalogue, the_recommended_order_starts_with_the_foundations)
{
    const auto lessons = catalogue.Lessons();

    ASSERT_EQ(lessons.size(), 3u);
    EXPECT_EQ(lessons[0]->Text().id, "implication");
    EXPECT_EQ(lessons[1]->Text().id, "quantifier");
    EXPECT_EQ(lessons[2]->Text().id, "determinant");
}

TEST_F(TestCatalogue, each_lesson_has_its_own_name_and_place)
{
    std::set<std::string> ids;
    std::set<std::string> places;
    for (const auto* lesson : catalogue.Lessons())
    {
        ids.insert(lesson->Text().id);
        places.insert(lesson->Text().track + std::to_string(lesson->Text().place));
        EXPECT_GT(lesson->Text().place, 0u);
    }
    EXPECT_EQ(ids.size(), catalogue.Lessons().size());
    EXPECT_EQ(places.size(), catalogue.Lessons().size());
}

TEST_F(TestCatalogue, each_lesson_holds_every_item_of_the_contract)
{
    for (const auto* lesson : catalogue.Lessons())
    {
        SCOPED_TRACE(lesson->Text().id);
        const auto& text = lesson->Text();
        EXPECT_THAT(text.claim.kind, testing::AnyOf("Axiom", "Definition", "Proposition", "Lemma", "Theorem", "Corollary"));
        EXPECT_FALSE(text.claim.hypotheses.empty() || text.claim.legend.empty() || text.proof.empty());
        for (const auto& item : { text.title, text.track, text.claim.sentence, text.claim.conclusion, text.claim.symbols, text.breaking.hypothesis, text.breaking.task,
                 text.proofGap, text.keep.sentence, text.keep.embeddedUse, text.keep.scope, text.keep.code })
            EXPECT_FALSE(item.empty());
        for (const auto& line : text.proof)
            EXPECT_FALSE(line.text.empty() || line.reason.empty());
        EXPECT_EQ(text.keep.page.empty(), text.keep.pageTitle.empty());
    }
}

TEST_F(TestCatalogue, each_lesson_has_one_value_for_each_control)
{
    for (auto* lesson : catalogue.Lessons())
        Walk(*lesson, 0, [lesson]()
            {
                std::size_t index = 0;
                for (const auto& group : lesson->Controls())
                    for (std::size_t i = 0; i < group.names.size(); ++i, ++index)
                    {
                        ASSERT_LT(index, lesson->Values().size());
                        EXPECT_GE(lesson->Values()[index], group.minimum);
                        EXPECT_LE(lesson->Values()[index], group.maximum);
                    }
                EXPECT_EQ(index, lesson->Values().size());
            });
}

TEST_F(TestCatalogue, each_verdict_names_a_misconception_or_the_right_answer)
{
    for (auto* lesson : catalogue.Lessons())
        for (std::uint32_t seed = 0; seed < 30; ++seed)
        {
            Walk(*lesson, seed % 3, [lesson]()
                {
                    const auto* question = lesson->Runner().OpenQuestion();
                    if (question == nullptr)
                        return;
                    EXPECT_GE(question->answers.size(), 3u);
                    EXPECT_LE(question->answers.size(), 5u);
                    for (std::size_t i = 0; i < question->answers.size(); ++i)
                    {
                        EXPECT_EQ(question->answers[i].misconception.empty(), i == question->right);
                        ExpectVoice(question->answers[i].text);
                        ExpectVoice(lab::lesson::Verdict(*question, i));
                    }
                });
            lesson->Repeat(seed);
        }
}

TEST_F(TestCatalogue, each_text_follows_the_voice)
{
    for (auto* lesson : catalogue.Lessons())
        for (std::uint32_t seed = 0; seed < 30; ++seed)
        {
            Walk(*lesson, seed % 3, [lesson]()
                {
                    ExpectVoice(Panel(*lesson) + Shown(*lesson));
                    lesson->SetHypothesis(false);
                    ExpectVoice(Panel(*lesson) + Shown(*lesson));
                });
            lesson->Repeat(seed);
        }
}

TEST_F(TestCatalogue, each_step_of_each_lesson_survives_a_new_start)
{
    for (std::size_t i = 0; i < catalogue.Lessons().size(); ++i)
        for (std::uint32_t seed = 0; seed < 10; ++seed)
        {
            auto& lesson = *catalogue.Lessons()[i];
            Walk(lesson, seed % 3, [&lesson, i]()
                {
                    lab::catalogue::Catalogue restarted{ 99 };
                    auto& resumed = *restarted.Lessons()[i];
                    ASSERT_TRUE(resumed.Resume(lesson.Mark()));
                    EXPECT_EQ(resumed.Runner().Current(), lesson.Runner().Current());
                    EXPECT_EQ(resumed.Completed(), lesson.Completed());
                    EXPECT_EQ(resumed.Values(), lesson.Values());
                    EXPECT_EQ(Panel(resumed), Panel(lesson));
                    EXPECT_EQ(Shown(resumed), Shown(lesson));
                    EXPECT_EQ(resumed.Mark(), lesson.Mark());
                });
            lesson.Repeat(seed);
        }
}

TEST_F(TestCatalogue, a_lesson_that_resumes_asks_the_same_check)
{
    for (std::size_t i = 0; i < catalogue.Lessons().size(); ++i)
    {
        lab::catalogue::Catalogue restarted{ 99 };
        auto& lesson = *catalogue.Lessons()[i];
        auto& resumed = *restarted.Lessons()[i];
        const auto mark = lesson.Mark();
        ASSERT_TRUE(resumed.Resume(mark));
        Walk(lesson, 0, []() {});
        Walk(resumed, 0, []() {});
        EXPECT_EQ(Panel(resumed), Panel(lesson));
    }
}

TEST_F(TestCatalogue, a_question_that_changed_restarts_the_lesson_and_keeps_the_completion)
{
    for (auto* lesson : catalogue.Lessons())
    {
        Walk(*lesson, 0, []() {});
        for (const auto change : { 0, 1, 2 })
        {
            auto mark = lesson->Mark();
            if (change == 0)
                ++mark.prediction.fingerprint;
            else if (change == 1)
                ++mark.check.fingerprint;
            else
                mark.check.chosen = 7;

            lab::catalogue::Catalogue restarted{ 99 };
            for (auto* resumed : restarted.Lessons())
                if (resumed->Text().id == lesson->Text().id)
                {
                    EXPECT_FALSE(resumed->Resume(mark));
                    EXPECT_EQ(resumed->Runner().Current(), Step::claim);
                    EXPECT_TRUE(resumed->Completed());
                }
        }
    }
}

TEST_F(TestCatalogue, a_new_beginning_forgets_everything)
{
    lab::catalogue::Catalogue fresh{ 5 };
    for (std::size_t i = 0; i < catalogue.Lessons().size(); ++i)
    {
        auto& lesson = *catalogue.Lessons()[i];
        const auto claim = Shown(lesson);
        Walk(lesson, 0, []() {});
        lesson.Repeat(3);
        lesson.Next();
        lesson.StartOver(8);

        EXPECT_EQ(lesson.Runner().Current(), Step::claim);
        EXPECT_FALSE(lesson.Completed());
        EXPECT_EQ(Shown(lesson), claim);
        EXPECT_EQ(lesson.Mark().prediction, fresh.Lessons()[i]->Mark().prediction);
    }
}

TEST_F(TestCatalogue, an_open_question_shows_the_same_as_the_claim)
{
    for (auto* lesson : catalogue.Lessons())
    {
        const auto claim = Shown(*lesson);
        Walk(*lesson, 0, [lesson, &claim]()
            {
                if (lesson->Runner().OpenQuestion() != nullptr)
                {
                    EXPECT_EQ(Shown(*lesson), claim);
                }
            });
    }
}

TEST_F(TestCatalogue, a_repeat_never_repeats_a_question)
{
    for (auto* lesson : catalogue.Lessons())
    {
        std::vector<std::pair<std::vector<float>, std::string>> previous;
        for (std::uint32_t seed = 0; seed < 300; ++seed)
        {
            std::vector<std::pair<std::vector<float>, std::string>> questions;
            Walk(*lesson, 0, [lesson, &questions]()
                {
                    if (const auto* question = lesson->Runner().OpenQuestion())
                        questions.emplace_back(lesson->Values(), question->prompt);
                });
            ASSERT_EQ(questions.size(), 2u);
            if (!previous.empty())
            {
                EXPECT_NE(questions[0], previous[0]) << lesson->Text().id << " seed " << seed;
                EXPECT_NE(questions[1], previous[1]) << lesson->Text().id << " seed " << seed;
            }
            previous = questions;
            lesson->Repeat(seed);
        }
    }
}
