import type { ReadOut } from "../lesson/Lesson";
import { FormatNumber } from "../lesson/Format";
import type { Scene, View } from "../lesson/Scene";
import { Problem } from "../problem/Problem";
import type { Task } from "../problem/Task";
import { basis } from "../shapes/Arrows";
import { type Columns, Determinant, ImagesOf, type Matrix, Multiply, ToRows } from "../shapes/Matrix";
import { FromPoint, InWords } from "../shapes/Place";
import { ErrorMatrix, poseSets } from "./Facts";
import { ClosestFit, type Fit, FittedReadings, NoisyReadings, poses } from "./Fit";
import { AgedMatrix, BothMatrix, DrawAll, type Numbers, SensorMatrix } from "./Numbers";
import { arrow, errors, fit, mount, PictureOf, poseChoice, reading, StartViewOf, volume } from "./Pictures";
import { MakeTasks } from "./Tasks";
import { text } from "./Text";

function Rows(name: string, matrix: Matrix): string[]
{
    return ToRows(matrix).map((row, i) => `Row ${i + 1} of ${name} ${InWords(row)}`);
}

// Recovers the true arrow from a crooked, turned and noisy sensor, one step for each lesson of Matrices.
export class SensorProblem extends Problem
{
    // Costly to find, so it stays until the step or the numbers change.
    private view: { seed: number; place: number; start: View } | undefined;

    constructor()
    {
        super(text);
    }

    override StartView(): View
    {
        if (this.view?.seed !== this.Seed() || this.view.place !== this.Place())
            this.view = { seed: this.Seed(), place: this.Place(), start: StartViewOf(this.Numbers(), this.Place()) };
        return this.view.start;
    }

    override ReadOuts(): ReadOut[]
    {
        const results = this.Results().map((each) => ({ text: each, strong: true }));
        return this.Given().map((each): ReadOut => ({ text: each, strong: false })).concat(results);
    }

    override BuildScene(): Scene
    {
        const answered = this.Screen() !== "question";
        const poses = this.Place() === poseChoice && answered ? this.ShownPoses() : poseSets[0]!;
        return PictureOf(this.Numbers(), this.Place(), { draft: this.Draft(), answered, poses }, this.StartView());
    }

    protected override NumbersOf(seed: number): number[]
    {
        const { m, n, third, turn, ageing, noise, read, hidden, errors: along, sets } = DrawAll(seed);
        return [m, n, third, turn, ageing, noise, ...FromPoint(read), ...FromPoint(hidden), ...along, ...sets.flat()];
    }

    protected override MakeTasks(seed: number): Task[]
    {
        return MakeTasks(seed);
    }

    private Numbers(): Numbers
    {
        return DrawAll(this.Seed());
    }

    // The set that the learner chose. The answer "every set" shows a set that fails.
    private ShownPoses(): Columns
    {
        const task = this.Task();
        const chosen = task?.way === "pick" ? task.question.answers[this.Answers()[poseChoice]![0]!]!.text : "";
        return poseSets.find((set) => set.every((pose) => chosen.includes(InWords(pose)))) ?? poseSets[1]!;
    }

    // What the learner knows at the start of the step.
    private Given(): string[]
    {
        const numbers = this.Numbers();
        const both = BothMatrix(numbers);
        const reads = InWords(Multiply(both, numbers.hidden));
        switch (this.Place())
        {
            case reading:
            case mount:
                return ImagesOf(SensorMatrix(numbers), basis).map((image, i) => `S e${"₁₂₃"[i]} ${InWords(image)}`);
            case volume:
            case poseChoice:
                return Rows("A", both);
            case arrow:
                return [...Rows("A", both), `Reading ${reads}`];
            case fit:
                return [...FromPoint(NoisyReadings(numbers)).map((each, i) => `Pose ${InWords(poses[i]!)} gives ${FormatNumber(each)}`), `p ${InWords(NoisyReadings(numbers))}`];
            case errors:
                return Rows("E", ErrorMatrix(numbers.errors));
            default:
                return Rows("A", AgedMatrix(numbers));
        }
    }

    private Results(): string[]
    {
        const numbers = this.Numbers();
        if (this.Screen() !== "verdict")
            return this.Place() === fit ? [this.FitInWords()] : [];
        switch (this.Place())
        {
            case reading:
                return [`Reading ${InWords(Multiply(SensorMatrix(numbers), numbers.read))}`];
            case mount:
                return Rows("A", BothMatrix(numbers));
            case volume:
                return [`det A = ${FormatNumber(Determinant(BothMatrix(numbers)))}`];
            case arrow:
                return [`True arrow ${InWords(numbers.hidden)}`];
            case fit:
                return [this.FitInWords(), `q ${InWords(FittedReadings(ClosestFit(numbers)))}`];
            default:
                return [];
        }
    }

    private FitInWords(): string
    {
        return `r ${InWords(FittedReadings(this.Draft() as unknown as Fit))}`;
    }
}
