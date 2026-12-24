#pragma once

#include "ui/stage/Stage.hpp"
#include "ui/stage/StageBuilder.hpp"
#include <cstdint>

namespace lab::lesson
{
    // The look that all lessons share.
    inline constexpr auto inputGrey = ui::Color::Rgb(0x6B7280);
    inline constexpr auto outputBlue = ui::Color::Rgb(0x3498DB);
    inline constexpr auto counterexampleRed = ui::Color::Rgb(0xC0392B);
    inline constexpr std::uint8_t outputOpacity{ 190 };
    inline constexpr float labelGap{ 0.15f };
    inline constexpr float markerRadius{ 0.06f };

    // Empties the stage, sets the light and draws the three axes. Returns the frame of the scene.
    [[nodiscard]] ui::stage::NodeId StartScene(ui::stage::Stage& stage);
    void MarkCounterexample(ui::stage::Stage& stage, ui::stage::NodeId root, ui::stage::Vector3 position);
}
