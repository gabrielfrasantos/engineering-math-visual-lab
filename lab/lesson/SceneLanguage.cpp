#include "lab/lesson/SceneLanguage.hpp"

namespace lab::lesson
{
    namespace
    {
        using namespace ui::stage;

        constexpr float axisLength{ 2.2f };
        // The stage sorts parts by distance, so an axis in one piece would show through a box.
        constexpr int axisSegments{ 11 };
        constexpr auto red = ui::Color::Rgb(0xC0392B);
        constexpr auto green = ui::Color::Rgb(0x229954);
        constexpr auto blue = ui::Color::Rgb(0x1F5FBF);
        // Keeps a face that turns away from the light readable.
        constexpr float fillLight{ 0.6f };

        void AddAxis(Stage& stage, NodeId root, Vector3 direction, ui::Color color, const char* name)
        {
            const auto material = stage.AddMaterial(materials::Matte(color));
            const auto tip = direction * axisLength;
            for (int i = 0; i < axisSegments; ++i)
                AddLink(stage, root, tip * (static_cast<float>(i) / axisSegments), tip * (static_cast<float>(i + 1) / axisSegments), 0.012f, material);
            AddCone(stage, root, 0.04f, labelGap, material, Transform3::AlignZ(tip, tip + direction));
            stage.AddLabel(root, tip + direction * (2.0f * labelGap), name);
        }
    }

    NodeId StartScene(Stage& stage)
    {
        stage = Stage{};
        stage.Lights().fill = fillLight;
        const auto root = stage.Graph().AddFrame(NodeId{});
        AddAxis(stage, root, { 1.0f, 0.0f, 0.0f }, red, "x");
        AddAxis(stage, root, { 0.0f, 1.0f, 0.0f }, green, "y");
        AddAxis(stage, root, { 0.0f, 0.0f, 1.0f }, blue, "z");
        return root;
    }

    void MarkCounterexample(Stage& stage, NodeId root, Vector3 position)
    {
        AddSphere(stage, root, markerRadius, stage.AddMaterial(materials::Matte(red)), Transform3::Translation(position));
        stage.AddLabel(root, position, "Counterexample");
    }
}
