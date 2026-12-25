import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "order",
    track: "Matrices",
    place: 2,
    title: "Order matters",
    claim: {
        kind: "Proposition",
        sentence: "If two turns have the same axis, both orders give the same result.",
        hypotheses: ["The two turns have the same axis."],
        conclusion: "First A, then B sends every arrow to the same place as first B, then A. For turns about two axes, the claim promises nothing.",
        symbols: "A and B turn about one axis\n⇒ B A p = A B p",
        legend: [
            "A is the matrix of the first turn.",
            "B is the matrix of the second turn.",
            "p is any arrow from the origin.",
            "B A p means: first A, then B. The matrix beside the arrow acts first.",
            "⇒ means: if the part above it is true, the part from here on is true."
        ]
    },
    breaking: { hypothesis: "the same axis", task: "Switch “the same axis” off. Compare the two boxes." },
    proof: [
        { text: "Turn the view until the axis is the z axis.", reason: "The two turns have the same axis." },
        { text: "A turn by α keeps the height of a point and its distance from the axis. It adds α to the direction of the point, seen from above.", reason: "The definition of a turn about the z axis." },
        { text: "First A by α, then B by β: the direction grows by α + β.", reason: "Use line 2 for each turn." },
        { text: "First B, then A: the direction grows by β + α.", reason: "Use line 2 for each turn." },
        { text: "The height, the distance and the direction are equal, so the point ends in the same place.", reason: "α + β = β + α. Numbers add in either order." }
    ],
    proofGap: "This is a sketch. It takes for granted that a turn of the view changes no result. With two axes, no view makes both of them the z axis, and line 1 fails.",
    keep: {
        sentence: "Turns about one axis add, so their order does not matter. For other matrices, the order can change the result: B A means first A, then B.",
        embeddedUse: "Software for a drone builds its attitude from a yaw and a pitch. These two turns have different axes. A product in the wrong order gives a wrong attitude. " +
            "The error is small while the pitch is small, so a test near level flight can miss it. Test with a large yaw and a large pitch, and write the order beside the product.",
        scope: "The same axis is sufficient, but not necessary. Two half turns about perpendicular axes also agree in both orders, and a turn by 0° agrees with every turn. " +
            "In this lesson, the axes stay fixed and do not turn with the box.",
        page: { title: "Quaternion", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/math/Quaternion.md" },
        code: `// The matrix beside the arrow acts first: pitch, then yaw, about fixed axes.
const math::Matrix<float, 3, 3> attitude = yaw * pitch;

return attitude * arrow;
`
    }
};
