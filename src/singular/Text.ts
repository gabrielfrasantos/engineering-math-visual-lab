import type { LessonText } from "../lesson/LessonText";

export const text: LessonText = {
    id: "singular",
    track: "Matrices",
    place: 8,
    title: "Turn, stretch, turn",
    claim: {
        kind: "Theorem",
        sentence: "For every matrix, some three perpendicular arrows stay perpendicular.",
        hypotheses: ["You may choose the three arrows to fit the matrix. They are perpendicular to each other, and none of them is zero."],
        conclusion: "You can choose them so that their images are perpendicular too. The zero arrow counts as perpendicular to every arrow, because a matrix can send an arrow to zero.",
        symbols: "∀ A  ∃ u, v, w  perpendicular :\n   A u, A v, A w  perpendicular",
        legend: [
            "∀ means: for every.",
            "A is a matrix. A u, A v and A w are the images of the three arrows.",
            "∃ means: there is at least one choice of the arrows that follow.",
            "u is the first arrow. None of u, v and w is the zero arrow.",
            "v is the second arrow, perpendicular to u.",
            "w is the third arrow, perpendicular to u and to v.",
            "“Some” means: at least one choice. Another matrix can need another choice."
        ]
    },
    breaking: { hypothesis: "you choose the arrows", task: "Switch “you choose the arrows” off. Look at the images of the three arrows." },
    proof: [
        { text: "Aᵀ is A with rows and columns exchanged. The matrix Aᵀ A is symmetric.", reason: "Each entry of Aᵀ A is the dot product of two columns of A. The order of the two columns changes nothing." },
        { text: "(A a) · (A b) = a · (Aᵀ A b) for all arrows a and b.", reason: "Write out the products. A matrix on one side of a dot product moves to the other side when its rows and columns change places." },
        { text: "There are three perpendicular arrows that Aᵀ A only stretches.", reason: "The theorem of the lesson Eigenvectors. By line 1, Aᵀ A is symmetric." },
        { text: "Take these three arrows as u, v and w.", reason: "You may choose the three arrows to fit the matrix." },
        { text: "(A u) · (A v) = 0.", reason: "By line 2, it is u · (Aᵀ A v). By line 3, Aᵀ A v is a multiple of v, and u · v is 0." },
        { text: "The three images are perpendicular to each other.", reason: "Line 5 works for each pair. The dot product 0 means perpendicular, also for the zero arrow." }
    ],
    proofGap: "This is a sketch. It takes the theorem of the lesson Eigenvectors as given, and it does not write out line 2.",
    keep: {
        sentence: "Every matrix sends some three perpendicular arrows to perpendicular images. So every matrix is a turn, a stretch along the three axes, and another turn.",
        embeddedUse: "A calibration gives one matrix for a sensor. It mixes two causes: the sensor is mounted at an angle, and it stretches what it measures. The singular value decomposition separates them. " +
            "It gives the three arrows, their factors and the directions of the images. The two turns together are the mounting turn. Correct the mounting and the stretch separately.",
        scope: "A factor of 0 flattens a direction. If the matrix mirrors space, one factor is negative. The sizes of the factors are called singular values. " +
            "In any number of dimensions, the claim holds with as many arrows as there are dimensions. If all factors are equal, every three perpendicular arrows stay perpendicular.",
        page: { title: "Singular value decomposition", address: "https://github.com/embedded-pro/numerical-toolbox-cpp/blob/main/doc/solvers/SingularValueDecomposition.md" },
        code: `const math::Matrix<float, 3, 3> calibration{
    { 0.4f, 0.8f, 0.0f },
    { -0.8f, 1.2f, 0.0f },
    { 0.0f, 0.0f, 0.5f }
};

solvers::SingularValueDecomposition<float, 3, 3> svd;
if (!svd.Decompose(calibration))
    return std::nullopt;

// The columns of V are the three arrows. The columns of U are the directions of their images.
// Both turns together: here a turn about the z axis by -45 degrees.
return svd.U() * svd.V().Transpose();
`
    }
};
