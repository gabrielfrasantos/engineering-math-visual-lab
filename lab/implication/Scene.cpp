#include "lab/implication/Scene.hpp"
#include "lab/lesson/SceneLanguage.hpp"
#include "lab/shapes/Scene.hpp"

namespace lab::implication
{
    namespace
    {
        using namespace ui::stage;

        void AddPoint(Stage& stage, NodeId root, const SceneState& state)
        {
            const auto position = shapes::ToPosition(state.point);
            const auto place = Locate(state.point, state.radius);
            shapes::AddPath(stage, root, position);
            if (place.inBall && !place.inBox)
            {
                lesson::MarkCounterexample(stage, root, position);
                return;
            }
            AddSphere(stage, root, lesson::markerRadius, stage.AddMaterial(materials::Matte(shapes::pointDark)), Transform3::Translation(position));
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
        shapes::AddBallAndBox(stage, root, state.radius);
        if (state.showPoint)
            AddPoint(stage, root, state);
    }
}
