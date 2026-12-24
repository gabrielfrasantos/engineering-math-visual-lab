import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "axioms",
    track: "Foundations",
    place: 3,
    title: "Axioms and definitions",
    claim: {
        kind: "Proposition",
        sentence: "If a plane contains the origin, it is a vector space of its own.",
        hypotheses: ["The plane contains the origin."],
        conclusion: "The plane passes the definition of a vector space. Each sum and each multiple of its arrows stays on the plane, and eight axioms hold there.",
        symbols: "0 ∈ P  ⇒  u + v ∈ P and c · u ∈ P",
        legend: [
            "P is the plane. It has no edge: the picture shows a piece of it.",
            "0 is the origin.",
            "∈ means: is in. An arrow is in P when it starts at the origin and ends on P.",
            "u is any arrow in P.",
            "v is any arrow in P. It can equal u.",
            "c is any number.",
            "c · u is the arrow u with each of its numbers multiplied by c. A negative c turns it round.",
            "An axiom is a rule that the definition demands. Two of the eight: u + v = v + u, and c · (u + v) = c · u + c · v.",
            "and means: both hold.",
            "⇒ means: if the left side is true, the right side is true."
        ]
    },
    breaking: { hypothesis: "the plane contains the origin", task: "Switch “the plane contains the origin” off. Look at u + v." },
    proof: [
        { text: "A plane holds exactly the points that obey a · x + b · y + e · z = d. The numbers a, b, e and d are fixed, and a, b and e are not all 0.", reason: "The equation of a plane." },
        { text: "d is 0, because x = y = z = 0 obeys the equation.", reason: "The plane contains the origin." },
        { text: "u gives 0 and v gives 0, so u + v gives 0 + 0 = 0. The sum is on the plane.", reason: "Arrows add number by number, and a · (x₁ + x₂) = a · x₁ + a · x₂." },
        { text: "c · u gives c · 0 = 0. The multiple is on the plane.", reason: "The same rule, with c in front." },
        { text: "The zero arrow and the opposite of each arrow are on the plane. These are two of the eight axioms.", reason: "Line 4 with c = 0 and with c = −1." },
        { text: "The other six axioms hold on the plane.", reason: "They hold for every arrow of space, and every arrow of the plane is an arrow of space." },
        { text: "The plane is a vector space of its own.", reason: "The definition of a vector space: lines 3 to 6 are its whole list." }
    ],
    proofGap: "This is a sketch. It takes the equation of a plane and the eight axioms of space as known.",
    keep: {
        sentence: "A definition is a list to check. The axioms are rules on that list. When your case passes the whole list, every theorem about vector spaces holds for it.",
        embeddedUse: "The three currents of a motor without a neutral wire obey i₁ + i₂ + i₃ = 0. This is a plane through the origin, so sums and multiples of the currents stay on it. " +
            "Three sensors add three offsets. If the offsets do not cancel, the readings lie on a plane that misses the origin, and each sum adds the offsets again. Subtract them first.",
        scope: "A line through the origin passes the same list. A curved surface does not: it can contain the origin and still lose a sum.",
        code: `// The offsets move the readings off the plane. Subtract them first.
const auto i1 = reading1 - offset1;
const auto i2 = reading2 - offset2;
const auto i3 = reading3 - offset3;

// Off the plane i1 + i2 + i3 = 0: a sensor or a wire has a fault.
return math::Abs(i1 + i2 + i3) <= tolerance;
`
    }
};
