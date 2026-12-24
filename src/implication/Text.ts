import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "implication",
    track: "Foundations",
    place: 1,
    title: "If … then",
    claim: {
        kind: "Proposition",
        sentence: "If a point is in the ball, it is in the box.",
        hypotheses: ["The ball fits in the box: its radius r is at most 1. The ball and the box have the same centre.", "The point is in the ball."],
        conclusion: "The point is in the box.",
        symbols: "p ∈ Ball   ⇒   p ∈ Box",
        legend: [
            "Here, a proposition is a statement with a proof.",
            "p is any point.",
            "∈ means: is in.",
            "Ball holds every point at distance r or less from the centre.",
            "Box holds every point whose x, y and z lie from −1 to 1.",
            "r is the radius of the ball.",
            "The size of a number is the number without its sign.",
            "⇒ means: if the left side is true, the right side is true."
        ]
    },
    breaking: { hypothesis: "the ball fits", task: "Switch “the ball fits” off. Look at the point." },
    proof: [
        { text: "Take any point of the ball. Its distance d from the centre is at most r.", reason: "The point is in the ball." },
        { text: "The size of x is at most d. The same holds for y and for z.", reason: "Pythagoras: d² = x² + y² + z². A square is never negative." },
        { text: "r is at most 1.", reason: "The ball fits in the box." },
        { text: "So x, y and z lie from −1 to 1.", reason: "Lines 1 to 3: the size of x ≤ d ≤ r ≤ 1." },
        { text: "The point is in the box. It was any point of the ball, so this holds for all of them.", reason: "The definition of the box." }
    ],
    proofGap: "This is a sketch. The full proof also shows that the larger of two sizes has the larger square.",
    keep: {
        sentence: "An “if … then” claim promises its “then” part only when its “if” part is true. The contrapositive is the same claim in other words. " +
            "The converse is another claim and needs its own proof.",
        embeddedUse: "If a sensor is healthy, its reading is in range. So a reading out of range proves a fault. " +
            "A reading in range does not prove that the sensor is healthy: a sensor that is stuck inside the range also gives one.",
        scope: "This holds for every “if … then” claim, not only for a ball and a box.",
        code: `// If the sensor is healthy, its reading is in range.
const auto inRange = math::Abs(reading) <= limit;

// Contrapositive: out of range proves a fault.
if (!inRange)
    return Health::faulty;

// The converse has no proof: in range proves nothing.
return Health::unknown;
`
    }
};
