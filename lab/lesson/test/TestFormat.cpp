#include "lab/lesson/Format.hpp"
#include <clocale>
#include <gmock/gmock.h>
#include <string>

namespace
{
    class TestFormat
        : public testing::Test
    {};
}

TEST_F(TestFormat, drops_trailing_zeros)
{
    EXPECT_EQ(lab::lesson::FormatNumber(2.0f), "2");
    EXPECT_EQ(lab::lesson::FormatNumber(0.5f), "0.5");
    EXPECT_EQ(lab::lesson::FormatNumber(1.234f), "1.234");
    EXPECT_EQ(lab::lesson::FormatNumber(100.0f), "100");
}

TEST_F(TestFormat, writes_a_typographic_minus)
{
    EXPECT_EQ(lab::lesson::FormatNumber(-1.5f), "−1.5");
}

TEST_F(TestFormat, never_writes_minus_zero)
{
    EXPECT_EQ(lab::lesson::FormatNumber(-0.0001f), "0");
}

TEST_F(TestFormat, ignores_a_locale_with_a_decimal_comma)
{
    const std::string previous{ std::setlocale(LC_NUMERIC, nullptr) };
    for (const auto* name : { "de_DE.UTF-8", "nl_NL.UTF-8", "pt_BR.UTF-8", "de-DE" })
    {
        std::setlocale(LC_NUMERIC, name);
        EXPECT_EQ(lab::lesson::FormatNumber(1.5f), "1.5") << name;
        EXPECT_EQ(lab::lesson::FormatNumber(2.0f), "2") << name;
    }
    std::setlocale(LC_NUMERIC, previous.c_str());
}
