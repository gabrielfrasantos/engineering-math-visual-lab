import { DrawNumbers, Pick } from "../lesson/Draw";
import { FormatDigits, FormatNumber } from "../lesson/Format";
import { type Answer, type PosedQuestion, RightAnswer, Shuffle } from "../lesson/Question";
import { Opposite, Random } from "../lesson/Random";
import { basis, Dot, Scale, Size } from "../shapes/Arrows";
import { type Columns, FromColumns } from "../shapes/Matrix";
import { DrawFlatArrows } from "../shapes/Perpendicular";
import { InWords } from "../shapes/Place";
import { AngleBetween, FromImages, FromState, type Pair, pairs, SlantedPairs, type State } from "./Frame";
import { Disturb, DrawAxisArrows, DrawEvenArrows, DrawPerpendicular, DrawPlacedSlant, IsReadable, Reflect, Skew, startImages, ToTriple } from "./Images";
import { arrowNames } from "./Scene";

export const largestEntry = 3;

function ToPosed(state: State, seed: number, prompt: string, answers: Answer[], fact: string): PosedQuestion
{
    return { values: FromState(state), question: { seed, prompt, answers, right: RightAnswer(answers), fact } };
}

function AngleInWords(angle: number): string
{
    return `${FormatDigits(angle, 1)}°`;
}

// The turn that fits this matrix is 22.5°.
export const startState: State = { turn: 0, matrix: FromColumns(startImages), arrows: basis };

export function PosePrediction(seed: number): PosedQuestion
{
    const images = DrawNumbers(seed, DrawPlacedSlant, () => true, startImages);
    const angle = AngleBetween(images[0], images[1]);
    const answers = Shuffle([
        { text: "At no turn.", misconception: "You took one pair of arrows for every pair." },
        { text: "At some turn between 0° and 90°.", misconception: "" },
        { text: "At every turn after the start.", misconception: "You turned “some” into “every”." }
    ], seed);
    answers.push({ text: "Nobody can tell without a test of each turn.", misconception: "You asked for more than you need. The angles at the start and at the end decide it." });
    return ToPosed({ turn: 0, matrix: FromColumns(images), arrows: basis }, seed,
        `${Sends(basis, images)} The angle between A u and A v is ${AngleInWords(angle)}. A w is perpendicular to both. Now u and v turn together about w, by up to 90°. At which turn are A u and A v perpendicular?`,
        answers, `After 90°, u is in the old place of v, and v points against the old u. So the angle goes from ${AngleInWords(angle)} to ${AngleInWords(180 - angle)}. It changes without jumps, so it is 90° on the way.`);
}

function Sends(arrows: Columns, images: Columns): string
{
    const [first, second, third] = arrows.map((arrow, i) => `${arrowNames[i]} ${InWords(arrow)} to ${InWords(images[i]!)}`);
    return `The matrix A sends ${first}, ${second} and ${third}.`;
}

function DotName([i, j]: Pair): string
{
    return `(A ${arrowNames[i]}) · (A ${arrowNames[j]})`;
}

type Four = readonly [string, string, string, string];

// The right answer is the one at this place.
function ToAnswers(texts: Four, misconceptions: Four, right: number): Answer[]
{
    return texts.map((text, i) => ({ text, misconception: i === right ? "" : misconceptions[i]! }));
}

function PoseBasis(images: Columns, seed: number, question: string, answers: Answer[], fact: string): PosedQuestion
{
    return ToPosed({ turn: 0, matrix: FromColumns(images), arrows: basis }, seed, `${Sends(basis, images)} ${question}`, answers, fact);
}

export type Count = 0 | 1 | 2 | 3;

// How many pairs of images are perpendicular.
function CountPairs(images: Columns): number
{
    return pairs.length - SlantedPairs(images).length;
}

function DrawCount(random: Random, count: Count): Columns
{
    const drawn = DrawPerpendicular(random);
    const lost = random.Below(3) === 0 ? random.Below(3) : undefined;
    let images = ToTriple(drawn.map((image, i) => (i === lost ? Scale(0, image) : image)));
    for (let i = count; i < 3; ++i)
        images = Disturb(random, images);
    return images;
}

