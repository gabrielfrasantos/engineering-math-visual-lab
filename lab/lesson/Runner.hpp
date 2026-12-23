#pragma once

#include "lab/lesson/Question.hpp"
#include <cstddef>
#include <cstdint>
#include <optional>
#include <string>

namespace lab::lesson
{
    enum class Step : std::uint8_t
    {
        claim,
        predict,
        test,
        breaking,
        prove,
        keep,
        check,
        complete
    };

    struct Attempt
    {
        std::uint32_t seed{ 0 };
        std::size_t chosen{ 0 };
        bool right{ false };
    };

    class Runner
    {
    public:
        Runner(Question predictionQuestion, Question checkQuestion);

        [[nodiscard]] Step Current() const;
        [[nodiscard]] bool ControlsUnlocked() const;
        [[nodiscard]] const Question* OpenQuestion() const;
        [[nodiscard]] const std::optional<Attempt>& Prediction() const;
        [[nodiscard]] const std::optional<Attempt>& Check() const;
        [[nodiscard]] std::string LastVerdict() const;

        // Each returns false, and changes nothing, when the current step does not allow it.
        bool Next();
        bool OpenProof();
        bool Commit(std::size_t answer);

        // Goes to a step with the answers given before it. Returns false, and changes nothing, when they do not fit.
        bool Resume(Step target, std::optional<std::size_t> predicted, std::optional<std::size_t> checked);

    private:
        Question predictionQuestion;
        Question checkQuestion;
        std::optional<Attempt> prediction;
        std::optional<Attempt> check;
        Step step{ Step::claim };
    };
}
