find_package(Qt6 REQUIRED COMPONENTS Test Widgets)

lab_add_library(lab.app QT
    SOURCES
        ControlPanel.cpp
        ControlPanel.hpp
        LessonPanel.cpp
        LessonPanel.hpp
        LessonWindow.cpp
        LessonWindow.hpp
        ProgressFile.cpp
        ProgressFile.hpp
        ProgressSession.cpp
        ProgressSession.hpp
        Widgets.cpp
        Widgets.hpp
    LINK
        lab.lesson
        lab.progress
        ui.backend.qt
        Qt6::Widgets
)

add_executable(engineering-math-visual-lab WIN32 Main.cpp)
target_link_libraries(engineering-math-visual-lab PRIVATE lab.app lab.catalogue ui.backend.qt.update)
target_compile_definitions(engineering-math-visual-lab PRIVATE LAB_VERSION="${PROJECT_VERSION}")
lab_set_warnings(engineering-math-visual-lab)

if (LAB_BUILD_TESTS)
    add_subdirectory(test)
endif()
