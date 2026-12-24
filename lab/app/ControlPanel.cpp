#include "lab/app/ControlPanel.hpp"
#include "lab/app/Widgets.hpp"
#include <QCheckBox>
#include <QDoubleSpinBox>
#include <QFontDatabase>
#include <QGridLayout>
#include <QGroupBox>
#include <QLabel>
#include <QPlainTextEdit>
#include <QSignalBlocker>
#include <QToolButton>
#include <QVBoxLayout>

namespace lab::app
{
    namespace
    {
        using lesson::Step;

        constexpr int controlsInRow{ 3 };

        QDoubleSpinBox* MakeControl(QWidget* parent, int index, const QString& name, const lesson::ControlGroup& group)
        {
            auto* control = new QDoubleSpinBox{ parent };
            control->setObjectName(QString("control%1").arg(index));
            control->setAccessibleName(name);
            control->setRange(static_cast<double>(group.minimum), static_cast<double>(group.maximum));
            // First: the range rounds to these decimals.
            control->setDecimals(group.step < 1.0f ? 1 : 0);
            control->setSingleStep(group.step < 1.0f ? 0.1 : static_cast<double>(group.step));
            control->setLocale(QLocale::c());
            return control;
        }
    }

    ControlPanel::ControlPanel(QWidget* parent)
        : QWidget(parent)
        , lock(new QLabel{ this })
        , groupLayout(new QVBoxLayout)
        , hypothesis(new QCheckBox{ this })
        , numbers(new QVBoxLayout)
        , showCode(new QToolButton{ this })
        , code(new QPlainTextEdit{ this })
    {
        lock->setWordWrap(true);
        hypothesis->setObjectName("hypothesis");
        auto* hypotheses = new QGroupBox{ "Hypotheses", this };
        (new QVBoxLayout{ hypotheses })->addWidget(hypothesis);
        auto* liveNumbers = new QGroupBox{ "Live numbers", this };
        liveNumbers->setLayout(numbers);
        SetUpCode();

        auto* layout = new QVBoxLayout{ this };
        layout->addWidget(lock);
        layout->addLayout(groupLayout);
        layout->addWidget(hypotheses);
        layout->addWidget(liveNumbers);
        layout->addWidget(showCode);
        layout->addWidget(code, 1);
        layout->addStretch();
        setMinimumWidth(320);

        connect(hypothesis, &QCheckBox::toggled, this, &ControlPanel::HypothesisChanged);
    }

    void ControlPanel::SetUpCode()
    {
        showCode->setObjectName("showCode");
        showCode->setText("Show the code");
        showCode->setCheckable(true);
        showCode->setToolButtonStyle(Qt::ToolButtonTextBesideIcon);
        showCode->setArrowType(Qt::RightArrow);
        code->setObjectName("code");
        code->setReadOnly(true);
        code->setLineWrapMode(QPlainTextEdit::NoWrap);
        code->setFont(QFontDatabase::systemFont(QFontDatabase::FixedFont));

        connect(showCode, &QToolButton::toggled, this, [this](bool open)
            {
                code->setVisible(open);
                showCode->setArrowType(open ? Qt::DownArrow : Qt::RightArrow);
            });
    }

    QWidget* ControlPanel::MakeGroup(const lesson::ControlGroup& group)
    {
        auto* box = new QGroupBox{ QString::fromStdString(group.title), this };
        auto* grid = new QGridLayout{ box };
        for (std::size_t i = 0; i < group.names.size(); ++i)
        {
            const auto index = static_cast<int>(controls.size());
            const auto name = QString::fromStdString(group.names[i]);
            const auto row = 2 * (static_cast<int>(i) / controlsInRow);
            const auto column = static_cast<int>(i) % controlsInRow;
            auto* control = MakeControl(box, index, name, group);
            if (group.showNames)
                grid->addWidget(new QLabel{ name, box }, row, column);
            grid->addWidget(control, row + 1, column);
            controls.push_back(control);
            connect(control, &QDoubleSpinBox::valueChanged, this, [this, index](double value)
                {
                    emit ValueChanged(index, value);
                });
        }
        return box;
    }

    void ControlPanel::SetLesson(const lesson::Lesson& lesson)
    {
        Clear(*groupLayout);
        controls.clear();
        groups.clear();
        for (const auto& group : lesson.Controls())
        {
            groups.push_back(MakeGroup(group));
            groupLayout->addWidget(groups.back());
        }

        hypothesis->setText(QString::fromStdString(lesson.Text().breaking.hypothesis));
        code->setPlainText(QString::fromStdString(lesson.Text().keep.code));
    }

    void ControlPanel::ShowStep(const lesson::Lesson& lesson)
    {
        const auto unlocked = lesson.Runner().ControlsUnlocked();
        const auto step = lesson.Runner().Current();
        lock->setText(unlocked ? "The controls are unlocked." : step == Step::complete ? "The lesson is complete. The controls are locked."
                                                                                       : "Locked. Commit an answer first.");
        for (auto* control : controls)
            control->setEnabled(unlocked);
        hypothesis->setEnabled(unlocked);
        ShowValues(lesson);

        showCode->setVisible(step == Step::keep);
        showCode->setChecked(false);
        code->setVisible(false);
    }

    void ControlPanel::ShowValues(const lesson::Lesson& lesson)
    {
        std::size_t index = 0;
        std::size_t box = 0;
        for (const auto& group : lesson.Controls())
        {
            groups[box++]->setVisible(group.visible);
            for (std::size_t i = 0; i < group.names.size(); ++i, ++index)
            {
                auto& control = *controls[index];
                const QSignalBlocker blocker{ control };
                control.setRange(static_cast<double>(group.minimum), static_cast<double>(group.maximum));
                // An equal value stays untouched, so that the text under the cursor of the learner does not change.
                if (static_cast<float>(control.value()) != lesson.Values()[index])
                    control.setValue(static_cast<double>(lesson.Values()[index]));
            }
        }

        const QSignalBlocker blocker{ hypothesis };
        hypothesis->setChecked(lesson.HypothesisHolds());
    }

    void ControlPanel::ShowNumbers(const lesson::Lesson& lesson, const std::vector<float>& shown)
    {
        Clear(*numbers);
        for (const auto& readOut : lesson.ReadOuts(shown))
        {
            auto* label = new QLabel{ QString::fromStdString(readOut.text), this };
            label->setWordWrap(true);
            if (readOut.strong)
                Scale(*label, 1.4, true);
            numbers->addWidget(label);
        }
    }
}
