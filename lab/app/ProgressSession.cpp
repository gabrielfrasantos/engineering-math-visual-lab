#include "lab/app/ProgressSession.hpp"
#include "lab/app/LessonWindow.hpp"
#include <QDateTime>
#include <QDir>
#include <QFileDialog>
#include <QMessageBox>
#include <QRandomGenerator>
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
        window.EnableProgressMenu(false, false);
    }

    ProgressSession::~ProgressSession()
    {
        window.onAnswer = nullptr;
        window.onStep = nullptr;
        window.onClose = nullptr;
        window.onExport = nullptr;
        window.onImport = nullptr;
        window.onErase = nullptr;
    }

    QString ProgressSession::Start(const QString& path)
    {
        file.emplace(path);
        auto opened = file->Open();
        const auto log = opened.found ? QString("Progress restored from %1. Lessons: %2. Answers: %3.").arg(path).arg(opened.record.bookmarks.size()).arg(opened.record.attempts.size())
                                      : QString{ "No saved progress." };
        if (!file->MaySave())
            saveProblem = opened.notice;

        Connect();
        window.EnableProgressMenu(true, file->MaySave());
        const auto startedAgain = Load(std::move(opened.record));
        Tell(file->MaySave() ? (opened.notice + "\n" + startedAgain).trimmed() : startedAgain);
        return (log + " " + opened.notice + " " + startedAgain).simplified();
    }

    void ProgressSession::Connect()
    {
        window.onAnswer = [this](const lesson::Lesson& lesson)
        {
            progress.NoteAnswer(lesson, QDateTime::currentSecsSinceEpoch());
        };
        window.onStep = [this](const lesson::Lesson& lesson)
        {
            progress.NoteOpen(lesson);
            Save();
        };
        window.onClose = [this]()
        {
            return MayClose();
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
    }

    QString ProgressSession::StartSafely()
    {
        Tell("Safe start: the app does not load your progress and does not save.");
        return news;
    }

    QString ProgressSession::Load(progress::Record record)
    {
        const auto startedAgain = progress.Load(std::move(record), QRandomGenerator::global()->generate());
        window.Refresh(progress.OpenLesson());
        if (startedAgain.empty())
            return {};

        QStringList titles;
        for (const auto& title : startedAgain)
            titles << QString::fromStdString(title);
        return "These lessons changed with an update and start again: " + titles.join(", ") + ".";
    }

    void ProgressSession::Tell(const QString& text)
    {
        news = text;
        ShowNotice();
    }

    void ProgressSession::ShowNotice()
    {
        window.Notify((saveProblem + "\n" + news).trimmed());
    }

    void ProgressSession::Save()
    {
        if (!file->MaySave())
            return;

        const auto reason = file->Save(progress.Current());
        const auto failedBefore = std::exchange(saveFailed, !reason.isEmpty());
        if (!saveFailed && !failedBefore)
            return;

        if (saveFailed)
            qWarning("Progress not saved: %s", qUtf8Printable(reason));
        if (!window.ShowsNotice())
            news.clear();
        saveProblem = saveFailed ? "The app cannot save your progress: " + reason + ". It tries again at the next step." : QString{};
        ShowNotice();
    }

    bool ProgressSession::MayClose()
    {
        if (saveFailed)
            Save();
        return !saveFailed || confirm("The app cannot save your last answers. If you close it, they are lost. Close?");
    }

    void ProgressSession::Export()
    {
        const auto path = chooseExport();
        if (path.isEmpty())
            return;

        const auto reason = ProgressFile::WriteTo(path, progress.Current());
        if (!reason.isEmpty())
            qWarning("Progress not exported: %s", qUtf8Printable(reason));
        Tell(reason.isEmpty() ? "The app exported your progress to " + QDir::toNativeSeparators(path) : "The export failed: " + reason);
    }

    void ProgressSession::Import()
    {
        const auto path = chooseImport();
        if (path.isEmpty())
            return;

        auto result = ProgressFile::ReadFrom(path);
        if (result.status == progress::ReadStatus::newerVersion)
            Tell("A newer version of the app wrote this file. Nothing changed.");
        else if (result.status == progress::ReadStatus::unreadable)
            Tell("The app cannot read progress from this file. Nothing changed.");
        else if (confirm("The import replaces all your progress. Continue?"))
            Tell(Load(std::move(result.record)));
    }

    void ProgressSession::Erase()
    {
        if (confirm("This erases every answer and every completed lesson. Continue?"))
            Tell(Load({}));
    }
}
