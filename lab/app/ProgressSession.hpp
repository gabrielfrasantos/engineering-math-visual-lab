#pragma once

#include "lab/app/ProgressFile.hpp"
#include "lab/lesson/Lesson.hpp"
#include "lab/progress/Progress.hpp"
#include <QObject>
#include <QString>
#include <functional>
#include <optional>
#include <vector>

namespace lab::app
{
    class LessonWindow;

    // Connects the window, the lessons and the record.
    class ProgressSession
        : public QObject
    {
        Q_OBJECT

    public:
        // The window and the lessons must outlive this object.
        ProgressSession(LessonWindow& window, std::vector<lesson::Lesson*> lessons);
        ~ProgressSession() override;

        // Restores the progress and saves from now on. Returns a line for the log.
        QString Start(const QString& path);
        // Neither loads nor saves.
        QString StartSafely();

        // Each asks the learner. An empty path means that the learner stopped.
        std::function<QString()> chooseExport;
        std::function<QString()> chooseImport;
        std::function<bool(const QString& question)> confirm;

    private:
        void Save();
        void Export();
        void Import();
        void Erase();
        // Returns a sentence about the lessons that start again.
        QString Load(progress::Record record);

        LessonWindow& window;
        progress::Progress progress;
        std::optional<ProgressFile> file;
        bool saveFailed{ false };
    };
}
