#pragma once

#include "numerical/math/Matrix.hpp"
#include "ui/stage/Mesh.hpp"
#include <cstdint>
#include <optional>

namespace lab::determinant
{
    using Matrix = math::Matrix<float, 3, 3>;
    using ui::scene::Vector3;

    inline constexpr Vector3 cubeACentre{ -1.0f, 0.0f, 0.0f };
    inline constexpr Vector3 cubeBCentre{ 1.0f, 0.0f, 0.0f };

    struct Numbers
    {
        // Empty when the map is not linear: no single number describes it.
        std::optional<float> determinant;
        float cubeA{ 0.0f };
        float cubeB{ 0.0f };
    };

    [[nodiscard]] Matrix Identity();
    [[nodiscard]] bool SameMap(const Matrix& a, const Matrix& b);
    [[nodiscard]] Matrix Blend(const Matrix& from, const Matrix& to, float progress);
    [[nodiscard]] float Determinant(const Matrix& matrix);
    [[nodiscard]] bool IsFlat(float volumeFactor);

    // With "linear" off, z is stretched by a factor that grows with x before the matrix acts.
    [[nodiscard]] Vector3 Apply(const Matrix& matrix, bool linear, Vector3 point);

    // The image of the unit cube. Its faces keep the winding that the map gives them.
    [[nodiscard]] ui::stage::Mesh MapCube(const Matrix& matrix, bool linear, Vector3 centre);

    // Positive when the faces wind outwards, negative when the solid is inside out.
    [[nodiscard]] float SignedVolume(const ui::stage::Mesh& solid);

    // False when the numbers on the screen are equal, so that the scene never claims a difference that nobody sees.
    [[nodiscard]] bool CubesDiffer(const Numbers& numbers);
    [[nodiscard]] Numbers Measure(const Matrix& matrix, bool linear);
}
