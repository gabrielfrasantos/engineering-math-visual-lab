#pragma once

#include "lab/determinant/Maps.hpp"
#include "ui/stage/Stage.hpp"
#include "ui/stage/StageView.hpp"

namespace lab::determinant
{
    struct SceneState
    {
        Matrix map;
        bool linear{ true };
        bool twoCubes{ false };
        bool showOutput{ true };
    };

    [[nodiscard]] ui::stage::StageViewConfig StartView();
    void BuildScene(ui::stage::Stage& stage, const SceneState& state);
}
