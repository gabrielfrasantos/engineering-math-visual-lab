#pragma once

#include "lab/determinant/Maps.hpp"
#include "lab/determinant/Questions.hpp"
#include "lab/determinant/Scene.hpp"
#include "lab/lesson/Lesson.hpp"
#include "lab/lesson/Runner.hpp"
#include <cstddef>
#include <cstdint>
#include <optional>
#include <string>
#include <vector>

namespace lab::determinant
{
    class DeterminantLesson
    {
    public:
        static constexpr float entryLimit{ 3.0f };

        // The first prediction uses the fixed numbers of the lesson. The seed drives the check question.
        explicit DeterminantLesson(std::uint32_t seed);

        [[nodiscard]] const lesson::Lesson& Text() const;
        [[nodiscard]] const lesson::Runner& Runner() const;
        [[nodiscard]] std::vector<lesson::Paragraph> Paragraphs() const;
        [[nodiscard]] std::string Banner() const;

        [[nodiscard]] const Matrix& Map() const;
        [[nodiscard]] bool Linear() const;

        // False while a question is open: the scene and the numbers would show the answer.
        [[nodiscard]] bool ShowsResult() const;
        [[nodiscard]] SceneState Scene() const;
        [[nodiscard]] bool TaskDone() const;

        // Each returns false, and changes nothing, when the current step does not allow it.
        bool Next();
        bool OpenProof();
        bool Commit(std::size_t answer);
        bool SetEntry(std::size_t row, std::size_t column, float value);
        bool SetLinear(bool value);

        // Starts again with a prediction and a check that differ from the previous ones.
        void Repeat(std::uint32_t seed);

    private:
        void EnterStep();
        [[nodiscard]] std::vector<lesson::Paragraph> ClaimParagraphs() const;
        [[nodiscard]] std::vector<lesson::Paragraph> BreakParagraphs() const;
        [[nodiscard]] std::vector<lesson::Paragraph> ProofParagraphs() const;

        lesson::Lesson text;
        PosedQuestion prediction;
        PosedQuestion check;
        lesson::Runner runner;
        Matrix map;
        bool linear{ true };
    };
}
