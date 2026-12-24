#include "lab/quantifier/Text.hpp"
#include "ExampleText.hpp"
#include "lab/lesson/Format.hpp"
#include "lab/shapes/Place.hpp"

namespace lab::quantifier
{
    namespace
    {
        lesson::Claim MakeClaim()
        {
            lesson::Claim claim;
            claim.kind = "Proposition";
            claim.sentence = "If the ball reaches the corners of the box, every point of the box is in the ball.";
            claim.hypotheses = { "The ball reaches the corners: its radius r is at least the distance from the centre to a corner. The ball and the box have the same centre." };
            claim.conclusion = "Every point of the box is in the ball.";
            claim.symbols = "∀ p ∈ Box :   p ∈ Ball";
            claim.legend = {
                "∀ means: for every.",
                "p is a point.",
                "∈ means: is in.",
                "Box holds every point whose x, y and z lie from −1 to 1.",
                "Ball holds every point at distance r or less from the centre.",
                "r is the radius of the ball.",
                "“Some” means: at least one."
            };
            return claim;
        }

        std::vector<lesson::ProofLine> MakeProof()
        {
            return {
                { "Take any point of the box. Its x, y and z lie from −1 to 1.", "The definition of the box. “Any” means that the proof uses nothing special about the point." },
                { "So x², y² and z² are at most 1.", "A number from −1 to 1 has a square from 0 to 1." },
                { "Its distance d from the centre obeys d² ≤ 3.", "Pythagoras: d² = x² + y² + z². Line 2 limits each part." },
                { "A corner has d² = 3. So no point of the box is farther than a corner.", "At a corner, x², y² and z² are all 1." },
                { "The radius r is at least the distance of a corner. So d is at most r.", "The ball reaches the corners." },
                { "The point is in the ball. It was any point of the box, so this holds for every point.", "The definition of the ball." }
            };
        }

        std::string MakeEmbeddedUse()
        {
            constexpr float axisLimit{ 2.0f };
            const auto axis = lesson::FormatNumber(axisLimit);
            const auto corner = shapes::InWords(shapes::MakePoint(axisLimit, axisLimit, axisLimit));
            const auto total = lesson::FormatNumber(axisLimit * shapes::CornerDistance());
            return "Each axis of an accelerometer reads up to " + axis + " g. Software computes the total acceleration √(x² + y² + z²). Its variable holds up to 3.4 g. 100 random readings can all fit. "
                                                                         "The corner " +
                   corner + " gives " + total + " g and does not fit. Engineers call such an input a corner case. Find the worst case first, then test it.";
        }

        lesson::Takeaway MakeTakeaway()
        {
            lesson::Takeaway keep;
            keep.sentence = "Examples prove an “every” claim only if they leave nothing out. One counterexample ends it. "
                            "A “some” claim is the reverse: one example proves it, and only an argument that covers every case ends it.";
            keep.embeddedUse = MakeEmbeddedUse();
            keep.scope = "One corner decides here because no point of the box is farther. Many problems have no such worst case. They need another argument that covers every input.";
            keep.code = exampleText;
            return keep;
        }
    }

    lesson::LessonText MakeText()
    {
        lesson::LessonText text;
        text.id = "quantifier";
        text.track = "Foundations";
        text.place = 2;
        text.title = "Every and some";
        text.claim = MakeClaim();
        text.breaking = { "the ball reaches the corners", "Switch “the ball reaches the corners” off. Compare the random points with the corner." };
        text.proof = MakeProof();
        text.proofGap = "This is a sketch. The full proof also shows that the larger of two distances has the larger square.";
        text.keep = MakeTakeaway();
        return text;
    }
}
