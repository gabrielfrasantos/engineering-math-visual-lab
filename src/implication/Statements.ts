import type { Place } from "../shapes/Place";

// Whether one point leaves each statement unbroken.
export interface Statements
{
    claim: boolean;
    converse: boolean;
    inverse: boolean;
    contrapositive: boolean;
}

function Implies(condition: boolean, result: boolean): boolean
{
    return !condition || result;
}

export function Judge(place: Place): Statements
{
    return {
        claim: Implies(place.inBall, place.inBox),
        converse: Implies(place.inBox, place.inBall),
        inverse: Implies(!place.inBall, !place.inBox),
        contrapositive: Implies(!place.inBox, !place.inBall)
    };
}
