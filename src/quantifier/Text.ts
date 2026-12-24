import { FormatNumber } from "../lesson/Format";
import type { LessonText } from "../lesson/LessonText";
import { CornerDistance, InWords } from "../shapes/Place";

const axisLimit = 2;
const worstCase = InWords({ x: axisLimit, y: axisLimit, z: axisLimit });

export const text: LessonText = {
    id: "quantifier",
    track: "Foundations",
    place: 2,
    title: "Every and some",
    claim: {
        kind: "Proposition",
        sentence: "If the ball reaches the corners of the box, every point of the box is in the ball.",
        hypotheses: ["The ball reaches the corners: its radius r is at least the distance from the centre to a corner. The ball and the box have the same centre."],
        conclusion: "Every point of the box is in the ball.",
        symbols: "∀ p ∈ Box :   p ∈ Ball",
        legend: [
            "∀ means: for every.",
            "p is a point.",
            "∈ means: is in.",
            "Box holds every point whose x, y and z lie from −1 to 1.",
            "Ball holds every point at distance r or less from the centre.",
            "r is the radius of the ball.",
            "“Some” means: at least one."
        ]
    },
    breaking: { hypothesis: "the ball reaches the corners", task: "Switch “the ball reaches the corners” off. Compare the random points with the corner." },
    proof: [
        { text: "Take any point of the box. Its x, y and z lie from −1 to 1.", reason: "The definition of the box. “Any” means that the proof uses nothing special about the point." },
        { text: "So x², y² and z² are at most 1.", reason: "A number from −1 to 1 has a square from 0 to 1." },
        { text: "Its distance d from the centre obeys d² ≤ 3.", reason: "Pythagoras: d² = x² + y² + z². Line 2 limits each part." },
        { text: "A corner has d² = 3. So no point of the box is farther than a corner.", reason: "At a corner, x², y² and z² are all 1." },
        { text: "The radius r is at least the distance of a corner. So d is at most r.", reason: "The ball reaches the corners." },
        { text: "The point is in the ball. It was any point of the box, so this holds for every point.", reason: "The definition of the ball." }
    ],
    proofGap: "This is a sketch. The full proof also shows that the larger of two distances has the larger square.",
    keep: {
        sentence: "Examples prove an “every” claim only if they leave nothing out. One counterexample ends it. " +
            "A “some” claim is the reverse: one example proves it, and only an argument that covers every case ends it.",
        embeddedUse: `Each axis of an accelerometer reads up to ${axisLimit} g. Software computes the total acceleration √(x² + y² + z²). Its variable holds up to 3.4 g. ` +
            `100 random readings can all fit. The corner ${worstCase} gives ${FormatNumber(axisLimit * CornerDistance())} g and does not fit. ` +
            "Engineers call such an input a corner case. Find the worst case first, then test it.",
        scope: "One corner decides here because no point of the box is farther. Many problems have no such worst case. They need another argument that covers every input.",
        code: `// Each axis reads from -axisLimit to axisLimit. No reading is farther from zero than this corner.
const math::Vector3<float> corner{ { axisLimit }, { axisLimit }, { axisLimit } };

// One test at the worst case decides for every reading.
return math::VectorNorm(corner) <= largestTotal;
`
    }
};
