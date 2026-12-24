#pragma once

#include "lab/quantifier/Sample.hpp"
#include "ui/stage/Stage.hpp"
#include "ui/stage/StageView.hpp"
#include <vector>

namespace lab::quantifier
{
    struct SceneState
    {
        Point point;
        float radius{ 0.0f };
        std::vector<Point> randomPoints;
        bool showPoints{ true };
    };

    [[nodiscard]] ui::stage::StageViewConfig StartView();
    void BuildScene(ui::stage::Stage& stage, const SceneState& state);
}
