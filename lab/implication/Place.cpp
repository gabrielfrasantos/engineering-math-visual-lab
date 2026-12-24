#include "lab/implication/Place.hpp"

namespace lab::implication
{
    namespace
    {
        bool Implies(bool condition, bool result)
        {
            return !condition || result;
        }
    }

    Statements Judge(const Place& place)
    {
        return { Implies(place.inBall, place.inBox), Implies(place.inBox, place.inBall), Implies(!place.inBall, !place.inBox), Implies(!place.inBox, !place.inBall) };
    }
}
