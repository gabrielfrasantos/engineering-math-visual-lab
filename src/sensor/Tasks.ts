import { FormatDigits, FormatNumber, SumInWords, ToFactor } from "../lesson/Format";
import type { ControlGroup } from "../lesson/Lesson";
import type { Vector3 } from "../lesson/Scene";
import { MakeOrderedPick, MakePick } from "../problem/Pick";
import type { Judgement, PickTask, SetTask, Task } from "../problem/Task";
import { basis, Dot, SamePoint, Size } from "../shapes/Arrows";
import { Determinant, ImagesInWords, type Matrix, Multiply, RowsInWords, ToColumns } from "../shapes/Matrix";
import { FromPoint, InWords, ToPoint } from "../shapes/Place";
import { ClosestFit, ErrorsOf, type Fit, NoisyReadings, OnlyMiss, poses, SumOfSquares } from "./Fit";
import { AgedMatrix, BestSet, BothMatrix, ConditionOf, DrawAll, farthest, MountMatrix, type Numbers, SensorMatrix, type Three } from "./Numbers";
import { ErrorMatrix, keptDirections, poseSets, squareArrows, squareNames } from "./Facts";

const plain = { matrix: false, visible: true };
const arrowNames = ["x", "y", "z"];

function ArrowGroup(title: string): ControlGroup
{
    return { title, names: arrowNames, minimum: -farthest, maximum: farthest, step: 0.5, ...plain };
}

function InTurn([first, second, third]: readonly string[]): string
{
    return `${first}, ${second} and ${third}`;
}

// The first line whose result the answer gives, or the last line.
function ReasonFor(answer: Vector3, known: readonly { result: Vector3; reason: string }[], otherwise: string): string
{
    return known.find(({ result }) => SamePoint(answer, result))?.reason ?? otherwise;
}

function JudgeReading(numbers: Numbers, values: readonly number[]): Judgement
{
    const answer = ToPoint(values);
    const reading = Multiply(SensorMatrix(numbers), numbers.read);
    const columns = ToColumns(SensorMatrix(numbers)).map(InWords);
    const fact = `The reading is ${SumInWords(FromPoint(numbers.read), columns)} = ${InWords(reading)}.`;
    if (SamePoint(answer, reading))
        return { right: true, verdict: `Right. ${fact}`, notes: ["The three readings of the maker are the columns of S. They decide every other reading."] };

    const reason = ReasonFor(answer, [
        { result: numbers.read, reason: "This is the true arrow, and the sensor changes it." },
        { result: { ...reading, z: -reading.z }, reason: `The third number has the wrong sign. The sensor reads (0, 0, 1) as ${columns[2]!}.` }
    ], `Use the recipe ${InWords(numbers.read)} with the three readings of the maker.`);
    return { right: false, verdict: `Wrong. ${reason} ${fact}`, notes: [] };
}

function MakeReading(numbers: Numbers): SetTask
{
    const prompt = `A sensor reads an arrow, such as a magnetic field. The sensor is linear, and S is its matrix. Its maker gives three readings. S sends ${ImagesInWords(SensorMatrix(numbers))}.\n` +
        `The true arrow is ${InWords(numbers.read)}. Set the reading.`;
    return { way: "set", lesson: "linear", title: "Read an arrow", prompt, group: ArrowGroup("Reading"), start: [0, 0, 0], judge: (values) => JudgeReading(numbers, values) };
}

function MakeMount(seed: number, numbers: Numbers): PickTask
{
    const [sensor, mount, both] = [SensorMatrix(numbers), MountMatrix(numbers), BothMatrix(numbers)];
    const [first, wrongFirst] = [Multiply(both, basis[0]), Multiply(mount, Multiply(sensor, basis[0]))].map(InWords);
    const direction = numbers.turn > 0 ? "from x to y" : "from y to x";
    return MakePick(seed, 1, "order", "Add the mount", `The mount turns the true arrow by a quarter turn about z, ${direction}. Then the sensor reads it. S is the matrix of the sensor and R is the turn. Which matrix does both?`, [
        { text: "A = S R.", misconception: "" },
        { text: "A = R S.", misconception: "You read the product from left to right. In R S, the sensor reads first and the turn comes after it." },
        { text: "Both products are the same matrix.", misconception: "The order is free for two turns about one axis. The sensor is no such turn." }
    ], `A x is S (R x): the mount turns x first, then the sensor reads the result. S R sends (1, 0, 0) to ${first!}, and R S sends it to ${wrongFirst!}. So A has the rows ${RowsInWords(both)}.`);
}

