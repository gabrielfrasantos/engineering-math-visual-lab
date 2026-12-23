#pragma once

#include "lab/determinant/DeterminantLesson.hpp"
#include "ui/stage/StageView.hpp"
#include <QMainWindow>
#include <functional>

class QAction;
class QLabel;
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
        explicit LessonWindow(determinant::DeterminantLesson& lesson);

        void SetAnimations(bool enabled);
        [[nodiscard]] bool Animating() const;

        // Returns false when the settings hold no usable layout.
        bool Restore(const QSettings& settings);
        void Save(QSettings& settings) const;

        std::function<void()> onOpenLogFolder;
        std::function<void()> onFirstFrame;

    protected:
        void paintEvent(QPaintEvent* event) override;

    private:
        void BuildMenus();
        QWidget* BuildCentre();
        void Connect();

        void Advance();
        void ShowStep();
        void ShowChange();
        void MoveTo(const determinant::Matrix& from);
        void Draw(const determinant::Matrix& map);

        determinant::DeterminantLesson& lesson;
        ui::stage::StageView view;
        LessonPanel* lessonPanel;
        ControlPanel* controlPanel;
        QSplitter* splitter;
        QLabel* banner{ nullptr };
        ui::backend::qt::QtPaintedWidget* scene{ nullptr };
        QAction* animations{ nullptr };
        QVariantAnimation* animation;
        determinant::Matrix start;
    };
}
