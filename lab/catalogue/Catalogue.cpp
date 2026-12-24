#include "lab/catalogue/Catalogue.hpp"

namespace lab::catalogue
{
    Catalogue::Catalogue(std::uint32_t seed)
        : implication(seed)
        , quantifier(seed)
        , determinant(seed)
    {}

    std::vector<lesson::Lesson*> Catalogue::Lessons()
    {
        return { &implication, &quantifier, &determinant };
    }
}
