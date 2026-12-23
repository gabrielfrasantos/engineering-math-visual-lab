#include "lab/app/LessonWindow.hpp"
#include "lab/app/ProgressSession.hpp"
#include "lab/catalogue/Catalogue.hpp"
#include <QAbstractButton>
#include <QAction>
#include <QCoreApplication>
#include <QDir>
#include <QFile>
#include <QLabel>
#include <QListWidget>
#include <QRadioButton>
#include <QTemporaryDir>
#include <gmock/gmock.h>
#include <memory>

namespace
{
    using lab::app::ProgressFile;
    using lab::lesson::Step;

    // One run of the app.
    struct AppRun
    {
        explicit AppRun(std::uint32_t seed)
            : catalogue(seed)
        {
            window.SetAnimations(false);
            window.show();
        }

        void Click(const char* name)
        {
            window.findChild<QAbstractButton*>(name)->click();
        }

        void Answer(int index)
        {
            window.findChildren<QRadioButton*>().at(index)->click();
            Click("primary");
        }

        void Choose(const char* action)
        {
            window.findChild<QAction*>(action)->trigger();
        }

        [[nodiscard]] QString Notice() const
        {
            QCoreApplication::processEvents();
            const auto* notice = window.findChild<QLabel*>("notice");
            return notice->isVisible() ? notice->text() : QString{};
        }

        [[nodiscard]] Step StepOf(std::size_t lesson)
        {
            return catalogue.Lessons()[lesson]->Runner().Current();
        }

        lab::catalogue::Catalogue catalogue;
        lab::app::LessonWindow window{ catalogue.Lessons() };
        lab::app::ProgressSession session{ window, catalogue.Lessons() };
    };

    class TestProgressSession
        : public testing::Test
    {
    protected:
        void Restart()
        {
            run.reset();
            run = std::make_unique<AppRun>(77);
            run->session.Start(path);
        }

        QTemporaryDir folder;
        const QString path{ folder.filePath("progress.txt") };
        std::unique_ptr<AppRun> run{ std::make_unique<AppRun>(5) };
    };
}

TEST_F(TestProgressSession, a_new_start_returns_to_the_open_lesson_and_its_step)
{
    run->session.Start(path);
    run->Click("primary");
    run->window.findChild<QListWidget*>("lessons")->setCurrentRow(1);
    run->Click("primary");
    run->Answer(0);
    Restart();

    EXPECT_EQ(run->window.findChild<QListWidget*>("lessons")->currentRow(), 1);
    EXPECT_EQ(run->window.findChild<QListWidget*>("lessons")->item(0)->text().toStdString(), "Foundations 1 · If … then (step 2 of 7)");
    EXPECT_EQ(run->StepOf(0), Step::predict);
    EXPECT_EQ(run->StepOf(1), Step::test);
    EXPECT_TRUE(run->Notice().isEmpty()) << run->Notice().toStdString();
}

TEST_F(TestProgressSession, a_crash_after_an_answer_loses_nothing)
{
    run->session.Start(path);
    run->Click("primary");
    run->Answer(1);

    const auto onDisk = ProgressFile::ReadFrom(path).record;
    ASSERT_EQ(onDisk.attempts.size(), 1u);
    EXPECT_TRUE(onDisk.attempts[0].right);
    EXPECT_GT(onDisk.attempts[0].time, 1700000000);
    EXPECT_EQ(onDisk.bookmarks.at("implication").step, Step::test);
}

TEST_F(TestProgressSession, the_proof_step_survives)
{
    run->session.Start(path);
    run->Click("primary");
    run->Answer(0);
    run->Click("primary");
    run->Click("secondary");
    Restart();

    EXPECT_EQ(run->StepOf(0), Step::prove);
}

