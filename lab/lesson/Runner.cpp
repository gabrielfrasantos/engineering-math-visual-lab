#include "lab/lesson/Runner.hpp"
#include <utility>

namespace lab::lesson
{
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

        const Attempt attempt{ question->seed, answer, answer == question->right };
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
}
