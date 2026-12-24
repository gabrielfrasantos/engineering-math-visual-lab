import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "determinant",
    track: "Matrices",
    place: 3,
    title: "Determinant",
    claim: {
        kind: "Theorem",
        sentence: "If a map is linear, it scales the volume of every solid by the same factor. That factor is the size of the determinant.",
        hypotheses: ["The map is linear: f(u + v) = f(u) + f(v), and f(c · v) = c · f(v)."],
        conclusion: "Every solid gets the same volume factor.",
        symbols: "f(x) = A x   ⇒   vol f(S) = |det A| · vol S",
        legend: [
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
        ]
    },
    breaking: { hypothesis: "linear", task: "Switch “linear” off. Compare the two cubes." },
    proof: [
        { text: "Fill the solid with small equal cubes. Smaller cubes leave smaller gaps.", reason: "The definition of volume." },
        { text: "Every small cube becomes the same slanted box, only in another place.", reason: "The map is linear." },
        { text: "Equal slanted boxes have equal volume. Every small cube gets the same factor k.", reason: "A shift changes no volume." },
        { text: "Add the cubes. The factor k comes out of the sum.", reason: "k · a + k · b = k · (a + b)." },
        {
            text: "The unit cube has volume 1, so its image has volume k. The columns of A are the edges of that image. So k is the size of the determinant.",
            reason: "The definition of the determinant: the volume of the box on the columns, with a sign."
        }
    ],
    proofGap: "This is a sketch. The full proof also bounds the gaps at a slanted or curved surface.",
    keep: {
        sentence: "The size of the determinant is the volume factor. Zero means that the map destroys a dimension. Negative means that it turns space inside out.",
        embeddedUse: "The columns of a mounting matrix are the axes of a sensor. A negative determinant shows that the axes are mirrored, " +
            "for example because one axis is reversed. A positive determinant does not prove that every axis is correct.",
        scope: "The claim also holds in more than three dimensions. A picture cannot show it.",
        page: { title: "LU decomposition", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/LuDecomposition.md" },
        code: `const math::Matrix<float, 3, 3> map{
    { 2.0f, 1.0f, 0.0f },
    { 0.0f, 1.0f, 0.0f },
    { 0.0f, 0.0f, 0.5f }
};

solvers::LuDecomposition<float, 3> lu;

// Flat: the map destroys a dimension.
if (!lu.Decompose(map))
    return 0.0f;

// The signed volume factor: 1.
return lu.Determinant();
`
    }
};
