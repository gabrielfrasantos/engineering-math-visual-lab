#include "lab/lesson/Format.hpp"
#include <array>
#include <cmath>
#include <cstdio>

namespace lab::lesson
{
    std::string FormatNumber(float value)
    {
        std::array<char, 64> buffer{};
        std::snprintf(buffer.data(), buffer.size(), "%.3f", std::abs(static_cast<double>(value)));

        std::string text{ buffer.data() };
        text.erase(text.find_last_not_of('0') + 1);
        if (text.back() == '.')
            text.pop_back();

        return value < 0.0f && text != "0" ? "−" + text : text;
    }
}
