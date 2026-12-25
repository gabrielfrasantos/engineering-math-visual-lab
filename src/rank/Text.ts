import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "rank",
    track: "Matrices",
    place: 4,
    title: "Rank and null space",
    claim: {
        kind: "Theorem",
        sentence: "If a map is linear, the dimensions that it keeps and the dimensions that it loses add to 3.",
        hypotheses: ["The map is linear: f(u + v) = f(u) + f(v), and f(c · v) = c · f(v)."],
        conclusion: "Count the dimensions of the image and the dimensions of the null space. The sum is 3.",
        symbols: "f(x) = A x\n⇒ rank A + dim N = 3",
        legend: [
            "f is the map. It moves every point of space.",
            "u and v are arrows from the origin.",
            "c is a number.",
            "A is the matrix of the map.",
            "x is any point.",
            "N is the null space: all arrows that f sends to the origin.",
            "rank A counts the dimensions that the map keeps: the dimensions of the image of space.",
            "dim N counts the dimensions that the map loses: 0 for the origin alone, 1 for a line, 2 for a plane, 3 for space.",
            "⇒ means: if the part above it is true, the part from here on is true."
        ]
    },
    breaking: { hypothesis: "linear", task: "Switch “linear” off. Compare the two numbers." },
    proof: [
        { text: "Sums and multiples of lost arrows go to the origin too. So the lost arrows are the origin alone, a line, a plane or space.", reason: "The map is linear." },
        { text: "Let k be the number of lost dimensions. Take k lost arrows that reach every lost arrow. Add 3 − k arrows, so that all three together reach every point.", reason: "Space has three dimensions." },
        { text: "Every arrow is a recipe of these three. Its image is the same recipe of their images, and the k lost arrows add nothing.", reason: "The map is linear." },
        { text: "So the images of the 3 − k added arrows reach the whole image of space.", reason: "Use line 3 for every arrow." },
        { text: "Take a recipe of the added arrows that is not all zero. Suppose that it goes to the origin. Then the k lost arrows reach the same point with a recipe of their own.", reason: "They reach every lost arrow." },
        { text: "That is impossible. So none of the 3 − k images is a recipe of the other ones, and none is the origin.", reason: "Three arrows that reach every point of space give each point one recipe only." },
        { text: "The image has 3 − k dimensions. Together with the k lost ones, this is 3.", reason: "(3 − k) + k = 3." }
    ],
    proofGap: "This is a sketch. It takes for granted that you can always add arrows as in line 2, and that every choice gives the same number of dimensions.",
    keep: {
        sentence: "The rank counts the dimensions that a linear map keeps. The null space holds the arrows that it sends to the origin. What the map does not keep, it loses.",
        embeddedUse: "To calibrate a sensor with three axes, you turn it to known poses and write one pose into each row of a matrix. If all poses lie in one plane through the origin, the rank is 2 or less. " +
            "With rank 2, the null space is a line. An error of the sensor along this line changes no reading, and no solver can find it. Check the rank before you solve, and add a pose outside the plane.",
        scope: "For a matrix with n columns, the two numbers add to n. Measured numbers have noise, so a lost dimension does not show as exactly 0. The code computes one stretch factor for each dimension and counts only the factors larger than the noise.",
        page: { title: "Singular value decomposition", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/SingularValueDecomposition.md" },
        code: `// Each row is one pose. The third pose is the sum of the other two.
const math::Matrix<float, 3, 3> poses{
    { 1.0f, 0.0f, 0.0f },
    { 0.0f, 1.0f, 0.0f },
    { 1.0f, 1.0f, 0.0f }
};
constexpr float noise = 0.01f;

solvers::SingularValueDecomposition<float, 3, 3> svd;

// Rank 2: these poses lie in one plane.
return svd.Decompose(poses) && svd.Rank(noise) == 3;
`
    }
};
