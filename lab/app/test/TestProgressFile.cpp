#include "lab/app/ProgressFile.hpp"
#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QTemporaryDir>
#include <gmock/gmock.h>

namespace
{
    using lab::app::ProgressFile;
    using lab::progress::ReadStatus;

    class TestProgressFile
        : public testing::Test
    {
    protected:
        TestProgressFile()
        {
            record.openLesson = "determinant";
        }

        void Put(const QByteArray& content)
        {
            QFile file{ path };
            ASSERT_TRUE(file.open(QIODevice::WriteOnly));
            file.write(content);
        }

        static QByteArray Content(const QString& name)
        {
            QFile file{ name };
            EXPECT_TRUE(file.open(QIODevice::ReadOnly)) << name.toStdString();
            return file.readAll();
        }

        QTemporaryDir folder;
        const QString path{ folder.filePath("progress.txt") };
        lab::progress::Record record;
    };
}

TEST_F(TestProgressFile, starts_empty_in_a_folder_that_does_not_exist)
{
    const auto inner = folder.filePath("new/folder/progress.txt");
    ProgressFile file{ inner };
    const auto opened = file.Open();

    EXPECT_FALSE(opened.found);
    EXPECT_TRUE(opened.notice.isEmpty());
    EXPECT_TRUE(file.MaySave());
    EXPECT_TRUE(file.Save(record).isEmpty());
    EXPECT_TRUE(QFile::exists(inner));
}

TEST_F(TestProgressFile, the_next_start_finds_the_saved_record)
{
    {
        ProgressFile file{ path };
        file.Open();
        EXPECT_TRUE(file.Save(record).isEmpty());
    }
    ProgressFile next{ path };
    const auto opened = next.Open();

    EXPECT_TRUE(opened.found);
    EXPECT_EQ(opened.record, record);
}

TEST_F(TestProgressFile, moves_an_unreadable_record_aside_and_says_where)
{
    Put("damaged");
    ProgressFile file{ path };
    const auto opened = file.Open();

    const auto old = QDir{ folder.path() }.entryInfoList({ "progress-unreadable-*.txt" });
    ASSERT_EQ(old.size(), 1);
    EXPECT_EQ(Content(old.front().filePath()), "damaged");
    EXPECT_TRUE(opened.notice.contains(QDir::toNativeSeparators(old.front().filePath()))) << opened.notice.toStdString();
    EXPECT_FALSE(opened.found);
    EXPECT_FALSE(QFile::exists(path));
    EXPECT_TRUE(file.MaySave());
}

TEST_F(TestProgressFile, never_changes_a_record_from_a_newer_version)
{
    const QByteArray newer{ "engineering-math-visual-lab-progress 2\nnew things\n" };
    Put(newer);
    ProgressFile file{ path };
    const auto opened = file.Open();

    EXPECT_FALSE(file.MaySave());
    EXPECT_FALSE(file.Save(record).isEmpty());
    EXPECT_EQ(Content(path), newer);
    EXPECT_TRUE(opened.notice.contains("newer version"));
}

TEST_F(TestProgressFile, a_second_copy_reads_but_does_not_save)
{
    ProgressFile first{ path };
    first.Open();
    first.Save(record);
    ProgressFile second{ path };
    const auto opened = second.Open();

    EXPECT_EQ(opened.record, record);
    EXPECT_FALSE(second.MaySave());
    EXPECT_TRUE(opened.notice.contains("already runs"));
    EXPECT_FALSE(second.Save({}).isEmpty());
    EXPECT_TRUE(first.MaySave());
    EXPECT_EQ(ProgressFile::ReadFrom(path).record, record);
}

#ifndef Q_OS_WIN
// Windows does not let another program touch the lock while the first copy runs.
TEST_F(TestProgressFile, a_first_copy_that_runs_for_days_keeps_its_lock)
{
    ProgressFile first{ path };
    first.Open();
    QFile lock{ path + ".lock" };
    ASSERT_TRUE(lock.open(QIODevice::ReadWrite));
    ASSERT_TRUE(lock.setFileTime(QDateTime::currentDateTime().addDays(-3), QFileDevice::FileModificationTime));
    lock.close();
    ProgressFile second{ path };
    second.Open();

    EXPECT_FALSE(second.MaySave());
}
#endif

TEST_F(TestProgressFile, a_lock_that_nobody_holds_never_stops_the_app)
{
    for (const auto& left : { QByteArray{}, QByteArray(40, '\0'), QByteArray{ "999999\nengineering-math-visual-lab\nanother-machine\n\n" } })
    {
        QFile lock{ path + ".lock" };
        ASSERT_TRUE(lock.open(QIODevice::WriteOnly));
        lock.write(left);
        lock.close();
        ProgressFile file{ path };

        EXPECT_TRUE(file.Open().notice.isEmpty());
        EXPECT_TRUE(file.MaySave());
        ProgressFile second{ path };
        second.Open();
        EXPECT_FALSE(second.MaySave());
    }
}

TEST_F(TestProgressFile, a_second_copy_leaves_an_unreadable_record_in_place)
{
    ProgressFile first{ path };
    first.Open();
    Put("damaged");
    ProgressFile second{ path };
    second.Open();

    EXPECT_EQ(Content(path), "damaged");
}

TEST_F(TestProgressFile, does_not_replace_something_that_it_cannot_open)
{
    ASSERT_TRUE(QDir{}.mkpath(path));
    ProgressFile file{ path };
    const auto opened = file.Open();

    EXPECT_FALSE(file.MaySave());
    EXPECT_FALSE(opened.notice.isEmpty());
}

TEST_F(TestProgressFile, a_failed_save_gives_a_reason)
{
    EXPECT_FALSE(ProgressFile::WriteTo(folder.filePath("missing/progress.txt"), record).isEmpty());
    EXPECT_EQ(ProgressFile::ReadFrom(folder.filePath("missing/progress.txt")).status, ReadStatus::unreadable);
}
