#include "lab/app/LessonWindow.hpp"
#include "lab/app/ControlPanel.hpp"
#include "lab/app/LessonPanel.hpp"
#include "ui/backend/qt/QtPaintedWidget.hpp"
#include "ui/backend/qt/QtTheme.hpp"
#include <QAction>
#include <QCloseEvent>
#include <QHBoxLayout>
#include <QLabel>
#include <QListWidget>
#include <QMenuBar>
#include <QRandomGenerator>
#include <QSettings>
#include <QSignalBlocker>
#include <QSplitter>
#include <QStatusBar>
#include <QToolButton>
#include <QVBoxLayout>
#include <QVariantAnimation>
#include <utility>

namespace lab::app
{
    namespace
    {
        constexpr int animationMilliseconds{ 1200 };
        constexpr auto geometryKey = "window/geometry";
        constexpr auto splitterKey = "window/splitter";
        constexpr auto animationsKey = "view/animations";

        std::vector<float> Blend(const std::vector<float>& from, const std::vector<float>& to, float progress)
        {
            std::vector<float> values;
            for (std::size_t i = 0; i < to.size(); ++i)
                values.push_back(from[i] * (1.0f - progress) + to[i] * progress);
            return values;
        }

        QString ListText(const lesson::Lesson& lesson)
        {
            const auto& text = lesson.Text();
            const auto step = lesson.Runner().Current();
            auto line = QString::fromStdString(text.track + " " + std::to_string(text.place) + " · " + text.title);
            if (lesson.Completed())
                line += " (complete)";
            else if (step != lesson::Step::claim)
                line += QString(" (step %1 of 7)").arg(static_cast<int>(step) + 1);
            return line;
        }
    }

    LessonWindow::LessonWindow(std::vector<lesson::Lesson*> lessons)
        : lessons(std::move(lessons))
        , lesson(this->lessons.front())
        , view(lesson->StartView())
        , list(new QListWidget{ this })
        , lessonPanel(new LessonPanel{ this })
        , controlPanel(new ControlPanel{ this })
        , splitter(new QSplitter{ this })
        , animation(new QVariantAnimation{ this })
        , start(lesson->Values())
    {
        setWindowTitle("Engineering Math Visual Lab");
        resize(1280, 760);
        animation->setStartValue(0.0f);
        animation->setEndValue(1.0f);
        animation->setDuration(animationMilliseconds);

        splitter->addWidget(BuildLeft());
        splitter->addWidget(BuildCentre());
        splitter->addWidget(controlPanel);
        splitter->setStretchFactor(1, 1);
        splitter->setChildrenCollapsible(false);
        splitter->setSizes({ 350, 600, 330 });
        auto* centre = new QWidget{ this };
        auto* layout = new QVBoxLayout{ centre };
        layout->setContentsMargins(0, 0, 0, 0);
        layout->setSpacing(0);
        layout->addWidget(BuildNotice());
        layout->addWidget(splitter, 1);
        setCentralWidget(centre);

        BuildMenus();
        Connect();
        statusBar()->showMessage("Drag to turn the scene. Turn the wheel to zoom.");
        Open(0);
    }

    QWidget* LessonWindow::BuildNotice()
    {
        noticeBar = new QWidget{ this };
        notice = new QLabel{ noticeBar };
        notice->setObjectName("notice");
        notice->setWordWrap(true);
        notice->setTextFormat(Qt::PlainText);
        notice->setTextInteractionFlags(Qt::TextSelectableByMouse);
        auto* close = new QToolButton{ noticeBar };
        close->setObjectName("closeNotice");
        close->setText("Close");
        connect(close, &QToolButton::clicked, noticeBar, &QWidget::hide);

        auto* layout = new QHBoxLayout{ noticeBar };
        layout->addWidget(notice, 1);
        layout->addWidget(close);
        noticeBar->hide();
        return noticeBar;
    }

