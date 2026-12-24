import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "linear",
    track: "Matrices",
    place: 1,
    title: "A matrix moves space",
    claim: {
        kind: "Theorem",
        sentence: "If a map is linear, the images of the three basis arrows decide the image of every arrow.",
        hypotheses: ["The map is linear: f(u + v) = f(u) + f(v), and f(c · v) = c · f(v)."],
        conclusion: "Write the three images as the columns of a matrix. The matrix times an arrow is the image of the arrow.",
        symbols: "f is linear\n⇒ f(p) = x f(e₁) + y f(e₂)\n         + z f(e₃) = A p",
        legend: [
            "f is the map. It gives every arrow an image, which is an arrow too.",
            "u and v are arrows from the origin.",
            "c is a number.",
            "p is any arrow from the origin to the point (x, y, z).",
            "x is how far p goes along the x axis.",
            "y is how far p goes along the y axis.",
            "z is how far p goes along the z axis.",
            "e₁, e₂ and e₃ are the basis arrows (1, 0, 0), (0, 1, 0) and (0, 0, 1).",
            "A is the matrix of the map. Its columns are f(e₁), f(e₂) and f(e₃).",
            "⇒ means: if the part above it is true, the part from here on is true."
        ]
    },
    breaking: { hypothesis: "linear", task: "Switch “linear” off. Compare the image of p with the point that the columns predict." },
    proof: [
        { text: "p = x e₁ + y e₂ + z e₃.", reason: "The definition of the basis arrows. Each one goes 1 along its own axis." },
        { text: "f(p) = f(x e₁) + f(y e₂) + f(z e₃).", reason: "The map is linear." },
        { text: "f(p) = x f(e₁) + y f(e₂) + z f(e₃).", reason: "The map is linear." },
        { text: "x, y and z belong to the arrow. Of the map, only the three images are left, so they decide f(p).", reason: "Line 3 holds for every arrow p." },
        { text: "Write the three images as the columns of A. Then f(p) = A p.", reason: "The definition of a matrix times an arrow: x times column 1, plus y times column 2, plus z times column 3." }
    ],
    proofGap: "This is close to a full proof. Line 2 uses the rule for two arrows twice, because the sum has three parts.",
    keep: {
        sentence: "The columns of a matrix are the images of the basis arrows. Three columns hold a whole linear map. No 3 × 3 matrix holds a shift.",
        embeddedUse: "An accelerometer sits turned on its board. Each column of its mounting matrix says where one axis of the sensor points on the board. " +
            "Read the three columns from the drawing, and the matrix turns every reading. A constant bias is a shift, so no matrix removes it. Subtract the bias before you multiply.",
        scope: "The claim holds in any number of dimensions, with one column for each basis arrow. For a linear map with a shift behind it, you need one more image: the image of the origin. Subtract it from the three images to get the columns.",
        page: { title: "Matrix operations", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/math/MatrixOperations.md" },
        code: `// Column 1: the x axis of the sensor points along the y axis of the board.
const math::Matrix<float, 3, 3> mounting{
    { 0.0f, -1.0f, 0.0f },
    { 1.0f, 0.0f, 0.0f },
    { 0.0f, 0.0f, 1.0f }
};

// The bias is a shift. Remove it before the matrix acts.
return mounting * (reading - bias);
`
    }
};
