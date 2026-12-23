#pragma once

#include <cstdint>
#include <string>
#include <vector>

namespace lab::lesson
{
    struct Claim
    {
        std::string kind;
        std::string sentence;
        std::vector<std::string> hypotheses;
        std::string conclusion;
        std::string symbols;
    };

    struct ProofLine
    {
        std::string text;
        std::string reason;
    };

    struct Takeaway
    {
        std::string sentence;
        std::string embeddedUse;
        std::string page;
        std::string code;
    };

    struct Lesson
    {
        std::string id;
        std::string track;
        std::string title;
        Claim claim;
        std::vector<ProofLine> proof;
        Takeaway keep;
    };

    enum class ParagraphStyle : std::uint8_t
    {
        heading,
        body,
        formula,
        verdict,
        task,
        note
    };

    struct Paragraph
    {
        ParagraphStyle style{ ParagraphStyle::body };
        std::string text;
    };
}
