#include "lab/implication/Scene.hpp"
#include "lab/lesson/SceneLanguage.hpp"
#include "ui/stage/Primitives.hpp"

namespace lab::implication
{
    namespace
    {
        using namespace ui::stage;
        using lesson::labelGap;

        constexpr auto pointDark = ui::Color::Rgb(0x1F2937);
        constexpr std::uint8_t ballOpacity{ 110 };
        // Coarse faces would lie inside the true surface and show a point on the wrong side.
        constexpr Tessellation ballDetail{ 48, 24 };

        // From the centre along x, then y, then z, so that the eye finds the depth of the point.
        void AddPath(Stage& stage, NodeId root, Vector3 point)
        {
            const auto material = stage.AddMaterial(materials::Matte(pointDark));
            const Vector3 alongX{ point.x, 0.0f, 0.0f };
            const Vector3 alongY{ point.x, point.y, 0.0f };
            AddLink(stage, root, {}, alongX, 0.01f, material);
            AddLink(stage, root, alongX, alongY, 0.01f, material);
            AddLink(stage, root, alongY, point, 0.01f, material);
        }

        void AddPoint(Stage& stage, NodeId root, const SceneState& state)
        {
            const Vector3 position{ state.point.at(0, 0), state.point.at(1, 0), state.point.at(2, 0) };
            const auto place = Locate(state.point, state.radius);
            AddPath(stage, root, position);
            if (place.inBall && !place.inBox)
            {
                lesson::MarkCounterexample(stage, root, position);
                return;
            }
            AddSphere(stage, root, lesson::markerRadius, stage.AddMaterial(materials::Matte(pointDark)), Transform3::Translation(position));
            stage.AddLabel(root, position, place.inBall ? "in both" : place.inBox ? "only in the box"
                                                                                  : "outside both");
        }
    }

    StageViewConfig StartView()
    {
        StageViewConfig config;
        config.pose = { 0.95f, 0.38f, 6.4f, { 0.0f, 0.0f, 0.2f } };
        config.render.showOriginTriad = false;
        return config;
    }

    void BuildScene(Stage& stage, const SceneState& state)
    {
        const auto root = lesson::StartScene(stage);
        AddBox(stage, root, { 2.0f * wall, 2.0f * wall, 2.0f * wall }, stage.AddMaterial(materials::Wireframe(lesson::inputGrey, 1.5f)));
        stage.AddLabel(root, { -wall, wall, wall + labelGap }, "box");
        AddMeshPart(stage, root, stage.AddMesh(MakeSphere(ballDetail)), stage.AddMaterial(materials::Translucent(lesson::outputBlue, ballOpacity)), {}, { state.radius, state.radius, state.radius });
        stage.AddLabel(root, { 0.0f, 0.0f, -state.radius - labelGap }, "ball");
        if (state.showPoint)
            AddPoint(stage, root, state);
    }
}
