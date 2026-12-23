const math::Matrix<float, 3, 3> map{
    { 2.0f, 1.0f, 0.0f },
    { 0.0f, 1.0f, 0.0f },
    { 0.0f, 0.0f, 0.5f }
};

solvers::LuDecomposition<float, 3> lu;

// Flat: the map destroys a dimension.
if (!lu.Decompose(map))
    return 0.0f;

// The signed volume factor: 1.
return lu.Determinant();
