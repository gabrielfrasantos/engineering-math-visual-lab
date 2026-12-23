#include "lab/app/ControlPanel.hpp"
#include "lab/lesson/Format.hpp"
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
        using determinant::DeterminantLesson;
        using lesson::FormatNumber;
        using lesson::Step;

        QDoubleSpinBox* MakeEntry(QWidget* parent, int row, int column)
        {
            auto* entry = new QDoubleSpinBox{ parent };
            entry->setObjectName(QString("entry%1%2").arg(row).arg(column));
            entry->setAccessibleName(QString("Row %1, column %2").arg(row + 1).arg(column + 1));
            entry->setRange(-DeterminantLesson::entryLimit, DeterminantLesson::entryLimit);
            entry->setSingleStep(0.1);
            entry->setDecimals(1);
            entry->setLocale(QLocale::c());
            return entry;
        }
    }

    ControlPanel::ControlPanel(QWidget* parent)
        : QWidget(parent)
        , lock(new QLabel{ this })
        , linear(new QCheckBox{ "linear", this })
        , showCode(new QToolButton{ this })
        , code(new QPlainTextEdit{ this })
    {
        lock->setWordWrap(true);
        linear->setObjectName("linear");
        auto* hypotheses = new QGroupBox{ "Hypotheses", this };
        (new QVBoxLayout{ hypotheses })->addWidget(linear);

        showCode->setObjectName("showCode");
        showCode->setText("Show the code");
        showCode->setCheckable(true);
        showCode->setToolButtonStyle(Qt::ToolButtonTextBesideIcon);
        showCode->setArrowType(Qt::RightArrow);
        code->setObjectName("code");
        code->setReadOnly(true);
        code->setLineWrapMode(QPlainTextEdit::NoWrap);
        code->setFont(QFontDatabase::systemFont(QFontDatabase::FixedFont));

        auto* layout = new QVBoxLayout{ this };
        layout->addWidget(lock);
        layout->addWidget(MakeMatrix());
        layout->addWidget(hypotheses);
        layout->addWidget(MakeNumbers());
        layout->addWidget(showCode);
        layout->addWidget(code, 1);
        layout->addStretch();
        setMinimumWidth(320);

        connect(linear, &QCheckBox::toggled, this, &ControlPanel::LinearChanged);
        connect(showCode, &QToolButton::toggled, this, [this](bool open)
            {
                code->setVisible(open);
                showCode->setArrowType(open ? Qt::DownArrow : Qt::RightArrow);
            });
    }

    QWidget* ControlPanel::MakeMatrix()
    {
        auto* box = new QGroupBox{ "Matrix", this };
        auto* grid = new QGridLayout{ box };
        for (int row = 0; row < 3; ++row)
            for (int column = 0; column < 3; ++column)
            {
                auto* entry = MakeEntry(box, row, column);
                entries[row][column] = entry;
                grid->addWidget(entry, row, column);
                connect(entry, &QDoubleSpinBox::valueChanged, this, [this, row, column](double value)
                    {
                        emit EntryChanged(row, column, value);
                    });
            }
        return box;
    }

    QWidget* ControlPanel::MakeNumbers()
    {
        auto* box = new QGroupBox{ "Live numbers", this };
        auto* layout = new QVBoxLayout{ box };
        determinant = new QLabel{ box };
        cubes = new QLabel{ box };
        auto font = determinant->font();
        font.setPointSizeF(font.pointSizeF() * 1.4);
        font.setBold(true);
        determinant->setFont(font);
        layout->addWidget(determinant);
        layout->addWidget(cubes);
        return box;
    }

    void ControlPanel::ShowStep(const DeterminantLesson& lesson)
    {
        const auto unlocked = lesson.Runner().ControlsUnlocked();
        const auto step = lesson.Runner().Current();
        lock->setText(unlocked ? "The controls are unlocked." : step == Step::complete ? "The lesson is complete. The controls are locked."
                                                                                       : "Locked. Commit an answer first.");
        for (std::size_t row = 0; row < 3; ++row)
            for (std::size_t column = 0; column < 3; ++column)
            {
                const QSignalBlocker blocker{ entries[row][column] };
                entries[row][column]->setValue(static_cast<double>(lesson.Map().at(row, column)));
                entries[row][column]->setEnabled(unlocked);
            }

        const QSignalBlocker blocker{ linear };
        linear->setChecked(lesson.Linear());
        linear->setEnabled(unlocked);

        showCode->setVisible(step == Step::keep);
        showCode->setChecked(false);
        code->setVisible(false);
        code->setPlainText(QString::fromStdString(lesson.Text().keep.code));
    }

    void ControlPanel::ShowNumbers(const DeterminantLesson& lesson, const determinant::Matrix& shown)
    {
        cubes->setVisible(lesson.Scene().twoCubes);
        if (!lesson.ShowsResult())
        {
            determinant->setText("Determinant: hidden");
            return;
        }

        const auto numbers = determinant::Measure(shown, lesson.Linear());
        determinant->setText("Determinant: " + (numbers.determinant ? QString::fromStdString(FormatNumber(*numbers.determinant)) : QString{ "none" }));
        cubes->setText(QString::fromStdString("Cube A: × " + FormatNumber(numbers.cubeA) + "\nCube B: × " + FormatNumber(numbers.cubeB)));
    }
}
