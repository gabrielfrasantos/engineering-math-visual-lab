set(example ${CMAKE_CURRENT_LIST_DIR}/Example.inl)
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${example})
file(READ ${example} EXAMPLE_TEXT)
configure_file(ExampleText.hpp.in ${CMAKE_CURRENT_BINARY_DIR}/generated/ExampleText.hpp @ONLY)

lab_add_library(lab.determinant
    SOURCES
        DeterminantLesson.cpp
        DeterminantLesson.hpp
        Example.cpp
        Example.hpp
        Maps.cpp
        Maps.hpp
        Questions.cpp
        Questions.hpp
        Scene.cpp
        Scene.hpp
        Text.cpp
        Text.hpp
    LINK
        lab.lesson
        numerical.math
        numerical.solver
        ui.stage
)
target_include_directories(lab.determinant PRIVATE ${CMAKE_CURRENT_BINARY_DIR}/generated)

add_subdirectory(test)
