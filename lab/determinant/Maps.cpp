#include "lab/determinant/Maps.hpp"
#include "numerical/solvers/LuDecomposition.hpp"
#include "ui/stage/Primitives.hpp"
#include <cmath>
#include <cstddef>

namespace lab::determinant
{
    namespace
    {
        // Half the smallest step that the controls can make: 0.1 × 0.1 × 0.1.
        constexpr float flatLimit{ 0.0005f };
        // The screen shows three decimals.
        constexpr float visibleDifference{ 0.0015f };
        constexpr float brokenGrowth{ 0.5f };

        Matrix FromColumns(Vector3 a, Vector3 b, Vector3 c)
        {
            return Matrix{ { a.x, b.x, c.x }, { a.y, b.y, c.y }, { a.z, b.z, c.z } };
        }

        float CubeFactor(const Matrix& matrix, bool linear, Vector3 centre)
        {
            return std::abs(SignedVolume(MapCube(matrix, linear, centre)));
        }
    }

    Matrix Identity()
    {
        return Matrix{ { 1.0f, 0.0f, 0.0f }, { 0.0f, 1.0f, 0.0f }, { 0.0f, 0.0f, 1.0f } };
    }

    bool SameMap(const Matrix& a, const Matrix& b)
    {
        for (std::size_t row = 0; row < 3; ++row)
            for (std::size_t column = 0; column < 3; ++column)
                if (a.at(row, column) != b.at(row, column))
                    return false;
        return true;
    }

    Matrix Blend(const Matrix& from, const Matrix& to, float progress)
    {
        Matrix result;
        for (std::size_t row = 0; row < 3; ++row)
            for (std::size_t column = 0; column < 3; ++column)
                result.at(row, column) = from.at(row, column) * (1.0f - progress) + to.at(row, column) * progress;
        return result;
    }

    float Determinant(const Matrix& matrix)
    {
        solvers::LuDecomposition<float, 3> lu;
        // The entries are bounded, so a rejected decomposition always means a singular matrix.
        return lu.Decompose(matrix) ? lu.Determinant() : 0.0f;
    }

    bool IsFlat(float volumeFactor)
    {
        return std::abs(volumeFactor) < flatLimit;
    }

    Vector3 Apply(const Matrix& matrix, bool linear, Vector3 point)
    {
        if (!linear)
            point.z *= 1.0f + brokenGrowth * point.x;

        const math::Vector<float, 3> image = matrix * math::Vector<float, 3>{ point.x, point.y, point.z };
        return Vector3{ image.at(0, 0), image.at(1, 0), image.at(2, 0) };
    }

    ui::stage::Mesh MapCube(const Matrix& matrix, bool linear, Vector3 centre)
    {
        auto cube = ui::stage::MakeBox();
        for (auto& vertex : cube.vertices)
            vertex = Apply(matrix, linear, vertex + centre);
        cube.Finish();
        return cube;
    }

    float SignedVolume(const ui::stage::Mesh& solid)
    {
        float sixfold = 0.0f;
        for (const auto& face : solid.faces)
            for (std::size_t i = 2; i < face.count; ++i)
                sixfold += Determinant(FromColumns(solid.vertices[face.index[0]], solid.vertices[face.index[i - 1]], solid.vertices[face.index[i]]));
        return sixfold / 6.0f;
    }

    Numbers Measure(const Matrix& matrix, bool linear)
    {
        Numbers numbers;
        if (linear)
            numbers.determinant = Determinant(matrix);
        numbers.cubeA = CubeFactor(matrix, linear, cubeACentre);
        numbers.cubeB = CubeFactor(matrix, linear, cubeBCentre);
        return numbers;
    }

    bool CubesDiffer(const Numbers& numbers)
    {
        return std::abs(numbers.cubeB - numbers.cubeA) >= visibleDifference;
    }
}
