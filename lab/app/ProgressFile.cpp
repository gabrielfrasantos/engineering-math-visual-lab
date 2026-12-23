#include "lab/app/ProgressFile.hpp"
#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QSaveFile>

namespace lab::app
{
    namespace
    {
        using progress::ReadStatus;

        progress::ReadResult Parse(const QByteArray& content)
        {
            return progress::Read({ content.constData(), static_cast<std::size_t>(content.size()) });
        }

        QString Shown(const QString& path)
        {
            return QDir::toNativeSeparators(path);
        }
    }

    ProgressFile::ProgressFile(const QString& path)
        : path(path)
        , lock(path + ".lock")
    {
        // The age of the lock says nothing: the app can run for days.
        lock.setStaleLockTime(0);
    }

    ProgressFile::Opened ProgressFile::Open()
    {
        Opened opened;
        QDir{}.mkpath(QFileInfo{ path }.path());
        // The system refuses the removal while another copy holds the lock. A lock that a crash left behind goes away.
        maySave = lock.tryLock(0) || (lock.removeStaleLockFile() && lock.tryLock(0));
        if (!maySave)
            opened.notice = lock.error() == QLockFile::LockFailedError ? QString{ "The app already runs in another window. This window does not save your progress." }
                                                                       : "The app cannot write to " + Shown(QFileInfo{ path }.path()) + ". It does not save your progress.";
        if (!QFileInfo::exists(path))
            return opened;

        QFile file{ path };
        const auto content = file.open(QIODevice::ReadOnly) ? file.readAll() : QByteArray{};
        if (file.error() != QFileDevice::NoError)
        {
            maySave = false;
            opened.notice = "The app cannot open your progress in " + Shown(path) + ". It starts empty and does not save.";
            return opened;
        }
        file.close();
        const auto result = Parse(content);

        opened.found = result.status == ReadStatus::good;
        opened.record = result.record;
        if (result.status == ReadStatus::newerVersion)
        {
            maySave = false;
            opened.notice = "A newer version of the app wrote your progress. This version does not change it and does not save.";
        }
        else if (result.status == ReadStatus::unreadable && maySave)
            opened.notice = SetAside();
        return opened;
    }

    QString ProgressFile::SetAside()
    {
        const auto aside = QFileInfo{ path }.dir().filePath("progress-unreadable-" + QDateTime::currentDateTime().toString("yyyyMMdd-HHmmss-zzz") + ".txt");
        maySave = QFile::rename(path, aside);
        if (maySave)
            return "The app cannot read your progress and starts empty. The old record is now " + Shown(aside);
        return "The app cannot read your progress in " + Shown(path) + ". It starts empty and does not save.";
    }

    bool ProgressFile::MaySave() const
    {
        return maySave;
    }

    QString ProgressFile::Save(const progress::Record& record)
    {
        return maySave ? WriteTo(path, record) : QString{ "This copy of the app does not save." };
    }

    QString ProgressFile::WriteTo(const QString& path, const progress::Record& record)
    {
        const auto text = QByteArray::fromStdString(progress::Write(record));
        QSaveFile file{ path };
        if (file.open(QIODevice::WriteOnly) && file.write(text) == text.size() && file.commit())
            return {};
        return file.errorString();
    }

    progress::ReadResult ProgressFile::ReadFrom(const QString& path)
    {
        QFile file{ path };
        if (!file.open(QIODevice::ReadOnly))
            return {};
        return Parse(file.readAll());
    }
}
