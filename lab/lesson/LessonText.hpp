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
        std::vector<std::string> legend;
    };

    struct ProofLine
    {
        std::string text;
        std::string reason;
    };

    struct Break
    {
        std::string hypothesis;
        std::string task;
    };

    struct Takeaway
    {
        std::string sentence;
        std::string embeddedUse;
        std::string scope;
        std::string page;
        std::string pageTitle;
        std::string code;
    };

    struct LessonText
    {
        std::string id;
        std::string track;
        std::uint32_t place{ 0 };
        std::string title;
        Claim claim;
        Break breaking;
        std::vector<ProofLine> proof;
        std::string proofGap;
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
