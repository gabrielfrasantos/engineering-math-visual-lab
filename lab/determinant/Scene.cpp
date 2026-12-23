#include "lab/determinant/Scene.hpp"
#include "lab/lesson/Format.hpp"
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

        constexpr float axisLength{ 2.2f };
        // The stage sorts parts by distance, so an axis in one piece would show through a box.
        constexpr int axisSegments{ 11 };
        constexpr float labelGap{ 0.15f };
        constexpr auto red = ui::Color::Rgb(0xC0392B);
        constexpr auto green = ui::Color::Rgb(0x229954);
        constexpr auto blue = ui::Color::Rgb(0x1F5FBF);
        constexpr auto inputGrey = ui::Color::Rgb(0x6B7280);
        constexpr auto outputBlue = ui::Color::Rgb(0x3498DB);
        constexpr auto insideOutOrange = ui::Color::Rgb(0xE67E22);
        // Keeps a face that turns away from the light readable.
        constexpr float fillLight{ 0.6f };
        constexpr std::uint8_t outputOpacity{ 190 };

        void AddAxis(Stage& stage, NodeId root, Vector3 direction, ui::Color color, const char* name)
        {
            const auto material = stage.AddMaterial(materials::Matte(color));
            const auto tip = direction * axisLength;
            for (int i = 0; i < axisSegments; ++i)
                AddLink(stage, root, tip * (static_cast<float>(i) / axisSegments), tip * (static_cast<float>(i + 1) / axisSegments), 0.012f, material);
            AddCone(stage, root, 0.04f, labelGap, material, Transform3::AlignZ(tip, tip + direction));
            stage.AddLabel(root, tip + direction * (2.0f * labelGap), name);
        }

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
            if (IsFlat(numbers.cubeB - numbers.cubeA) || state.linear)
                return;

            const auto marker = Above(MapCube(state.map, state.linear, cubeBCentre), 5.0f * labelGap);
            AddSphere(stage, root, 0.06f, stage.AddMaterial(materials::Matte(red)), Transform3::Translation(marker));
            stage.AddLabel(root, marker, "Counterexample");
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
        stage = Stage{};
        stage.Lights().fill = fillLight;
        const auto root = stage.Graph().AddFrame(NodeId{});
        AddAxis(stage, root, { 1.0f, 0.0f, 0.0f }, red, "x");
        AddAxis(stage, root, { 0.0f, 1.0f, 0.0f }, green, "y");
        AddAxis(stage, root, { 0.0f, 0.0f, 1.0f }, blue, "z");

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
