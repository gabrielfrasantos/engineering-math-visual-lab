#include "lab/shapes/Scene.hpp"
#include "lab/lesson/SceneLanguage.hpp"

namespace lab::shapes
{
    namespace
    {
        using namespace ui::stage;
        using lesson::labelGap;

        constexpr std::uint8_t ballOpacity{ 110 };
        // Coarse faces would lie inside the true surface and show a point on the wrong side.
        constexpr Tessellation ballDetail{ 48, 24 };
    }

    Vector3 ToPosition(const Point& point)
    {
        return { point.at(0, 0), point.at(1, 0), point.at(2, 0) };
    }

    void AddBallAndBox(Stage& stage, NodeId root, float radius)
    {
        AddBox(stage, root, { 2.0f * wall, 2.0f * wall, 2.0f * wall }, stage.AddMaterial(materials::Wireframe(lesson::inputGrey, 1.5f)));
        stage.AddLabel(root, { -wall, wall, wall + labelGap }, "box");
        AddMeshPart(stage, root, stage.AddMesh(MakeSphere(ballDetail)), stage.AddMaterial(materials::Translucent(lesson::outputBlue, ballOpacity)), {}, { radius, radius, radius });
        stage.AddLabel(root, { 0.0f, 0.0f, -radius - labelGap }, "ball");
    }

    void AddPath(Stage& stage, NodeId root, Vector3 point)
    {
        const auto material = stage.AddMaterial(materials::Matte(pointDark));
        const Vector3 alongX{ point.x, 0.0f, 0.0f };
        const Vector3 alongY{ point.x, point.y, 0.0f };
        AddLink(stage, root, {}, alongX, 0.01f, material);
        AddLink(stage, root, alongX, alongY, 0.01f, material);
        AddLink(stage, root, alongY, point, 0.01f, material);
    }
}
