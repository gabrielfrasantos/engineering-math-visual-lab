import { AxiomsLesson } from "../axioms/AxiomsLesson";
import { CorollaryLesson } from "../corollary/CorollaryLesson";
import { DeterminantLesson } from "../determinant/DeterminantLesson";
import { ImplicationLesson } from "../implication/ImplicationLesson";
import type { Lesson } from "../lesson/Lesson";
import { ProofsLesson } from "../proofs/ProofsLesson";
import { QuantifierLesson } from "../quantifier/QuantifierLesson";

// Every lesson, in the recommended order.
export function MakeLessons(seed: number): Lesson[]
{
    return [new ImplicationLesson(seed), new QuantifierLesson(seed), new AxiomsLesson(seed), new CorollaryLesson(seed), new ProofsLesson(seed), new DeterminantLesson(seed)];
}
