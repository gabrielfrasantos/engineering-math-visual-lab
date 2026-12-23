#pragma once

#include "lab/implication/Place.hpp"
#include "ui/stage/Stage.hpp"
#include "ui/stage/StageView.hpp"

namespace lab::implication
{
    struct SceneState
    {
        Point point;
        float radius{ wall };
        bool showPoint{ true };
    };

    [[nodiscard]] ui::stage::StageViewConfig StartView();
    void BuildScene(ui::stage::Stage& stage, const SceneState& state);
}
