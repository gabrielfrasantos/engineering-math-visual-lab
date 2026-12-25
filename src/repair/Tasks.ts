import { SumInWords } from "../lesson/Format";
import type { ControlGroup } from "../lesson/Lesson";
import { type Answer, type Question, RightAnswer, Shuffle } from "../lesson/Question";
import { Random } from "../lesson/Random";
import type { Vector3 } from "../lesson/Scene";
import type { Judgement, OrderTask, PickTask, SetTask, Task } from "../problem/Task";
import { SamePoint } from "../shapes/Arrows";
import { FromPoint, InWords, ToPoint } from "../shapes/Place";
import { IsOn } from "../shapes/Plane";
import { DrawSlopes, PartsOnPlane, Reach, RecipeOutside, type Slopes, SumOfBoth, ToArrows, ToPlane, upright } from "./Arrows";
import { proof, proofGap } from "./Text";

const group: ControlGroup = { title: "w", names: ["x", "y", "z"], minimum: -2, maximum: 2, step: 0.5, matrix: false, visible: true };
const setPlace = 1;

function RecipeInWords(recipe: readonly number[]): string
{
    return InWords(ToPoint(recipe));
}

// The same seed for two steps would put their right answers at the same place.
function SeedOfStep(seed: number, place: number): number
{
    return (seed + place * 10007) >>> 0;
}

function MakePick(seed: number, place: number, lesson: string, title: string, prompt: string, unshuffled: Answer[], fact: string): PickTask
{
    const answers = Shuffle(unshuffled, SeedOfStep(seed, place));
    const question: Question = { seed, prompt, answers, right: RightAnswer(answers), fact };
    return { way: "pick", lesson, title, question };
}

// The app goes on from the answer of the learner when it makes every later question true.
export function CounterexampleAfter(slopes: Slopes, answer: readonly number[] | undefined): Vector3
{
    const w = ToPoint(answer ?? FromPoint(upright));
    const [alongU, alongV] = PartsOnPlane(w);
    return IsOn(ToPlane(slopes), w) && alongU !== 0 && alongV !== 0 ? w : SumOfBoth(slopes);
}

export function CounterexampleOf(seed: number, answers: readonly number[][]): Vector3
{
    return CounterexampleAfter(DrawSlopes(seed), answers[setPlace]);
}

function MakeStatement(seed: number): PickTask
{
    const prompt = "Someone claims: “Any three arrows reach every point in space.” Which “if … then” sentence says the same?\n" +
        "A recipe for a point is three numbers: how many times to go along u, along v and along w to reach it.";
    return MakePick(seed, 0, "implication", "Say the claim", prompt, [
        { text: "If u, v and w are arrows in space, then every point has a recipe.", misconception: "" },
        { text: "If every point has a recipe, then there are three arrows.", misconception: "This is the converse. The claim starts from the arrows, not from the recipes." },
        { text: "If u, v and w are arrows in space, then some point has a recipe.", misconception: "“Some point” promises one point. The claim promises every point." }
    ], "“Any three arrows” becomes the “if” part: u, v and w are arrows in space. “Every point” stays in the “then” part: every point has a recipe.");
}

function JudgeCounterexample(slopes: Slopes, values: readonly number[]): Judgement
{
    const plane = ToPlane(slopes);
    const w = ToPoint(values);
    const sumOfBoth = `w = u + v = ${InWords(SumOfBoth(slopes))}`;
    if (!IsOn(plane, w))
    {
        const recipe = RecipeOutside(plane, w);
        const reached = `The recipe ${RecipeInWords(recipe)} reaches ${InWords(Reach(ToArrows(slopes, w), recipe))}.`;
        return { right: false, verdict: "Wrong. Your w leaves the plane of u and v, so the three arrows reach every point. " + reached + " This point is outside the plane.",
            notes: [`A counterexample is ${sumOfBoth}: it stays in the plane. The next steps use it.`] };
    }

    const sum = SumInWords(PartsOnPlane(w), ["u", "v"]);
    const notes = SamePoint(CounterexampleAfter(slopes, values), w) ? [] : [`The next steps use ${sumOfBoth}.`];
    const reason = sum === "" ? "w is zero, so it adds no point." : `w = ${sum}, so every recipe stays in the plane of u and v.`;
    return { right: true, verdict: `Right. ${reason} The point ${InWords(upright)} is outside this plane and has no recipe.`, notes };
}

