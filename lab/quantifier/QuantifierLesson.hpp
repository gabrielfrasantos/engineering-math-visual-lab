#pragma once

#include "lab/lesson/Lesson.hpp"
#include <cstdint>
#include <string>
#include <vector>

namespace lab::quantifier
{
    // The values are x, y and z of the point, the radius, the count of random points and the number of their drawing.
    // The hypothesis is "the ball reaches the corners".
    class QuantifierLesson final
        : public lesson::Lesson
    {
    public:
        // The first prediction uses the fixed numbers of the lesson. The seed drives the check question.
        explicit QuantifierLesson(std::uint32_t seed);

        [[nodiscard]] std::vector<lesson::ControlGroup> Controls() const override;
        [[nodiscard]] std::vector<lesson::ReadOut> ReadOuts(const std::vector<float>& shown) const override;
        [[nodiscard]] ui::stage::StageViewConfig StartView() const override;
        [[nodiscard]] std::vector<float> RestValues() const override;
        void BuildScene(ui::stage::Stage& stage, const std::vector<float>& shown) const override;

    protected:
        [[nodiscard]] lesson::PosedQuestion PosePrediction(std::uint32_t seed) const override;
        [[nodiscard]] lesson::PosedQuestion PoseCheck(std::uint32_t seed) const override;
        [[nodiscard]] std::vector<lesson::Paragraph> TestParagraphs() const override;
        [[nodiscard]] std::vector<lesson::Paragraph> BreakParagraphs() const override;
        [[nodiscard]] std::vector<float> ValuesFor(bool holds) const override;

    private:
        [[nodiscard]] std::string TaskResult() const;
    };
}
