#pragma once

#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace lab::lesson
{
    struct Answer
    {
        std::string text;
        std::string misconception;
    };

    struct Question
    {
        std::uint32_t seed{ 0 };
        std::string prompt;
        std::vector<Answer> answers;
        std::size_t right{ 0 };
        std::string fact;
    };

    // Equal for equal prompts, answers and numbers, on every platform.
    [[nodiscard]] std::uint32_t Fingerprint(const Question& question, const std::vector<float>& values);
    [[nodiscard]] std::string Verdict(const Question& question, std::size_t chosen);
}
