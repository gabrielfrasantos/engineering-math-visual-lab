#pragma once

#include "lab/determinant/Maps.hpp"

namespace lab::determinant::test
{
    // Independent of the toolbox: cofactor expansion in double precision.
    [[nodiscard]] inline double ReferenceDeterminant(const Matrix& m)
    {
        const auto at = [&m](std::size_t row, std::size_t column)
        {
            return static_cast<double>(m.at(row, column));
        };

        return at(0, 0) * (at(1, 1) * at(2, 2) - at(1, 2) * at(2, 1)) -
               at(0, 1) * (at(1, 0) * at(2, 2) - at(1, 2) * at(2, 0)) +
               at(0, 2) * (at(1, 0) * at(2, 1) - at(1, 1) * at(2, 0));
    }
}
