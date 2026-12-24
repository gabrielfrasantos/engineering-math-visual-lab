#pragma once

#include "lab/lesson/Bookmark.hpp"
#include "lab/lesson/LessonText.hpp"
#include "lab/lesson/Question.hpp"
#include "lab/lesson/Runner.hpp"
#include "ui/stage/Stage.hpp"
#include "ui/stage/StageView.hpp"
#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace lab::lesson
{
    // The window shows three controls in a row.
    struct ControlGroup
    {
        std::string title;
        std::vector<std::string> names;
        float minimum{ 0.0f };
        float maximum{ 0.0f };
        bool showNames{ true };
        // False while the values would give the answer away.
        bool visible{ true };
        // A step of 1 or more makes the values whole numbers.
        float step{ 0.1f };
    };

    struct ReadOut
    {
        std::string text;
        bool strong{ false };
    };

    // The values of the controls that belong to a question, and the question.
    struct PosedQuestion
    {
        std::vector<float> values;
        Question question;
    };

    // What all lessons share: the steps, the locks and the text of the common steps. A lesson adds its controls,
    // its scene, its questions and the text of the test and break steps.
    class Lesson
    {
    public:
        Lesson(const Lesson&) = delete;
        Lesson& operator=(const Lesson&) = delete;

        [[nodiscard]] const LessonText& Text() const;
        [[nodiscard]] const lesson::Runner& Runner() const;
        [[nodiscard]] std::vector<Paragraph> Paragraphs() const;
        [[nodiscard]] std::string Banner() const;

        // Stays true when the learner repeats the lesson.
        [[nodiscard]] bool Completed() const;

        [[nodiscard]] const std::vector<float>& Values() const;
        [[nodiscard]] bool HypothesisHolds() const;

        // False while a question is open: the scene and the numbers would show the answer.
        [[nodiscard]] bool ShowsResult() const;

        // Each returns false, and changes nothing, when the current step does not allow it.
        bool Next();
        bool OpenProof();
        bool Commit(std::size_t answer);
        bool SetValue(std::size_t index, float value);
        bool SetHypothesis(bool holds);

        // Starts again with a prediction and a check that differ from the previous ones.
        void Repeat(std::uint32_t seed);

        [[nodiscard]] Bookmark Mark() const;
        // Goes on at the bookmark, with the numbers of its step. If a question changed since then, the lesson starts
        // again and keeps only its completion. Returns false when that ends an open round.
        bool Resume(const Bookmark& mark);
        // Forgets every answer and the completion. The seed drives a new check question.
        void StartOver(std::uint32_t seed);

        // The limits can depend on the hypothesis. The names and their number cannot.
        [[nodiscard]] virtual std::vector<ControlGroup> Controls() const = 0;
        [[nodiscard]] virtual std::vector<ReadOut> ReadOuts(const std::vector<float>& shown) const = 0;
        [[nodiscard]] virtual ui::stage::StageViewConfig StartView() const = 0;
        // Where a move starts when the result was hidden before.
        [[nodiscard]] virtual std::vector<float> RestValues() const;
        // A move from other values to the values of the lesson. Whole numbers jump: they have no way between.
        [[nodiscard]] std::vector<float> Between(const std::vector<float>& from, float progress) const;
        virtual void BuildScene(ui::stage::Stage& stage, const std::vector<float>& shown) const = 0;

    protected:
        Lesson(LessonText text, std::vector<float> neutral, PosedQuestion prediction, PosedQuestion check);
        ~Lesson() = default;

        [[nodiscard]] virtual PosedQuestion PosePrediction(std::uint32_t seed) const = 0;
        [[nodiscard]] virtual PosedQuestion PoseCheck(std::uint32_t seed) const = 0;
        [[nodiscard]] virtual std::vector<Paragraph> TestParagraphs() const = 0;
        [[nodiscard]] virtual std::vector<Paragraph> BreakParagraphs() const = 0;

        // The values after the learner switches the hypothesis.
        [[nodiscard]] virtual std::vector<float> ValuesFor(bool hypothesisHolds) const;

    private:
        [[nodiscard]] PosedQuestion AnotherCheck(std::uint32_t seed) const;
        void EnterStep();
        void UseValuesOfStep();
        [[nodiscard]] bool Allows(std::size_t index, float value) const;
        [[nodiscard]] std::vector<Paragraph> VerdictAndTestParagraphs() const;
        [[nodiscard]] std::vector<Paragraph> ClaimParagraphs() const;
        [[nodiscard]] std::vector<Paragraph> ProofParagraphs() const;
        [[nodiscard]] std::vector<Paragraph> KeepParagraphs() const;

        LessonText text;
        std::vector<float> neutral;
        PosedQuestion prediction;
        PosedQuestion check;
        lesson::Runner runner;
        std::vector<float> values;
        bool hypothesisHolds{ true };
        bool completed{ false };
    };
}
