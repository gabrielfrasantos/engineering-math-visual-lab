import { DrawNumbers, Pick } from "../lesson/Draw";
import { type Answer, type PosedQuestion, RightAnswer } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { FromPoint, InWords } from "../shapes/Place";
import { Add, Scale } from "../shapes/Arrows";
import { IsZero, Reach, type Recipe, ToRoutes } from "./Recipes";

interface Numbers
{
    first: Recipe;
    swap: number;
    build: readonly [number, number];
    lift: number;
}

export const lifted = 0.9;
const smallestWay = 0.3;
// Farther points are outside the start view.
const largestWay = 2.1;

const fallback: Numbers = { first: { x: 1, y: 0, z: 1 }, swap: 1, build: [1, 1], lift: 0 };
export const startValues: readonly number[] = ToValues(fallback);

function ToValues({ first, swap, build, lift }: Numbers): number[]
{
    return [...FromPoint(first), swap, ...build, lift];
}

function DrawRecipe(random: Random, sizes: readonly [number, ...number[]]): Recipe
{
    return { x: Pick(random, sizes), y: Pick(random, sizes), z: Pick(random, sizes) };
}

function Draw(random: Random): Numbers
{
    return { first: DrawRecipe(random, [-1, 0, 1, 2]), swap: Pick(random, [1, 2]), build: [Pick(random, [-1, 1]), Pick(random, [-1, 1])], lift: 0 };
}

// Both recipes reach a point off the origin and inside the start view. Their sum then misses the origin too.
function IsClear(numbers: Numbers): boolean
{
    const { arrows, first, second } = ToRoutes(ToValues(numbers));
    return [first, second].every((recipe) =>
    {
        const { x, y, z } = Reach(arrows, recipe);
        const way = Math.hypot(x, y, z);
        return way >= smallestWay && way <= largestWay;
    });
}

function ToPosed(numbers: Numbers, seed: number, prompt: string, answers: Answer[], fact: string): PosedQuestion
{
    return { values: ToValues(numbers), question: { seed, prompt, answers, right: RightAnswer(answers), fact }, breaks: numbers.lift > 0 };
}

const recipeWords = "A recipe says how many times to go along each of three arrows. ";

export function PosePrediction(seed: number): PosedQuestion
{
    const numbers = DrawNumbers(seed, Draw, IsClear, fallback);
    const { first, second, loop } = ToRoutes(ToValues(numbers));
    const [one, two, difference] = [first, second, loop].map(InWords);
    const prompt = `${recipeWords}The arrows are u, v and w. The recipes ${one} and ${two} reach the same point. This point is not the origin. The recipe (0, 0, 0) reaches the origin. Which other recipe must reach it too?`;
    return ToPosed(numbers, seed, prompt, [
        { text: `${InWords(Add(first, second))}.`, misconception: "You added the recipes. The sum goes twice as far as the point." },
        { text: `${difference}.`, misconception: "" },
        { text: "No other recipe.", misconception: "You missed the way back. Two ways to one point make a loop." },
        { text: "Nobody can tell without the numbers of u, v and w.", misconception: "You asked for more than you need. The two recipes are enough." }
    ], `Go to the point with ${two} and back with ${one}. You are at the origin again. Together, this is ${two} − ${one} = ${difference}.`);
}

type Way = "direct" | "contrapositive" | "contradiction" | "converse";

const ways: Record<Way, { answer: string; misconception: string }> = {
    direct: { answer: "The claim, directly.", misconception: "You took it for a direct proof. That supposes statement 1 alone and reaches statement 3." },
    contrapositive: { answer: "The claim, by contrapositive.", misconception: "You took it for the contrapositive. That supposes statement 4 alone and reaches statement 2." },
    contradiction: { answer: "The claim, by contradiction.", misconception: "You took it for a proof by contradiction. That supposes statements 1 and 4." },
    converse: { answer: "Not the claim. It proves the converse.", misconception: "You took it for the converse. A proof of the converse supposes statement 3." }
};

interface Proof
{
    way: Way;
    course: string;
    fact: string;
}

const converseFact = "The converse is true for recipes, but it is another claim.";

const oneSupposed: readonly [Proof, ...Proof[]] = [
    { way: "direct", course: "supposes statement 1 and reaches statement 3", fact: "It supposes the “if” part and reaches the “then” part." },
    { way: "contrapositive", course: "supposes statement 4 and reaches statement 2", fact: "It supposes that the “then” part is false and reaches that the “if” part is false." },
    { way: "converse", course: "supposes statement 3 and reaches statement 1", fact: `It supposes the “then” part and reaches the “if” part. ${converseFact}` }
];

const twoSupposed: readonly [Proof, ...Proof[]] = [
    { way: "contradiction", course: "supposes statements 1 and 4 and reaches something impossible", fact: "It supposes that the “if” part is true and the “then” part is false. This is impossible, so the claim is true." },
    { way: "converse", course: "supposes statements 3 and 2 and reaches something impossible", fact: `It supposes that the “then” part is true and the “if” part is false. This proves the converse by contradiction. ${converseFact}` }
];

const statements = [
    "Claim: “If statement 1 is true, statement 3 is true.”",
    "Statement 1: Two different recipes reach the same point.",
    "Statement 2: No two different recipes reach the same point.",
    "Statement 3: A recipe that is not all zero reaches the origin.",
    "Statement 4: Only the recipe (0, 0, 0) reaches the origin."
].join("\n");

