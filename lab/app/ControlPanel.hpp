#pragma once

#include "lab/determinant/DeterminantLesson.hpp"
#include <QWidget>
#include <array>

class QCheckBox;
class QDoubleSpinBox;
class QGridLayout;
class QLabel;
class QPlainTextEdit;
class QToolButton;

namespace lab::app
{
    // The right side of the window: the matrix, the hypothesis, the live numbers and the code.
    class ControlPanel
        : public QWidget
    {
        Q_OBJECT

    public:
        explicit ControlPanel(QWidget* parent = nullptr);

        void ShowStep(const determinant::DeterminantLesson& lesson);
        void ShowNumbers(const determinant::DeterminantLesson& lesson, const determinant::Matrix& shown);

    signals:
        void EntryChanged(int row, int column, double value);
        void LinearChanged(bool linear);

    private:
        QWidget* MakeMatrix();
        QWidget* MakeNumbers();

        std::array<std::array<QDoubleSpinBox*, 3>, 3> entries{};
        QLabel* lock;
        QCheckBox* linear;
        QLabel* determinant{ nullptr };
        QLabel* cubes{ nullptr };
        QToolButton* showCode;
        QPlainTextEdit* code;
    };
}
