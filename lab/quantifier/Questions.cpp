#include "lab/quantifier/Questions.hpp"
#include "lab/lesson/Draw.hpp"
#include "lab/lesson/Format.hpp"
#include <array>
#include <string>
#include <utility>

namespace lab::quantifier
{
    namespace
    {
        using lesson::FormatNumber;

        struct Numbers
        {
            Point corner{ shapes::MakePoint(shapes::wall, shapes::wall, shapes::wall) };
            float radius{ reachingRadius };
            std::uint32_t count{ 100 };
            std::uint32_t drawing{ 1 };
            float limit{ 1.4f };
        };

        enum class Kind : std::uint8_t
        {
            endEvery,
            proveSome,
            endSome
        };

        Numbers Draw(std::mt19937& random)
        {
            Numbers numbers;
            for (std::size_t axis = 0; axis < 3; ++axis)
                numbers.corner.at(axis, 0) = random() % 2 == 0 ? shapes::wall : -shapes::wall;
            numbers.radius = lesson::Pick(random, std::array<float, 3>{ 1.8f, 1.9f, 2.0f });
            numbers.count = lesson::Pick(random, std::array<std::uint32_t, 4>{ 50, 100, 150, 200 });
            numbers.drawing = 1 + static_cast<std::uint32_t>(random() % 99);
            numbers.limit = lesson::Pick(random, std::array<float, 8>{ 1.0f, 1.1f, 1.2f, 1.3f, 1.4f, 1.5f, 1.6f, 1.7f });
            return numbers;
        }

        Numbers NumbersOf(std::uint32_t seed)
        {
            // The fact says that the shorter ball also holds every random point.
            return lesson::DrawNumbers(
                seed, Draw, [](const Numbers& drawn)
                {
                    return CountInBall(DrawPoints(drawn.drawing, drawn.count), shortRadius) == drawn.count;
                },
                Numbers{});
        }

        PosedQuestion Pose(const Numbers& numbers, std::uint32_t seed, std::string prompt, std::vector<lesson::Answer> answers, std::string fact)
        {
            PosedQuestion posed{ numbers.corner, numbers.radius, numbers.count, numbers.drawing, 0.0f, {} };
            posed.question = { seed, std::move(prompt), std::move(answers), 0, std::move(fact) };
            while (!posed.question.answers[posed.question.right].misconception.empty())
                ++posed.question.right;
            return posed;
        }

        std::string CornerFact(const Numbers& numbers)
        {
            return "The corner " + shapes::InWords(numbers.corner) + " is " + FormatNumber(shapes::CornerDistance()) + " from the centre. ";
        }

        PosedQuestion PoseEndEvery(const Numbers& numbers, std::uint32_t seed)
        {
            const auto limit = FormatNumber(numbers.limit);
            const auto farther = " farther than " + limit + ".";
            auto posed = Pose(numbers, seed, "Claim: “Every point of the box is at most " + limit + " from the centre.” What is the least that you must show to prove it false?",
                { { "Most points of the box are" + farther, "You read “not every” as “most are not”." },
                    { "One point of the box is" + farther, "" },
                    { "Every point of the box is" + farther, "You read “not every” as “none”." } },
                CornerFact(numbers) + "This one point ends the claim.");
            posed.limit = numbers.limit;
            return posed;
        }

        PosedQuestion PoseProveSome(const Numbers& numbers, std::uint32_t seed)
        {
            const auto limit = FormatNumber(numbers.limit);
            const auto farther = " farther than " + limit + ".";
            auto posed = Pose(numbers, seed, "Claim: “Some point of the box is farther than " + limit + " from the centre.” What is the least that you must show to prove it true?",
                { { "One point of the box is" + farther, "" },
                    { "Most points of the box are" + farther, "You read “some” as “most”." },
                    { "Every point of the box is" + farther, "You read “some” as “every”." } },
                CornerFact(numbers) + "This one point proves the claim.");
            posed.limit = numbers.limit;
            return posed;
        }

        PosedQuestion PoseEndSome(const Numbers& numbers, std::uint32_t seed)
        {
            const auto count = std::to_string(numbers.count);
            const auto radius = FormatNumber(numbers.radius);
            return Pose(numbers, seed, "The ball has radius " + radius + ". Claim: “Some point of the box is outside the ball.” " + count + " random points of the box are all in the ball. What proves the claim false?",
                { { "One point of the box in the ball.", "You used one example against a “some” claim." },
                    { "The " + count + " random points in the ball.", "You treated examples as a proof." },
                    { "An argument that holds for every point of the box.", "" } },
                "No point of the box is farther from the centre than a corner: " + FormatNumber(shapes::CornerDistance()) + ". The ball reaches " + radius + ". This argument covers every point.");
        }
    }

    PosedQuestion PosePrediction(std::uint32_t seed)
    {
        const auto numbers = NumbersOf(seed);
        const auto count = std::to_string(numbers.count);
        return Pose(numbers, seed, "The ball has radius " + FormatNumber(numbers.radius) + ". A computer drew " + count + " random points of the box. All " + count + " are in the ball. What do these " + count + " points alone prove?",
            { { "Every point of the box is in the ball.", "You treated examples as a proof." },
                { "Most points of the box are in the ball.", "You treated a sample as a count of all points." },
                { "At least one point of the box is in the ball.", "" },
                { "Nothing.", "You missed what one example proves." } },
            "One point in the ball proves “at least one”. The same " + count + " points are also in a ball of radius " + FormatNumber(shortRadius) + ", but the corner " + shapes::InWords(numbers.corner) +
                " is not: its distance is " + FormatNumber(shapes::CornerDistance()) + ".");
    }

    PosedQuestion PoseCheck(std::uint32_t seed)
    {
        const auto numbers = NumbersOf(seed);
        std::mt19937 random{ ~seed };
        switch (lesson::Pick(random, std::array<Kind, 3>{ Kind::endEvery, Kind::proveSome, Kind::endSome }))
        {
            case Kind::endEvery:
                return PoseEndEvery(numbers, seed);
            case Kind::proveSome:
                return PoseProveSome(numbers, seed);
            case Kind::endSome:
                break;
        }
        return PoseEndSome(numbers, seed);
    }
}
