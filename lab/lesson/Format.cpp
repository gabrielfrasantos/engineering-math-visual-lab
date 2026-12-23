#include "lab/lesson/Format.hpp"
#include <array>
#include <charconv>
#include <cmath>

namespace lab::lesson
{
    std::string FormatNumber(float value)
    {
        // printf follows the decimal comma of the system locale. to_chars does not.
        std::array<char, 64> buffer{};
        const auto end = std::to_chars(buffer.data(), buffer.data() + buffer.size(), std::abs(value), std::chars_format::fixed, 3).ptr;

        std::string text{ buffer.data(), end };
        text.erase(text.find_last_not_of('0') + 1);
        if (text.back() == '.')
            text.pop_back();

        return value < 0.0f && text != "0" ? "−" + text : text;
    }
}
