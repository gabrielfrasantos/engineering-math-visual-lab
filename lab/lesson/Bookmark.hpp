#pragma once

#include "lab/lesson/Runner.hpp"
#include <cstddef>
#include <cstdint>
#include <optional>

namespace lab::lesson
{
    struct BookmarkedQuestion
    {
        std::uint32_t seed{ 0 };
        // Tells whether the seed still gives the question that the learner saw.
        std::uint32_t fingerprint{ 0 };
        std::optional<std::size_t> chosen;

        bool operator==(const BookmarkedQuestion&) const = default;
    };

    // What a lesson needs to go on after a new start of the app.
    struct Bookmark
    {
        Step step{ Step::claim };
        bool completed{ false };
        BookmarkedQuestion prediction;
        BookmarkedQuestion check;

        bool operator==(const Bookmark&) const = default;
    };
}
