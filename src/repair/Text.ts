import type { ProblemText } from "../problem/Problem";
import type { ProofStep } from "../problem/Task";

export const text: ProblemText = {
    id: "repair",
    track: "Foundations",
    title: "Repair a false claim",
    closing: "If only the recipe (0, 0, 0) reaches the origin, every point has exactly one recipe. This hypothesis has a name: the three arrows are linearly independent.",
    repeat: "A repeat draws a new u and a new v. In most steps the words decide, not the numbers, so the right answer stays the same."
};

export const proof: ProofStep[] = [
    { text: "u is not zero. Otherwise the recipe (1, 0, 0) reaches the origin. So u reaches a line.", needs: "" },
    { text: "v is not on that line. Otherwise v = k u, and the recipe (k, −1, 0) reaches the origin. So u and v reach a plane.", needs: "the line that u reaches" },
    { text: "w is not in that plane. Otherwise w = a u + b v, and the recipe (a, b, −1) reaches the origin.", needs: "the plane that u and v reach" },
    { text: "Take any point p. Go from p along w, forwards or backwards. This line crosses the plane, because w leaves it. Call the crossing q.", needs: "a w that leaves the plane" },
    { text: "q is on the plane, so q is c u + d v. p is q plus some times w. So p has a recipe.", needs: "the crossing q" }
];

export const proofGap = "This is a sketch. It takes one fact as given: in space, a line that leaves a plane crosses it. This holds because space has three dimensions.";
