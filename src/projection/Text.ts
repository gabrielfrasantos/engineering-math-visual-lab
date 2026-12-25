import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "projection",
    track: "Matrices",
    place: 6,
    title: "Projection",
    claim: {
        kind: "Theorem",
        sentence: "q is a point of the plane. If p − q is perpendicular to the plane, q is closer to p than every other point of the plane is.",
        hypotheses: ["The error p − q is perpendicular to the plane."],
        conclusion: "The distance from p to q is shorter than the distance from p to any other point r of the plane.",
        symbols: "(p − q) · u = 0 and (p − q) · v = 0\n⇒ |p − q| < |p − r| for every other point r",
        legend: [
            "p is a point outside the plane.",
            "q is the point of the plane where a drop from p lands.",
            "p − q is the arrow from q to p. This is the error: what you miss when you take q for p.",
            "u is an arrow in the plane.",
            "v is another arrow in the plane, not along u. The sums of multiples of u and v fill the plane.",
            "r is any other point of the plane.",
            "· is the dot product. It is 0 for perpendicular arrows.",
            "|p − q| is the length of p − q, the distance from q to p.",
            "⇒ means: if the part above it is true, the part from here on is true."
        ]
    },
    breaking: { hypothesis: "the error is perpendicular", task: "Switch “the error is perpendicular” off. Look at the ball." },
    proof: [
        { text: "p − r = (p − q) + (q − r).", reason: "The arrow from r to q, then the arrow from q to p, leads from r to p." },
        { text: "q − r lies in the plane.", reason: "The plane goes through the origin, and q and r are points of it." },
        { text: "(p − q) · (q − r) is 0.", reason: "The error p − q is perpendicular to the plane." },
        { text: "|p − r|² = |p − q|² + |q − r|².", reason: "Multiply out the dot product of p − r with itself. The mixed part is 2 times (p − q) · (q − r), and line 3 says that this is 0." },
        { text: "If r is not q, |q − r|² is more than 0. So |p − r| is more than |p − q|.", reason: "Only the zero arrow has length 0, and the square root keeps the order." }
    ],
    proofGap: "This is close to a full proof. It takes q as given. While u and v are not parallel, exactly one point q of the plane obeys both equations of the claim.",
    keep: {
        sentence: "The point of a plane that is closest to p is the foot of the perpendicular from p. Its error has the dot product 0 with every arrow in the plane.",
        embeddedUse: "You calibrate with more readings than unknown numbers, and each reading is a sum of multiples of these numbers. With noise, usually no choice fits all readings. " +
            "Put all readings into one long arrow p. Each unknown number has one arrow, a column of the matrix. The sums of their multiples are the readings that the model can give without noise. " +
            "Least squares takes the one closest to p. Its error is perpendicular to every column.",
        scope: "The claim also holds for longer arrows, one number for each reading, and for more than two columns. Least squares counts the squares of the errors, so one very wrong reading pulls the result far.",
        page: { title: "QR decomposition", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/QrDecomposition.md" },
        code: `// The columns are u = (1, 0, 1) and v = (0, 1, 1).
const math::Matrix<float, 3, 2> columns{
    { 1.0f, 0.0f },
    { 0.0f, 1.0f },
    { 1.0f, 1.0f }
};
const math::Vector<float, 3> p{ { 2.0f }, { 1.0f }, { 0.0f } };

solvers::QrDecomposition<float, 3, 2> qr;
if (!qr.Decompose(columns))
    return std::nullopt; // The columns are parallel within the rounding.

// The closest point is q = 1 · u + 0 · v, so the result is (1, 0).
return qr.SolveLeastSquares(p);
`
    }
};
