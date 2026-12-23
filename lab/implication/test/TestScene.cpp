#include "lab/implication/Scene.hpp"
#include "ui/backend/recording/RecordingCanvas.hpp"
#include <algorithm>
#include <cmath>
#include <gmock/gmock.h>

namespace
{
    using namespace lab::implication;
    using testing::Contains;
    using testing::Not;

    class TestScene
        : public testing::Test
    {
    protected:
        std::vector<std::string> Paint(const SceneState& state)
        {
            BuildScene(view.Scene(), state);
            ui::backend::recording::RecordingCanvas canvas;
            view.Paint(canvas, ui::Rect{ 0.0f, 0.0f, 800.0f, 600.0f });
            faces = canvas.CountOf(ui::backend::recording::CommandKind::DrawPolygon);
            return canvas.Texts();
        }

        ui::stage::StageView view{ StartView() };
        std::size_t faces{ 0 };
    };
}

TEST_F(TestScene, names_the_ball_the_box_and_each_axis)
{
    for (const auto* name : { "ball", "box", "x", "y", "z" })
        EXPECT_THAT(Paint({ MakePoint(0.3f, 0.2f, 0.4f), 1.0f, false }), Contains(name));
}

TEST_F(TestScene, a_hidden_point_leaves_no_trace)
{
    const auto one = Paint({ MakePoint(0.3f, 0.2f, 0.4f), 1.0f, false });
    const auto oneFaces = faces;

    EXPECT_EQ(Paint({ MakePoint(1.5f, 1.5f, 1.5f), 1.0f, false }), one);
    EXPECT_EQ(faces, oneFaces);
    Paint({ MakePoint(0.3f, 0.2f, 0.4f), 1.0f, true });
    EXPECT_GT(faces, oneFaces);
}

TEST_F(TestScene, a_word_says_where_the_point_is)
{
    EXPECT_THAT(Paint({ MakePoint(0.3f, 0.2f, 0.4f), 1.0f, true }), Contains("in both"));
    EXPECT_THAT(Paint({ MakePoint(0.9f, 0.9f, 0.3f), 1.0f, true }), Contains("only in the box"));
    EXPECT_THAT(Paint({ MakePoint(1.2f, 0.0f, 0.0f), 1.0f, true }), Contains("outside both"));
}

TEST_F(TestScene, marks_a_point_in_the_ball_and_outside_the_box)
{
    EXPECT_THAT(Paint({ MakePoint(1.2f, 0.0f, 0.0f), 1.3f, true }), Contains("Counterexample"));
    EXPECT_THAT(Paint({ MakePoint(0.9f, 0.0f, 0.0f), 1.3f, true }), Not(Contains("Counterexample")));
}

TEST_F(TestScene, the_drawn_ball_is_round_enough_to_judge_a_point_near_its_surface)
{
    BuildScene(view.Scene(), { MakePoint(0.3f, 0.2f, 0.4f), 1.0f, false });
    const auto& meshes = view.Scene().Meshes();
    const auto ball = std::max_element(meshes.begin(), meshes.end(), [](const auto& a, const auto& b)
        {
            return a.faces.size() < b.faces.size();
        });

    for (const auto& face : ball->faces)
    {
        ui::stage::Vector3 middle;
        for (std::uint8_t i = 0; i < face.count; ++i)
            middle = middle + ball->vertices[face.index[i]] * (1.0f / static_cast<float>(face.count));
        ASSERT_GT(std::hypot(middle.x, middle.y, middle.z), 0.99f);
    }
}

TEST_F(TestScene, stays_within_the_face_budget)
{
    Paint({ MakePoint(1.5f, 1.5f, 1.5f), 1.6f, true });

    EXPECT_LE(faces, 8000u);
}
