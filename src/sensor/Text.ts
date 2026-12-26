import type { ProblemText } from "../problem/Problem";

export const text: ProblemText = {
    id: "sensor",
    track: "Matrices",
    title: "Recover the true arrow",
    closing: "A = S R holds all that the mount and the sensor do to an arrow. When you solve A x = b for a reading b, you undo both and recover the true arrow x. " +
        "The condition number of A limits how much a relative error of the reading grows. In the scene, the stretched ball holds the readings of a ball of true arrows. The correction makes it round again.",
    repeat: "A repeat draws a new sensor, a new mount and new arrows. The right answers of steps 2 and 4 do not depend on these numbers, so they stay the same."
};