TEST_F(TestProgressSession, a_safe_start_neither_loads_nor_saves)
{
    run->session.Start(path);
    run->Click("primary");
    run = std::make_unique<AppRun>(77);
    const auto before = ProgressFile::ReadFrom(path).record;
    run->session.StartSafely();

    EXPECT_EQ(run->StepOf(0), Step::claim);
    run->Click("primary");
    run->Answer(0);
    EXPECT_EQ(ProgressFile::ReadFrom(path).record, before);
    EXPECT_TRUE(run->Notice().contains("Safe start"));
    for (const auto* action : { "exportProgress", "importProgress", "eraseProgress" })
        EXPECT_FALSE(run->window.findChild<QAction*>(action)->isEnabled()) << action;
}

TEST_F(TestProgressSession, says_at_the_start_that_a_folder_cannot_be_written)
{
    QFile blocker{ folder.filePath("blocker") };
    ASSERT_TRUE(blocker.open(QIODevice::WriteOnly));
    run->session.Start(folder.filePath("blocker/progress.txt"));

    EXPECT_TRUE(run->Notice().contains("cannot write")) << run->Notice().toStdString();
    EXPECT_TRUE(run->window.findChild<QAction*>("exportProgress")->isEnabled());
    EXPECT_FALSE(run->window.findChild<QAction*>("eraseProgress")->isEnabled());
    run->Click("primary");
    EXPECT_EQ(run->StepOf(0), Step::predict);
}

TEST_F(TestProgressSession, a_save_that_fails_says_so_until_a_save_works)
{
    const auto inner = folder.filePath("inner");
    run->session.Start(inner + "/progress.txt");
    QFile::remove(inner + "/progress.txt");
    ASSERT_TRUE(QDir{}.mkpath(inner + "/progress.txt/full"));
    run->Click("primary");
    EXPECT_TRUE(run->Notice().contains("cannot save")) << run->Notice().toStdString();

    ASSERT_TRUE(QDir{ inner + "/progress.txt" }.removeRecursively());
    run->Answer(0);
    EXPECT_TRUE(run->Notice().isEmpty());
    EXPECT_EQ(ProgressFile::ReadFrom(inner + "/progress.txt").record.attempts.size(), 1u);
}

TEST_F(TestProgressSession, a_failed_save_never_hides_another_message_and_is_never_hidden)
{
    const auto inner = folder.filePath("inner");
    run->session.Start(inner + "/progress.txt");
    QFile::remove(inner + "/progress.txt");
    ASSERT_TRUE(QDir{}.mkpath(inner + "/progress.txt/full"));
    run->Click("primary");
    run->session.chooseExport = [this]()
    {
        return folder.filePath("export.txt");
    };
    run->Choose("exportProgress");
    EXPECT_TRUE(run->Notice().contains("cannot save"));
    EXPECT_TRUE(run->Notice().contains("export.txt"));

    ASSERT_TRUE(QDir{ inner + "/progress.txt" }.removeRecursively());
    run->Answer(0);
    EXPECT_FALSE(run->Notice().contains("cannot save"));
    EXPECT_TRUE(run->Notice().contains("export.txt"));
}

TEST_F(TestProgressSession, a_message_that_the_learner_closed_does_not_return)
{
    run->session.Start(path);
    run->session.chooseExport = [this]()
    {
        return folder.filePath("export.txt");
    };
    run->Choose("exportProgress");
    run->Click("closeNotice");
    QFile::remove(path);
    ASSERT_TRUE(QDir{}.mkpath(path + "/full"));
    run->Click("primary");

    EXPECT_TRUE(run->Notice().contains("cannot save"));
    EXPECT_FALSE(run->Notice().contains("export.txt"));
}

TEST_F(TestProgressSession, closing_the_app_saves_what_an_earlier_save_could_not)
{
    run->session.Start(path);
    QFile::remove(path);
    ASSERT_TRUE(QDir{}.mkpath(path + "/full"));
    run->Click("primary");
    run->Answer(0);

    int questions = 0;
    run->session.confirm = [&questions](const QString&)
    {
        ++questions;
        return false;
    };
    EXPECT_FALSE(run->window.close());
    EXPECT_EQ(questions, 1);

    ASSERT_TRUE(QDir{ path }.removeRecursively());
    EXPECT_TRUE(run->window.close());
    EXPECT_EQ(questions, 1);
    EXPECT_EQ(ProgressFile::ReadFrom(path).record.attempts.size(), 1u);
}