// Such as "Twice the volume" and "Half the volume".
function VolumeInWords(factor: number, grows: boolean): string
{
    if (factor === 2)
        return grows ? "Twice the volume" : "Half the volume";
    return grows ? `${FormatNumber(factor)} times the volume` : `The volume divided by ${FormatNumber(factor)}`;
}

function DeterminantInWords(matrix: Matrix): string
{
    const [a, b, , d, e, , , , i] = matrix.map(ToFactor);
    return `(${a!} · ${e!} − ${b!} · ${d!}) · ${i!} = ${FormatNumber(Determinant(matrix))}`;
}

function MakeVolume(seed: number, numbers: Numbers): PickTask
{
    const matrix = BothMatrix(numbers);
    const determinant = Determinant(matrix);
    const mirrors = determinant < 0;
    const [grows, shrinks] = [true, false].map((each) => VolumeInWords(Math.abs(determinant), each));
    const [mirrored, plainSpace] = ["and space is mirrored.", "and space is not mirrored."];
    const [end, otherEnd] = mirrors ? [mirrored, plainSpace] : [plainSpace, mirrored];
    const sign = mirrors ? "The minus sign tells that A mirrors space: it turns space inside out. The sign does not tell which axis does it. The third reading of the maker shows the axis: z." : "It is positive, so A does not mirror space.";
    return MakePick(seed, 2, "determinant", "Measure the volume", `All true arrows with a length of 1 or less fill a ball. A has the rows ${RowsInWords(matrix)}, and it sends each arrow to its reading. What do the readings fill?`, [
        { text: `${grows!}, ${end}`, misconception: "" },
        { text: `${grows!}, ${otherEnd}`, misconception: mirrors ? "You left the sign of the determinant out." : "The determinant is not negative." },
        { text: `${shrinks!}, ${end}`, misconception: mirrors ? "You took the minus sign for a loss of volume." : "You divided by the determinant. It multiplies the volume." },
        { text: "The same volume. A turn changes no volume.", misconception: "The turn changes no volume, but the sensor does." }
    ], `The determinant of A is ${DeterminantInWords(matrix)}. Its size is the volume factor. ${sign}`);
}

function MakePoses(seed: number): PickTask
{
    const [all, sum, flat] = poseSets.map((set) => InTurn(set.map(InWords)) + ".");
    const lost = "The third pose is the sum of the first two, so its reading is the sum of their readings and tells nothing new.";
    return MakePick(seed, 3, "rank", "Choose the poses", "The z axis of the sensor is old, so A can have changed. You can check A with three known arrows, the poses. Which set finds all nine numbers of A?", [
        { text: all!, misconception: "" },
        { text: sum!, misconception: lost },
        { text: flat!, misconception: lost },
        { text: "Every set. Three poses are enough.", misconception: "You counted the poses, not the dimensions that they reach. In the other two sets, the third pose is the sum of the first two." }
    ], `The poses ${InTurn(poseSets[0]!.map(InWords))} reach all three dimensions, so their readings decide A. Three poses in one plane leave three numbers of A open.`);
}

