#pragma once

#include <string>

namespace lab::lesson
{
    // At most three decimals, without trailing zeros.
    [[nodiscard]] std::string FormatNumber(float value);
}
