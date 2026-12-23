set(LAB_INCLUDE_ROOT ${CMAKE_CURRENT_LIST_DIR}/..)

function(lab_set_warnings target)
    set_target_properties(${target} PROPERTIES COMPILE_WARNING_AS_ERROR ON)
    if (MSVC)
        # 4244: the toolbox headers convert to float implicitly.
        target_compile_options(${target} PRIVATE /W4 /wd4244)
        target_compile_options(${target} PUBLIC /utf-8)
    else()
        target_compile_options(${target} PRIVATE -Wall -Wextra -Wpedantic)
    endif()
endfunction()

function(lab_add_library target)
    cmake_parse_arguments(ARG "QT" "" "SOURCES;LINK" ${ARGN})

    add_library(${target} STATIC ${ARG_SOURCES})
    target_include_directories(${target} PUBLIC ${LAB_INCLUDE_ROOT})
    target_link_libraries(${target} PUBLIC ${ARG_LINK})
    lab_set_warnings(${target})

    if (ARG_QT)
        set_target_properties(${target} PROPERTIES AUTOMOC ON)
    endif()
endfunction()

# CUSTOM_MAIN is for a suite that owns the QApplication: it must die inside main, before Qt's own statics.
function(lab_add_test target)
    cmake_parse_arguments(ARG "CUSTOM_MAIN" "" "SOURCES;LINK" ${ARGN})

    if (NOT LAB_BUILD_TESTS)
        return()
    endif()

    add_executable(${target} ${ARG_SOURCES})
    if (ARG_CUSTOM_MAIN)
        target_link_libraries(${target} PRIVATE gmock ${ARG_LINK})
    else()
        target_link_libraries(${target} PRIVATE gmock_main ${ARG_LINK})
    endif()
    lab_set_warnings(${target})
    add_test(NAME ${target} COMMAND ${target})
    add_dependencies(lab.tests ${target})
endfunction()
