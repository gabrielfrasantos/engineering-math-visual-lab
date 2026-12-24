import { DeterminantLesson } from "../determinant/DeterminantLesson";
import { ImplicationLesson } from "../implication/ImplicationLesson";
import type { Lesson } from "../lesson/Lesson";
import { QuantifierLesson } from "../quantifier/QuantifierLesson";

// Every lesson, in the recommended order.
export function MakeLessons(seed: number): Lesson[]
{
    return [new ImplicationLesson(seed), new QuantifierLesson(seed), new DeterminantLesson(seed)];
}
