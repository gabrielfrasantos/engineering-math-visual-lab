#include "lab/determinant/Example.hpp"
#include "lab/determinant/Maps.hpp"
#include "lab/determinant/test/Reference.hpp"
#include <gmock/gmock.h>
#include <random>

namespace
{
    using namespace lab::determinant;

    constexpr float tolerance{ 1e-4f };

    class TestMaps
        : public testing::Test
    {
    protected:
        Matrix RandomMatrix()
        {
            Matrix matrix;
            for (std::size_t row = 0; row < 3; ++row)
                for (std::size_t column = 0; column < 3; ++column)
                    matrix.at(row, column) = static_cast<float>(static_cast<int>(random() % 61) - 30) * 0.1f;
            return matrix;
        }

        std::mt19937 random{ 1 };
        const Matrix flat{ { 1.0f, 2.0f, 0.0f }, { 1.0f, 2.0f, 0.0f }, { 0.0f, 0.0f, 1.0f } };
    };
}

TEST_F(TestMaps, determinant_matches_the_double_precision_reference)
{
    for (int i = 0; i < 2000; ++i)
    {
        const auto matrix = RandomMatrix();
        EXPECT_NEAR(Determinant(matrix), test::ReferenceDeterminant(matrix), tolerance);
    }
}

TEST_F(TestMaps, a_linear_map_scales_every_cube_by_its_determinant)
{
    for (int i = 0; i < 200; ++i)
    {
        const auto matrix = RandomMatrix();
        const auto expected = test::ReferenceDeterminant(matrix);
        for (const auto centre : { Vector3{}, cubeACentre, cubeBCentre })
            EXPECT_NEAR(SignedVolume(MapCube(matrix, true, centre)), expected, 1e-3f);
    }
}

TEST_F(TestMaps, a_unit_cube_has_volume_one)
{
    EXPECT_NEAR(SignedVolume(MapCube(Identity(), true, {})), 1.0f, tolerance);
}

TEST_F(TestMaps, a_map_that_is_not_linear_scales_equal_cubes_by_different_factors)
{
    const auto numbers = Measure(Identity(), false);

    EXPECT_FALSE(numbers.determinant);
    EXPECT_NEAR(numbers.cubeA, 0.5f, tolerance);
    EXPECT_NEAR(numbers.cubeB, 1.5f, tolerance);
}

TEST_F(TestMaps, the_broken_map_breaks_the_definition_of_linear)
{
    const Vector3 u{ 1.0f, 0.0f, 0.0f };
    const Vector3 v{ 0.0f, 0.0f, 1.0f };
    const auto deviation = [&](bool linear)
    {
        const auto whole = Apply(Identity(), linear, u + v);
        const auto parts = Apply(Identity(), linear, u) + Apply(Identity(), linear, v);
        return ui::scene::Length(whole - parts);
    };

    EXPECT_NEAR(deviation(true), 0.0f, tolerance);
    EXPECT_NEAR(deviation(false), 0.5f, tolerance);
}

TEST_F(TestMaps, a_flat_map_has_the_determinant_zero)
{
    const auto numbers = Measure(flat, true);

    ASSERT_TRUE(numbers.determinant);
    EXPECT_TRUE(IsFlat(*numbers.determinant));
    EXPECT_NEAR(numbers.cubeA, 0.0f, tolerance);
}

TEST_F(TestMaps, two_cubes_differ_only_when_the_screen_shows_two_numbers)
{
    const Matrix tiny{ { 0.1f, 0.0f, 0.0f }, { 0.0f, 0.1f, 0.0f }, { 0.0f, 0.0f, 0.1f } };
    const Matrix small{ { 0.1f, 0.0f, 0.0f }, { 0.0f, 0.1f, 0.0f }, { 0.0f, 0.0f, 0.2f } };

    EXPECT_TRUE(CubesDiffer(Measure(Identity(), false)));
    EXPECT_TRUE(CubesDiffer(Measure(small, false)));
    EXPECT_FALSE(CubesDiffer(Measure(tiny, false)));
    EXPECT_FALSE(CubesDiffer(Measure(flat, false)));
    EXPECT_FALSE(CubesDiffer(Measure(Identity(), true)));
}

TEST_F(TestMaps, the_smallest_change_on_the_controls_is_not_flat)
{
    const Matrix thin{ { 0.1f, 0.0f, 0.0f }, { 0.0f, 0.1f, 0.0f }, { 0.0f, 0.0f, 0.1f } };

    EXPECT_FALSE(IsFlat(Determinant(thin)));
}

TEST_F(TestMaps, a_blend_starts_and_ends_at_its_maps)
{
    EXPECT_TRUE(SameMap(Blend(Identity(), flat, 0.0f), Identity()));
    EXPECT_TRUE(SameMap(Blend(Identity(), flat, 1.0f), flat));
    EXPECT_NEAR(Blend(Identity(), flat, 0.5f).at(0, 1), 1.0f, tolerance);
}

TEST_F(TestMaps, the_code_that_the_lesson_shows_gives_the_volume_factor)
{
    EXPECT_NEAR(RunExample(), 1.0f, tolerance);
}
