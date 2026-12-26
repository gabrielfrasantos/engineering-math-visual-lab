import type { Scene, View } from "../lesson/Scene";
import { basis } from "../shapes/Arrows";
import { ClearestView } from "../shapes/Clear";
import { type Columns, Determinant, Multiply } from "../shapes/Matrix";
import { FromPoint, ToPoint } from "../shapes/Place";
import { ErrorMatrix, keptDirections, poseSets, squareArrows } from "./Facts";
import { ClosestFit, type Fit, FittedReadings, NoisyReadings } from "./Fit";
import { AgedMatrix, BestSet, BothMatrix, MountMatrix, type Numbers, SensorMatrix } from "./Numbers";
import { ArrowScene, BallScene, ErrorsScene, FactorsScene, FitScene, fitView, LimitScene, MountScene, PosesScene, posesView, ReadingScene, ResultScene, VolumeScene } from "./Scene";

export const [reading, mount, volume, poseChoice, arrow, fit, errors, factors, limit] = [0, 1, 2, 3, 4, 5, 6, 7, 8] as const;

export interface Moment
{
    answered: boolean;
    // The numbers of a step that sets numbers.
    draft: readonly number[];
    // The set that the learner chose.
    poses: Columns;
}

export function PictureOf(numbers: Numbers, place: number, { answered, draft, poses }: Moment, view: View): Scene
{
    const [sensor, both, aged] = [SensorMatrix(numbers), BothMatrix(numbers), AgedMatrix(numbers)];
    switch (place)
    {
        case reading:
            return ReadingScene(sensor, numbers.read, ToPoint(draft), answered);
        case mount:
            return MountScene(sensor, MountMatrix(numbers), answered);
        case volume:
            return VolumeScene(both, Determinant(both) < 0, answered);
        case poseChoice:
            return PosesScene(both, answered ? poses : undefined, view);
        case arrow:
            return ArrowScene(both, numbers.hidden, ToPoint(draft), answered);
        case fit:
            return FitScene(NoisyReadings(numbers), FittedReadings(draft as unknown as Fit), FittedReadings(ClosestFit(numbers)), answered, view);
        case errors:
            return ErrorsScene(ErrorMatrix(numbers.errors), [...keptDirections, basis[0]], Math.max(...numbers.errors), answered);
        case factors:
            return FactorsScene(aged, squareArrows, answered);
        case limit:
            return answered ? LimitScene(numbers.sets, BestSet(numbers.sets), view) : BallScene(aged);
        default:
            return ResultScene(aged, view);
    }
}

function RightDraft(numbers: Numbers, place: number): readonly number[]
{
    return FromPoint(place === reading ? Multiply(SensorMatrix(numbers), numbers.read) : numbers.hidden);
}

// One view for the question and the verdict of a step, so that the scene stays still when the learner commits.
export function StartViewOf(numbers: Numbers, place: number): View
{
    if (place === poseChoice)
        return posesView;
    if (place === fit)
        return fitView;

    const draft = RightDraft(numbers, place);
    return ClearestView((view) => [false, true].map((answered) => PictureOf(numbers, place, { answered, draft, poses: poseSets[0]! }, view)));
}
