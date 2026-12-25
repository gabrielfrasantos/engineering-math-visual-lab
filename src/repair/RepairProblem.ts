import type { ReadOut } from "../lesson/Lesson";
import type { Scene, Vector3, View } from "../lesson/Scene";
import { Problem } from "../problem/Problem";
import type { Task } from "../problem/Task";
import { Add, Scale } from "../shapes/Arrows";
import { InWords, ToPoint } from "../shapes/Place";
import { IsOn } from "../shapes/Plane";
import { type Arrows, DrawSlopes, PartsOnPlane, Reach, type Recipe, RecipeOutside, ToArrows, ToPlane, upright } from "./Arrows";
import { BuildScene, type Parts, StartViewOf } from "./Scene";
import { CounterexampleOf, MakeTasks } from "./Tasks";
import { text } from "./Text";

const [statement, counterexample, remains, hypothesis, proof] = [0, 1, 2, 3, 4];
// The point p of the proof. Its first two numbers lead to the crossing q.
const recipeOfPoint: Recipe = [-1, 0.5, 1];

interface Picture extends Parts
{
    results: string[];
}

// Repairs "Any three arrows reach every point in space", one step for each lesson of Foundations.
export class RepairProblem extends Problem
{
    constructor()
    {
        super(text);
    }

    override StartView(): View
    {
        return StartViewOf(ToPlane(DrawSlopes(this.Seed())));
    }

    override ReadOuts(): ReadOut[]
    {
        const { u, v, w } = this.Arrows();
        const results = this.Picture().results.map((each) => ({ text: each, strong: true }));
        return [["u", u], ["v", v], ["w", w]].map(([name, arrow]) => ({ text: `${name as string} ${InWords(arrow as Vector3)}`, strong: false })).concat(results);
    }

    override BuildScene(): Scene
    {
        return BuildScene(this.Arrows(), this.StartView(), this.Picture());
    }

    protected override NumbersOf(seed: number): number[]
    {
        return [...DrawSlopes(seed)];
    }

    protected override MakeTasks(seed: number, answers: readonly number[][]): Task[]
    {
        return MakeTasks(seed, answers);
    }

    private Arrows(): Arrows
    {
        const slopes = DrawSlopes(this.Seed());
        switch (this.Place())
        {
            case counterexample:
                return ToArrows(slopes, ToPoint(this.Draft()));
            case remains:
            case hypothesis:
                return ToArrows(slopes, CounterexampleOf(this.Seed(), this.Answers()));
            default:
                return ToArrows(slopes, upright);
        }
    }

    private Picture(): Picture
    {
        const answered = this.Screen() !== "question";
        switch (this.Place())
        {
            case statement:
                return { results: [] };
            case counterexample:
                return answered ? this.CounterexamplePicture() : { path: true, results: [] };
            case remains:
                return this.RemainsPicture(answered);
            case hypothesis:
                return this.HypothesisPicture(answered);
            case proof:
                return answered ? this.PointPicture(false) : { results: [] };
            default:
                return this.PointPicture(answered);
        }
    }

    private CounterexamplePicture(): Picture
    {
        const arrows = this.Arrows();
        const plane = ToPlane(DrawSlopes(this.Seed()));
        if (IsOn(plane, arrows.w))
            return { plane: true, points: [{ name: "no recipe", at: upright }], results: [`The point ${InWords(upright)} has no recipe.`] };

        const route = RecipeOutside(plane, arrows.w);
        const at = Reach(arrows, route);
        return { plane: true, route, points: [{ name: "reached", at }], results: [`Recipe ${InWords(ToPoint(route))} reaches the point ${InWords(at)}.`] };
    }

    private RemainsPicture(answered: boolean): Picture
    {
        if (!answered)
            return { plane: true, results: [] };

        const { u, v } = this.Arrows();
        const [p, q] = [Scale(-1, u), Scale(-1, v)] as const;
        const sum = Add(p, q);
        return { plane: true, points: [{ name: "p", at: p }, { name: "q", at: q }, { name: "p + q", at: sum }], results: [`p ${InWords(p)}`, `q ${InWords(q)}`, `p + q ${InWords(sum)}`] };
    }

    private HypothesisPicture(answered: boolean): Picture
    {
        if (!answered)
            return { plane: true, results: [] };

        const parts = PartsOnPlane(this.Arrows().w);
        return { plane: true, route: [...parts, -1], results: [`Recipe ${InWords(ToPoint([...parts, -1]))} reaches the origin.`] };
    }

    private PointPicture(route: boolean): Picture
    {
        const arrows = this.Arrows();
        const [alongU, alongV] = recipeOfPoint;
        const [p, q] = [Reach(arrows, recipeOfPoint), Reach(arrows, [alongU, alongV, 0])] as const;
        const beyond = Scale(0.6, arrows.w);
        return {
            plane: true,
            points: [{ name: "p", at: p }, { name: "q", at: q }],
            line: { from: Add(q, Scale(-1, beyond)), to: Add(p, beyond) },
            ...(route ? { route: recipeOfPoint } : {}),
            results: [`p ${InWords(p)}`, `q ${InWords(q)}`, `Recipe of p ${InWords(ToPoint(recipeOfPoint))}`]
        };
    }
}