function MakeCounterexample(slopes: Slopes): SetTask
{
    const { u, v } = ToArrows(slopes, upright);
    const prompt = `The claim is false. u is ${InWords(u)} and v is ${InWords(v)}. Set w so that u, v and w are a counterexample.`;
    return { way: "set", lesson: "quantifier", title: "Break the claim", prompt, group, start: FromPoint(upright), judge: (values) => JudgeCounterexample(slopes, values) };
}

function MakeRemains(seed: number, w: Vector3): PickTask
{
    const sum = SumInWords(PartsOnPlane(w), ["u", "v"]);
    return MakePick(seed, 2, "axioms", "Keep what is true", `Here w is ${InWords(w)}. These three arrows do not reach every point. What is still true for the points that they reach?`, [
        { text: "They are a vector space. Sums and multiples stay among them.", misconception: "" },
        { text: "They are no vector space, because points are missing.", misconception: "A vector space does not have to fill space." },
        { text: "They are a vector space with three dimensions, because there are three arrows.", misconception: `w = ${sum}, so w adds no direction to u and v.` }
    ], "The points are the plane of u and v, and this plane contains the origin. It is a vector space with two dimensions. In the scene, p = −u, q = −v and their sum p + q stay on it.");
}

function MakeHypothesis(seed: number, w: Vector3): PickTask
{
    const parts = PartsOnPlane(w);
    const other = RecipeInWords([...parts, -1]);
    return MakePick(seed, 3, "proofs", "Repair the claim", `The claim needs a hypothesis that rejects w = ${InWords(w)}. Which hypothesis repairs the claim, and asks for no more than it needs?`, [
        { text: "Only the recipe (0, 0, 0) reaches the origin.", misconception: "" },
        { text: "No arrow is zero.", misconception: "In the counterexample no arrow is zero, and the claim still fails." },
        { text: "No two arrows are on one line.", misconception: "In the counterexample no two arrows are on one line, and the claim still fails." },
        { text: "The arrows are perpendicular, and none is zero.", misconception: `This asks for more than the claim needs. u, v and ${InWords(upright)} are not all perpendicular, and they reach every point.` }
    ], `In the counterexample, the recipe ${other} reaches the origin too, so “only (0, 0, 0)” rejects it. ` +
        "If another recipe reaches the origin, one arrow is made of the other two and adds no point. So the claim needs all of this hypothesis. The next step proves that it is enough.");
}

// Never the right order.
function StartOrder(seed: number): number[]
{
    const random = new Random(SeedOfStep(seed, 4));
    const order = proof.map((_, line) => line);
    do
        for (let i = order.length - 1; i > 0; --i)
        {
            const j = random.Below(i + 1);
            [order[i], order[j]] = [order[j]!, order[i]!];
        }
    while (order.every((line, i) => line === i));
    return order;
}

function MakeProof(seed: number): OrderTask
{
    const prompt = "The repaired claim says: if only the recipe (0, 0, 0) reaches the origin, every point has a recipe. Put the lines of its proof in order.";
    return { way: "order", lesson: "proofs", title: "Order the proof", prompt, lines: proof, start: StartOrder(seed), gap: proofGap };
}

function MakeCorollary(seed: number): PickTask
{
    const prompt = "The repaired claim is now a theorem: if only the recipe (0, 0, 0) reaches the origin, every point has a recipe. " +
        "What follows at once from it and the lemma of two recipes? The lesson “Three ways to prove” has this lemma.";
    return MakePick(seed, 5, "corollary", "Draw the corollary", prompt, [
        { text: "Every point has exactly one recipe.", misconception: "" },
        { text: "Every point has many recipes.", misconception: "You took “a recipe” for “more than one recipe”." },
        { text: "The three arrows are perpendicular.", misconception: `The hypothesis does not say that. u, v and ${InWords(upright)} meet it and are not all perpendicular.` },
        { text: "Any three arrows reach every point.", misconception: "You dropped the hypothesis. A corollary needs the hypothesis of its theorem." }
    ], "The theorem gives each point a recipe. By the lemma, two different recipes for one point lead to a recipe that is not all zero and reaches the origin. The hypothesis forbids that, so every point has exactly one recipe.");
}

export function MakeTasks(seed: number, answers: readonly number[][]): Task[]
{
    const slopes = DrawSlopes(seed);
    const w = CounterexampleOf(seed, answers);
    return [MakeStatement(seed), MakeCounterexample(slopes), MakeRemains(seed, w), MakeHypothesis(seed, w), MakeProof(seed), MakeCorollary(seed)];
}
