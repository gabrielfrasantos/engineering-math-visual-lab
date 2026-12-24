lab_add_test(lab.app_test CUSTOM_MAIN
    SOURCES
        Main.cpp
        TestLessonWindow.cpp
        TestProgressFile.cpp
        TestProgressSession.cpp
    LINK
        lab.app
        lab.catalogue
        lab.determinant
        lab.implication
        lab.quantifier
        Qt6::Test
)

add_test(
    NAME lab.start_close_start
    COMMAND ${CMAKE_COMMAND} -DAPP=$<TARGET_FILE:engineering-math-visual-lab> -DHOME=${CMAKE_CURRENT_BINARY_DIR}/home -P ${CMAKE_CURRENT_LIST_DIR}/StartCloseStart.cmake
)
