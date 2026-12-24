import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "corollary",
    track: "Foundations",
    place: 4,
    title: "Theorem to corollary",
    claim: {
        kind: "Theorem",
        sentence: "If every axis counts as positive, (u · v)² is never more than (u · u)(v · v). Then also, no side of a triangle is longer than the other two together.",
        hypotheses: ["Every axis counts as positive."],
        conclusion: "The first sentence is the theorem. It limits u · v for every two arrows. The second sentence is its corollary: u, v and u + v are the sides of a triangle.",
        symbols: "(u · v)² ≤ (u · u)(v · v)\n  ⇒  |u + v| ≤ |u| + |v|",
        legend: [
            "u is any arrow. It has three numbers: x, y and z.",
            "v is any arrow. To add it, start it at the tip of u.",
            "u · v is the dot product. Multiply the x of u by the x of v. Do the same for y and for z. Add the three results.",
            "Every axis counts as positive: you add all three results and subtract none.",
            "(u · v)² is u · v times itself. (u · u)(v · v) is u · u times v · v.",
            "|u| is the length of u, the square root of u · u.",
            "≤ means: is not more than.",
            "⇒ means: if the first line is true, the second line is true."
        ]
    },
    breaking: { hypothesis: "every axis counts as positive", task: "Switch “every axis counts as positive” off. Read the numbers." },
    proof: [
        { text: "w · w is 0 or more for every arrow w. It is 0 only for the zero arrow.", reason: "Every axis counts as positive." },
        { text: "If v is the zero arrow, both sides of the theorem are 0. In the next lines, v · v is more than 0.", reason: "Line 1." },
        { text: "Multiply each number of u by v · v, and each number of v by u · v. Subtract the second arrow from the first: w = (v · v) u − (u · v) v. Then w · w = (v · v) × [(u · u)(v · v) − (u · v)²].", reason: "The dot product multiplies out like brackets with numbers." },
        { text: "The bracket is 0 or more, so (u · v)² ≤ (u · u)(v · v). This is the theorem.", reason: "Lines 1, 2 and 3: w · w is 0 or more, and v · v is more than 0." },
        { text: "u · v ≤ |u| × |v|.", reason: "Take the square root of both sides of the theorem. This gives u · v without its sign, and u · v is never more than that." },
        { text: "|u + v|² = |u|² + 2 (u · v) + |v|² ≤ |u|² + 2 |u| |v| + |v|² = (|u| + |v|)².", reason: "Multiply out, then use line 5." },
        { text: "|u + v| ≤ |u| + |v|. This is the corollary.", reason: "Lengths are 0 or more, so the square root keeps the order." }
    ],
    proofGap: "This is a sketch. It takes the rules for multiplying out a dot product as known.",
    keep: {
        sentence: "A corollary follows from a theorem in a few steps. Its proof uses the theorem, so its promise needs the same hypothesis.",
        embeddedUse: "The angle between two accelerometer readings comes from the cosine u · v ÷ (|u| × |v|). The theorem keeps this cosine from −1 to 1. " +
            "Rounding can push it past 1 in the last digit, and the arc cosine then gives no number. Limit the cosine first. " +
            "The corollary limits errors: two errors together are never longer than the sum of their lengths.",
        scope: "Both statements also hold for longer lists of numbers, such as the samples of two signals. In relativity, time counts with the opposite sign to space, and the theorem can fail.",
        page: { title: "Matrix norms", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/math/MatrixNorms.md" },
        code: `// The caller makes sure that no reading has length 0.
const auto lengths = math::VectorNorm(u) * math::VectorNorm(v);
const auto cosine = math::DotProduct(u, v) / lengths;

// In exact numbers, the theorem makes this limit unnecessary. Rounding needs it.
return math::Acos(std::clamp(cosine, -1.0f, 1.0f));
`
    }
};
