#include "lab/determinant/Questions.hpp"
#include "lab/lesson/Draw.hpp"
#include "lab/lesson/Format.hpp"
#include <algorithm>
#include <array>
#include <cmath>
#include <string>
#include <tuple>
#include <utility>

namespace lab::determinant
{
    namespace
    {
        using lesson::FormatNumber;

        constexpr float exact{ 0.001f };
        constexpr float predictionMargin{ 0.15f };
        constexpr float checkMargin{ 0.25f };

        struct SlantedBox
        {
            float stretch{ 2.0f };
            float slant{ 1.0f };
            float squeeze{ 0.5f };
        };

        struct Triangular
        {
            std::array<float, 3> diagonal{ 3.0f, -1.0f, 0.5f };
            float upper{ 1.0f };
            float lower{ 1.0f };
        };

        Matrix ToMatrix(const SlantedBox& box)
        {
            return Matrix{ { box.stretch, box.slant, 0.0f }, { 0.0f, 1.0f, 0.0f }, { 0.0f, 0.0f, box.squeeze } };
        }

        Matrix ToMatrix(const Triangular& numbers)
        {
            return Matrix{ { numbers.diagonal[0], numbers.upper, 0.0f }, { 0.0f, numbers.diagonal[1], numbers.lower }, { 0.0f, 0.0f, numbers.diagonal[2] } };
        }

        float Trace(const Triangular& numbers)
        {
            return numbers.diagonal[0] + numbers.diagonal[1] + numbers.diagonal[2];
        }

        // Exact products of 1 are rare in the grid, so one draw in three takes a cancelling pair.
        SlantedBox DrawSlantedBox(std::mt19937& random)
        {
            constexpr std::array<std::pair<float, float>, 2> cancelling{ { { 2.0f, 0.5f }, { 2.5f, 0.4f } } };

            SlantedBox box;
            box.slant = lesson::Pick(random, std::array<float, 6>{ -1.5f, -1.0f, -0.5f, 0.5f, 1.0f, 1.5f });
            if (random() % 3 == 0)
            {
                std::tie(box.stretch, box.squeeze) = lesson::Pick(random, cancelling);
                return box;
            }
            box.stretch = lesson::Pick(random, std::array<float, 7>{ 1.5f, 1.6f, 1.8f, 2.2f, 2.4f, 2.5f, 3.0f });
            box.squeeze = lesson::Pick(random, std::array<float, 7>{ 0.2f, 0.3f, 0.4f, 0.5f, 0.6f, 0.7f, 0.8f });
            return box;
        }

        bool IsClear(const SlantedBox& box)
        {
            const auto distance = std::abs(Determinant(ToMatrix(box)) - 1.0f);
            return distance < exact || distance >= predictionMargin;
        }

        Triangular DrawTriangular(std::mt19937& random)
        {
            constexpr std::array<float, 5> sizes{ 0.5f, 1.0f, 1.5f, 2.0f, 3.0f };
            constexpr std::array<float, 4> slants{ -2.0f, -1.0f, 1.0f, 2.0f };

            Triangular numbers;
            for (auto& entry : numbers.diagonal)
                entry = lesson::Pick(random, sizes);
            numbers.diagonal[random() % 3] *= -1.0f;
            numbers.upper = lesson::Pick(random, slants);
            numbers.lower = lesson::Pick(random, slants);
            return numbers;
        }

        bool IsClear(const Triangular& numbers)
        {
            const auto factor = std::abs(Determinant(ToMatrix(numbers)));
            const auto sum = std::abs(Trace(numbers));
            return factor >= checkMargin && sum >= checkMargin && std::abs(factor - sum) >= checkMargin;
        }

        std::string SlantInWords(float slant)
        {
            const auto size = std::abs(slant);
            const auto amount = size == 1.0f ? std::string{ "y" } : FormatNumber(size) + " × y";
            return slant > 0.0f ? "adds " + amount + " to it" : "subtracts " + amount + " from it";
        }

        std::string InProduct(float value)
        {
            return value < 0.0f ? "(" + FormatNumber(value) + ")" : FormatNumber(value);
        }

        void Shuffle(lesson::Question& question)
        {
            std::mt19937 random{ ~question.seed };
            for (auto i = question.answers.size() - 1; i > 0; --i)
                std::swap(question.answers[i], question.answers[random() % (i + 1)]);

            const auto right = std::find_if(question.answers.begin(), question.answers.end(), [](const lesson::Answer& answer)
                {
                    return answer.misconception.empty();
                });
            question.right = static_cast<std::size_t>(right - question.answers.begin());
        }
    }

    PosedQuestion PosePrediction(std::uint32_t seed)
    {
        const auto box = lesson::DrawNumbers(
            seed, DrawSlantedBox, [](const SlantedBox& drawn)
            {
                return IsClear(drawn);
            },
            SlantedBox{});
        const auto map = ToMatrix(box);
        const auto factor = Determinant(map);

        lesson::Question question;
        question.seed = seed;
        question.prompt = "This matrix multiplies x by " + FormatNumber(box.stretch) + ", then " + SlantInWords(box.slant) +
                          ". It keeps y and multiplies z by " + FormatNumber(box.squeeze) + ". What happens to the volume of the box?";
        question.answers = {
            { "It grows.", "You judged by the longest edge." },
            { "It stays the same.", "You assumed that the stretch and the squeeze cancel." },
            { "It shrinks.", "You judged by the thinnest edge." }
        };
        question.right = std::abs(factor - 1.0f) < exact ? 1 : factor > 1.0f ? 0
                                                                             : 2;
        question.answers[question.right].misconception.clear();
        question.fact = "Everything below the diagonal is zero, so the volume factor is the product of the diagonal: " + FormatNumber(box.stretch) + " × 1 × " + FormatNumber(box.squeeze) + " = " + FormatNumber(factor) +
                        ". The slant changes no volume.";
        return { map, question };
    }

    PosedQuestion PoseCheck(std::uint32_t seed)
    {
        const auto numbers = lesson::DrawNumbers(
            seed, DrawTriangular, [](const Triangular& drawn)
            {
                return IsClear(drawn);
            },
            Triangular{});
        const auto map = ToMatrix(numbers);
        const auto determinant = Determinant(map);
        const auto size = FormatNumber(std::abs(determinant));
        const auto& d = numbers.diagonal;

        lesson::Question question;
        question.seed = seed;
        question.prompt = "Read the matrix in the controls. What is the volume factor? "
                          "Does the map turn space inside out?";
        question.answers = {
            { "Factor " + size + ". Inside out.", "" },
            { "Factor " + FormatNumber(determinant) + ". Inside out.", "You kept the minus sign. A volume is never negative." },
            { "Factor " + size + ". Not inside out.", "You ignored the minus sign." },
            { "Factor " + FormatNumber(std::abs(Trace(numbers))) + (Trace(numbers) < 0.0f ? ". Inside out." : ". Not inside out."),
                "You added the diagonal. The factors multiply." }
        };
        question.fact = "Everything below the diagonal is zero, so the determinant is the product of the diagonal: " + InProduct(d[0]) + " × " + InProduct(d[1]) + " × " + InProduct(d[2]) + " = " + FormatNumber(determinant) +
                        ". Its size is the volume factor. Its minus sign turns space inside out.";
        Shuffle(question);
        return { map, question };
    }
}
