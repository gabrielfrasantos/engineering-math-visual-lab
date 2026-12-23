#include "lab/app/LessonWindow.hpp"
#include "lab/app/ProgressSession.hpp"
#include "lab/catalogue/Catalogue.hpp"
#include "ui/backend/qt/QtTheme.hpp"
#include "ui/backend/qt/update/CrashReporter.hpp"
#include "ui/backend/qt/update/IssueLog.hpp"
#include <QApplication>
#include <QDesktopServices>
#include <QDir>
#include <QRandomGenerator>
#include <QSettings>
#include <QStandardPaths>
#include <QStringList>
#include <QSysInfo>
#include <QTimer>
#include <QUrl>

namespace
{
    using ui::backend::qt::update::CrashReporter;
    using ui::backend::qt::update::IssueLog;
    using ui::backend::qt::update::IssueSeverity;

    QDir DataFolder()
    {
        return QDir{ QStandardPaths::writableLocation(QStandardPaths::AppLocalDataLocation) };
    }

    IssueLog::Config LogConfig()
    {
        IssueLog::Config config;
        config.directory = DataFolder().filePath("logs");
        config.baseName = "engineering-math-visual-lab";
        config.minimumQtMessage = QtDebugMsg;
        return config;
    }

    void LogStart(IssueLog& log, const QStringList& arguments)
    {
        log.Write(IssueSeverity::info, "Session started: version " LAB_VERSION);
        log.Write(IssueSeverity::info, QString("System: %1, %2, Qt %3").arg(QSysInfo::prettyProductName(), QSysInfo::currentCpuArchitecture(), qVersion()));
        log.Write(IssueSeverity::info, "Arguments: " + (arguments.isEmpty() ? QString{ "none" } : arguments.join(' ')));
    }

    void RestoreLayout(IssueLog& log, lab::app::LessonWindow& window, const QSettings& settings, bool safeStart)
    {
        if (safeStart)
            log.Write(IssueSeverity::info, "Safe start: saved state ignored");
        else if (window.Restore(settings))
            log.Write(IssueSeverity::info, "Window layout restored from " + settings.fileName());
        else
            log.Write(IssueSeverity::info, "No saved window layout");
    }
}

int main(int argc, char* argv[])
{
    QCoreApplication::setApplicationName("engineering-math-visual-lab");
    QCoreApplication::setApplicationVersion(LAB_VERSION);

    QStringList arguments;
    for (int i = 1; i < argc; ++i)
        arguments << QString::fromLocal8Bit(argv[i]);
    const auto safeStart = arguments.contains("--safe-start");
    const auto closeAfterFirstFrame = arguments.contains("--close-after-first-frame");

    IssueLog log{ LogConfig() };
    log.CaptureQtMessages();
    CrashReporter crashReporter{ log };
    LogStart(log, arguments);

    QApplication application{ argc, argv };
    ui::backend::qt::ApplyTheme(ui::theme::Light());

    lab::catalogue::Catalogue catalogue{ QRandomGenerator::global()->generate() };
    lab::app::LessonWindow window{ catalogue.Lessons() };
    QSettings settings{ DataFolder().filePath("settings.ini"), QSettings::IniFormat };
    RestoreLayout(log, window, settings, safeStart);
    lab::app::ProgressSession session{ window, catalogue.Lessons() };
    log.Write(IssueSeverity::info, safeStart ? session.StartSafely() : session.Start(DataFolder().filePath("progress.txt")));

    window.onOpenLogFolder = [&log]()
    {
        QDesktopServices::openUrl(QUrl::fromLocalFile(log.Directory()));
    };
    window.onFirstFrame = [&log, &window, closeAfterFirstFrame]()
    {
        log.Write(IssueSeverity::info, "First frame");
        if (closeAfterFirstFrame)
            QTimer::singleShot(0, &window, &QWidget::close);
    };
    window.show();

    const auto result = QApplication::exec();
    if (!safeStart)
        window.Save(settings);
    log.Write(IssueSeverity::info, "Session ended");
    return result;
}