TEST_F(TestProgressSession, an_export_and_an_import_move_the_progress_to_another_machine)
{
    const auto moved = folder.filePath("moved.txt");
    run->session.Start(path);
    run->Click("primary");
    run->Answer(0);
    run->session.chooseExport = [&moved]()
    {
        return moved;
    };
    run->Choose("exportProgress");

    AppRun other{ 9 };
    QString question;
    other.session.Start(folder.filePath("other/progress.txt"));
    other.session.chooseImport = run->session.chooseExport;
    other.session.confirm = [&question](const QString& asked)
    {
        question = asked;
        return true;
    };
    other.Choose("importProgress");

    EXPECT_TRUE(question.contains("replaces"));
    EXPECT_EQ(other.StepOf(0), Step::test);
    EXPECT_EQ(ProgressFile::ReadFrom(folder.filePath("other/progress.txt")).record, ProgressFile::ReadFrom(path).record);
}

TEST_F(TestProgressSession, an_import_changes_nothing_when_the_learner_stops_or_the_file_is_wrong)
{
    run->session.Start(path);
    run->Click("primary");
    const auto before = ProgressFile::ReadFrom(path).record;
    const auto good = folder.filePath("good.txt");
    ASSERT_TRUE(ProgressFile::WriteTo(good, {}).isEmpty());
    const auto refuse = [](const QString&)
    {
        return false;
    };
    const auto accept = [](const QString&)
    {
        return true;
    };

    const auto import = [this](const QString& name, const std::function<bool(const QString&)>& answer)
    {
        run->session.chooseImport = [name]()
        {
            return name;
        };
        run->session.confirm = answer;
        run->Choose("importProgress");
    };

    import("", accept);
    import(good, refuse);
    EXPECT_TRUE(run->Notice().isEmpty());
    import(folder.filePath("missing.txt"), accept);
    EXPECT_TRUE(run->Notice().contains("Nothing changed"));

    EXPECT_EQ(run->StepOf(0), Step::predict);
    EXPECT_EQ(ProgressFile::ReadFrom(path).record, before);
}

TEST_F(TestProgressSession, an_erase_asks_first)
{
    run->session.Start(path);
    run->Click("primary");
    run->Answer(0);
    run->session.confirm = [](const QString&)
    {
        return false;
    };
    run->Choose("eraseProgress");
    EXPECT_EQ(run->StepOf(0), Step::test);

    run->session.confirm = [](const QString&)
    {
        return true;
    };
    run->Choose("eraseProgress");
    EXPECT_EQ(run->StepOf(0), Step::claim);
    EXPECT_TRUE(ProgressFile::ReadFrom(path).record.attempts.empty());
    Restart();
    EXPECT_EQ(run->StepOf(0), Step::claim);
}

TEST_F(TestProgressSession, names_the_lessons_that_an_update_changed)
{
    run->session.Start(path);
    run->Click("primary");
    run.reset();
    auto record = ProgressFile::ReadFrom(path).record;
    ++record.bookmarks.at("implication").prediction.fingerprint;
    ASSERT_TRUE(ProgressFile::WriteTo(path, record).isEmpty());
    run = std::make_unique<AppRun>(77);
    run->session.Start(path);

    EXPECT_TRUE(run->Notice().contains("If … then")) << run->Notice().toStdString();
    EXPECT_EQ(run->StepOf(0), Step::claim);
}

TEST_F(TestProgressSession, the_learner_can_close_a_notice)
{
    run->session.StartSafely();
    EXPECT_FALSE(run->Notice().isEmpty());
    run->Click("closeNotice");

    EXPECT_TRUE(run->Notice().isEmpty());
}
