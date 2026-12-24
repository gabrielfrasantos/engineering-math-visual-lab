// Each axis reads from -axisLimit to axisLimit. No reading is farther from zero than this corner.
const math::Vector3<float> corner{ { axisLimit }, { axisLimit }, { axisLimit } };

// One test at the worst case decides for every reading.
return math::VectorNorm(corner) <= largestTotal;
