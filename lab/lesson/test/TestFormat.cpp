#include "lab/lesson/Format.hpp"
#include <gmock/gmock.h>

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
