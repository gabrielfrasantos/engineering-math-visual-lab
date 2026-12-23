#pragma once

#include "lab/lesson/Lesson.hpp"
#include <QWidget>
#include <optional>

class QButtonGroup;
class QLabel;
class QPushButton;
class QVBoxLayout;

namespace lab::app
{
    // The left side of the window: the text of the step, the answers and the buttons.
    class LessonPanel
        : public QWidget
    {
        Q_OBJECT

    public:
        explicit LessonPanel(QWidget* parent = nullptr);

        void ShowStep(const lesson::Lesson& lesson);
        void ShowParagraphs(const lesson::Lesson& lesson);

        [[nodiscard]] std::optional<std::size_t> ChosenAnswer() const;

    signals:
        void PrimaryPressed();
        void SecondaryPressed();

    private:
        void ShowAnswers(const lesson::Question* question);
        void EnablePrimary(bool enabled);

        QLabel* track;
        QLabel* step;
        QVBoxLayout* paragraphs;
        QVBoxLayout* answers;
        QButtonGroup* group;
        QPushButton* primary;
        QPushButton* secondary;
    };
}
