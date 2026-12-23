#include "lab/determinant/Text.hpp"
#include "ExampleText.hpp"

namespace lab::determinant
{
    namespace
    {
        lesson::Claim MakeClaim()
        {
            lesson::Claim claim;
            claim.kind = "Theorem";
            claim.sentence = "If a map is linear, it scales the volume of every solid by the same factor. That factor is the size of the determinant.";
            claim.hypotheses = { "The map is linear: f(u + v) = f(u) + f(v), and f(c · v) = c · f(v)." };
            claim.conclusion = "Every solid gets the same volume factor.";
            claim.symbols = "f(x) = A x   ⇒   vol f(S) = |det A| · vol S";
            claim.legend = {
                "f is the map. It moves every point of space.",
                "u and v are arrows from the origin.",
                "c is a number.",
                "A is the matrix of the map.",
                "x is any point.",
                "S is any solid. f(S) is its image.",
                "vol S is the volume of S.",
                "det A is the determinant: one number that belongs to A.",
                "|k| is the size of k, without its sign.",
                "⇒ means: if the left side is true, the right side is true."
            };
            return claim;
        }

        std::vector<lesson::ProofLine> MakeProof()
        {
            return {
                { "Fill the solid with small equal cubes. Smaller cubes leave smaller gaps.", "The definition of volume." },
                { "Every small cube becomes the same slanted box, only in another place.", "The map is linear." },
                { "Equal slanted boxes have equal volume. Every small cube gets the same factor k.", "A shift changes no volume." },
                { "Add the cubes. The factor k comes out of the sum.", "k · a + k · b = k · (a + b)." },
                { "The unit cube has volume 1, so its image has volume k. The columns of A are the edges of that image. So k is the size of the determinant.",
                    "The definition of the determinant: the volume of the box on the columns, with a sign." }
            };
        }

        lesson::Takeaway MakeTakeaway()
        {
            lesson::Takeaway keep;
            keep.sentence = "The size of the determinant is the volume factor. Zero means that the map destroys a dimension. "
                            "Negative means that it turns space inside out.";
            keep.embeddedUse = "The columns of a mounting matrix are the axes of a sensor. A negative determinant shows that the axes are mirrored, "
                               "for example because one axis is reversed. A positive determinant does not prove that every axis is correct.";
            keep.scope = "The claim also holds in more than three dimensions. A picture cannot show it.";
            keep.page = "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/LuDecomposition.md";
            keep.pageTitle = "LU decomposition";
            keep.code = exampleText;
            return keep;
        }
    }

    lesson::LessonText MakeText()
    {
        lesson::LessonText text;
        text.id = "determinant";
        text.track = "Matrices";
        text.place = 3;
        text.title = "Determinant";
        text.claim = MakeClaim();
        text.breaking = { "linear", "Switch “linear” off. Compare the two cubes." };
        text.proof = MakeProof();
        text.proofGap = "This is a sketch. The full proof also bounds the gaps at a slanted or curved surface.";
        text.keep = MakeTakeaway();
        return text;
    }
}
