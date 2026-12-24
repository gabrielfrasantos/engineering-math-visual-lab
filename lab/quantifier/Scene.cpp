#include "lab/quantifier/Scene.hpp"
#include "lab/lesson/SceneLanguage.hpp"
#include "lab/shapes/Scene.hpp"

namespace lab::quantifier
{
    namespace
    {
        using namespace ui::stage;

        constexpr float dotRadius{ 0.028f };
        // Few faces for each dot: the scene holds 200 of them.
        constexpr Tessellation dotDetail{ 6, 4 };

        // Returns whether the scene now holds a counterexample.
        bool AddPoint(Stage& stage, NodeId root, const SceneState& state)
        {
            const auto position = shapes::ToPosition(state.point);
            shapes::AddPath(stage, root, position);
            if (!shapes::Locate(state.point, state.radius).inBall)
            {
                lesson::MarkCounterexample(stage, root, position);
                return true;
            }
            AddSphere(stage, root, lesson::markerRadius, stage.AddMaterial(materials::Matte(shapes::pointDark)), Transform3::Translation(position));
            stage.AddLabel(root, position, "point");
            return false;
        }

        void AddRandomPoints(Stage& stage, NodeId root, const SceneState& state, bool marked)
        {
            const auto dot = stage.AddMesh(MakeSphere(dotDetail));
            const auto inside = stage.AddMaterial(materials::Matte(shapes::pointDark));
            const auto outside = stage.AddMaterial(materials::Matte(lesson::counterexampleRed));
            for (const auto& point : state.randomPoints)
            {
                const auto position = shapes::ToPosition(point);
                const auto inBall = shapes::Locate(point, state.radius).inBall;
                const auto size = inBall ? dotRadius : 1.6f * dotRadius;
                if (inBall || marked)
                    AddMeshPart(stage, root, dot, inBall ? inside : outside, Transform3::Translation(position), { size, size, size });
                else
                    lesson::MarkCounterexample(stage, root, position);
                marked = marked || !inBall;
            }
        }
    }

    StageViewConfig StartView()
    {
        StageViewConfig config;
        // The corner (1, 1, 1) stands beside the z axis, so its label stays readable.
        config.pose = { 0.55f, 0.38f, 7.2f, { 0.0f, 0.0f, 0.1f } };
        config.render.showOriginTriad = false;
        return config;
    }

    void BuildScene(Stage& stage, const SceneState& state)
    {
        const auto root = lesson::StartScene(stage);
        shapes::AddBallAndBox(stage, root, state.radius);
        if (state.showPoints)
            AddRandomPoints(stage, root, state, AddPoint(stage, root, state));
    }
}
