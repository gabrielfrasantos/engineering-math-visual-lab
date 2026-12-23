#pragma once

class QVBoxLayout;
class QWidget;

namespace lab::app
{
    // Deletes the widgets of the layout.
    void Clear(QVBoxLayout& layout);
    void Scale(QWidget& widget, double factor, bool bold);
}
