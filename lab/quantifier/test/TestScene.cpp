#include "lab/quantifier/Scene.hpp"
#include "ui/backend/recording/RecordingCanvas.hpp"
#include <algorithm>
#include <gmock/gmock.h>

namespace
{
    using namespace lab::quantifier;
    using lab::shapes::MakePoint;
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
        EXPECT_THAT(Paint({ MakePoint(0.3f, 0.2f, 0.4f), 1.8f, DrawPoints(1, 100), false }), Contains(name));
}

TEST_F(TestScene, hidden_points_leave_no_trace)
{
    const auto none = Paint({ MakePoint(0.3f, 0.2f, 0.4f), 1.8f, {}, false });
    const auto noneFaces = faces;

    EXPECT_EQ(Paint({ MakePoint(1.0f, 1.0f, 1.0f), 1.8f, DrawPoints(1, 200), false }), none);
    EXPECT_EQ(faces, noneFaces);
    Paint({ MakePoint(0.3f, 0.2f, 0.4f), 1.8f, {}, true });
    const auto pointFaces = faces;
    EXPECT_GT(pointFaces, noneFaces);
    Paint({ MakePoint(0.3f, 0.2f, 0.4f), 1.8f, DrawPoints(1, 10), true });
    EXPECT_GT(faces, pointFaces);
}

TEST_F(TestScene, marks_a_corner_outside_the_ball)
{
    const auto points = DrawPoints(1, 100);

    EXPECT_THAT(Paint({ MakePoint(1.0f, 1.0f, 1.0f), 1.7f, points, true }), Contains("Counterexample").Times(1));
    const auto inside = Paint({ MakePoint(1.0f, 1.0f, 1.0f), 1.8f, points, true });
    EXPECT_THAT(inside, Not(Contains("Counterexample")));
    EXPECT_THAT(inside, Contains("point"));
}

TEST_F(TestScene, one_label_serves_many_random_points_outside)
{
    const auto points = DrawPoints(1, 200);
    ASSERT_LT(CountInBall(points, 1.0f), 199u);

    EXPECT_THAT(Paint({ MakePoint(0.0f, 0.0f, 0.0f), 1.0f, points, true }), Contains("Counterexample").Times(1));
    EXPECT_THAT(Paint({ MakePoint(1.0f, 1.0f, 1.0f), 1.0f, points, true }), Contains("Counterexample").Times(1));
}

TEST_F(TestScene, stays_within_the_face_budget)
{
    Paint({ MakePoint(1.0f, 1.0f, 1.0f), 1.0f, DrawPoints(1, 200), true });

    EXPECT_LE(faces, 8000u);
}
