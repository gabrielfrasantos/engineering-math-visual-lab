#include "lab/app/Widgets.hpp"
#include <QVBoxLayout>
#include <QWidget>

namespace lab::app
{
    void Clear(QVBoxLayout& layout)
    {
        while (auto* item = layout.takeAt(0))
        {
            delete item->widget();
            delete item;
        }
    }

    void Scale(QWidget& widget, double factor, bool bold)
    {
        auto font = widget.font();
        font.setPointSizeF(font.pointSizeF() * factor);
        font.setBold(bold);
        widget.setFont(font);
    }
}
