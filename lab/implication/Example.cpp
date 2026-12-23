#include "lab/implication/Example.hpp"
#include "numerical/math/Math.hpp"

namespace lab::implication
{
    namespace
    {
        constexpr float limit{ 5.0f };
    }

    Health RunExample(float reading)
    {
#include "lab/implication/Example.inl"
    }
}
