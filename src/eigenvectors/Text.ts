import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "eigenvectors",
    track: "Matrices",
    place: 7,
    title: "Eigenvectors",
    claim: {
        kind: "Theorem",
        sentence: "If a matrix is symmetric, it has three perpendicular directions that it only stretches.",
        hypotheses: ["The matrix is symmetric: each entry equals its mirror entry across the diagonal."],
        conclusion: "There are three perpendicular arrows, and none of them is zero. The image of each one stays on its line. These arrows are eigenvectors of the matrix. Their factors are the eigenvalues.",
        symbols: "A = Aᵀ\n⇒ A u = λ₁ u\n   A v = λ₂ v\n   A w = λ₃ w\n   and u, v, w are perpendicular",
        legend: [
            "A is the matrix.",
            "Aᵀ is A with rows and columns exchanged. A = Aᵀ says that row 1, column 2 equals row 2, column 1, and so on.",
            "u is an arrow that A only stretches. It is not the zero arrow.",
            "v is another such arrow, perpendicular to u.",
            "w is the third one, perpendicular to u and to v.",
            "λ₁, λ₂ and λ₃ are numbers, the factors of u, v and w. A factor between 0 and 1 makes the arrow shorter. A factor below 0 turns the arrow round. The line stays.",
            "⇒ means: if the part above it is true, the part from here on is true."
        ]
    },
    breaking: { hypothesis: "symmetric", task: "Switch “symmetric” off. Look at the lines that the matrix keeps." },
    proof: [
        { text: "(A a) · b = a · (A b) for all arrows a and b.", reason: "The matrix is symmetric." },
        { text: "Of all arrows of length 1, some arrow u gives the largest value of u · (A u).", reason: "The tips of these arrows are the surface of a ball. The value changes without jumps, so it has a largest one there." },
        { text: "A u is a multiple of u.", reason: "Move u a little towards a perpendicular arrow b. With line 1, the value changes in proportion to 2 · b · (A u). At the largest value no move gains, so b · (A u) is 0 for each such b." },
        { text: "If b is perpendicular to u, A b is perpendicular to u too.", reason: "By line 1, (A b) · u = b · (A u). By line 3, A u is a multiple of u, so this is 0." },
        { text: "The plane perpendicular to u holds the second arrow, v.", reason: "By line 4, A keeps this plane. Lines 2 and 3 work inside it too." },
        { text: "The arrow w perpendicular to u and v is the third one.", reason: "By line 4, for u and for v, A w is perpendicular to both. Only the multiples of w are." }
    ],
    proofGap: "This is a sketch. Line 2 takes a fact of calculus as given. Line 3 leaves out the square of the small step, which is far smaller than the step.",
    keep: {
        sentence: "A symmetric matrix has three perpendicular directions that it only stretches. Arrows along them are eigenvectors, and the factors are the eigenvalues.",
        embeddedUse: "You calibrate a sensor, and some error remains in each reading. The covariance matrix of these errors says how they spread, and it is always symmetric. " +
            "Its eigenvector with the largest eigenvalue is the direction with the most remaining error. Improve that direction first.",
        scope: "In any number of dimensions, a symmetric matrix has as many perpendicular directions that it only stretches as there are dimensions. An eigenvalue can be 0: the matrix then flattens that direction. Directions with different factors are always perpendicular here. " +
            "If two factors are equal, the matrix stretches every arrow in the plane of the two directions by that factor.",
        page: { title: "Jacobi eigen solver", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/JacobiEigenSolver.md" },
        code: `const math::Matrix<float, 3, 3> covariance{
    { 1.5f, 0.5f, 0.0f },
    { 0.5f, 1.5f, 0.0f },
    { 0.0f, 0.0f, 0.5f }
};

solvers::JacobiEigenSolver<float, 3> solver;
if (!solver.Solve(covariance))
    return std::nullopt;

// The eigenvalues come in order: 0.5, 1 and 2. Column 2 of the eigenvectors belongs to the largest one.
// It has length 1 and lies on the line of (1, 1, 0).
const auto& vectors = solver.Eigenvectors();
return math::Vector<float, 3>{ { vectors.at(0, 2) }, { vectors.at(1, 2) }, { vectors.at(2, 2) } };
`
    }
};
