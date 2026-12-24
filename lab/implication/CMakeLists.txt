set(example ${CMAKE_CURRENT_LIST_DIR}/Example.inl)
set_property(DIRECTORY APPEND PROPERTY CMAKE_CONFIGURE_DEPENDS ${example})
file(READ ${example} EXAMPLE_TEXT)
configure_file(ExampleText.hpp.in ${CMAKE_CURRENT_BINARY_DIR}/generated/ExampleText.hpp @ONLY)

lab_add_library(lab.implication
    SOURCES
        ImplicationLesson.cpp
        ImplicationLesson.hpp
        Example.cpp
        Example.hpp
        Place.cpp
        Place.hpp
        Questions.cpp
        Questions.hpp
        Scene.cpp
        Scene.hpp
        Text.cpp
        Text.hpp
    LINK
        lab.lesson
        lab.shapes
        numerical.math
        ui.stage
)
target_include_directories(lab.implication PRIVATE ${CMAKE_CURRENT_BINARY_DIR}/generated)

add_subdirectory(test)
