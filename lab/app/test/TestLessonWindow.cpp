#include "lab/app/LessonWindow.hpp"
#include "ui/backend/qt/QtPaintedWidget.hpp"
#include <QAbstractButton>
#include <QAction>
#include <QCheckBox>
#include <QCoreApplication>
#include <QDoubleSpinBox>
#include <QLabel>
#include <QRadioButton>
#include <QSettings>
#include <QStatusBar>
#include <QTemporaryDir>
#include <QTest>
#include <QVariantAnimation>
#include <gmock/gmock.h>

namespace
{
    using lab::lesson::Step;
    using testing::HasSubstr;
    using testing::Not;

    class TestLessonWindow
        : public testing::Test
    {
    protected:
        TestLessonWindow()
        {
            window.SetAnimations(false);
            window.show();
        }

        template<class Widget>
        Widget& Find(const char* name)
        {
            auto* found = window.findChild<Widget*>(name);
            EXPECT_NE(found, nullptr) << name;
            return *found;
        }

        void Click(const char* name)
        {
            Find<QAbstractButton>(name).click();
        }

        void Answer(int index)
        {
            window.findChildren<QRadioButton*>().at(index)->click();
            Click("primary");
        }

        void GoToTest()
        {
            Click("primary");
            Answer(0);
        }

        void GoToBreak()
        {
            GoToTest();
            Click("primary");
        }

        std::string Text()
        {
            // A label that joins a layout becomes visible on the next turn of the event loop.
            QCoreApplication::processEvents();
            std::string all;
            for (const auto* label : window.findChildren<QLabel*>())
                if (label->isVisible())
                    all += label->text().toStdString() + "\n";
            return all;
        }

        lab::determinant::DeterminantLesson lesson{ 5 };
        lab::app::LessonWindow window{ lesson };
    };
}

TEST_F(TestLessonWindow, commit_needs_an_answer)
{
    Click("primary");

    EXPECT_EQ(lesson.Runner().Current(), Step::predict);
    EXPECT_EQ(window.findChildren<QRadioButton*>().size(), 3);
    EXPECT_FALSE(Find<QAbstractButton>("primary").isEnabled());
    window.findChildren<QRadioButton*>().at(1)->click();
    EXPECT_TRUE(Find<QAbstractButton>("primary").isEnabled());
}

TEST_F(TestLessonWindow, controls_unlock_after_the_commit)
{
    Click("primary");
    EXPECT_FALSE(Find<QDoubleSpinBox>("entry00").isEnabled());
    EXPECT_FALSE(Find<QCheckBox>("linear").isEnabled());
    EXPECT_THAT(Text(), Not(HasSubstr("Determinant: 1")));

    Answer(0);
    EXPECT_TRUE(Find<QDoubleSpinBox>("entry00").isEnabled());
    EXPECT_TRUE(Find<QCheckBox>("linear").isEnabled());
    EXPECT_THAT(Text(), HasSubstr("Wrong. You judged by the longest edge."));
    EXPECT_THAT(Text(), HasSubstr("Determinant: 1"));
}

TEST_F(TestLessonWindow, the_camera_is_never_locked)
{
    Click("primary");

    auto& scene = Find<QWidget>("scene");
    const auto before = scene.grab().toImage();
    QTest::mousePress(&scene, Qt::LeftButton, {}, QPoint{ 200, 200 });
    QTest::mouseMove(&scene, QPoint{ 280, 230 });
    QTest::mouseRelease(&scene, Qt::LeftButton, {}, QPoint{ 280, 230 });

    EXPECT_NE(scene.grab().toImage(), before);
}

TEST_F(TestLessonWindow, an_entry_changes_the_numbers)
{
    GoToTest();
    Find<QDoubleSpinBox>("entry00").setValue(3.0);

    EXPECT_FLOAT_EQ(lesson.Map().at(0, 0), 3.0f);
    EXPECT_THAT(Text(), HasSubstr("Determinant: 1.5"));
}

TEST_F(TestLessonWindow, an_entry_that_is_typed_keeps_its_focus_and_value)
{
    GoToTest();
    auto& entry = Find<QDoubleSpinBox>("entry12");
    ASSERT_TRUE(QTest::qWaitForWindowActive(&window));
    entry.setFocus();
    entry.selectAll();
    QTest::keyClicks(&entry, "1.1");

    EXPECT_TRUE(entry.hasFocus());
    EXPECT_FLOAT_EQ(lesson.Map().at(1, 2), 1.1f);
    EXPECT_EQ(entry.decimals(), 1);
    EXPECT_NEAR(entry.value(), 1.1, 1e-6);
}

TEST_F(TestLessonWindow, a_broken_hypothesis_shows_a_banner_and_no_determinant)
{
    GoToBreak();
    EXPECT_FALSE(Find<QLabel>("banner").isVisible());
    Find<QCheckBox>("linear").click();

    EXPECT_TRUE(Find<QLabel>("banner").isVisible());
    EXPECT_THAT(Text(), HasSubstr("Cube A: 0.5. Cube B: 1.5."));
    EXPECT_THAT(Text(), HasSubstr("Determinant: none"));
}

