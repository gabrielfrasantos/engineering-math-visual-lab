#include "lab/progress/Record.hpp"
#include <gmock/gmock.h>

namespace
{
    using namespace lab::progress;
    using lab::lesson::Step;

    class TestRecord
        : public testing::Test
    {
    protected:
        TestRecord()
        {
            record.openLesson = "determinant";
            record.bookmarks["implication"] = { Step::complete, true, { 0, 4294967295u, 2 }, { 77, 12, 0 } };
            record.bookmarks["determinant"] = { Step::test, false, { 5, 1, 1 }, { 6, 2, std::nullopt } };
            record.attempts = { { "implication", Step::predict, 0, 2, false, 1766500000 }, { "implication", Step::check, 77, 0, true, 1766500100 } };
        }

        Record record;
        const std::string text{ "engineering-math-visual-lab-progress 1\n"
                                "open determinant\n"
                                "lesson determinant test open 5 1 1 6 2 -\n"
                                "lesson implication complete complete 0 4294967295 2 77 12 0\n"
                                "attempt implication predict 0 2 wrong 1766500000\n"
                                "attempt implication check 77 0 right 1766500100\n"
                                "end 6\n" };
    };
}

TEST_F(TestRecord, writes_one_line_for_each_entry)
{
    EXPECT_EQ(Write(record), text);
}

TEST_F(TestRecord, reads_what_it_writes)
{
    const auto result = Read(text);

    EXPECT_EQ(result.status, ReadStatus::good);
    EXPECT_EQ(result.record, record);
}

TEST_F(TestRecord, an_empty_record_is_a_good_record)
{
    const auto result = Read(Write({}));

    EXPECT_EQ(result.status, ReadStatus::good);
    EXPECT_EQ(result.record, Record{});
}

TEST_F(TestRecord, each_step_has_its_own_word)
{
    for (int step = 0; step <= static_cast<int>(Step::complete); ++step)
    {
        Record one;
        one.bookmarks["a"].step = static_cast<Step>(step);
        EXPECT_EQ(Read(Write(one)).record, one) << step;
    }
}

TEST_F(TestRecord, accepts_the_line_ends_of_windows)
{
    std::string windows;
    for (const auto c : text)
        windows += c == '\n' ? std::string{ "\r\n" } : std::string{ c };

    EXPECT_EQ(Read(windows).record, record);
}

TEST_F(TestRecord, a_record_that_is_cut_at_any_place_is_unreadable)
{
    for (std::size_t length = 0; length < text.size(); ++length)
    {
        const auto result = Read(std::string_view{ text }.substr(0, length));
        EXPECT_EQ(result.status, ReadStatus::unreadable) << length;
        EXPECT_EQ(result.record, Record{}) << length;
    }
}

TEST_F(TestRecord, a_record_without_one_of_its_lines_is_unreadable)
{
    for (std::size_t start = 0; start < text.size(); start = text.find('\n', start) + 1)
    {
        auto damaged = text;
        damaged.erase(start, text.find('\n', start) + 1 - start);
        EXPECT_EQ(Read(damaged).status, ReadStatus::unreadable) << damaged;
    }
}

TEST_F(TestRecord, a_wrong_entry_makes_the_record_unreadable)
{
    for (const auto* line : { "lesson a nowhere open 0 0 - 0 0 -", "lesson a test maybe 0 0 0 0 0 -", "lesson a test open -1 0 0 0 0 -", "lesson a test open 4294967296 0 0 0 0 -",
             "lesson a test open 0x1 0 0 0 0 -", "lesson a test open 0 0 0 0 0", "lesson a test open 0 0 0 0 0 - 1", "lesson  test open 0 0 0 0 0 -", "attempt a test 0 0 right 0",
             "attempt a predict 0 0 perhaps 0", "attempt a predict 0 - right 0", "surprise", "", "end 1" })
        EXPECT_EQ(Read("engineering-math-visual-lab-progress 1\nopen a\n" + std::string{ line } + "\nend 3\n").status, ReadStatus::unreadable) << line;

    EXPECT_EQ(Read("engineering-math-visual-lab-progress 1\nopen a\nlesson a claim open 0 0 - 0 0 -\nend 3\n").status, ReadStatus::good);
}

TEST_F(TestRecord, two_bookmarks_for_one_lesson_are_unreadable)
{
    const std::string line{ "lesson a claim open 0 0 - 0 0 -\n" };

    EXPECT_EQ(Read("engineering-math-visual-lab-progress 1\nopen a\n" + line + line + "end 4\n").status, ReadStatus::unreadable);
}

TEST_F(TestRecord, recognizes_a_newer_version_whatever_follows)
{
    EXPECT_EQ(Read("engineering-math-visual-lab-progress 2\nunknown things\n").status, ReadStatus::newerVersion);
    EXPECT_EQ(Read("engineering-math-visual-lab-progress 0\nopen -\nend 2\n").status, ReadStatus::unreadable);
    EXPECT_EQ(Read("engineering-math-visual-lab-progress 2\r\nno line end").status, ReadStatus::newerVersion);
    EXPECT_EQ(Read("another-app-progress 2\n").status, ReadStatus::unreadable);
}
