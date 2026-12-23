lab_add_library(lab.progress
    SOURCES
        Progress.cpp
        Progress.hpp
        Record.cpp
        Record.hpp
    LINK
        lab.lesson
)

add_subdirectory(test)
