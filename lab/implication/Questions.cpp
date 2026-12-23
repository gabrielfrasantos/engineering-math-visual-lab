#include "lab/implication/Questions.hpp"
#include "lab/lesson/Draw.hpp"
#include "lab/lesson/Format.hpp"
#include "numerical/math/Math.hpp"
#include <array>
#include <string>

namespace lab::implication
{
    namespace
    {
        using lesson::FormatNumber;

        constexpr float margin{ 0.1f };
        constexpr std::array<const char*, 3> answerTexts{ "Always.", "For some points, but not for all.", "Never." };

        enum class Given : std::uint8_t
        {
            inBox,
            outsideBox,
            inBall,
            outsideBall
        };

        struct Numbers
        {
            float radius{ 1.0f };
            Point corner{ MakePoint(0.9f, 0.9f, 0.3f) };
            Point outside{ MakePoint(1.3f, 0.2f, 0.4f) };
            Point inside{ MakePoint(0.2f, -0.1f, 0.3f) };
        };

        template<std::size_t N>
        float PickSigned(std::mt19937& random, const std::array<float, N>& sizes)
        {
            const auto size = lesson::Pick(random, sizes);
            return random() % 2 == 0 ? size : -size;
        }

        Numbers Draw(std::mt19937& random)
        {
            constexpr std::array<float, 3> nearWall{ 0.7f, 0.8f, 0.9f };
            constexpr std::array<float, 3> nearCentre{ 0.1f, 0.2f, 0.3f };
            constexpr std::array<float, 3> behindWall{ 1.2f, 1.3f, 1.4f };

            Numbers numbers;
            numbers.radius = lesson::Pick(random, std::array<float, 6>{ 0.5f, 0.6f, 0.7f, 0.8f, 0.9f, 1.0f });
            for (std::size_t axis = 0; axis < 3; ++axis)
            {
                numbers.corner.at(axis, 0) = PickSigned(random, nearWall);
                numbers.outside.at(axis, 0) = PickSigned(random, nearCentre);
                numbers.inside.at(axis, 0) = PickSigned(random, nearCentre);
            }
            numbers.outside.at(random() % 3, 0) = PickSigned(random, behindWall);
            return numbers;
        }

        bool IsClear(const Point& point, float radius, bool inBall, bool inBox)
        {
            const auto place = Locate(point, radius);
            return place.inBall == inBall && place.inBox == inBox && math::Abs(place.distance - radius) >= margin && math::Abs(place.reach - wall) >= margin / 2.0f;
        }

        bool IsClear(const Numbers& numbers)
        {
            return IsClear(numbers.corner, numbers.radius, false, true) && IsClear(numbers.outside, numbers.radius, false, false) && IsClear(numbers.inside, numbers.radius, true, true);
        }

        std::string InWords(const Point& point)
        {
            return "(" + FormatNumber(point.at(0, 0)) + ", " + FormatNumber(point.at(1, 0)) + ", " + FormatNumber(point.at(2, 0)) + ")";
        }

        std::string CornerInWords(const Numbers& numbers)
        {
            return "its distance from the centre is " + FormatNumber(Locate(numbers.corner, numbers.radius).distance) + " and the radius is " + FormatNumber(numbers.radius) + ".";
        }

        std::string Prompt(Given given, float radius)
        {
            const auto start = "The ball has radius " + FormatNumber(radius) + " and fits in the box. ";
            switch (given)
            {
                case Given::inBox:
                    return start + "A point is in the box. You do not see where. Is it in the ball?";
                case Given::outsideBox:
                    return start + "A point is outside the box. You do not see where. Is it in the ball?";
                case Given::inBall:
                    return start + "A point is in the ball. You do not see where. Is it in the box?";
                case Given::outsideBall:
                    break;
            }
            return start + "A point is outside the ball. You do not see where. Is it in the box?";
        }

        std::string Fact(Given given, const Numbers& numbers)
        {
            switch (given)
            {
                case Given::inBox:
                    return "The point " + InWords(numbers.corner) + " is in the box, but " + CornerInWords(numbers) + " The centre is in both.";
                case Given::outsideBox:
                    return "A point outside the box is more than 1 from the centre. The ball ends at " + FormatNumber(numbers.radius) + ".";
                case Given::inBall:
                    return "No point of the ball is more than " + FormatNumber(numbers.radius) + " from the centre. The walls are at 1.";
                case Given::outsideBall:
                    break;
            }
            return "The point " + InWords(numbers.corner) + " is outside the ball and in the box. The point " + InWords(numbers.outside) + " is outside both.";
        }

        // In the order of the answer texts. The empty one belongs to the right answer.
        std::array<const char*, 3> Misconceptions(Given given)
        {
            switch (given)
            {
                case Given::inBox:
                    return { "You read the claim backwards.", "", "You treated the ball and the box as two separate places." };
                case Given::outsideBox:
                    return { "You treated the outside of the box as a part of the ball.", "You missed the contrapositive.", "" };
                case Given::inBall:
                    return { "", "You treated a promise for every point as a promise for some points.", "You treated the ball and the box as two separate places." };
                case Given::outsideBall:
                    break;
            }
            return { "You treated the box as all of space.", "", "You used the inverse. The claim says nothing about a point outside the ball." };
        }

        const Point& ShownPoint(Given given, const Numbers& numbers)
        {
            if (given == Given::outsideBox)
                return numbers.outside;
            return given == Given::inBall ? numbers.inside : numbers.corner;
        }

        PosedQuestion Pose(Given given, std::uint32_t seed)
        {
            const auto numbers = lesson::DrawNumbers(
                seed, Draw, [](const Numbers& drawn)
                {
                    return IsClear(drawn);
                },
                Numbers{});

            lesson::Question question;
            question.seed = seed;
            question.prompt = Prompt(given, numbers.radius);
            question.fact = Fact(given, numbers);
            const auto misconceptions = Misconceptions(given);
            for (std::size_t i = 0; i < answerTexts.size(); ++i)
            {
                question.answers.push_back({ answerTexts[i], misconceptions[i] });
                if (question.answers.back().misconception.empty())
                    question.right = i;
            }
            return { ShownPoint(given, numbers), numbers.radius, question };
        }
    }

    PosedQuestion PosePrediction(std::uint32_t seed)
    {
        return Pose(Given::inBox, seed);
    }

    PosedQuestion PoseCheck(std::uint32_t seed)
    {
        std::mt19937 random{ ~seed };
        return Pose(lesson::Pick(random, std::array<Given, 3>{ Given::outsideBox, Given::inBall, Given::outsideBall }), seed);
    }
}
