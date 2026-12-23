#include "lab/lesson/Runner.hpp"
#include <utility>

namespace lab::lesson
{
    namespace
    {
        bool Fits(const Question& question, const std::optional<std::size_t>& chosen, bool needed)
        {
            return chosen.has_value() == needed && (!needed || *chosen < question.answers.size());
        }

        std::optional<Attempt> ToAttempt(const Question& question, const std::optional<std::size_t>& chosen)
        {
            if (!chosen)
                return std::nullopt;
            return Attempt{ question.seed, *chosen, *chosen == question.right };
        }
    }

    Runner::Runner(Question predictionQuestion, Question checkQuestion)
        : predictionQuestion(std::move(predictionQuestion))
        , checkQuestion(std::move(checkQuestion))
    {}

    Step Runner::Current() const
    {
        return step;
    }

    bool Runner::ControlsUnlocked() const
    {
        return step >= Step::test && step < Step::check;
    }

    const Question* Runner::OpenQuestion() const
    {
        if (step == Step::predict)
            return &predictionQuestion;
        if (step == Step::check)
            return &checkQuestion;
        return nullptr;
    }

    const std::optional<Attempt>& Runner::Prediction() const
    {
        return prediction;
    }

    const std::optional<Attempt>& Runner::Check() const
    {
        return check;
    }

    std::string Runner::LastVerdict() const
    {
        if (check)
            return Verdict(checkQuestion, check->chosen);
        if (prediction)
            return Verdict(predictionQuestion, prediction->chosen);
        return {};
    }

    bool Runner::Next()
    {
        switch (step)
        {
            case Step::claim:
                step = Step::predict;
                return true;
            case Step::test:
                step = Step::breaking;
                return true;
            case Step::breaking:
            case Step::prove:
                step = Step::keep;
                return true;
            case Step::keep:
                step = Step::check;
                return true;
            case Step::predict:
            case Step::check:
            case Step::complete:
                break;
        }
        return false;
    }

    bool Runner::OpenProof()
    {
        if (step != Step::breaking)
            return false;

        step = Step::prove;
        return true;
    }

    bool Runner::Commit(std::size_t answer)
    {
        const auto* question = OpenQuestion();
        if (question == nullptr || answer >= question->answers.size())
            return false;

        const auto attempt = ToAttempt(*question, answer);
        if (step == Step::predict)
        {
            prediction = attempt;
            step = Step::test;
        }
        else
        {
            check = attempt;
            step = Step::complete;
        }
        return true;
    }

    bool Runner::Resume(Step target, std::optional<std::size_t> predicted, std::optional<std::size_t> checked)
    {
        if (!Fits(predictionQuestion, predicted, target > Step::predict) || !Fits(checkQuestion, checked, target == Step::complete))
            return false;

        prediction = ToAttempt(predictionQuestion, predicted);
        check = ToAttempt(checkQuestion, checked);
        step = target;
        return true;
    }
}
