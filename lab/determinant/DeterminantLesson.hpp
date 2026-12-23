#pragma once

#include "lab/determinant/Maps.hpp"
#include "lab/lesson/Lesson.hpp"
#include <cstdint>
#include <vector>

namespace lab::determinant
{
    // The values are the nine entries of the matrix, row by row. The hypothesis is "linear".
    class DeterminantLesson final
        : public lesson::Lesson
    {
    public:
        static constexpr float entryLimit{ 3.0f };

        // The first prediction uses the fixed numbers of the lesson. The seed drives the check question.
        explicit DeterminantLesson(std::uint32_t seed);

        [[nodiscard]] Matrix Map() const;
        [[nodiscard]] bool TaskDone() const;

        [[nodiscard]] std::vector<lesson::ControlGroup> Controls() const override;
        [[nodiscard]] std::vector<lesson::ReadOut> ReadOuts(const std::vector<float>& shown) const override;
        [[nodiscard]] ui::stage::StageViewConfig StartView() const override;
        void BuildScene(ui::stage::Stage& stage, const std::vector<float>& shown) const override;

    protected:
        [[nodiscard]] lesson::PosedQuestion PosePrediction(std::uint32_t seed) const override;
        [[nodiscard]] lesson::PosedQuestion PoseCheck(std::uint32_t seed) const override;
        [[nodiscard]] std::vector<lesson::Paragraph> TestParagraphs() const override;
        [[nodiscard]] std::vector<lesson::Paragraph> BreakParagraphs() const override;

    private:
        [[nodiscard]] bool TwoCubes() const;
    };
}
