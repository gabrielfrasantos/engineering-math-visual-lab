import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "proofs",
    track: "Foundations",
    place: 5,
    title: "Three ways to prove",
    claim: {
        kind: "Lemma",
        sentence: "If two different recipes reach the same point, a recipe that is not all zero reaches the origin.",
        hypotheses: ["Two different recipes reach the same point."],
        conclusion: "The recipe is the second one minus the first one. A lemma is a small result that helps to prove larger ones.",
        symbols: "p₁u + p₂v + p₃w\n  = q₁u + q₂v + q₃w\nand p ≠ q\n⇒ d₁u + d₂v + d₃w = 0\nand d ≠ (0, 0, 0)",
        legend: [
            "u is the first arrow. All three arrows start at the origin.",
            "v is the second arrow.",
            "w is the third arrow.",
            "p is the first recipe. A recipe is three numbers: how many times to go along u, along v and along w. A negative number goes backwards.",
            "q is the second recipe.",
            "d is q minus p, number by number.",
            "0 alone stands for the origin.",
            "≠ means: is not equal to.",
            "⇒ means: if the part above it is true, the part from here on is true."
        ]
    },
    breaking: { hypothesis: "two different recipes reach the same point", task: "Switch “two different recipes reach the same point” off. Look at the loop." },
    proof: [
        { heading: "Directly", text: "p and q reach the same point, so their sums of arrows are equal: q₁u + q₂v + q₃w − (p₁u + p₂v + p₃w) = 0.", reason: "Two different recipes reach the same point." },
        { text: "Collect u, v and w. With d = q − p, this is d₁u + d₂v + d₃w = 0. The recipe d reaches the origin.", reason: "The axioms of a vector space let you reorder a sum and take out common arrows." },
        { text: "d is not all zero. This proves the lemma.", reason: "Two different recipes reach the same point." },
        { heading: "By contrapositive", text: "Suppose that the “then” part is false: only (0, 0, 0) reaches the origin. Take any two recipes that reach the same point.", reason: "The contrapositive says: if only (0, 0, 0) reaches the origin, no two different recipes reach the same point." },
        { text: "Their difference reaches the origin, so it is (0, 0, 0). The two recipes are equal.", reason: "Line 2 needs only the same point. Then use line 4." },
        { text: "No two different recipes reach the same point. This proves the contrapositive, and so the lemma.", reason: "The contrapositive is the same claim in other words. The lesson “If … then” shows this." },
        { heading: "By contradiction", text: "Suppose that the lemma is false: two different recipes reach the same point, and only (0, 0, 0) reaches the origin.", reason: "An “if … then” claim is false only when its “if” part is true and its “then” part is false." },
        { text: "The difference of the two recipes is not all zero, and it reaches the origin.", reason: "Lines 2 and 3." },
        { text: "But only (0, 0, 0) reaches the origin. Both cannot be true, so the lemma is not false.", reason: "Lines 7 and 8 contradict each other." }
    ],
    proofGap: "This is a sketch. It takes the axioms of a vector space as known. All three ways use the same subtraction. Here the direct proof is the shortest, so prefer it.",
    keep: {
        sentence: "A direct proof supposes the “if” part. The contrapositive supposes that the “then” part is false. Contradiction supposes both and reaches something impossible. All three prove the same claim.",
        embeddedUse: "A drone with six rotors controls four things: its lift and three turns. Two different sets of six thrusts can give the same lift and the same turns. " +
            "By the lemma, their difference is a change of the thrusts that is not all zero and leaves the lift and the turns as they are. " +
            "Add a part of it to a command, and you move work from some rotors to others. Keep each thrust inside its limits.",
        scope: "The lemma holds for any number of arrows and for longer lists of numbers. In books, the numbers of a recipe are the weights of a linear combination. When a recipe that is not all zero reaches the origin, the arrows are linearly dependent. " +
            "The converse is also true: add that recipe to any other one, and you reach the same point in a second way.",
        page: { title: "Singular value decomposition", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/SingularValueDecomposition.md" },
        code: `// Both sets of six thrusts give the same lift and the same turns.
// Their difference changes neither.
const math::Vector<float, 6> idle = second - first;

// Each share gives the same lift and the same turns.
return first + idle * share;
`
    }
};