export const fixedCounts: Record<Count, Columns> = {
    0: [{ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 1, y: 1, z: 1 }],
    1: [{ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 1, z: 1 }],
    2: [{ x: 1, y: 0, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }],
    3: [{ x: 1, y: 1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 0, y: 0, z: 0 }]
};

function AskCount(seed: number, random: Random): PosedQuestion
{
    const count = Pick<Count>(random, [0, 1, 2, 3, 3]);
    const images = DrawNumbers(seed, (each) => DrawCount(each, count), (drawn) => CountPairs(drawn) === count && IsReadable(drawn), fixedCounts[count]);
    const hasZero = images.some((image) => Size(image) === 0);
    // The zero arrow is in two of the pairs.
    const tooFew = (each: number) => (hasZero && each === count - 2 ? "You left out the zero arrow." : "You missed a pair with the dot product 0.");
    const tooMany = "You counted a pair whose dot product is not 0.";
    const misconceptions = [0, 1, 2, 3].map((each) => (each < count ? tooFew(each) : tooMany)) as unknown as Four;
    const [first, second, third] = pairs.map((pair) => `${DotName(pair)} is ${FormatNumber(Dot(images[pair[0]], images[pair[1]]))}`);
    const zero = hasZero ? " The zero arrow counts as perpendicular to every arrow." : "";
    const result = count === 3 ? "So u, v and w stay perpendicular." : "So u, v and w do not stay perpendicular. The claim promises that some other three do.";
    return PoseBasis(images, seed, "How many of the three pairs of images are perpendicular?",
        ToAnswers(["None.", "One.", "Two.", "All three."], misconceptions, count), `${first}, ${second} and ${third}.${zero} ${result}`);
}

// Which three perpendicular arrows stay perpendicular.
export type Kind = "every" | "these" | "others";

export function KindOf(images: Columns): Kind
{
    if (CountPairs(images) < 3)
        return "others";
    const [u, v, w] = images.map((image) => Dot(image, image)) as [number, number, number];
    return Math.abs(u - v) + Math.abs(u - w) < 1e-9 ? "every" : "these";
}

function DrawKind(random: Random, kind: Kind): Columns
{
    if (kind === "these")
        return DrawPerpendicular(random);

    if (kind === "others" && random.Below(2) === 0)
        return Disturb(random, DrawPerpendicular(random));

    // Equal lengths alone must not mean "every".
    const factor = Pick(random, [0.5, 1, 1.5]);
    const even = ToTriple((kind === "every" ? Pick(random, [DrawAxisArrows, DrawEvenArrows, DrawEvenArrows]) : DrawEvenArrows)(random).map((image) => Scale(factor, image)));
    return kind === "every" ? even : Reflect(random, even);
}

export const fixedKinds: Record<Kind, Columns> = {
    every: [{ x: 0, y: 2, z: 0 }, { x: -2, y: 0, z: 0 }, { x: 0, y: 0, z: 2 }],
    these: [{ x: 0, y: 2, z: 0 }, { x: -1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }],
    others: [{ x: 0, y: 2, z: 0 }, { x: -1, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }]
};

function KindFact(images: Columns, kind: Kind): string
{
    const [slanted] = SlantedPairs(images);
    if (slanted !== undefined)
        return `${DotName(slanted)} is ${FormatNumber(Dot(images[slanted[0]], images[slanted[1]]))}, so these three do not stay perpendicular. The claim promises that some three do.`;
    if (kind === "every")
        return `The images are perpendicular, and each one has the length ${FormatNumber(Size(images[0]))}. So A stretches every arrow by the same factor and keeps every right angle.`;

    const squares = images.map((image) => Dot(image, image));
    const [i, j] = pairs.find(([a, b]) => Math.abs(squares[a]! - squares[b]!) > 1e-9)!;
    const [first, second] = [arrowNames[i], arrowNames[j]];
    return `The images are perpendicular, but their lengths differ. ${first} + ${second} and ${first} − ${second} are perpendicular too. ` +
        `Their images have the dot product ${FormatNumber(squares[i]!)} − ${FormatNumber(squares[j]!)} = ${FormatNumber(squares[i]! - squares[j]!)}, so they do not stay perpendicular.`;
}

