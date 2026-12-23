#include "lab/determinant/Scene.hpp"
#include "ui/backend/recording/RecordingCanvas.hpp"
#include <algorithm>
#include <gmock/gmock.h>

namespace
{
    using namespace lab::determinant;
    using testing::Contains;
    using testing::HasSubstr;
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
        const Matrix mirror{ { -1.0f, 0.0f, 0.0f }, { 0.0f, 1.0f, 0.0f }, { 0.0f, 0.0f, 1.0f } };
        const Matrix flat{ { 1.0f, 2.0f, 0.0f }, { 1.0f, 2.0f, 0.0f }, { 0.0f, 0.0f, 1.0f } };
    };
}

TEST_F(TestScene, names_each_axis)
{
    const auto texts = Paint({ Identity() });

    EXPECT_THAT(texts, Contains("x"));
    EXPECT_THAT(texts, Contains("y"));
    EXPECT_THAT(texts, Contains("z"));
}

TEST_F(TestScene, a_hidden_result_draws_no_output_and_no_number)
{
    const auto shown = Paint({ mirror, true, false, true });
    const auto shownFaces = faces;
    const auto hidden = Paint({ mirror, true, false, false });

    EXPECT_THAT(shown, Contains(HasSubstr("volume")));
    EXPECT_THAT(hidden, Not(Contains(HasSubstr("volume"))));
    EXPECT_LT(faces, shownFaces);
}

TEST_F(TestScene, the_label_of_a_solid_stays_above_its_middle)
{
    BuildScene(view.Scene(), { Matrix{ { 3.0f, 3.0f, 0.0f }, { 0.0f, 1.0f, 0.0f }, { 3.0f, 0.0f, 1.0f } } });
    const auto& offset = view.Scene().Labels().back().offset;

    EXPECT_NEAR(offset.x, 0.0f, 1e-4f);
    EXPECT_NEAR(offset.y, 0.0f, 1e-4f);
    EXPECT_GT(offset.z, 2.0f);
}

TEST_F(TestScene, says_in_words_that_a_box_is_inside_out)
{
    EXPECT_THAT(Paint({ mirror }), Contains("volume × 1, inside out"));
    EXPECT_THAT(Paint({ Identity() }), Contains("volume × 1"));
}

TEST_F(TestScene, a_box_that_is_inside_out_shows_as_many_faces_as_a_box_that_is_not)
{
    Paint({ Identity() });
    const auto expected = faces;
    Paint({ mirror });

    EXPECT_EQ(faces, expected);
}

TEST_F(TestScene, draws_a_flat_box)
{
    EXPECT_THAT(Paint({ flat }), Contains("volume × 0, flat"));
}

TEST_F(TestScene, marks_the_counterexample_only_when_the_factors_differ)
{
    EXPECT_THAT(Paint({ Identity(), false, true, true }), testing::AllOf(Contains("Counterexample"), Contains("A: × 0.5"), Contains("B: × 1.5")));
    EXPECT_THAT(Paint({ Identity(), true, true, true }), testing::AllOf(Not(Contains("Counterexample")), Contains("A: × 1"), Contains("B: × 1")));
    EXPECT_THAT(Paint({ flat, false, true, true }), Not(Contains("Counterexample")));
}

TEST_F(TestScene, a_rebuild_replaces_the_previous_scene)
{
    const auto first = Paint({ Identity() });
    const auto firstFaces = faces;
    for (int i = 0; i < 10; ++i)
        Paint({ Identity() });

    EXPECT_EQ(faces, firstFaces);
    EXPECT_LE(faces, 8000u);
}
