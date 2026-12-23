cmake_minimum_required(VERSION 3.24)

option(LAB_BUILD_TESTS "Enable build of the tests" Off)

if (LAB_BUILD_TESTS)
    # Embedded Infrastructure Library builds its test utilities only when it sees this before its own project().
    set(BUILD_TESTING On)
endif()

# numerical-toolbox-cpp turns this on for every target. Only the targets of this repository are strict: see LabTarget.
set(CMAKE_COMPILE_WARNING_AS_ERROR Off CACHE BOOL "" FORCE)

list(APPEND CMAKE_MODULE_PATH ${CMAKE_CURRENT_SOURCE_DIR}/cmake)
include(FetchContent)
include(LabTarget)

FetchContent_Declare(
    emil
    GIT_REPOSITORY https://github.com/embedded-pro/embedded-infra-lib.git
    GIT_TAG        b1056e80ab5376d7e4ee821c5b3c5680bc01f751 # The commit that numerical-toolbox-cpp pins
)

set(EMIL_INCLUDE_MBEDTLS Off CACHE BOOL "" FORCE)
set(EMIL_INCLUDE_ECHO Off CACHE BOOL "" FORCE)
set(EMIL_FETCH_ECHO_COMPILERS Off CACHE BOOL "" FORCE)
set(EMIL_BUILD_ECHO_COMPILERS Off CACHE BOOL "" FORCE)
set(EMIL_ENABLE_DOCKER_TOOLS Off CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(emil)

FetchContent_Declare(
    numerical_toolbox
    GIT_REPOSITORY https://github.com/embedded-pro/numerical-toolbox-cpp.git
    GIT_TAG        3c90a31306867e1f6d3928761ce29073f964516d # main
)
FetchContent_MakeAvailable(numerical_toolbox)

FetchContent_Declare(
    ui
    GIT_REPOSITORY https://github.com/embedded-pro/ui-cpp.git
    GIT_TAG        ba226a10220e0a3cc8d1158dcdc28a9634055093 # main
)
set(UI_BUILD_QT_BACKEND On CACHE BOOL "" FORCE)
FetchContent_MakeAvailable(ui)

project(engineering-math-visual-lab LANGUAGES C CXX VERSION 0.1.0)

set(CMAKE_CXX_STANDARD 20)
set(CMAKE_CXX_STANDARD_REQUIRED On)
set_directory_properties(PROPERTIES USE_FOLDERS ON)

if (LAB_BUILD_TESTS)
    include(CTest)
    emil_enable_testing()
    # Every lab test joins this target, so CI cannot forget one.
    add_custom_target(lab.tests)
endif()

add_subdirectory(lab)