    QWidget* LessonWindow::BuildLeft()
    {
        auto* left = new QWidget{ this };
        list->setObjectName("lessons");
        for (std::size_t i = 0; i < lessons.size(); ++i)
            list->addItem(QString{});
        list->setCurrentRow(0);
        list->setSizeAdjustPolicy(QAbstractScrollArea::AdjustToContents);
        list->setSizePolicy(QSizePolicy::Preferred, QSizePolicy::Maximum);

        auto* layout = new QVBoxLayout{ left };
        layout->setContentsMargins(0, 0, 0, 0);
        layout->addWidget(list);
        layout->addWidget(lessonPanel, 1);
        return left;
    }

    QWidget* LessonWindow::BuildCentre()
    {
        auto* centre = new QWidget{ this };
        banner = new QLabel{ centre };
        banner->setObjectName("banner");
        banner->setAlignment(Qt::AlignCenter);
        ui::backend::qt::StyleStatusLabel(*banner, ui::theme::StatusLevel::Fault);
        scene = new ui::backend::qt::QtPaintedWidget{ view, centre };
        scene->setObjectName("scene");

        auto* layout = new QVBoxLayout{ centre };
        layout->setContentsMargins(0, 0, 0, 0);
        layout->addWidget(banner);
        layout->addWidget(scene, 1);
        return centre;
    }

    void LessonWindow::BuildMenus()
    {
        auto* viewMenu = menuBar()->addMenu("&View");
        auto* startView = viewMenu->addAction("&Start View");
        startView->setShortcut(Qt::Key_Home);
        connect(startView, &QAction::triggered, this, [this]()
            {
                view.Camera().Reset();
                scene->update();
            });
        animations = viewMenu->addAction("&Animations");
        animations->setObjectName("animations");
        animations->setCheckable(true);
        animations->setChecked(true);

        BuildProgressMenu();

        auto* helpMenu = menuBar()->addMenu("&Help");
        auto* logFolder = helpMenu->addAction("Open &Log Folder");
        logFolder->setObjectName("openLogFolder");
        connect(logFolder, &QAction::triggered, this, [this]()
            {
                if (onOpenLogFolder)
                    onOpenLogFolder();
            });
    }

    void LessonWindow::BuildProgressMenu()
    {
        auto* progressMenu = menuBar()->addMenu("&Progress");
        const auto add = [this, progressMenu](const char* text, const char* name, const std::function<void()>& handler)
        {
            auto* action = progressMenu->addAction(text);
            action->setObjectName(name);
            action->setEnabled(false);
            connect(action, &QAction::triggered, this, [&handler]()
                {
                    if (handler)
                        handler();
                });
            return action;
        };
        exportProgress = add("&Export…", "exportProgress", onExport);
        importProgress = add("&Import…", "importProgress", onImport);
        eraseProgress = add("E&rase…", "eraseProgress", onErase);
    }

    void LessonWindow::Connect()
    {
        connect(list, &QListWidget::currentRowChanged, this, &LessonWindow::Open);
        connect(lessonPanel, &LessonPanel::PrimaryPressed, this, &LessonWindow::Advance);
        connect(lessonPanel, &LessonPanel::SecondaryPressed, this, [this]()
            {
                if (!lesson->OpenProof())
                    return;
                ShowStep();
                TellStep();
            });
        connect(controlPanel, &ControlPanel::ValueChanged, this, [this](int index, double value)
            {
                if (lesson->SetValue(static_cast<std::size_t>(index), static_cast<float>(value)))
                    ShowChange();
            });
        connect(controlPanel, &ControlPanel::HypothesisChanged, this, [this](bool holds)
            {
                if (lesson->SetHypothesis(holds))
                    ShowChange();
            });
        connect(animation, &QVariantAnimation::valueChanged, this, [this](const QVariant& progress)
            {
                Draw(Blend(start, lesson->Values(), progress.toFloat()));
            });
        connect(animation, &QVariantAnimation::stateChanged, this, [this](QAbstractAnimation::State state)
            {
                if (state == QAbstractAnimation::Stopped)
                    statusBar()->clearMessage();
            });
    }

    void LessonWindow::Open(int index)
    {
        if (index < 0)
            return;

        lesson = lessons[static_cast<std::size_t>(index)];
        controlPanel->SetLesson(*lesson);
        UseStartView();
        ShowStep();
        TellStep();
    }

    void LessonWindow::Refresh(std::size_t index)
    {
        const QSignalBlocker blocker{ list };
        list->setCurrentRow(static_cast<int>(index));
        Open(static_cast<int>(index));
    }

