#pragma once

#include "lab/lesson/Lesson.hpp"
#include "ui/stage/StageView.hpp"
#include <QMainWindow>
#include <cstddef>
#include <functional>
#include <vector>

class QAction;
class QLabel;
class QListWidget;
class QMenu;
class QSettings;
class QSplitter;
class QVariantAnimation;

namespace ui::backend::qt
{
    class QtPaintedWidget;
}

namespace lab::app
{
    class ControlPanel;
    class LessonPanel;

    class LessonWindow
        : public QMainWindow
    {
        Q_OBJECT

    public:
        // The lessons must outlive the window. There must be at least one.
        explicit LessonWindow(std::vector<lesson::Lesson*> lessons);

        void SetAnimations(bool enabled);
        [[nodiscard]] bool Animating() const;

        // Returns false when the settings hold no usable layout.
        bool Restore(const QSettings& settings);
        void Save(QSettings& settings) const;

        // Shows a message above the lesson until the learner closes it. An empty text hides it.
        void Notify(const QString& text);
        void EnableProgressMenu(bool enabled);
        // Shows the lessons again after a change from outside, and opens one.
        void Refresh(std::size_t index);

        // After each committed answer, before onStep.
        std::function<void(const lesson::Lesson&)> onAnswer;
        // After each step, and when the learner opens a lesson.
        std::function<void(const lesson::Lesson&)> onStep;
        std::function<void()> onExport;
        std::function<void()> onImport;
        std::function<void()> onErase;
        std::function<void()> onOpenLogFolder;
        std::function<void()> onFirstFrame;

    protected:
        void paintEvent(QPaintEvent* event) override;

    private:
        void BuildMenus();
        void BuildProgressMenu();
        QWidget* BuildNotice();
        QWidget* BuildLeft();
        QWidget* BuildCentre();
        void Connect();

        void Open(int index);
        void UseStartView();
        void Advance();
        void ShowStep();
        void TellStep();
        void ShowChange();
        void ShowList();
        void MoveFrom(const std::vector<float>& from);
        void Draw(const std::vector<float>& shown);

        std::vector<lesson::Lesson*> lessons;
        lesson::Lesson* lesson;
        ui::stage::StageView view;
        QListWidget* list;
        LessonPanel* lessonPanel;
        ControlPanel* controlPanel;
        QSplitter* splitter;
        QLabel* banner{ nullptr };
        QWidget* noticeBar{ nullptr };
        QLabel* notice{ nullptr };
        QMenu* progressMenu{ nullptr };
        ui::backend::qt::QtPaintedWidget* scene{ nullptr };
        QAction* animations{ nullptr };
        QVariantAnimation* animation;
        std::vector<float> start;
    };
}