function AskWay(seed: number, random: Random): PosedQuestion
{
    const { way, course, fact } = Pick(random, random.Below(5) < 3 ? oneSupposed : twoSupposed);
    const answers = (Object.keys(ways) as Way[]).map((each): Answer => ({ text: ways[each].answer, misconception: each === way ? "" : ways[each].misconception }));
    return ToPosed(DrawNumbers(seed, Draw, IsClear, fallback), seed, `${recipeWords}\n${statements}\nA proof ${course}. What does it prove?`, answers, `${fact} The scene shows two recipes for one point.`);
}

// The first recipe of the scene is twice the recipe of the question.
interface Doubled
{
    half: Recipe;
    numbers: Numbers;
}

function DrawHalf(random: Random): Recipe
{
    return { x: Pick(random, [-1, -0.5, 0, 0.5, 1]), y: Pick(random, [-1, -0.5, 0, 0.5, 1]), z: Pick(random, [-1, -0.5, 0.5, 1]) };
}

// From ±1 to ±2 and back. The sign stays, so it does not tell a doubled number from another one.
function StepOf(times: number): number
{
    return Math.abs(times) === 1 ? times : -times / 2;
}

function DrawDoubled(random: Random, equal: boolean, lift: number): Doubled
{
    const half = DrawHalf(random);
    const first = Scale(2, half);
    const swap = random.Below(4) === 0 ? Pick(random, [-1, 1]) : -StepOf(first.z);
    const side = () => Pick(random, [-1, 0, 1]);
    const keepSign = (times: number) => random.Below(2) * StepOf(times) / swap;
    const build: [number, number] = equal || random.Below(4) === 0 ? [side(), side()] : [keepSign(first.x), keepSign(first.y)];
    return { half, numbers: { first, swap: equal ? 0 : swap, build, lift } };
}

const largestTimes = 2;
const doubledFallback: Recipe = { x: 0.5, y: 0, z: 0.5 };

function PickDoubled(seed: number, equal: boolean, lift: number): Doubled
{
    const other: Doubled = { half: doubledFallback, numbers: { first: Scale(2, doubledFallback), swap: equal ? 0 : -1, build: [0, -1], lift } };
    const Accept = ({ numbers }: Doubled) =>
    {
        const { arrows, second } = ToRoutes(ToValues(numbers));
        // An arrow w of length 0 would reach the origin alone. A second recipe with a larger number, or without w, is never a doubled one.
        return IsClear(numbers) && !IsZero(arrows.w) && second.z !== 0 && FromPoint(second).every((times) => Math.abs(times) <= largestTimes);
    };
    return DrawNumbers(seed, (random) => DrawDoubled(random, equal, lift), Accept, other);
}

const notDoubled = "You did not double the recipe and compare number by number.";

// Uses the lemma: two recipes for the point twice as far.
function AskDouble(seed: number, random: Random): PosedQuestion
{
    const equal = random.Below(2) === 0;
    const { half, numbers } = PickDoubled(seed, equal, equal ? lifted : 0);
    const { first, second, loop } = ToRoutes(ToValues(numbers));
    const [once, twice, other] = [half, first, second].map(InWords);
    const prompt = `${recipeWords}The recipe ${once} reaches a point. The recipe ${other} reaches the point twice as far out, in the same direction. Does this prove that a recipe that is not all zero reaches the origin?`;
    const fact = equal ? `It is one recipe for one point, and the difference is (0, 0, 0). The scene shows ${twice} as its first recipe, and arrows for which only (0, 0, 0) reaches the origin.`
        : `It reaches the second point too. ${other} − ${twice} = ${InWords(loop)} is not all zero and reaches the origin. The scene shows ${twice} as its first recipe.`;
    return ToPosed(numbers, seed, prompt, [
        { text: `Yes. ${once}, doubled, and ${other} are two ways to one point.`, misconception: equal ? notDoubled : "" },
        { text: `No. ${once}, doubled, is ${other}.`, misconception: equal ? "" : notDoubled },
        { text: "No. The two recipes reach different points.", misconception: "You did not double the recipe. Twice a recipe reaches twice as far, so both reach that point." }
    ], `Twice ${once} is ${twice}. ${fact}`);
}

// Uses the contrapositive: without a loop, different recipes reach different points.
function AskAlone(seed: number, random: Random): PosedQuestion
{
    const equal = random.Below(2) === 0;
    const { half, numbers } = PickDoubled(seed, equal, lifted);
    const { first, second, loop } = ToRoutes(ToValues(numbers));
    const [once, twice, other] = [half, first, second].map(InWords);
    const prompt = `${recipeWords}For these arrows, only (0, 0, 0) reaches the origin. The recipe ${once} reaches a point. Does the recipe ${other} reach the point twice as far out, in the same direction?`;
    const fact = equal ? "Twice a recipe reaches twice as far."
        : `If ${other} reached the same point as ${twice}, the difference ${InWords(loop)} would reach the origin. Only (0, 0, 0) does.`;
    return ToPosed(numbers, seed, prompt, [
        { text: "Yes.", misconception: equal ? "" : notDoubled },
        { text: "No.", misconception: equal ? notDoubled : "" },
        { text: "Nobody can tell without the numbers of the three arrows.", misconception: "You asked for more than you need. Here each point has at most one recipe." }
    ], `Twice ${once} is ${twice}. ${fact} The scene shows ${twice} as its first recipe.`);
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskWay, AskDouble, AskAlone])(seed, random);
}