TEST_F(TestLessonWindow, the_proof_is_optional)
{
    GoToBreak();
    EXPECT_TRUE(Find<QAbstractButton>("secondary").isVisible());
    Click("secondary");
    EXPECT_EQ(lesson.Runner().Current(), Step::prove);
    EXPECT_FALSE(Find<QAbstractButton>("secondary").isVisible());
    Click("primary");
    EXPECT_EQ(lesson.Runner().Current(), Step::keep);
}

TEST_F(TestLessonWindow, the_code_stays_folded_until_the_learner_opens_it)
{
    EXPECT_FALSE(Find<QAbstractButton>("showCode").isVisible());
    GoToBreak();
    Click("primary");
    EXPECT_TRUE(Find<QAbstractButton>("showCode").isVisible());
    EXPECT_FALSE(Find<QWidget>("code").isVisible());
    Click("showCode");
    EXPECT_TRUE(Find<QWidget>("code").isVisible());
}

TEST_F(TestLessonWindow, a_complete_lesson_repeats_with_new_numbers)
{
    GoToBreak();
    Click("primary");
    Click("primary");
    EXPECT_EQ(window.findChildren<QRadioButton*>().size(), 4);
    Answer(0);
    EXPECT_EQ(lesson.Runner().Current(), Step::complete);
    Click("primary");
    EXPECT_EQ(lesson.Runner().Current(), Step::claim);
    Click("primary");
    EXPECT_NE(lesson.Runner().OpenQuestion()->seed, 0u);
}

TEST_F(TestLessonWindow, an_animation_ends_at_the_map_of_the_lesson)
{
    window.SetAnimations(true);
    GoToTest();
    ASSERT_TRUE(window.Animating());
    auto& animation = *window.findChild<QVariantAnimation*>();
    animation.setCurrentTime(animation.duration() / 2);
    EXPECT_THAT(Text(), HasSubstr("Determinant: 1.125"));
    animation.setCurrentTime(animation.duration());

    EXPECT_FALSE(window.Animating());
    EXPECT_THAT(Text(), HasSubstr("Determinant: 1\n"));
    EXPECT_TRUE(window.statusBar()->currentMessage().isEmpty());
}

TEST_F(TestLessonWindow, a_change_ends_the_animation_and_its_message)
{
    window.SetAnimations(true);
    GoToTest();
    ASSERT_TRUE(window.Animating());
    EXPECT_THAT(window.statusBar()->currentMessage().toStdString(), HasSubstr("not part of the claim"));
    Find<QDoubleSpinBox>("entry00").setValue(3.0);

    EXPECT_FALSE(window.Animating());
    EXPECT_TRUE(window.statusBar()->currentMessage().isEmpty());
    EXPECT_THAT(Text(), HasSubstr("Determinant: 1.5"));
}

TEST_F(TestLessonWindow, entries_use_a_decimal_point_in_every_country)
{
    QLocale::setDefault(QLocale{ QLocale::German });
    lab::determinant::DeterminantLesson otherLesson{ 5 };
    const lab::app::LessonWindow other{ otherLesson };
    QLocale::setDefault(QLocale::c());

    EXPECT_EQ(other.findChild<QDoubleSpinBox*>("entry00")->text(), "1.0");
}

TEST_F(TestLessonWindow, the_window_layout_survives_a_restart)
{
    QTemporaryDir folder;
    QSettings settings{ folder.filePath("layout.ini"), QSettings::IniFormat };
    EXPECT_FALSE(window.Restore(settings));
    window.Save(settings);

    lab::determinant::DeterminantLesson otherLesson{ 5 };
    lab::app::LessonWindow other{ otherLesson };
    EXPECT_TRUE(other.Restore(settings));
    EXPECT_FALSE(other.findChild<QAction*>("animations")->isChecked());
}

TEST_F(TestLessonWindow, a_damaged_window_layout_is_ignored)
{
    QTemporaryDir folder;
    QSettings settings{ folder.filePath("layout.ini"), QSettings::IniFormat };
    settings.setValue("window/geometry", "damaged");
    settings.setValue("window/splitter", 7);

    EXPECT_FALSE(window.Restore(settings));
}

TEST_F(TestLessonWindow, the_window_never_hedges_and_never_praises)
{
    do
    {
        for (const auto* word : { "might", "maybe", "almost", "please", "great", "!" })
            EXPECT_THAT(Text(), Not(HasSubstr(word)));
        if (lesson.Runner().OpenQuestion() != nullptr)
            window.findChildren<QRadioButton*>().first()->click();
        Click("primary");
    } while (lesson.Runner().Current() != Step::claim);
}

TEST_F(TestLessonWindow, the_help_menu_opens_the_log_folder)
{
    testing::StrictMock<testing::MockFunction<void()>> openLogFolder;
    window.onOpenLogFolder = openLogFolder.AsStdFunction();

    EXPECT_CALL(openLogFolder, Call());
    Find<QAction>("openLogFolder").trigger();
}
