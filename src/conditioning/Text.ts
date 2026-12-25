import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "conditioning",
    track: "Matrices",
    place: 9,
    title: "Conditioning",
    claim: {
        kind: "Theorem",
        sentence: "If a matrix has an inverse, its condition number limits how much a relative error grows when you solve for p.",
        hypotheses: ["The matrix has an inverse. Its smallest stretch factor is then not 0.", "p is not the zero arrow."],
        conclusion: "The relative error of the solution is at most the condition number times the relative error of b. This holds for every p and for every error.",
        symbols: "A p = b\nA (p + d) = b + e\n⇒ |d| / |p| ≤ κ · |e| / |b|",
        legend: [
            "A is the matrix. Its stretch factors are those of the lesson Turn, stretch, turn, without their signs.",
            "p is the exact solution.",
            "b is the exact image of p. You measure it.",
            "e is the error of the measurement.",
            "d is the error of the solution that the measurement gives.",
            "κ is the condition number: the largest stretch factor of A divided by the smallest.",
            "|d| is the length of d. |d| / |p| is the relative error: the error as a part of the exact arrow.",
            "≤ means: is at most.",
            "⇒ means: if the part above it is true, the part from here on is true."
        ]
    },
    breaking: { hypothesis: "A has an inverse", task: "Switch “A has an inverse” off. Look for the solutions of A q = b." },
    proof: [
        { text: "A d = e.", reason: "A (p + d) is A p + A d, because the map of a matrix is linear. Subtract A p = b from A (p + d) = b + e." },
        { text: "|e| is at least the smallest factor times |d|. |b| is at most the largest factor times |p|.", reason: "A matrix is a turn, a stretch and a turn. A turn changes no length, so the smallest and the largest factor limit what the stretch does." },
        { text: "The smallest factor is not 0, so you can divide by it: |d| is at most |e| divided by the smallest factor.", reason: "The matrix has an inverse." },
        { text: "1 / |p| is at most the largest factor divided by |b|.", reason: "Line 2 for b. p is not the zero arrow, and A has an inverse, so b is not zero either." },
        { text: "|d| / |p| is at most κ · |e| / |b|.", reason: "Multiply line 3 by line 4. The largest factor divided by the smallest is κ." }
    ],
    proofGap: "This is a sketch. It takes the lesson Turn, stretch, turn as given. The limit is exact. An error reaches it when A stretches p by the largest factor, and e lies along the image of the arrow with the smallest one.",
    keep: {
        sentence: "The condition number is the largest stretch factor divided by the smallest. When you solve for p, a relative error grows by this factor at most.",
        embeddedUse: "You find the matrix of a sensor from known poses. For that, you undo the matrix that holds the poses. If two poses are close together, its condition number is large, and noise in the readings grows. Compare the condition numbers of the pose sets, and use the set with the smallest one. " +
            "Rounding is an error too. A float has about 7 digits, and a condition number of 10 000 can cost 4 of them.",
        scope: "This is a limit for the worst case. Most errors grow less. The condition number is never below 1. A matrix that has an inverse on paper can still be useless: a condition number of 1 000 000 leaves a float 1 good digit in the worst case. " +
            "The algorithm page measures lengths in another way, so its numbers differ.",
        page: { title: "Condition number", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/ConditionNumber.md" },
        code: `const math::Matrix<float, 3, 3> poses{
    { 0.0f, 0.75f, 0.0f },
    { 0.625f, 0.0f, 0.875f },
    { 0.875f, 0.0f, 0.625f }
};

solvers::SingularValueDecomposition<float, 3, 3> svd;
if (!svd.Decompose(poses))
    return false;

// 6 for this matrix. Without an inverse, the result is 0, or very large because of rounding.
const auto condition = svd.ConditionNumber();
return condition > 0.0f && condition < 20.0f;
`
    }
};
