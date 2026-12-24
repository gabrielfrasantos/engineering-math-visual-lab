#include "lab/quantifier/QuantifierLesson.hpp"
#include "lab/lesson/Draw.hpp"
#include "lab/lesson/Format.hpp"
#include "lab/quantifier/Questions.hpp"
#include "lab/quantifier/Scene.hpp"
#include "lab/quantifier/Text.hpp"
#include <algorithm>

namespace lab::quantifier
{
    namespace
    {
        using lesson::FormatNumber;
        using lesson::Paragraph;
        using lesson::ParagraphStyle;

        constexpr float smallestRadius{ 1.0f };
        constexpr float largestRadius{ 2.0f };
        const std::vector<float> startValues{ 0.3f, 0.2f, 0.4f, reachingRadius, 100.0f, 1.0f };

        // What the scene shows for one set of values.
        struct Shown
        {
            explicit Shown(const std::vector<float>& values)
                : point(shapes::MakePoint(values.at(0), values.at(1), values.at(2)))
                , radius(values.at(3))
                , randomPoints(DrawPoints(static_cast<std::uint32_t>(values.at(5) + 0.5f), static_cast<std::size_t>(values.at(4) + 0.5f)))
                , place(shapes::Locate(point, radius))
                , randomInBall(CountInBall(randomPoints, radius))
            {}

            [[nodiscard]] bool HasCounterexample() const
            {
                return !place.inBall || randomInBall < randomPoints.size();
            }

            [[nodiscard]] std::string CountInWords(std::size_t count) const
            {
                return std::to_string(count) + " of " + std::to_string(randomPoints.size());
            }

            Point point;
            float radius;
            std::vector<Point> randomPoints;
            shapes::Place place;
            std::size_t randomInBall;
        };

        lesson::PosedQuestion ToValues(const PosedQuestion& posed, const Point& point)
        {
            return { { point.at(0, 0), point.at(1, 0), point.at(2, 0), posed.radius, static_cast<float>(posed.count), static_cast<float>(posed.drawing) }, posed.question };
        }

        lesson::PosedQuestion Prediction(std::uint32_t seed)
        {
            // The learner looks for the corner, so the point starts elsewhere.
            return ToValues(quantifier::PosePrediction(seed), shapes::MakePoint(startValues[0], startValues[1], startValues[2]));
        }

        lesson::PosedQuestion Check(std::uint32_t seed)
        {
            const auto posed = quantifier::PoseCheck(seed);
            return ToValues(posed, posed.corner);
        }
    }

    QuantifierLesson::QuantifierLesson(std::uint32_t seed)
        : Lesson(MakeText(), startValues, Prediction(lesson::fixedNumbers), Check(seed))
    {}

    std::vector<lesson::ControlGroup> QuantifierLesson::Controls() const
    {
        const auto reaches = HypothesisHolds();
        const auto visible = ShowsResult();
        return { { "Point", { "x", "y", "z" }, -shapes::wall, shapes::wall, true, visible },
            { "Ball", { "radius" }, reaches ? reachingRadius : smallestRadius, reaches ? largestRadius : shortRadius },
            { "Random points", { "how many" }, 10.0f, 200.0f, true, visible, 10.0f },
            { "New random points", { "drawing" }, 1.0f, 99.0f, true, visible, 1.0f } };
    }

    std::vector<lesson::ReadOut> QuantifierLesson::ReadOuts(const std::vector<float>& numbers) const
    {
        if (!ShowsResult())
            return { { "Points: hidden", true } };

        const Shown shown{ numbers };
        std::vector<lesson::ReadOut> readOuts{
            { "Random: " + shown.CountInWords(shown.randomInBall) + " in the ball", true },
            { std::string{ "Point in the ball: " } + (shown.place.inBall ? "yes" : "no"), true },
            { "Distance " + FormatNumber(shown.place.distance) + ". Radius " + FormatNumber(shown.radius) + "." }
        };
        // A check can ask about another claim. Its verdict then stands alone.
        if (Runner().Current() == lesson::Step::complete)
            return readOuts;

        const auto broken = shown.HasCounterexample();
        readOuts.push_back({ std::string{ "“Every point is in the ball”: " } + (broken ? "broken here" : "not broken here") });
        readOuts.push_back({ std::string{ "“Some point is outside the ball”: " } + (broken ? "shown here" : "not shown here") });
        return readOuts;
    }

