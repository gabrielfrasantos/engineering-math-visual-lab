#include "lab/determinant/DeterminantLesson.hpp"
#include "lab/determinant/Questions.hpp"
#include "lab/determinant/Scene.hpp"
#include "lab/determinant/Text.hpp"
#include "lab/lesson/Draw.hpp"
#include "lab/lesson/Format.hpp"
#include <string>

namespace lab::determinant
{
    namespace
    {
        using lesson::FormatNumber;
        using lesson::Paragraph;
        using lesson::ParagraphStyle;
        using lesson::Step;

        std::vector<float> ToValues(const Matrix& map)
        {
            std::vector<float> values;
            for (std::size_t row = 0; row < 3; ++row)
                for (std::size_t column = 0; column < 3; ++column)
                    values.push_back(map.at(row, column));
            return values;
        }

        Matrix ToMap(const std::vector<float>& values)
        {
            Matrix map;
            for (std::size_t row = 0; row < 3; ++row)
                for (std::size_t column = 0; column < 3; ++column)
                    map.at(row, column) = values.at(3 * row + column);
            return map;
        }

        lesson::PosedQuestion ToValues(const PosedQuestion& posed)
        {
            return { ToValues(posed.map), posed.question };
        }

        bool ZeroOnDiagonal(const Matrix& map)
        {
            return map.at(0, 0) == 0.0f || map.at(1, 1) == 0.0f || map.at(2, 2) == 0.0f;
        }

        std::string TaskResult(const Matrix& map, bool linear)
        {
            if (!linear)
                return "Switch “linear” on. The determinant describes linear maps only.";
            if (!IsFlat(Determinant(map)))
                return {};
            if (ZeroOnDiagonal(map))
                return "The box is flat, but the matrix has a zero on the diagonal. Find a matrix without it.";
            return "The box is flat. The determinant is 0. The map destroyed a dimension.";
        }
    }

    DeterminantLesson::DeterminantLesson(std::uint32_t seed)
        : Lesson(MakeText(), ToValues(Identity()), ToValues(determinant::PosePrediction(lesson::fixedNumbers)), ToValues(determinant::PoseCheck(seed)))
    {}

    Matrix DeterminantLesson::Map() const
    {
        return ToMap(Values());
    }

    bool DeterminantLesson::TaskDone() const
    {
        return HypothesisHolds() && IsFlat(Determinant(Map())) && !ZeroOnDiagonal(Map());
    }

    bool DeterminantLesson::TwoCubes() const
    {
        const auto step = Runner().Current();
        return step == Step::breaking || step == Step::prove || step == Step::keep;
    }

    std::vector<lesson::ControlGroup> DeterminantLesson::Controls() const
    {
        std::vector<std::string> names;
        for (int row = 1; row <= 3; ++row)
            for (int column = 1; column <= 3; ++column)
                names.push_back("Row " + std::to_string(row) + ", column " + std::to_string(column));
        return { { "Matrix", names, -entryLimit, entryLimit, false } };
    }

    std::vector<lesson::ReadOut> DeterminantLesson::ReadOuts(const std::vector<float>& shown) const
    {
        if (!ShowsResult())
            return { { "Determinant: hidden", true } };

        const auto numbers = Measure(ToMap(shown), HypothesisHolds());
        std::vector<lesson::ReadOut> readOuts{ { "Determinant: " + (numbers.determinant ? FormatNumber(*numbers.determinant) : std::string{ "none" }), true } };
        if (TwoCubes())
        {
            readOuts.push_back({ "Cube A: × " + FormatNumber(numbers.cubeA) });
            readOuts.push_back({ "Cube B: × " + FormatNumber(numbers.cubeB) });
        }
        return readOuts;
    }

    ui::stage::StageViewConfig DeterminantLesson::StartView() const
    {
        return determinant::StartView();
    }

    void DeterminantLesson::BuildScene(ui::stage::Stage& stage, const std::vector<float>& shown) const
    {
        determinant::BuildScene(stage, { ToMap(shown), HypothesisHolds(), TwoCubes(), ShowsResult() });
    }

    lesson::PosedQuestion DeterminantLesson::PosePrediction(std::uint32_t seed) const
    {
        return ToValues(determinant::PosePrediction(seed));
    }

    lesson::PosedQuestion DeterminantLesson::PoseCheck(std::uint32_t seed) const
    {
        return ToValues(determinant::PoseCheck(seed));
    }

    std::vector<Paragraph> DeterminantLesson::TestParagraphs() const
    {
        return { { ParagraphStyle::task, "Make the box flat without a zero on the diagonal. Read the determinant when it is flat." },
            { ParagraphStyle::body, TaskResult(Map(), HypothesisHolds()) } };
    }

    std::vector<Paragraph> DeterminantLesson::BreakParagraphs() const
    {
        if (HypothesisHolds())
            return { { ParagraphStyle::task, Text().breaking.task }, { ParagraphStyle::body, "Cube A and cube B have equal size. A linear map gives them the same factor." } };

        const auto numbers = Measure(Map(), false);
        std::vector<Paragraph> paragraphs{ { ParagraphStyle::body, "The map now stretches z by a factor that grows with x." } };
        if (!CubesDiffer(numbers))
        {
            paragraphs.push_back({ ParagraphStyle::verdict, "This matrix makes both cubes too small to compare. Change it." });
            return paragraphs;
        }
        paragraphs.push_back({ ParagraphStyle::verdict, "Cube A: " + FormatNumber(numbers.cubeA) + ". Cube B: " + FormatNumber(numbers.cubeB) + ". No single number describes this map." });
        paragraphs.push_back({ ParagraphStyle::body, "The claim no longer promises this. The theorem is still true: this map is not linear." });
        paragraphs.push_back({ ParagraphStyle::body, "The two cubes are a counterexample to another claim: “Every map gives every solid the same factor.”" });
        return paragraphs;
    }
}
