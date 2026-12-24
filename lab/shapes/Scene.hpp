#pragma once

#include "lab/shapes/Place.hpp"
#include "ui/stage/Primitives.hpp"
#include "ui/stage/Stage.hpp"

namespace lab::shapes
{
    inline constexpr auto pointDark = ui::Color::Rgb(0x1F2937);

    [[nodiscard]] ui::stage::Vector3 ToPosition(const Point& point);
    void AddBallAndBox(ui::stage::Stage& stage, ui::stage::NodeId root, float radius);
    // From the centre along x, then y, then z, so that the eye finds the depth of the point.
    void AddPath(ui::stage::Stage& stage, ui::stage::NodeId root, ui::stage::Vector3 point);
}
