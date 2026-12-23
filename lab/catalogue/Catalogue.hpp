#pragma once

#include "lab/determinant/DeterminantLesson.hpp"
#include "lab/implication/ImplicationLesson.hpp"
#include "lab/lesson/Lesson.hpp"
#include <cstdint>
#include <vector>

namespace lab::catalogue
{
    // Owns every lesson of the app.
    class Catalogue
    {
    public:
        explicit Catalogue(std::uint32_t seed);

        // In the recommended order.
        [[nodiscard]] std::vector<lesson::Lesson*> Lessons();

    private:
        implication::ImplicationLesson implication;
        determinant::DeterminantLesson determinant;
    };
}
