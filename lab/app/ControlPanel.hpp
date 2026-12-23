#pragma once

#include "lab/lesson/Lesson.hpp"
#include <QWidget>
#include <vector>

class QCheckBox;
class QDoubleSpinBox;
class QLabel;
class QPlainTextEdit;
class QToolButton;
class QVBoxLayout;

namespace lab::app
{
    // The right side of the window: the controls, the hypothesis, the live numbers and the code.
    class ControlPanel
        : public QWidget
    {
        Q_OBJECT

    public:
        explicit ControlPanel(QWidget* parent = nullptr);

        void SetLesson(const lesson::Lesson& lesson);
        void ShowStep(const lesson::Lesson& lesson);
        void ShowValues(const lesson::Lesson& lesson);
        void ShowNumbers(const lesson::Lesson& lesson, const std::vector<float>& shown);

    signals:
        void ValueChanged(int index, double value);
        void HypothesisChanged(bool holds);

    private:
        QWidget* MakeGroup(const lesson::ControlGroup& group);
        void SetUpCode();

        std::vector<QDoubleSpinBox*> controls;
        std::vector<QWidget*> groups;
        QLabel* lock;
        QVBoxLayout* groupLayout;
        QCheckBox* hypothesis;
        QVBoxLayout* numbers;
        QToolButton* showCode;
        QPlainTextEdit* code;
    };
}
