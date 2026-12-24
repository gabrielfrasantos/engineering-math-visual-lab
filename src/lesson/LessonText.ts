export interface Claim
{
    kind: "Axiom" | "Definition" | "Proposition" | "Lemma" | "Theorem" | "Corollary";
    sentence: string;
    hypotheses: string[];
    conclusion: string;
    symbols: string;
    legend: string[];
}

export interface ProofLine
{
    // Opens a new proof of the same claim.
    heading?: string;
    text: string;
    reason: string;
}

export interface Takeaway
{
    sentence: string;
    embeddedUse: string;
    scope: string;
    // The algorithm page, if one exists.
    page?: { title: string; address: string };
    code: string;
}

export interface LessonText
{
    // Never reused for another lesson: the record of the learner holds it.
    id: string;
    track: string;
    place: number;
    title: string;
    claim: Claim;
    breaking: { hypothesis: string; task: string };
    proof: ProofLine[];
    proofGap: string;
    keep: Takeaway;
}

export type ParagraphStyle = "heading" | "body" | "formula" | "verdict" | "task" | "note";

export interface Paragraph
{
    style: ParagraphStyle;
    text: string;
}
