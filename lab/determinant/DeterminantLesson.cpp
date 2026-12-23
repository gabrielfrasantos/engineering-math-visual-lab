#include "lab/determinant/DeterminantLesson.hpp"
#include "lab/determinant/Text.hpp"
#include "lab/lesson/Draw.hpp"
#include "lab/lesson/Format.hpp"
#include <cmath>
#include <utility>

namespace lab::determinant
{
    namespace
    {
        using lesson::FormatNumber;
        using lesson::Paragraph;
        using lesson::ParagraphStyle;
        using lesson::Step;

        constexpr const char* noProof{ "Examples do not prove a claim. The proof does." };

        bool ZeroOnDiagonal(const Matrix& map)
        {
            return map.at(0, 0) == 0.0f || map.at(1, 1) == 0.0f || map.at(2, 2) == 0.0f;
        }

        template<class Pose>
        PosedQuestion PoseAnother(const Pose& pose, std::uint32_t seed, const Matrix& previous)
        {
            if (seed == lesson::fixedNumbers)
                ++seed;
            auto posed = pose(seed);
            while (SameMap(posed.map, previous))
                posed = pose(++seed);
            return posed;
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
        : text(MakeText())
        , prediction(PosePrediction(lesson::fixedNumbers))
        , check(PoseCheck(seed))
        , runner(prediction.question, check.question)
        , map(Identity())
    {}

    const lesson::Lesson& DeterminantLesson::Text() const
    {
        return text;
    }

    const lesson::Runner& DeterminantLesson::Runner() const
    {
        return runner;
    }

    const Matrix& DeterminantLesson::Map() const
    {
        return map;
    }

    bool DeterminantLesson::Linear() const
    {
        return linear;
    }

    bool DeterminantLesson::ShowsResult() const
    {
        return runner.Current() != Step::claim && runner.OpenQuestion() == nullptr;
    }

    SceneState DeterminantLesson::Scene() const
    {
        const auto step = runner.Current();
        return { map, linear, step == Step::breaking || step == Step::prove || step == Step::keep, ShowsResult() };
    }

    bool DeterminantLesson::TaskDone() const
    {
        return linear && IsFlat(Determinant(map)) && !ZeroOnDiagonal(map);
    }

    std::string DeterminantLesson::Banner() const
    {
        return linear ? std::string{} : "“linear” is off. The claim promises nothing here.";
    }

    bool DeterminantLesson::Next()
    {
        const auto moved = runner.Next();
        if (moved)
            EnterStep();
        return moved;
    }

    bool DeterminantLesson::OpenProof()
    {
        return runner.OpenProof();
    }

    bool DeterminantLesson::Commit(std::size_t answer)
    {
        return runner.Commit(answer);
    }

    bool DeterminantLesson::SetEntry(std::size_t row, std::size_t column, float value)
    {
        if (!runner.ControlsUnlocked() || row >= 3 || column >= 3 || !(std::abs(value) <= entryLimit))
            return false;

        map.at(row, column) = value;
        return true;
    }

    bool DeterminantLesson::SetLinear(bool value)
    {
        if (!runner.ControlsUnlocked())
            return false;

        linear = value;
        return true;
    }

    void DeterminantLesson::Repeat(std::uint32_t seed)
    {
        prediction = PoseAnother(PosePrediction, seed, prediction.map);
        check = PoseAnother(PoseCheck, seed, check.map);
        runner = lesson::Runner{ prediction.question, check.question };
        EnterStep();
    }

    void DeterminantLesson::EnterStep()
    {
        switch (runner.Current())
        {
            case Step::claim:
            case Step::breaking:
                map = Identity();
                linear = true;
                break;
            case Step::predict:
                map = prediction.map;
                break;
            case Step::check:
                map = check.map;
                linear = true;
                break;
            case Step::test:
            case Step::prove:
            case Step::keep:
            case Step::complete:
                break;
        }
    }

    std::vector<Paragraph> DeterminantLesson::Paragraphs() const
    {
        switch (runner.Current())
        {
            case Step::claim:
                return { { ParagraphStyle::heading, text.claim.kind }, { ParagraphStyle::body, text.claim.sentence }, { ParagraphStyle::heading, "You assume" },
                    { ParagraphStyle::body, text.claim.hypotheses.front() }, { ParagraphStyle::heading, "You get" }, { ParagraphStyle::body, text.claim.conclusion },
                    { ParagraphStyle::formula, text.claim.symbols } };
            case Step::predict:
            case Step::check:
                return { { ParagraphStyle::body, runner.OpenQuestion()->prompt }, { ParagraphStyle::note, "Guess. A wrong guess is useful. Your answer is final." } };
            case Step::test:
                return { { ParagraphStyle::verdict, runner.LastVerdict() }, { ParagraphStyle::task, "Make the box flat without a zero on the diagonal. Read the determinant when it is flat." },
                    { ParagraphStyle::body, TaskResult(map, linear) }, { ParagraphStyle::note, noProof } };
            case Step::breaking:
                return BreakParagraphs();
            case Step::prove:
                return ProofParagraphs();
            case Step::keep:
                return { { ParagraphStyle::body, text.keep.sentence }, { ParagraphStyle::heading, "In embedded software" }, { ParagraphStyle::body, text.keep.embeddedUse } };
            case Step::complete:
                break;
        }
        return { { ParagraphStyle::verdict, runner.LastVerdict() }, { ParagraphStyle::body, "The lesson is complete. A repeat uses new numbers." } };
    }

    std::vector<Paragraph> DeterminantLesson::BreakParagraphs() const
    {
        if (linear)
            return { { ParagraphStyle::task, "Switch “linear” off. Compare the two cubes." }, { ParagraphStyle::body, "Cube A and cube B have equal size. A linear map gives them the same factor." } };

        const auto numbers = Measure(map, linear);
        std::vector<Paragraph> paragraphs{ { ParagraphStyle::body, "The map now stretches z by a factor that grows with x." } };
        if (IsFlat(numbers.cubeB - numbers.cubeA))
        {
            paragraphs.push_back({ ParagraphStyle::verdict, "Both cubes are flat. This matrix hides the difference. Change it." });
            return paragraphs;
        }
        paragraphs.push_back({ ParagraphStyle::verdict, "Cube A: " + FormatNumber(numbers.cubeA) + ". Cube B: " + FormatNumber(numbers.cubeB) + ". No single number describes this map." });
        paragraphs.push_back({ ParagraphStyle::body, "The claim no longer promises this. One counterexample is enough to reject “every solid”." });
        return paragraphs;
    }

    std::vector<Paragraph> DeterminantLesson::ProofParagraphs() const
    {
        std::vector<Paragraph> paragraphs{ { ParagraphStyle::heading, "Sketch of the proof" } };
        for (std::size_t i = 0; i < text.proof.size(); ++i)
        {
            paragraphs.push_back({ ParagraphStyle::body, std::to_string(i + 1) + ". " + text.proof[i].text });
            paragraphs.push_back({ ParagraphStyle::note, "Why: " + text.proof[i].reason });
        }
        paragraphs.push_back({ ParagraphStyle::note, "This is a sketch. The full proof also bounds the cubes at a curved surface." });
        return paragraphs;
    }
}