function JudgeArrow(numbers: Numbers, values: readonly number[]): Judgement
{
    const answer = ToPoint(values);
    const { hidden } = numbers;
    const matrix = BothMatrix(numbers);
    const reading = Multiply(matrix, hidden);
    if (SamePoint(answer, hidden))
        return { right: true, verdict: `Right. A sends ${InWords(hidden)} to ${InWords(reading)}.`, notes: ["The determinant of A is not 0, so no other arrow has this reading."] };

    const reason = ReasonFor(answer, [
        { result: reading, reason: "This is the reading, not the true arrow." },
        { result: Multiply(MountMatrix(numbers), hidden), reason: "You undid the sensor, but not the turn of the mount." }
    ], "This arrow has another reading.");
    return { right: false, verdict: `Wrong. ${reason} A sends your arrow to ${InWords(Multiply(matrix, answer))}, but the sensor reads ${InWords(reading)}.`,
        notes: [`The true arrow is ${InWords(hidden)}. The determinant of A is not 0, so no other arrow has this reading.`] };
}

function MakeArrow(numbers: Numbers): SetTask
{
    const matrix = BothMatrix(numbers);
    const prompt = `The mounted sensor reads ${InWords(Multiply(matrix, numbers.hidden))}. Set the true arrow. Use A from step 2, with the rows ${RowsInWords(matrix)}.`;
    return { way: "set", lesson: "equations", title: "Recover the true arrow", prompt, group: ArrowGroup("True arrow"), start: [0, 0, 0], judge: (values) => JudgeArrow(numbers, values) };
}

function FitInWords([b, c]: Fit): string
{
    return `b = ${FormatNumber(b)} and c = ${FormatNumber(c)}`;
}

function SquaresInWords(errors: Vector3): string
{
    return FormatDigits(SumOfSquares(errors), 4);
}

function JudgeFit(numbers: Numbers, values: readonly number[]): Judgement
{
    const fit = values as unknown as Fit;
    const closest = ClosestFit(numbers);
    const [errors, smallest] = [ErrorsOf(numbers, fit), ErrorsOf(numbers, closest)];
    const next = `From here on, the third row of A is ${InWords(ToPoint([0, ...closest]))}.`;
    if (fit[0] === closest[0] && fit[1] === closest[1])
        return { right: true, verdict: `Right. The errors ${InWords(errors)} are perpendicular to the plane of all fits. Their squares add to ${SquaresInWords(errors)}, and every other fit gives more.`, notes: [next] };

    const missed = OnlyMiss(numbers, fit);
    const miss = missed === undefined ? 0 : Math.abs(FromPoint(errors)[missed]!);
    const reason = missed === undefined ? `Your errors ${InWords(errors)} are not perpendicular to the plane of all fits.` : `Your fit meets two readings and misses the other one by ${FormatNumber(miss)}. The closest fit shares the error.`;
    return { right: false, verdict: `Wrong. ${reason} The squares of your errors add to ${SquaresInWords(errors)}.`,
        notes: [`The closest fit q is ${FitInWords(closest)}. Its errors ${InWords(smallest)} are perpendicular to the plane, and their squares add to ${SquaresInWords(smallest)}.`, next] };
}

function MakeFit(numbers: Numbers): SetTask
{
    const readings = FromPoint(NoisyReadings(numbers)).map((reading, i) => `${InWords(poses[i]!)} gives ${FormatNumber(reading)}`);
    const prompt = `The check shows that the third row of A is now (0, b, c). Three poses give third readings with noise: ${InTurn(readings)}. A fit gives b, b + c and c for them. ` +
        "Set b and c for the closest fit: the smallest sum of squared errors.\n" +
        "In the scene, the point p holds the three readings, the plane holds all fits, and r is your fit. These poses lie in one plane. They are enough because the first number of the row is known.";
    const group: ControlGroup = { title: "Fit", names: ["b", "c"], minimum: -2, maximum: 2, step: 0.25, ...plain };
    return { way: "set", lesson: "projection", title: "Fit the old axis", prompt, group, start: [1, 0], judge: (values) => JudgeFit(numbers, values) };
}

