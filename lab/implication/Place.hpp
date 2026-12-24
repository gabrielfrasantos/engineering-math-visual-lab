#pragma once

#include "lab/shapes/Place.hpp"

namespace lab::implication
{
    using shapes::Locate;
    using shapes::MakePoint;
    using shapes::Place;
    using shapes::Point;
    using shapes::wall;

    // Whether one point leaves each statement unbroken.
    struct Statements
    {
        bool claim{ true };
        bool converse{ true };
        bool inverse{ true };
        bool contrapositive{ true };
    };

    [[nodiscard]] Statements Judge(const Place& place);
}
