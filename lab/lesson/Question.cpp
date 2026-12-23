#include "lab/lesson/Question.hpp"
#include "lab/lesson/Format.hpp"

namespace lab::lesson
{
    namespace
    {
        // One step of the 32-bit FNV-1a hash for each byte, and one for the end of the text.
        std::uint32_t Mix(std::uint32_t hash, const std::string& text)
        {
            constexpr std::uint32_t prime{ 16777619u };
            for (const auto character : text)
                hash = (hash ^ static_cast<unsigned char>(character)) * prime;
            return hash * prime;
        }
    }

    std::uint32_t Fingerprint(const Question& question, const std::vector<float>& values)
    {
        constexpr std::uint32_t offset{ 2166136261u };
        auto hash = Mix(offset, question.prompt);
        for (const auto& answer : question.answers)
            hash = Mix(hash, answer.text);
        for (const auto value : values)
            hash = Mix(hash, FormatNumber(value));
        return Mix(hash, std::to_string(question.right));
    }

    std::string Verdict(const Question& question, std::size_t chosen)
    {
        if (chosen == question.right)
            return "Right. " + question.fact;

        return "Wrong. " + question.answers.at(chosen).misconception + " " + question.fact;
    }
}
