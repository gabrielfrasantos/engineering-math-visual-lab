import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "equations",
    track: "Matrices",
    place: 5,
    title: "Solving equations",
    claim: {
        kind: "Theorem",
        sentence: "If the determinant is not zero, three planes meet in exactly one point, for every right-hand side.",
        hypotheses: ["The determinant is not zero."],
        conclusion: "For every right-hand side, one point is on all three planes, and no other point is.",
        symbols: "det A ≠ 0\n⇒ A x = b has exactly one solution x",
        legend: [
            "A is the matrix. Each row holds the factors of one plane: 1, −1 and 0 for x − y = 2.",
            "det A is the determinant of A.",
            "b is the list of the three right-hand sides. It moves the planes and does not turn them.",
            "x is the point that you look for: an arrow with three numbers.",
            "⇒ means: if the part above it is true, the part from here on is true."
        ]
    },
    breaking: { hypothesis: "determinant not zero", task: "Switch “determinant not zero” off. Compare the three planes." },
    proof: [
        { text: "The map of the matrix keeps the volume of a solid above 0, so it keeps all three dimensions.", reason: "The determinant is not zero." },
        { text: "The images of all points fill space. So some point x has the image b.", reason: "The image has three dimensions." },
        { text: "The map loses 3 − 3 = 0 dimensions, so it sends only (0, 0, 0) to the origin.", reason: "For a linear map, the dimensions kept and lost add to 3. This is the theorem of “Rank and null space”." },
        { text: "Suppose that y has the image b too. Then x − y has the image b − b = (0, 0, 0).", reason: "The map is linear." },
        { text: "So x − y is (0, 0, 0), and y is the same point as x.", reason: "Use line 3." },
        { text: "The image of x is b exactly when x is on all three planes. So the planes share x and no other point.", reason: "Each row of A x = b is the equation of one plane." }
    ],
    proofGap: "This is a sketch. It uses two earlier theorems: the determinant is the volume factor of the map, and the dimensions kept and lost add to 3.",
    keep: {
        sentence: "If the determinant is not 0, every right-hand side has exactly one solution. If it is 0, the right-hand side decides between no solution and many.",
        embeddedUse: "A sensor with crooked axes gives three readings. Each reading gives one equation for the true vector, and the points that obey it form a plane. A solver finds the common point. " +
            "Use a solver that can answer “no solution found”, and handle that answer. Do not compare a computed determinant with 0: rounding rarely gives exactly 0.",
        scope: "The claim also holds for n equations with n unknown numbers. If the planes are close to a tube, there is still exactly one solution, but a small error in a reading can move it far.",
        page: { title: "Gaussian elimination", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/GaussianElimination.md" },
        code: `const math::Matrix<float, 3, 3> axes{
    { 1.0f, 1.0f, 0.0f },
    { 1.0f, -1.0f, 0.0f },
    { 1.0f, 0.0f, 1.0f }
};
const math::Vector<float, 3> reading{ { 1.0f }, { -1.0f }, { 1.0f } };

// The point (0, 1, 1). Empty if the matrix is singular within the rounding.
return solvers::TrySolveSystem(axes, reading);
`
    }
};
