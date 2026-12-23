#pragma once

#include "lab/lesson/Lesson.hpp"
#include "lab/progress/Record.hpp"
#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace lab::progress
{
    // Moves the state between the lessons and a record.
    class Progress
    {
    public:
        // The lessons must outlive this object.
        explicit Progress(std::vector<lesson::Lesson*> lessons);

        // Replaces the state of every lesson. Returns the titles of the lessons that start again,
        // because the record does not fit their questions. The seed drives the check questions of new lessons.
        std::vector<std::string> Load(Record loaded, std::uint32_t seed);

        void NoteOpen(const lesson::Lesson& lesson);
        // Call after each commit.
        void NoteAnswer(const lesson::Lesson& lesson, std::int64_t time);

        // The index of the lesson that was open last, or zero.
        [[nodiscard]] std::size_t OpenLesson() const;
        // Keeps the entries of lessons that this app does not know.
        [[nodiscard]] const Record& Current();

    private:
        std::vector<lesson::Lesson*> lessons;
        Record record;
    };
}
