#pragma once

#include "lab/progress/Record.hpp"
#include <QLockFile>
#include <QString>

namespace lab::app
{
    // The record on the disk. One copy of the app at a time may change it.
    class ProgressFile
    {
    public:
        struct Opened
        {
            progress::Record record;
            // Empty when the learner needs to know nothing.
            QString notice;
            bool found{ false };
        };

        explicit ProgressFile(const QString& path);

        // Moves an unreadable record aside. Call once.
        Opened Open();
        // False when this copy must not change the record.
        [[nodiscard]] bool MaySave() const;
        // Replaces the old record only after the new one is complete. Returns the reason of a failure.
        QString Save(const progress::Record& record);

        [[nodiscard]] static QString WriteTo(const QString& path, const progress::Record& record);
        [[nodiscard]] static progress::ReadResult ReadFrom(const QString& path);

    private:
        QString SetAside();

        QString path;
        QLockFile lock;
        bool maySave{ false };
    };
}
