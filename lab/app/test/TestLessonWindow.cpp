#include "lab/app/LessonPanel.hpp"
#include "lab/app/LessonWindow.hpp"
#include "lab/catalogue/Catalogue.hpp"
#include "lab/determinant/DeterminantLesson.hpp"
#include "lab/implication/ImplicationLesson.hpp"
#include "lab/quantifier/QuantifierLesson.hpp"
#include "ui/backend/qt/QtPaintedWidget.hpp"
#include <QAbstractButton>
#include <QAction>
#include <QCheckBox>
#include <QCoreApplication>
#include <QDoubleSpinBox>
#include <QLabel>
#include <QLayout>
#include <QListWidget>
#include <QRadioButton>
#include <QScrollArea>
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
        lab::determinant::DeterminantLesson second{ 6 };
        lab::app::LessonWindow window{ { &lesson, &second } };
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

TEST_F(TestLessonWindow, no_step_of_any_lesson_is_wider_than_its_panel)
{
    lab::catalogue::Catalogue catalogue{ 5 };
    for (auto* each : catalogue.Lessons())
        for (std::uint32_t seed = 0; seed < 10; ++seed)
        {
            lab::app::LessonPanel panel;
            panel.resize(panel.minimumWidth(), 800);
            panel.show();
            const auto* area = panel.findChild<QScrollArea*>();
            do
            {
                panel.ShowStep(*each);
                QCoreApplication::processEvents();
                EXPECT_LE(area->widget()->minimumSizeHint().width(), panel.minimumWidth() - 2 * panel.layout()->contentsMargins().left())
                    << each->Text().id << " step " << static_cast<int>(each->Runner().Current());
            } while (each->OpenProof() || each->Next() || each->Commit(0));
            each->Repeat(seed);
        }
}

TEST_F(TestLessonWindow, a_click_on_the_text_chooses_the_answer)
{
    Click("primary");
    QTest::mouseClick(&Find<QLabel>("answer1"), Qt::RightButton);
    QTest::mousePress(&Find<QLabel>("answer1"), Qt::LeftButton);
    QTest::mouseRelease(&Find<QLabel>("answer1"), Qt::LeftButton, {}, { -5, -5 });
    EXPECT_FALSE(window.findChildren<QRadioButton*>().at(1)->isChecked());
    QTest::mouseClick(&Find<QLabel>("answer1"), Qt::LeftButton);

    EXPECT_TRUE(window.findChildren<QRadioButton*>().at(1)->isChecked());
    EXPECT_TRUE(Find<QAbstractButton>("primary").isEnabled());
    EXPECT_FALSE(window.findChildren<QRadioButton*>().at(1)->accessibleName().isEmpty());
}

TEST_F(TestLessonWindow, controls_unlock_after_the_commit)
{
    Click("primary");
    EXPECT_FALSE(Find<QDoubleSpinBox>("control0").isEnabled());
    EXPECT_FALSE(Find<QCheckBox>("hypothesis").isEnabled());
    EXPECT_THAT(Text(), Not(HasSubstr("Determinant: 1")));

    Answer(0);
    EXPECT_TRUE(Find<QDoubleSpinBox>("control0").isEnabled());
    EXPECT_TRUE(Find<QCheckBox>("hypothesis").isEnabled());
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
    Find<QDoubleSpinBox>("control0").setValue(3.0);

    EXPECT_FLOAT_EQ(lesson.Map().at(0, 0), 3.0f);
    EXPECT_THAT(Text(), HasSubstr("Determinant: 1.5"));
}

TEST_F(TestLessonWindow, an_entry_that_is_typed_keeps_its_focus_and_value)
{
    GoToTest();
    auto& entry = Find<QDoubleSpinBox>("control5");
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
    Find<QCheckBox>("hypothesis").click();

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
    Find<QDoubleSpinBox>("control0").setValue(3.0);

    EXPECT_FALSE(window.Animating());
    EXPECT_TRUE(window.statusBar()->currentMessage().isEmpty());
    EXPECT_THAT(Text(), HasSubstr("Determinant: 1.5"));
}

