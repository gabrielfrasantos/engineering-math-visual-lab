#include "lab/progress/Progress.hpp"
#include <utility>

namespace lab::progress
{
    Progress::Progress(std::vector<lesson::Lesson*> lessons)
        : lessons(std::move(lessons))
    {}

    std::vector<std::string> Progress::Load(Record loaded, std::uint32_t seed)
    {
        record = std::move(loaded);

        std::vector<std::string> startedAgain;
        for (auto* lesson : lessons)
        {
            const auto found = record.bookmarks.find(lesson->Text().id);
            if (found == record.bookmarks.end())
                lesson->StartOver(seed);
            else if (!lesson->Resume(found->second))
                startedAgain.push_back(lesson->Text().title);
        }
        return startedAgain;
    }

    void Progress::NoteOpen(const lesson::Lesson& lesson)
    {
        record.openLesson = lesson.Text().id;
    }

    void Progress::NoteAnswer(const lesson::Lesson& lesson, std::int64_t time)
    {
        const auto& runner = lesson.Runner();
        const auto step = runner.Check() ? lesson::Step::check : lesson::Step::predict;
        if (const auto& attempt = runner.Check() ? runner.Check() : runner.Prediction())
            record.attempts.push_back({ lesson.Text().id, step, attempt->seed, attempt->chosen, attempt->right, time });
    }

    std::size_t Progress::OpenLesson() const
    {
        for (std::size_t i = 0; i < lessons.size(); ++i)
            if (lessons[i]->Text().id == record.openLesson)
                return i;
        return 0;
    }

    const Record& Progress::Current()
    {
        for (const auto* lesson : lessons)
            record.bookmarks[lesson->Text().id] = lesson->Mark();
        return record;
    }
}
