#include "lab/implication/ImplicationLesson.hpp"
#include "lab/implication/Questions.hpp"
#include "lab/implication/Scene.hpp"
#include "lab/implication/Text.hpp"
#include "lab/lesson/Draw.hpp"
#include "lab/lesson/Format.hpp"
#include <string>

namespace lab::implication
{
    namespace
    {
        using lesson::FormatNumber;
        using lesson::Paragraph;
        using lesson::ParagraphStyle;

        constexpr float pointLimit{ 1.5f };
        constexpr float smallestRadius{ 0.5f };
        constexpr float smallestLooseRadius{ 1.1f };
        // Smaller than the distance to a corner of the box, so the ball never covers the box.
        constexpr float largestRadius{ 1.6f };

        const std::vector<float> startValues{ 0.3f, 0.2f, 0.4f, wall };
        const std::vector<float> failingValues{ 1.2f, 0.0f, 0.0f, 1.3f };

        Point ToPoint(const std::vector<float>& values)
        {
            return MakePoint(values.at(0), values.at(1), values.at(2));
        }

        Place ToPlace(const std::vector<float>& values)
        {
            return Locate(ToPoint(values), values.at(3));
        }

        lesson::PosedQuestion ToValues(const PosedQuestion& posed)
        {
            return { { posed.point.at(0, 0), posed.point.at(1, 0), posed.point.at(2, 0), posed.radius }, posed.question };
        }

        std::string YesOrNo(bool value)
        {
            return value ? "yes" : "no";
        }

        std::string InWords(bool unbroken)
        {
            return unbroken ? "not broken here" : "broken here";
        }
    }

    ImplicationLesson::ImplicationLesson(std::uint32_t seed)
        : Lesson(MakeText(), startValues, ToValues(implication::PosePrediction(lesson::fixedNumbers)), ToValues(implication::PoseCheck(seed)))
    {}

    std::vector<lesson::ControlGroup> ImplicationLesson::Controls() const
    {
        const auto fits = HypothesisHolds();
        return { { "Point", { "x", "y", "z" }, -pointLimit, pointLimit, true, ShowsResult() },
            { "Ball", { "radius" }, fits ? smallestRadius : smallestLooseRadius, fits ? wall : largestRadius } };
    }

    std::vector<lesson::ReadOut> ImplicationLesson::ReadOuts(const std::vector<float>& shown) const
    {
        if (!ShowsResult())
            return { { "Point: hidden", true } };

        const auto place = ToPlace(shown);
        const auto statements = Judge(place);
        return {
            { "In the ball: " + YesOrNo(place.inBall), true },
            { "Distance " + FormatNumber(place.distance) + ". Radius " + FormatNumber(shown.at(3)) + "." },
            { "In the box: " + YesOrNo(place.inBox), true },
            { "Largest size " + FormatNumber(place.reach) + ". Walls at " + FormatNumber(wall) + "." },
            { "Ball ⇒ box: " + InWords(statements.claim) },
            { "Converse: " + InWords(statements.converse) },
            { "Inverse: " + InWords(statements.inverse) },
            { "Contrapositive: " + InWords(statements.contrapositive) }
        };
    }

    ui::stage::StageViewConfig ImplicationLesson::StartView() const
    {
        return implication::StartView();
    }

    void ImplicationLesson::BuildScene(ui::stage::Stage& stage, const std::vector<float>& shown) const
    {
        implication::BuildScene(stage, { ToPoint(shown), shown.at(3), ShowsResult() });
    }

    lesson::PosedQuestion ImplicationLesson::PosePrediction(std::uint32_t seed) const
    {
        return ToValues(implication::PosePrediction(seed));
    }

    lesson::PosedQuestion ImplicationLesson::PoseCheck(std::uint32_t seed) const
    {
        return ToValues(implication::PoseCheck(seed));
    }

    std::vector<float> ImplicationLesson::ValuesFor(bool holds) const
    {
        if (!holds)
            return failingValues;

        auto fitting = Values();
        fitting.at(3) = wall;
        return fitting;
    }

    std::vector<float> ImplicationLesson::RestValues() const
    {
        // The learner sees the ball while the point is hidden, so only the point moves.
        auto rest = startValues;
        rest.at(3) = Values().at(3);
        return rest;
    }

    std::string ImplicationLesson::TaskResult() const
    {
        if (!HypothesisHolds())
            return "Switch “the ball fits” on. This step tests the claim.";

        const auto place = ToPlace(Values());
        if (!place.inBox)
            return "The point left the box, so it is outside the ball. The contrapositive says the same as the claim, in other words.";
        if (!place.inBall)
            return "The claim says nothing about a point outside the ball, so this point does not break it. It breaks the converse and the inverse.";
        return "The point is in both. No statement breaks here.";
    }

    std::vector<Paragraph> ImplicationLesson::TestParagraphs() const
    {
        return { { ParagraphStyle::heading, "Three neighbours of the claim" },
            { ParagraphStyle::body, "Converse: if a point is in the box, it is in the ball." },
            { ParagraphStyle::body, "Inverse: if a point is not in the ball, it is not in the box." },
            { ParagraphStyle::body, "Contrapositive: if a point is not in the box, it is not in the ball." },
            { ParagraphStyle::task, "Move the point out of the box. Read “In the ball”." },
            { ParagraphStyle::body, TaskResult() } };
    }

    std::vector<Paragraph> ImplicationLesson::BreakParagraphs() const
    {
        if (HypothesisHolds())
            return { { ParagraphStyle::task, Text().breaking.task }, { ParagraphStyle::body, "While the ball fits, no point is in the ball and outside the box." } };

        const auto place = ToPlace(Values());
        if (Judge(place).claim)
            return { { ParagraphStyle::task, "Put the point in the ball and outside the box." },
                { ParagraphStyle::body, "This point does not break “ball ⇒ box”. The claim still promises nothing. One point that obeys is not a proof." } };

        return { { ParagraphStyle::verdict, "The point is in the ball: its distance is " + FormatNumber(place.distance) + " and the radius is " + FormatNumber(Values().at(3)) + ". It is outside the box: the walls are at 1." },
            { ParagraphStyle::body, "The claim no longer promises this. The proposition is still true: this ball does not fit." },
            { ParagraphStyle::body, "The point is a counterexample to another claim: “If a point is in a ball of any size, it is in the box.”" } };
    }
}