function MakeErrors(seed: number, { errors }: Numbers): PickTask
{
    const matrix = ErrorMatrix(errors);
    const largest = errors.indexOf(Math.max(...errors));
    const answers = keptDirections.map((direction, i) =>
        ({ text: `${InWords(direction)}.`, misconception: i === largest ? "" : `E only stretches this direction, but by ${FormatNumber(errors[i]!)}.` }));
    const [turned, image] = [basis[0], Multiply(matrix, basis[0])];
    const prompt = `The sensor makes many more readings. The symmetric matrix E collects their squared errors: along a direction d of length 1, the mean squared error is d · E d. E has the rows ${RowsInWords(matrix)}. Along which direction is the error largest?`;
    return MakePick(seed, 6, "eigenvectors", "Find the worst direction", prompt, [...answers,
        { text: `${InWords(turned)}.`, misconception: `E does not keep this direction: it sends ${InWords(turned)} to ${InWords(image)}. The mean squared error along it is ${FormatNumber(Dot(turned, image))}.` }
    ], `E only stretches three perpendicular directions: ${InTurn(keptDirections.map((direction, i) => `${InWords(direction)} by ${FormatNumber(errors[i]!)}`))}. The error is largest along ${InWords(keptDirections[largest]!)}, the direction with the largest factor.`);
}

function MakeFactors(seed: number, numbers: Numbers): PickTask
{
    const matrix = AgedMatrix(numbers);
    const images = squareArrows.map((arrow) => Multiply(matrix, arrow));
    const lengths = images.map(Size);
    const factors = lengths.map((length, i) => length / Size(squareArrows[i]!));
    const sent = InTurn(squareArrows.map((arrow, i) => `${squareNames[i]!} = ${InWords(arrow)} to ${InWords(images[i]!)}`));
    const divided = InTurn(factors.map((factor, i) => `${FormatNumber(lengths[i]!)} / ${FormatNumber(Size(squareArrows[i]!))} = ${FormatNumber(factor)}`));
    const mirror = Determinant(matrix) < 0 ? " A mirrors space, so one factor is negative. The question asks for sizes only." : "";
    return MakePick(seed, 7, "singular", "Find the stretch factors", `A sends ${sent}. The images are perpendicular too. Which sizes do the stretch factors of A have?`, [
        { text: `${InTurn(factors.map(FormatNumber))}.`, misconception: "" },
        { text: `${InTurn(lengths.map(FormatNumber))}.`, misconception: "These are the lengths of the images. You did not divide them by the lengths of the arrows." },
        { text: "1, 1 and 1. A turn changes no length.", misconception: "You forgot the stretch between the two turns." }
    ], `A factor is the length of the image divided by the length of the arrow: ${divided}.${mirror}`);
}

function SetInWords(factors: Three, i: number): string
{
    return `Set ${i + 1}: ${InTurn(factors.map(FormatNumber))}.`;
}

function MakeLimit(seed: number, { sets }: Numbers): PickTask
{
    const best = BestSet(sets);
    const reason = (factors: Three) => (factors[2] < sets[best]![2]
        ? `Small factors alone decide nothing. The smallest factor of this set is too small for its largest one.`
        : `Its smallest factor is larger than the one of set ${best + 1}, but its largest factor counts too.`);
    const conditions = InTurn(sets.map((factors) => `${FormatNumber(factors[0])} / ${FormatNumber(factors[2])} = ${FormatNumber(ConditionOf(factors))}`));
    return MakeOrderedPick(seed, "conditioning", "Limit the error", "You measure A again with one of three pose sets. Each set has its own matrix, with these stretch factors. Which set gives the smallest limit on the growth of a relative error?",
        sets.map((factors, i) => ({ text: SetInWords(factors, i), misconception: i === best ? "" : reason(factors) })),
        `The limit is the condition number, the largest factor divided by the smallest: ${conditions}. Set ${best + 1} has the smallest limit.`);
}

export function MakeTasks(seed: number): Task[]
{
    const numbers = DrawAll(seed);
    return [MakeReading(numbers), MakeMount(seed, numbers), MakeVolume(seed, numbers), MakePoses(seed), MakeArrow(numbers), MakeFit(numbers), MakeErrors(seed, numbers), MakeFactors(seed, numbers), MakeLimit(seed, numbers)];
}
