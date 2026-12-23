lab_add_library(lab.catalogue
    SOURCES
        Catalogue.cpp
        Catalogue.hpp
    LINK
        lab.determinant
        lab.implication
        lab.lesson
)

add_subdirectory(test)
