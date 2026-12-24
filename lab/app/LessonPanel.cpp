#include "lab/app/LessonPanel.hpp"
#include "lab/app/Widgets.hpp"
#include "ui/backend/qt/QtTheme.hpp"
#include <QButtonGroup>
#include <QHBoxLayout>
#include <QLabel>
#include <QMouseEvent>
#include <QPushButton>
#include <QRadioButton>
#include <QScrollArea>
#include <QVBoxLayout>

namespace lab::app
{
    namespace
    {
        using lesson::ParagraphStyle;
        using lesson::Step;

        struct StepNames
        {
            const char* title;
            const char* primary;
        };

        StepNames NamesOf(Step step)
        {
            switch (step)
            {
                case Step::claim:
                    return { "Step 1 of 7: Claim", "Predict" };
                case Step::predict:
                    return { "Step 2 of 7: Predict", "Commit" };
                case Step::test:
                    return { "Step 3 of 7: Test", "Break the claim" };
                case Step::breaking:
                    return { "Step 4 of 7: Break", "Keep the result" };
                case Step::prove:
                    return { "Step 5 of 7: Prove", "Keep the result" };
                case Step::keep:
                    return { "Step 6 of 7: Keep", "Check" };
                case Step::check:
                    return { "Step 7 of 7: Check", "Commit" };
                case Step::complete:
                    break;
            }
            return { "Complete", "Repeat with new numbers" };
        }

        // A radio button cannot wrap its own text.
        class AnswerText
            : public QLabel
        {
        public:
            AnswerText(const QString& text, QRadioButton& button, QWidget* parent)
                : QLabel(text, parent)
                , button(button)
            {
                setTextFormat(Qt::PlainText);
                setWordWrap(true);
                button.setAccessibleName(text);
            }

        protected:
            // Without this the release goes to the parent.
            void mousePressEvent(QMouseEvent* event) override
            {
                event->accept();
            }

            void mouseReleaseEvent(QMouseEvent* event) override
            {
                if (event->button() != Qt::LeftButton || !rect().contains(event->pos()))
                    return;
                button.setFocus();
                button.click();
            }

        private:
            QRadioButton& button;
        };

        QLabel* MakeParagraph(const lesson::Paragraph& paragraph, QWidget* parent)
        {
            auto* label = new QLabel{ QString::fromStdString(paragraph.text), parent };
            label->setTextFormat(Qt::PlainText);
            label->setTextInteractionFlags(Qt::TextSelectableByMouse);
            label->setWordWrap(true);

            const auto loud = paragraph.style == ParagraphStyle::verdict || paragraph.style == ParagraphStyle::task;
            if (paragraph.style == ParagraphStyle::heading)
                Scale(*label, 1.0, true);
            else if (paragraph.style == ParagraphStyle::note)
                Scale(*label, 1.0, false);
            else
                Scale(*label, 1.2, loud);

            if (paragraph.style == ParagraphStyle::note)
                label->setEnabled(false);
            return label;
        }
    }

    LessonPanel::LessonPanel(QWidget* parent)
        : QWidget(parent)
        , track(new QLabel{ this })
        , step(new QLabel{ this })
        , paragraphs(new QVBoxLayout)
        , answers(new QVBoxLayout)
        , group(new QButtonGroup{ this })
        , primary(new QPushButton{ this })
        , secondary(new QPushButton{ "Show the proof", this })
    {
        primary->setObjectName("primary");
        secondary->setObjectName("secondary");
        Scale(*step, 1.4, true);
        paragraphs->setSpacing(12);

        auto* scroll = new QScrollArea{ this };
        auto* page = new QWidget{ scroll };
        auto* pageLayout = new QVBoxLayout{ page };
        pageLayout->setContentsMargins(0, 0, 0, 0);
        pageLayout->addLayout(paragraphs);
        pageLayout->addLayout(answers);
        pageLayout->addStretch();
        scroll->setWidget(page);
        scroll->setWidgetResizable(true);
        scroll->setFrameShape(QFrame::NoFrame);
        scroll->setHorizontalScrollBarPolicy(Qt::ScrollBarAlwaysOff);

        auto* layout = new QVBoxLayout{ this };
        layout->addWidget(track);
        layout->addWidget(step);
        layout->addWidget(scroll, 1);
        layout->addWidget(secondary);
        layout->addWidget(primary);
        setMinimumWidth(300);

        connect(primary, &QPushButton::clicked, this, &LessonPanel::PrimaryPressed);
        connect(secondary, &QPushButton::clicked, this, &LessonPanel::SecondaryPressed);
        connect(group, &QButtonGroup::idClicked, primary, [this]()
            {
                EnablePrimary(true);
            });
    }

    void LessonPanel::ShowStep(const lesson::Lesson& lesson)
    {
        const auto current = lesson.Runner().Current();
        const auto names = NamesOf(current);
        track->setText(QString::fromStdString(lesson.Text().track + " " + std::to_string(lesson.Text().place) + " · " + lesson.Text().title));
        step->setText(names.title);
        primary->setText(names.primary);
        secondary->setVisible(current == Step::breaking);

        ShowParagraphs(lesson);
        ShowAnswers(lesson.Runner().OpenQuestion());
    }

    void LessonPanel::ShowParagraphs(const lesson::Lesson& lesson)
    {
        Clear(*paragraphs);
        for (const auto& paragraph : lesson.Paragraphs())
            if (!paragraph.text.empty())
                paragraphs->addWidget(MakeParagraph(paragraph, this));

        if (lesson.Runner().Current() != Step::keep || lesson.Text().keep.page.empty())
            return;

        auto* page = new QLabel{ "<a href=\"" + QString::fromStdString(lesson.Text().keep.page) + "\">Read the algorithm page: " +
                                     QString::fromStdString(lesson.Text().keep.pageTitle) + "</a>",
            this };
        page->setOpenExternalLinks(true);
        page->setWordWrap(true);
        paragraphs->addWidget(page);
    }

    std::optional<std::size_t> LessonPanel::ChosenAnswer() const
    {
        const auto id = group->checkedId();
        return id < 0 ? std::nullopt : std::optional<std::size_t>{ static_cast<std::size_t>(id) };
    }

    // The primary style gives a disabled button no readable text.
    void LessonPanel::EnablePrimary(bool enabled)
    {
        primary->setEnabled(enabled);
        ui::backend::qt::StyleButton(*primary, enabled ? ui::theme::ButtonRole::Primary : ui::theme::ButtonRole::Default);
    }

    void LessonPanel::ShowAnswers(const lesson::Question* question)
    {
        Clear(*answers);
        EnablePrimary(question == nullptr);
        if (question == nullptr)
            return;

        for (std::size_t i = 0; i < question->answers.size(); ++i)
        {
            const auto id = static_cast<int>(i);
            auto* row = new QWidget{ this };
            auto* button = new QRadioButton{ row };
            auto* text = new AnswerText{ QString::fromStdString(question->answers[i].text), *button, row };
            text->setObjectName(QString("answer%1").arg(id));
            Scale(*text, 1.2, false);
            group->addButton(button, id);

            auto* layout = new QHBoxLayout{ row };
            layout->setContentsMargins(0, 4, 0, 4);
            layout->addWidget(button, 0, Qt::AlignTop);
            layout->addWidget(text, 1);
            answers->addWidget(row);
        }
    }
}
