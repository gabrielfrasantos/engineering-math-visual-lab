#include "lab/determinant/Scene.hpp"
#include "lab/lesson/Format.hpp"
#include "lab/lesson/SceneLanguage.hpp"
#include "ui/stage/StageBuilder.hpp"
#include <algorithm>
#include <cmath>
#include <string>
#include <utility>

namespace lab::determinant
{
    namespace
    {
        using namespace ui::stage;

        using lesson::inputGrey;
        using lesson::labelGap;
        using lesson::outputBlue;
        using lesson::outputOpacity;

        constexpr auto insideOutOrange = ui::Color::Rgb(0xE67E22);

        // Above the middle of the solid, so a label stays in the picture when a corner does not.
        Vector3 Above(const Mesh& solid, float gap)
        {
            Vector3 point;
            auto top = solid.vertices.front().z;
            for (const auto& vertex : solid.vertices)
            {
                point = point + vertex * (1.0f / static_cast<float>(solid.vertices.size()));
                top = std::max(top, vertex.z);
            }
            return { point.x, point.y, top + gap };
        }

        std::string InWords(float signedVolume)
        {
            const auto factor = "× " + lesson::FormatNumber(std::abs(signedVolume));
            if (IsFlat(signedVolume))
                return factor + ", flat";
            return signedVolume < 0.0f ? factor + ", inside out" : factor;
        }

        void AddOutput(Stage& stage, NodeId root, const SceneState& state, Vector3 centre, const std::string& name)
        {
            auto solid = MapCube(state.map, state.linear, centre);
            const auto volume = SignedVolume(solid);
            const auto insideOut = volume < 0.0f && !IsFlat(volume);

            auto material = materials::Translucent(insideOut ? insideOutOrange : outputBlue, outputOpacity);
            material.outline = true;
            stage.AddLabel(root, Above(solid, 2.5f * labelGap), name + InWords(volume));
            AddMeshPart(stage, root, stage.AddMesh(std::move(solid)), stage.AddMaterial(material));
        }

        void AddInput(Stage& stage, NodeId root, Vector3 centre)
        {
            AddMeshPart(stage, root, stage.AddMesh(MapCube(Identity(), true, centre)), stage.AddMaterial(materials::Wireframe(inputGrey, 1.5f)));
        }

        void AddCounterexample(Stage& stage, NodeId root, const SceneState& state)
        {
            const auto numbers = Measure(state.map, state.linear);
            if (state.linear || !CubesDiffer(numbers))
                return;

            const auto marker = Above(MapCube(state.map, state.linear, cubeBCentre), 5.0f * labelGap);
            lesson::MarkCounterexample(stage, root, marker);
        }
    }

    StageViewConfig StartView()
    {
        StageViewConfig config;
        config.pose = { 0.95f, 0.38f, 5.6f, { 0.0f, 0.0f, 0.2f } };
        config.render.showOriginTriad = false;
        return config;
    }

    void BuildScene(Stage& stage, const SceneState& state)
    {
        const auto root = lesson::StartScene(stage);

        if (!state.twoCubes)
        {
            AddInput(stage, root, {});
            if (state.showOutput)
                AddOutput(stage, root, state, {}, "volume ");
            return;
        }

        AddInput(stage, root, cubeACentre);
        AddInput(stage, root, cubeBCentre);
        if (!state.showOutput)
            return;
        AddOutput(stage, root, state, cubeACentre, "A: ");
        AddOutput(stage, root, state, cubeBCentre, "B: ");
        AddCounterexample(stage, root, state);
    }
}
