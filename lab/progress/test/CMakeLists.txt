lab_add_test(lab.progress_test
    SOURCES
        TestProgress.cpp
        TestRecord.cpp
    LINK
        lab.catalogue
        lab.progress
)
