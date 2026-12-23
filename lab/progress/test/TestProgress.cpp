#include "lab/catalogue/Catalogue.hpp"
#include "lab/progress/Progress.hpp"
#include <gmock/gmock.h>

namespace
{
    using namespace lab::progress;
    using lab::lesson::Step;

    class TestProgress
        : public testing::Test
    {
    protected:
        void Answer(lab::lesson::Lesson& lesson, std::size_t answer, std::int64_t time)
        {
            while (lesson.Runner().OpenQuestion() == nullptr)
                ASSERT_TRUE(lesson.Next());
            ASSERT_TRUE(lesson.Commit(answer));
            progress.NoteAnswer(lesson, time);
        }

        lab::catalogue::Catalogue catalogue{ 5 };
        lab::lesson::Lesson& first{ *catalogue.Lessons()[0] };
        lab::lesson::Lesson& second{ *catalogue.Lessons()[1] };
        Progress progress{ catalogue.Lessons() };
    };
}

TEST_F(TestProgress, notes_each_answer)
{
    Answer(first, 0, 100);
    Answer(first, 1, 200);

    const auto& attempts = progress.Current().attempts;
    ASSERT_EQ(attempts.size(), 2u);
    EXPECT_EQ(attempts[0], (Attempt{ "implication", Step::predict, 0, 0, false, 100 }));
    EXPECT_EQ(attempts[1].step, Step::check);
    EXPECT_EQ(attempts[1].seed, 5u);
    EXPECT_EQ(attempts[1].chosen, 1u);
    EXPECT_EQ(attempts[1].time, 200);
}

TEST_F(TestProgress, keeps_the_answers_of_earlier_rounds)
{
    Answer(first, 0, 100);
    Answer(first, 1, 200);
    first.Repeat(8);
    Answer(first, 1, 300);

    EXPECT_EQ(progress.Current().attempts.size(), 3u);
    EXPECT_EQ(progress.Current().attempts[2].step, Step::predict);
}

TEST_F(TestProgress, a_new_start_restores_every_lesson)
{
    Answer(first, 0, 100);
    second.Next();
    progress.NoteOpen(second);
    const auto saved = progress.Current();

    lab::catalogue::Catalogue restarted{ 9 };
    Progress other{ restarted.Lessons() };
    EXPECT_THAT(other.Load(saved, 3), testing::IsEmpty());

    EXPECT_EQ(restarted.Lessons()[0]->Runner().Current(), Step::test);
    EXPECT_EQ(restarted.Lessons()[1]->Runner().Current(), Step::predict);
    EXPECT_EQ(other.OpenLesson(), 1u);
    EXPECT_EQ(other.Current(), saved);
}

TEST_F(TestProgress, an_empty_record_starts_every_lesson_again)
{
    Answer(first, 0, 100);
    progress.NoteOpen(second);
    progress.Load({}, 3);

    EXPECT_EQ(first.Runner().Current(), Step::claim);
    EXPECT_EQ(progress.OpenLesson(), 0u);
    EXPECT_THAT(progress.Current().attempts, testing::IsEmpty());
}

TEST_F(TestProgress, names_a_lesson_that_starts_again)
{
    Answer(second, 0, 100);
    auto saved = progress.Current();
    ++saved.bookmarks["determinant"].check.fingerprint;

    EXPECT_THAT(progress.Load(saved, 3), testing::ElementsAre("Determinant"));
    EXPECT_EQ(second.Runner().Current(), Step::claim);
}

TEST_F(TestProgress, says_nothing_about_a_changed_lesson_that_has_no_open_round)
{
    auto saved = progress.Current();
    ++saved.bookmarks["determinant"].check.fingerprint;
    saved.bookmarks["determinant"].completed = true;

    EXPECT_THAT(progress.Load(saved, 3), testing::IsEmpty());
    EXPECT_TRUE(second.Completed());
}

TEST_F(TestProgress, an_empty_record_asks_a_new_check)
{
    const auto before = progress.Current().bookmarks.at("determinant").check;
    progress.Load({}, 5);

    EXPECT_NE(progress.Current().bookmarks.at("determinant").check, before);
}

TEST_F(TestProgress, keeps_the_entries_of_a_lesson_that_it_does_not_know)
{
    Record saved;
    saved.openLesson = "future";
    saved.bookmarks["future"].step = Step::keep;
    saved.attempts = { { "future", Step::predict, 1, 1, true, 50 } };
    progress.Load(saved, 3);

    EXPECT_EQ(progress.OpenLesson(), 0u);
    EXPECT_EQ(progress.Current().bookmarks.at("future"), saved.bookmarks.at("future"));
    EXPECT_EQ(progress.Current().attempts, saved.attempts);
}