function AskKind(seed: number, random: Random): PosedQuestion
{
    const kinds = ["every", "these", "others"] as const;
    const kind = Pick<Kind>(random, kinds);
    const images = DrawNumbers(seed, (each) => DrawKind(each, kind), (drawn) => KindOf(drawn) === kind && IsReadable(drawn), fixedKinds[kind]);
    const untested = "You did not test the images for right angles.";
    const misconceptions: Four = [
        kind === "these" ? "You did not compare the lengths of the images." : untested,
        kind === "every" ? "You did not compare the lengths of the images." : untested,
        "You found a dot product other than 0, but all three are 0.",
        "The claim promises three such arrows for every matrix."
    ];
    const texts: Four = ["Every three.", "u, v and w, but not every three.", "Not u, v and w, but some other three.", "No three."];
    return PoseBasis(images, seed, "Which three perpendicular arrows stay perpendicular?", ToAnswers(texts, misconceptions, kinds.indexOf(kind)), KindFact(images, kind));
}

interface Stretching
{
    arrows: Columns;
    images: Columns;
}

function FactorsOf({ arrows, images }: Stretching): [number, number, number]
{
    const factor = (i: 0 | 1 | 2) => Size(images[i]) / Size(arrows[i]);
    return [factor(0), factor(1), factor(2)];
}

// The place of the arrow with the largest factor. 3 when the longest axis of the stretched ball is between two of the arrows.
export type Longest = 0 | 1 | 2 | 3;

// The images are perpendicular, or one pair is not and the third image is the longest axis, or no given arrow has it.
export type Case = "perpendicular" | "third" | "none";

function DrawStretching(random: Random, wanted: Case): Stretching
{
    const place = random.Below(3);
    const flat = DrawFlatArrows(random);
    const images = DrawPerpendicular(random);
    const arrows = ToTriple([0, 1, 2].map((i) => flat[(i + place) % 3]!));
    if (wanted === "perpendicular")
        return { arrows, images };

    const factors = FactorsOf({ arrows, images });
    return { arrows, images: Skew(random, images, wanted === "third" ? factors.indexOf(Math.max(...factors)) : random.Below(3)) };
}

// Of all arrows in the plane of the pair, for any angle between its images.
function LargestInPlane({ arrows, images }: Stretching, [i, j]: Pair): number
{
    const [a, b] = [Scale(1 / Size(arrows[i]), images[i]), Scale(1 / Size(arrows[j]), images[j])];
    return Math.sqrt((Dot(a, a) + Dot(b, b) + Math.hypot(Dot(a, a) - Dot(b, b), 2 * Dot(a, b))) / 2);
}

function OutsideOf([i, j]: Pair): 0 | 1 | 2
{
    return 3 - i - j as 0 | 1 | 2;
}

const clearly = 1.1;

// The largest factor is far enough from the others for a decision on paper.
export function LongestOf(stretching: Stretching): Longest | undefined
{
    const factors = FactorsOf(stretching);
    const [first, second] = [...factors].sort((a, b) => b - a) as [number, number, number];
    const slanted = SlantedPairs(stretching.images);
    if (slanted.length === 0)
        return first > clearly * second ? factors.indexOf(first) as Longest : undefined;
    if (slanted.length > 1)
        return undefined;

    const [pair] = slanted as [Pair];
    if (factors[OutsideOf(pair)] > clearly * LargestInPlane(stretching, pair))
        return OutsideOf(pair);
    return pair.some((i) => factors[i] === first) ? 3 : undefined;
}