TEST_F(TestLessonWindow, entries_use_a_decimal_point_in_every_country)
{
    QLocale::setDefault(QLocale{ QLocale::German });
    lab::determinant::DeterminantLesson otherLesson{ 5 };
    const lab::app::LessonWindow other{ { &otherLesson } };
    QLocale::setDefault(QLocale::c());

    EXPECT_EQ(other.findChild<QDoubleSpinBox*>("control0")->text(), "1.0");
}

TEST_F(TestLessonWindow, the_window_layout_survives_a_restart)
{
    QTemporaryDir folder;
    QSettings settings{ folder.filePath("layout.ini"), QSettings::IniFormat };
    EXPECT_FALSE(window.Restore(settings));
    window.Save(settings);

    lab::determinant::DeterminantLesson otherLesson{ 5 };
    lab::app::LessonWindow other{ { &otherLesson } };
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

TEST_F(TestLessonWindow, the_list_names_each_lesson_and_its_state)
{
    const auto& list = Find<QListWidget>("lessons");

    ASSERT_EQ(list.count(), 2);
    EXPECT_EQ(list.item(0)->text().toStdString(), "Matrices 3 · Determinant");
    GoToTest();
    EXPECT_EQ(list.item(0)->text().toStdString(), "Matrices 3 · Determinant (step 3 of 7)");
    EXPECT_EQ(list.item(1)->text().toStdString(), "Matrices 3 · Determinant");
}

TEST_F(TestLessonWindow, a_complete_lesson_stays_complete_during_a_repeat)
{
    GoToBreak();
    Click("primary");
    Click("primary");
    Answer(0);
    EXPECT_EQ(Find<QListWidget>("lessons").item(0)->text().toStdString(), "Matrices 3 · Determinant (complete)");
    Click("primary");
    Click("primary");
    EXPECT_EQ(Find<QListWidget>("lessons").item(0)->text().toStdString(), "Matrices 3 · Determinant (complete)");
    Answer(0);
    EXPECT_EQ(lesson.Runner().Current(), Step::test);
    EXPECT_EQ(Find<QListWidget>("lessons").item(0)->text().toStdString(), "Matrices 3 · Determinant (complete)");
}

TEST_F(TestLessonWindow, a_lesson_that_the_learner_left_returns_to_its_step)
{
    GoToTest();
    Find<QDoubleSpinBox>("control0").setValue(3.0);
    Find<QListWidget>("lessons").setCurrentRow(1);
    EXPECT_THAT(Text(), HasSubstr("Step 1 of 7"));
    EXPECT_FALSE(Find<QDoubleSpinBox>("control0").isEnabled());
    Click("primary");
    EXPECT_EQ(second.Runner().Current(), Step::predict);
    EXPECT_EQ(lesson.Runner().Current(), Step::test);

    Find<QListWidget>("lessons").setCurrentRow(0);
    EXPECT_THAT(Text(), HasSubstr("Step 3 of 7"));
    EXPECT_THAT(Text(), HasSubstr("Determinant: 1.5"));
    EXPECT_FLOAT_EQ(Find<QDoubleSpinBox>("control0").value(), 3.0f);
    Find<QDoubleSpinBox>("control0").setValue(2.0);
    EXPECT_FLOAT_EQ(lesson.Map().at(0, 0), 2.0f);
}

TEST_F(TestLessonWindow, a_change_of_lesson_ends_the_animation)
{
    window.SetAnimations(true);
    GoToTest();
    ASSERT_TRUE(window.Animating());
    Find<QListWidget>("lessons").setCurrentRow(1);

    EXPECT_FALSE(window.Animating());
    EXPECT_THAT(Text(), HasSubstr("Determinant: hidden"));
}

TEST_F(TestLessonWindow, a_hidden_control_appears_after_the_answer)
{
    lab::implication::ImplicationLesson implication{ 5 };
    lab::app::LessonWindow other{ { &implication } };
    other.SetAnimations(false);
    other.show();
    auto* x = other.findChild<QDoubleSpinBox*>("control0");
    auto* radius = other.findChild<QDoubleSpinBox*>("control3");

    EXPECT_FALSE(x->isVisible());
    EXPECT_TRUE(radius->isVisible());
    other.findChild<QAbstractButton*>("primary")->click();
    EXPECT_FALSE(x->isVisible());
    other.findChildren<QRadioButton*>().first()->click();
    other.findChild<QAbstractButton*>("primary")->click();
    EXPECT_TRUE(x->isVisible());
}

TEST_F(TestLessonWindow, a_control_that_counts_shows_whole_numbers)
{
    lab::quantifier::QuantifierLesson quantifier{ 5 };
    lab::app::LessonWindow other{ { &quantifier } };
    other.SetAnimations(false);
    other.findChild<QAbstractButton*>("primary")->click();
    other.findChildren<QRadioButton*>().first()->click();
    other.findChild<QAbstractButton*>("primary")->click();
    auto* count = other.findChild<QDoubleSpinBox*>("control4");
    EXPECT_EQ(count->text(), "100");
    count->stepUp();

    EXPECT_EQ(count->text(), "110");
    EXPECT_FLOAT_EQ(quantifier.Values()[4], 110.0f);
    EXPECT_EQ(other.findChild<QDoubleSpinBox*>("control3")->text(), "1.8");
}

TEST_F(TestLessonWindow, the_hypothesis_changes_the_limits_and_values_of_the_controls)
{
    lab::implication::ImplicationLesson implication{ 5 };
    lab::app::LessonWindow other{ { &implication } };
    other.SetAnimations(false);
    other.show();
    other.findChild<QAbstractButton*>("primary")->click();
    other.findChildren<QRadioButton*>().first()->click();
    other.findChild<QAbstractButton*>("primary")->click();
    auto* radius = other.findChild<QDoubleSpinBox*>("control3");
    EXPECT_FLOAT_EQ(radius->maximum(), 1.0f);
    other.findChild<QCheckBox*>("hypothesis")->click();

    EXPECT_FLOAT_EQ(radius->minimum(), 1.1f);
    EXPECT_FLOAT_EQ(radius->value(), 1.3f);
    EXPECT_FLOAT_EQ(implication.Values()[3], 1.3f);
}

TEST_F(TestLessonWindow, never_moves_from_a_broken_hypothesis_to_a_valid_one)
{
    GoToTest();
    Find<QCheckBox>("hypothesis").click();
    window.SetAnimations(true);
    Click("primary");

    EXPECT_TRUE(lesson.HypothesisHolds());
    EXPECT_FALSE(window.Animating());
}

TEST_F(TestLessonWindow, a_change_of_lesson_replaces_the_controls)
{
    lab::implication::ImplicationLesson implication{ 5 };
    lab::app::LessonWindow other{ { &implication, &lesson } };
    other.show();
    EXPECT_EQ(other.findChildren<QDoubleSpinBox*>().size(), 4);
    other.findChild<QListWidget*>("lessons")->setCurrentRow(1);
    EXPECT_EQ(other.findChildren<QDoubleSpinBox*>().size(), 9);
    EXPECT_EQ(other.findChild<QCheckBox*>("hypothesis")->text(), "linear");
    other.findChild<QListWidget*>("lessons")->setCurrentRow(0);
    EXPECT_EQ(other.findChildren<QDoubleSpinBox*>().size(), 4);
    EXPECT_EQ(other.findChild<QCheckBox*>("hypothesis")->text(), "the ball fits");
}

TEST_F(TestLessonWindow, the_help_menu_opens_the_log_folder)
{
    testing::StrictMock<testing::MockFunction<void()>> openLogFolder;
    window.onOpenLogFolder = openLogFolder.AsStdFunction();

    EXPECT_CALL(openLogFolder, Call());
    Find<QAction>("openLogFolder").trigger();
}
