import { AxiomsLesson } from "../axioms/AxiomsLesson";
import { ConditioningLesson } from "../conditioning/ConditioningLesson";
import { CorollaryLesson } from "../corollary/CorollaryLesson";
import { DeterminantLesson } from "../determinant/DeterminantLesson";
import { EigenvectorsLesson } from "../eigenvectors/EigenvectorsLesson";
import { EquationsLesson } from "../equations/EquationsLesson";
import { ImplicationLesson } from "../implication/ImplicationLesson";
import type { Lesson } from "../lesson/Lesson";
import { LinearLesson } from "../linear/LinearLesson";
import { OrderLesson } from "../order/OrderLesson";
import { ProjectionLesson } from "../projection/ProjectionLesson";
import { ProofsLesson } from "../proofs/ProofsLesson";
import type { Problem } from "../problem/Problem";
import { QuantifierLesson } from "../quantifier/QuantifierLesson";
import { RankLesson } from "../rank/RankLesson";
import { RepairProblem } from "../repair/RepairProblem";
import { SensorProblem } from "../sensor/SensorProblem";
import { SingularLesson } from "../singular/SingularLesson";

// Every lesson, in the recommended order.
export function MakeLessons(seed: number): Lesson[]
{
    return [new ImplicationLesson(seed), new QuantifierLesson(seed), new AxiomsLesson(seed), new CorollaryLesson(seed), new ProofsLesson(seed), new LinearLesson(seed), new OrderLesson(seed), new DeterminantLesson(seed), new RankLesson(seed), new EquationsLesson(seed), new ProjectionLesson(seed), new EigenvectorsLesson(seed), new SingularLesson(seed), new ConditioningLesson(seed)];
}

// The final problems, one for a track at most.
export function MakeProblems(): Problem[]
{
    return [new RepairProblem(), new SensorProblem()];
}
