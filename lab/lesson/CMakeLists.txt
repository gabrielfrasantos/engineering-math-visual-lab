lab_add_library(lab.lesson
    SOURCES
        Draw.hpp
        Format.cpp
        Format.hpp
        Lesson.cpp
        Lesson.hpp
        LessonText.hpp
        Question.cpp
        Question.hpp
        Runner.cpp
        Runner.hpp
    LINK
        ui.stage
)

add_subdirectory(test)
