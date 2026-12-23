#include "lab/app/ProgressSession.hpp"
#include "lab/app/LessonWindow.hpp"
#include <QDateTime>
#include <QDir>
#include <QFileDialog>
#include <QMessageBox>
#include <QStringList>
#include <utility>

namespace lab::app
{
    namespace
    {
        constexpr auto fileFilter = "Progress (*.txt)";
    }

    ProgressSession::ProgressSession(LessonWindow& window, std::vector<lesson::Lesson*> lessons)
        : window(window)
        , progress(std::move(lessons))
    {
        chooseExport = [&window]()
        {
            return QFileDialog::getSaveFileName(&window, "Export Progress", "engineering-math-visual-lab-progress.txt", fileFilter);
        };
        chooseImport = [&window]()
        {
            return QFileDialog::getOpenFileName(&window, "Import Progress", {}, fileFilter);
        };
        confirm = [&window](const QString& question)
        {
            return QMessageBox::question(&window, "Progress", question, QMessageBox::Yes | QMessageBox::No, QMessageBox::No) == QMessageBox::Yes;
        };
        window.EnableProgressMenu(false);
    }

    ProgressSession::~ProgressSession()
    {
        window.onAnswer = nullptr;
        window.onStep = nullptr;
        window.onExport = nullptr;
        window.onImport = nullptr;
        window.onErase = nullptr;
    }

    QString ProgressSession::Start(const QString& path)
    {
        file.emplace(path);
        auto opened = file->Open();
        const auto log = opened.found ? QString("Progress restored from %1: %2 lessons, %3 answers").arg(path).arg(opened.record.bookmarks.size()).arg(opened.record.attempts.size())
                                      : QString{ "No saved progress" };

        window.onAnswer = [this](const lesson::Lesson& lesson)
        {
            progress.NoteAnswer(lesson, QDateTime::currentSecsSinceEpoch());
        };
        window.onStep = [this](const lesson::Lesson& lesson)
        {
            progress.NoteOpen(lesson);
            Save();
        };
        window.onExport = [this]()
        {
            Export();
        };
        window.onImport = [this]()
        {
            Import();
        };
        window.onErase = [this]()
        {
            Erase();
        };
        window.EnableProgressMenu(file->MaySave());

        const auto notice = (opened.notice + " " + Load(std::move(opened.record))).trimmed();
        if (!notice.isEmpty() && !saveFailed)
            window.Notify(notice);
        return notice.isEmpty() ? log : log + ". " + notice;
    }

    QString ProgressSession::StartSafely()
    {
        const QString notice{ "Safe start: the app does not load your progress and does not save." };
        window.Notify(notice);
        return notice;
    }

    QString ProgressSession::Load(progress::Record record)
    {
        const auto startedAgain = progress.Load(std::move(record));
        window.Refresh(progress.OpenLesson());
        if (startedAgain.empty())
            return {};

        QStringList titles;
        for (const auto& title : startedAgain)
            titles << QString::fromStdString(title);
        return "These lessons changed with an update and start again: " + titles.join(", ") + ".";
    }

    void ProgressSession::Save()
    {
        if (!file->MaySave())
            return;

        const auto reason = file->Save(progress.Current());
        if (!reason.isEmpty())
            window.Notify("The app cannot save your progress: " + reason + ". It tries again at the next step.");
        else if (saveFailed)
            window.Notify({});
        saveFailed = !reason.isEmpty();
    }

    void ProgressSession::Export()
    {
        const auto path = chooseExport();
        if (path.isEmpty())
            return;

        const auto reason = ProgressFile::WriteTo(path, progress.Current());
        window.Notify(reason.isEmpty() ? "Your progress is now also in " + QDir::toNativeSeparators(path) : "The export failed: " + reason);
    }

    void ProgressSession::Import()
    {
        const auto path = chooseImport();
        if (path.isEmpty())
            return;

        auto result = ProgressFile::ReadFrom(path);
        if (result.status == progress::ReadStatus::newerVersion)
            window.Notify("A newer version of the app wrote this file. Nothing changed.");
        else if (result.status == progress::ReadStatus::unreadable)
            window.Notify("The app cannot read progress from this file. Nothing changed.");
        else if (confirm("The import replaces all your progress. Continue?"))
        {
            const auto notice = Load(std::move(result.record));
            if (!saveFailed)
                window.Notify(notice);
        }
    }

    void ProgressSession::Erase()
    {
        if (confirm("This erases every answer and every completed lesson. Continue?"))
            Load({});
    }
}