    ui::stage::StageViewConfig QuantifierLesson::StartView() const
    {
        return quantifier::StartView();
    }

    void QuantifierLesson::BuildScene(ui::stage::Stage& stage, const std::vector<float>& numbers) const
    {
        const Shown shown{ numbers };
        quantifier::BuildScene(stage, { shown.point, shown.radius, shown.randomPoints, ShowsResult() });
    }

    lesson::PosedQuestion QuantifierLesson::PosePrediction(std::uint32_t seed) const
    {
        return Prediction(seed);
    }

    lesson::PosedQuestion QuantifierLesson::PoseCheck(std::uint32_t seed) const
    {
        return Check(seed);
    }

    std::vector<float> QuantifierLesson::ValuesFor(bool holds) const
    {
        auto changed = Values();
        changed.at(3) = holds ? reachingRadius : shortRadius;
        if (!holds)
            std::fill_n(changed.begin(), 3, shapes::wall);
        return changed;
    }

    std::vector<float> QuantifierLesson::RestValues() const
    {
        auto rest = Values();
        std::copy_n(startValues.begin(), 3, rest.begin());
        return rest;
    }

    std::string QuantifierLesson::TaskResult() const
    {
        if (!HypothesisHolds())
            return "Switch “the ball reaches the corners” on. This step tests the claim.";

        const Shown shown{ Values() };
        const auto distance = FormatNumber(shown.place.distance) + " from the centre. ";
        if (shown.place.distance < shapes::CornerDistance())
            return "The point is " + distance + "Another point of the box is farther.";
        return "The point is at a corner, " + distance + "No point of the box is farther. The ball reaches " + FormatNumber(shown.radius) + ", so this one point decides for all.";
    }

    std::vector<Paragraph> QuantifierLesson::TestParagraphs() const
    {
        return { { ParagraphStyle::heading, "What proves a claim, and what ends it" },
            { ParagraphStyle::body, "“Every point is in the ball” needs all points. One point outside ends it." },
            { ParagraphStyle::body, "“Some point is outside the ball” needs one point outside. Only an argument that every point is inside ends it." },
            { ParagraphStyle::body, "The opposite of “every point is in” is “some point is out”, not “no point is in”." },
            { ParagraphStyle::task, "Move the point as far from the centre as the box allows." },
            { ParagraphStyle::body, TaskResult() } };
    }

    std::vector<Paragraph> QuantifierLesson::BreakParagraphs() const
    {
        if (HypothesisHolds())
            return { { ParagraphStyle::task, Text().breaking.task }, { ParagraphStyle::body, "While the ball reaches the corners, no point of the box is outside the ball." } };

        const Shown shown{ Values() };
        if (!shown.HasCounterexample())
            return { { ParagraphStyle::task, "Put the point outside the ball." },
                { ParagraphStyle::body, "Every point that you see is in the ball. The corners are still outside, so “every point is in the ball” is still false." } };

        const auto random = shown.CountInWords(shown.randomInBall) + " random points are in the ball. The point " + shapes::InWords(shown.point);
        const auto outside = shown.CountInWords(shown.randomPoints.size() - shown.randomInBall);
        return { { ParagraphStyle::verdict, shown.place.inBall ? "Random points outside the ball: " + outside + ". One is enough."
                                                               : random + " is outside: its distance is " + FormatNumber(shown.place.distance) + " and the radius is " + FormatNumber(shown.radius) + "." },
            { ParagraphStyle::body, "The claim no longer promises this. The proposition is still true: this ball does not reach the corners." },
            { ParagraphStyle::body, "One point outside is a counterexample to another claim: “For every radius, every point of the box is in the ball.”" } };
    }
}
