#include "lab/lesson/Question.hpp"

namespace lab::lesson
{
    std::string Verdict(const Question& question, std::size_t chosen)
    {
        if (chosen == question.right)
            return "Right. " + question.fact;

        return "Wrong. " + question.answers.at(chosen).misconception + " " + question.fact;
    }
}