export function CaseOf(stretching: Stretching): Case | undefined
{
    const longest = LongestOf(stretching);
    if (longest === undefined || longest === 3)
        return longest && "none";
    return SlantedPairs(stretching.images).length === 0 ? "perpendicular" : "third";
}

const flatArrows: Columns = [{ x: 1, y: 1, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 0, y: 0, z: 1 }];
export const fixedStretchings: Record<Case, Stretching> = {
    perpendicular: { arrows: flatArrows, images: [{ x: 0, y: 1, z: 0 }, { x: 1, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }] },
    third: { arrows: flatArrows, images: [{ x: 0, y: 1, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 0, z: 2 }] },
    none: { arrows: flatArrows, images: [{ x: 0, y: 2, z: 0 }, { x: 1, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }] }
};

function LongestFact(stretching: Stretching, longest: Longest): string
{
    const [slanted] = SlantedPairs(stretching.images);
    const factors = FactorsOf(stretching);
    if (slanted !== undefined)
    {
        const [i, j] = slanted;
        const other = OutsideOf(slanted);
        const [first, second, outside] = [arrowNames[i], arrowNames[j], arrowNames[other]];
        const start = `${DotName(slanted)} is ${FormatNumber(Dot(stretching.images[i], stretching.images[j]))}, not 0. So A ${first} and A ${second} lie on no axis. A ${outside} is perpendicular to both, so it lies on an axis. `;
        const factor = `the factor |A ${outside}| / |${outside}| is ${FormatNumber(factors[other])}`;
        return start + (longest === 3 ? `But ${factor}, and some arrow in the plane of ${first} and ${second} has a larger one.`
            : `In the plane of ${first} and ${second}, the largest factor is ${FormatNumber(LargestInPlane(stretching, slanted))}, and ${factor}.`);
    }
    const [first, second, third] = factors.map(FormatNumber);
    return `The images are perpendicular, so they lie on the axes of the stretched ball. The factors |A u| / |u|, |A v| / |v| and |A w| / |w| are ${first}, ${second} and ${third}. The largest one belongs to ${arrowNames[longest as 0 | 1 | 2]}.`;
}

function LongestMisconceptions(images: Columns, longest: Longest): Four
{
    const sizes = images.map(Size);
    const [slanted] = SlantedPairs(images);
    const named = arrowNames.map((_, i): string =>
    {
        if (slanted?.some((each) => each === i))
            return "You did not test the images for right angles.";
        return sizes[i]! > sizes[longest]! ? "You compared the lengths of the images only. Divide each one by the length of its arrow." : "Another arrow has a larger factor.";
    });
    const none = slanted === undefined ? "All three dot products of the images are 0, so the images lie on the axes."
        : `Only one pair of images is not perpendicular. The third image, A ${arrowNames[OutsideOf(slanted)]}, lies on an axis.`;
    return [...named, none] as unknown as Four;
}

function AskLongest(seed: number, random: Random): PosedQuestion
{
    // One slanted pair alone must not mean "none", and each line is right as often as "none".
    const wanted = Pick<Case>(random, ["perpendicular", "perpendicular", "perpendicular", "third", "third", "third", "none", "none"]);
    const stretching = DrawNumbers(seed, (each) => DrawStretching(each, wanted), (drawn) => CaseOf(drawn) === wanted && IsReadable(drawn.images), fixedStretchings[wanted]);
    const longest = LongestOf(stretching)!;
    const { arrows, images } = stretching;
    const texts: Four = ["On the line of A u.", "On the line of A v.", "On the line of A w.", "On none of these lines."];
    return ToPosed({ turn: 0, matrix: FromImages(arrows, images), arrows }, seed,
        `${Sends(arrows, images)} u, v and w are perpendicular. A stretches the ball of radius 1. Where is the longest axis of the stretched ball?`,
        ToAnswers(texts, LongestMisconceptions(images, longest), longest), LongestFact(stretching, longest));
}

export function PoseCheck(seed: number): PosedQuestion
{
    const random = new Random(Opposite(seed));
    return Pick(random, [AskCount, AskKind, AskLongest])(seed, random);
}
