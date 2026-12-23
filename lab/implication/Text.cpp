#include "lab/implication/Text.hpp"
#include "ExampleText.hpp"

namespace lab::implication
{
    namespace
    {
        lesson::Claim MakeClaim()
        {
            lesson::Claim claim;
            claim.kind = "Proposition";
            claim.sentence = "If a point is in the ball, it is in the box.";
            claim.hypotheses = { "The ball fits in the box: its radius r is at most 1. The ball and the box have the same centre.", "The point is in the ball." };
            claim.conclusion = "The point is in the box.";
            claim.symbols = "p ∈ Ball   ⇒   p ∈ Box";
            claim.legend = {
                "Here, a proposition is a statement with a proof.",
                "p is any point.",
                "∈ means: is in.",
                "Ball holds every point at distance r or less from the centre.",
                "Box holds every point whose x, y and z lie from −1 to 1.",
                "r is the radius of the ball.",
                "The size of a number is the number without its sign.",
                "⇒ means: if the left side is true, the right side is true."
            };
            return claim;
        }

        std::vector<lesson::ProofLine> MakeProof()
        {
            return {
                { "Take any point of the ball. Its distance d from the centre is at most r.", "The point is in the ball." },
                { "The size of x is at most d. The same holds for y and for z.", "Pythagoras: d² = x² + y² + z². A square is never negative." },
                { "r is at most 1.", "The ball fits in the box." },
                { "So x, y and z lie from −1 to 1.", "Lines 1 to 3: the size of x ≤ d ≤ r ≤ 1." },
                { "The point is in the box. It was any point of the ball, so this holds for all of them.", "The definition of the box." }
            };
        }

        lesson::Takeaway MakeTakeaway()
        {
            lesson::Takeaway keep;
            keep.sentence = "An “if … then” claim promises its “then” part only when its “if” part is true. The contrapositive is the same claim in other words. "
                            "The converse is another claim and needs its own proof.";
            keep.embeddedUse = "If a sensor is healthy, its reading is in range. So a reading out of range proves a fault. "
                               "A reading in range does not prove that the sensor is healthy: a sensor that is stuck inside the range also gives one.";
            keep.scope = "This holds for every “if … then” claim, not only for a ball and a box.";
            keep.code = exampleText;
            return keep;
        }
    }

    lesson::LessonText MakeText()
    {
        lesson::LessonText text;
        text.id = "implication";
        text.track = "Foundations";
        text.place = 1;
        text.title = "If … then";
        text.claim = MakeClaim();
        text.breaking = { "the ball fits", "Switch “the ball fits” off. Look at the point." };
        text.proof = MakeProof();
        text.proofGap = "This is a sketch. The full proof also shows that the larger of two sizes has the larger square.";
        text.keep = MakeTakeaway();
        return text;
    }
}
