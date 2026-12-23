#pragma once

#include "lab/lesson/Bookmark.hpp"
#include <cstddef>
#include <cstdint>
#include <map>
#include <string>
#include <string_view>
#include <vector>

namespace lab::progress
{
    // One committed answer. The step is predict or check.
    struct Attempt
    {
        std::string lesson;
        lesson::Step step{ lesson::Step::predict };
        std::uint32_t seed{ 0 };
        std::size_t chosen{ 0 };
        bool right{ false };
        // In seconds since 1970, UTC.
        std::int64_t time{ 0 };

        bool operator==(const Attempt&) const = default;
    };

    struct Record
    {
        std::string openLesson;
        std::map<std::string, lesson::Bookmark> bookmarks;
        std::vector<Attempt> attempts;

        bool operator==(const Record&) const = default;
    };

    enum class ReadStatus : std::uint8_t
    {
        good,
        newerVersion,
        unreadable
    };

    struct ReadResult
    {
        ReadStatus status{ ReadStatus::unreadable };
        Record record;
    };

    // Plain text, one entry per line. The last line counts the lines before it, so a cut record is unreadable.
    [[nodiscard]] std::string Write(const Record& record);
    [[nodiscard]] ReadResult Read(std::string_view text);
}
