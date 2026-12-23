#include "lab/determinant/Text.hpp"
#include "ExampleText.hpp"

namespace lab::determinant
{
    lesson::Lesson MakeText()
    {
        return {
            .id = "determinant",
            .track = "Matrices",
            .title = "Determinant",
            .claim = {
                .kind = "Theorem",
                .sentence = "If a map is linear, it scales the volume of every solid by the same factor. That factor is the size of the determinant.",
                .hypotheses = { "The map is linear: f(u + v) = f(u) + f(v), and f(c · v) = c · f(v)." },
                .conclusion = "Every solid gets the same volume factor.",
                .symbols = "f(x) = A x   ⇒   vol f(S) = |det A| · vol S" },
            .proof = { { "Cut the solid into small equal cubes.", "The definition of volume." }, { "Every small cube becomes the same slanted box, only in another place.", "The map is linear." }, { "Equal slanted boxes have equal volume. Every small cube gets the same factor k.", "A shift changes no volume." }, { "Add the cubes. The factor k comes out of the sum.", "k · a + k · b = k · (a + b)." }, { "The unit cube has volume 1, so its image has volume k. The columns of A are the edges of that image.", "The definition of the determinant: the signed volume of the box on the columns." } },
            .keep = { .sentence = "The size of the determinant is the volume factor. Zero means that the map destroys a dimension. Negative means that it turns space inside out.", .embeddedUse = "The columns of a mounting matrix are the axes of a sensor. A negative determinant shows that one axis is reversed or that two axes are swapped. Check the sign before you use the calibration.", .page = "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/LuDecomposition.md", .code = exampleText }
        };
    }
}