    void LessonWindow::TellStep()
    {
        if (onStep)
            onStep(*lesson);
    }

    void LessonWindow::Notify(const QString& text)
    {
        notice->setText(text);
        noticeBar->setVisible(!text.isEmpty());
    }

    bool LessonWindow::ShowsNotice() const
    {
        return !noticeBar->isHidden();
    }

    void LessonWindow::EnableProgressMenu(bool read, bool change)
    {
        exportProgress->setEnabled(read);
        importProgress->setEnabled(change);
        eraseProgress->setEnabled(change);
    }

    void LessonWindow::UseStartView()
    {
        const auto config = lesson->StartView();
        view.Camera() = ui::scene::OrbitCamera{ config.pose, config.limits, config.projection };
        view.SetOptions(config.render);
    }

    void LessonWindow::Advance()
    {
        const auto hypothesisHeld = lesson->HypothesisHolds();
        const auto from = lesson->ShowsResult() ? lesson->Values() : lesson->RestValues();

        if (lesson->Runner().OpenQuestion() != nullptr)
        {
            const auto answer = lessonPanel->ChosenAnswer();
            if (!answer || !lesson->Commit(*answer))
                return;
            if (onAnswer)
                onAnswer(*lesson);
        }
        else if (!lesson->Next())
            lesson->Repeat(QRandomGenerator::global()->generate());

        ShowStep();
        // A move away from a broken hypothesis would show the claim fail while the hypothesis is on.
        if (hypothesisHeld == lesson->HypothesisHolds())
            MoveFrom(from);
        TellStep();
    }

    void LessonWindow::ShowStep()
    {
        animation->stop();
        ShowList();
        lessonPanel->ShowStep(*lesson);
        controlPanel->ShowStep(*lesson);
        Draw(lesson->Values());
    }

    void LessonWindow::ShowChange()
    {
        animation->stop();
        lessonPanel->ShowParagraphs(*lesson);
        controlPanel->ShowValues(*lesson);
        Draw(lesson->Values());
    }

    void LessonWindow::ShowList()
    {
        for (std::size_t i = 0; i < lessons.size(); ++i)
            list->item(static_cast<int>(i))->setText(ListText(*lessons[i]));
    }

    void LessonWindow::MoveFrom(const std::vector<float>& from)
    {
        if (!animations->isChecked() || !lesson->ShowsResult() || from == lesson->Values())
            return;

        start = from;
        statusBar()->showMessage("The scene moves to the new numbers. The path is not part of the claim.");
        animation->start();
    }

    void LessonWindow::Draw(const std::vector<float>& shown)
    {
        const auto text = QString::fromStdString(lesson->Banner());
        banner->setText(text);
        banner->setVisible(!text.isEmpty());

        lesson->BuildScene(view.Scene(), shown);
        view.Refresh();
        controlPanel->ShowNumbers(*lesson, shown);
    }

    void LessonWindow::SetAnimations(bool enabled)
    {
        animations->setChecked(enabled);
    }

    bool LessonWindow::Animating() const
    {
        return animation->state() == QAbstractAnimation::Running;
    }

    bool LessonWindow::Restore(const QSettings& settings)
    {
        SetAnimations(settings.value(animationsKey, animations->isChecked()).toBool());
        const auto geometry = restoreGeometry(settings.value(geometryKey).toByteArray());
        const auto sizes = splitter->restoreState(settings.value(splitterKey).toByteArray());
        return geometry && sizes;
    }

    void LessonWindow::Save(QSettings& settings) const
    {
        settings.setValue(geometryKey, saveGeometry());
        settings.setValue(splitterKey, splitter->saveState());
        settings.setValue(animationsKey, animations->isChecked());
    }

    void LessonWindow::paintEvent(QPaintEvent* event)
    {
        QMainWindow::paintEvent(event);
        if (const auto notify = std::exchange(onFirstFrame, nullptr))
            notify();
    }

    void LessonWindow::closeEvent(QCloseEvent* event)
    {
        if (onClose && !onClose())
            event->ignore();
        else
            QMainWindow::closeEvent(event);
    }
}
