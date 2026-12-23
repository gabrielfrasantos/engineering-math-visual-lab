#include "lab/app/LessonWindow.hpp"
#include "lab/app/ControlPanel.hpp"
#include "lab/app/LessonPanel.hpp"
#include "ui/backend/qt/QtPaintedWidget.hpp"
#include "ui/backend/qt/QtTheme.hpp"
#include <QAction>
#include <QLabel>
#include <QMenuBar>
#include <QRandomGenerator>
#include <QSettings>
#include <QSplitter>
#include <QStatusBar>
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
    }

    LessonWindow::LessonWindow(determinant::DeterminantLesson& lesson)
        : lesson(lesson)
        , view(determinant::StartView())
        , lessonPanel(new LessonPanel{ this })
        , controlPanel(new ControlPanel{ this })
        , splitter(new QSplitter{ this })
        , animation(new QVariantAnimation{ this })
        , start(determinant::Identity())
    {
        setWindowTitle("Engineering Math Visual Lab");
        resize(1280, 760);
        animation->setStartValue(0.0f);
        animation->setEndValue(1.0f);
        animation->setDuration(animationMilliseconds);

        splitter->addWidget(lessonPanel);
        splitter->addWidget(BuildCentre());
        splitter->addWidget(controlPanel);
        splitter->setStretchFactor(1, 1);
        splitter->setChildrenCollapsible(false);
        splitter->setSizes({ 350, 600, 330 });
        setCentralWidget(splitter);

        BuildMenus();
        Connect();
        statusBar()->showMessage("Drag to turn the scene. Turn the wheel to zoom.");
        ShowStep();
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

        auto* helpMenu = menuBar()->addMenu("&Help");
        auto* logFolder = helpMenu->addAction("Open &Log Folder");
        logFolder->setObjectName("openLogFolder");
        connect(logFolder, &QAction::triggered, this, [this]()
            {
                if (onOpenLogFolder)
                    onOpenLogFolder();
            });
    }

    void LessonWindow::Connect()
    {
        connect(lessonPanel, &LessonPanel::PrimaryPressed, this, &LessonWindow::Advance);
        connect(lessonPanel, &LessonPanel::SecondaryPressed, this, [this]()
            {
                if (lesson.OpenProof())
                    ShowStep();
            });
        connect(controlPanel, &ControlPanel::EntryChanged, this, [this](int row, int column, double value)
            {
                if (lesson.SetEntry(static_cast<std::size_t>(row), static_cast<std::size_t>(column), static_cast<float>(value)))
                    ShowChange();
            });
        connect(controlPanel, &ControlPanel::LinearChanged, this, [this](bool linear)
            {
                if (lesson.SetLinear(linear))
                    ShowChange();
            });
        connect(animation, &QVariantAnimation::valueChanged, this, [this](const QVariant& progress)
            {
                Draw(determinant::Blend(start, lesson.Map(), progress.toFloat()));
            });
        connect(animation, &QVariantAnimation::stateChanged, this, [this](QAbstractAnimation::State state)
            {
                if (state == QAbstractAnimation::Stopped)
                    statusBar()->clearMessage();
            });
    }

    void LessonWindow::Advance()
    {
        const auto from = lesson.ShowsResult() ? lesson.Map() : determinant::Identity();

        if (lesson.Runner().OpenQuestion() != nullptr)
        {
            const auto answer = lessonPanel->ChosenAnswer();
            if (!answer || !lesson.Commit(*answer))
                return;
        }
        else if (!lesson.Next())
            lesson.Repeat(QRandomGenerator::global()->generate());

        ShowStep();
        MoveTo(from);
    }

    void LessonWindow::ShowStep()
    {
        animation->stop();
        lessonPanel->ShowStep(lesson);
        controlPanel->ShowStep(lesson);
        Draw(lesson.Map());
    }

    void LessonWindow::ShowChange()
    {
        animation->stop();
        lessonPanel->ShowParagraphs(lesson);
        Draw(lesson.Map());
    }

    void LessonWindow::MoveTo(const determinant::Matrix& from)
    {
        if (!animations->isChecked() || !lesson.ShowsResult() || determinant::SameMap(from, lesson.Map()))
            return;

        start = from;
        statusBar()->showMessage("The box moves to its image. The path is not part of the claim.");
        animation->start();
    }

    void LessonWindow::Draw(const determinant::Matrix& map)
    {
        const auto text = QString::fromStdString(lesson.Banner());
        banner->setText(text);
        banner->setVisible(!text.isEmpty());

        auto state = lesson.Scene();
        state.map = map;
        determinant::BuildScene(view.Scene(), state);
        view.Refresh();
        controlPanel->ShowNumbers(lesson, map);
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
}
