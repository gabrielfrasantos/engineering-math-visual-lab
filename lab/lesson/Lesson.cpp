#include "lab/lesson/Lesson.hpp"
#include "lab/lesson/Draw.hpp"
#include <utility>

namespace lab::lesson
{
    namespace
    {
        bool SameNumbers(const PosedQuestion& a, const PosedQuestion& b)
        {
            return a.values == b.values && a.question.prompt == b.question.prompt;
        }

        template<class Pose>
        PosedQuestion PoseAnother(const Pose& pose, std::uint32_t seed, const PosedQuestion& previous)
        {
            if (seed == fixedNumbers)
                ++seed;
            auto posed = pose(seed);
            while (SameNumbers(posed, previous))
                posed = pose(++seed);
            return posed;
        }
    }

    Lesson::Lesson(LessonText text, std::vector<float> neutral, PosedQuestion prediction, PosedQuestion check)
        : text(std::move(text))
        , neutral(std::move(neutral))
        , prediction(std::move(prediction))
        , check(std::move(check))
        , runner(this->prediction.question, this->check.question)
        , values(this->neutral)
    {}

    const LessonText& Lesson::Text() const
    {
        return text;
    }

    const lesson::Runner& Lesson::Runner() const
    {
        return runner;
    }

    const std::vector<float>& Lesson::Values() const
    {
        return values;
    }

    std::vector<float> Lesson::RestValues() const
    {
        return neutral;
    }

    bool Lesson::HypothesisHolds() const
    {
        return hypothesisHolds;
    }

    bool Lesson::ShowsResult() const
    {
        return runner.Current() != Step::claim && runner.OpenQuestion() == nullptr;
    }

    std::string Lesson::Banner() const
    {
        return hypothesisHolds ? std::string{} : "“" + text.breaking.hypothesis + "” is off. The claim promises nothing here.";
    }

    bool Lesson::Completed() const
    {
        return completed;
    }

    bool Lesson::Next()
    {
        const auto moved = runner.Next();
        if (moved)
            EnterStep();
        return moved;
    }

    bool Lesson::OpenProof()
    {
        return runner.OpenProof();
    }

    bool Lesson::Commit(std::size_t answer)
    {
        const auto committed = runner.Commit(answer);
        completed = completed || runner.Current() == Step::complete;
        return committed;
    }

    bool Lesson::SetValue(std::size_t index, float value)
    {
        if (!runner.ControlsUnlocked() || !Allows(index, value))
            return false;

        values[index] = value;
        return true;
    }

    bool Lesson::SetHypothesis(bool holds)
    {
        if (!runner.ControlsUnlocked())
            return false;

        if (holds != hypothesisHolds)
            values = ValuesFor(holds);
        hypothesisHolds = holds;
        return true;
    }

    void Lesson::Repeat(std::uint32_t seed)
    {
        prediction = PoseAnother([this](std::uint32_t drawn)
            {
                return PosePrediction(drawn);
            },
            seed, prediction);
        check = AnotherCheck(seed);
        runner = lesson::Runner{ prediction.question, check.question };
        EnterStep();
    }

    PosedQuestion Lesson::AnotherCheck(std::uint32_t seed) const
    {
        return PoseAnother([this](std::uint32_t drawn)
            {
                return PoseCheck(drawn);
            },
            seed, check);
    }

    Bookmark Lesson::Mark() const
    {
        const auto mark = [](const PosedQuestion& posed, const std::optional<Attempt>& attempt)
        {
            BookmarkedQuestion marked{ posed.question.seed, Fingerprint(posed.question, posed.values), std::nullopt };
            if (attempt)
                marked.chosen = attempt->chosen;
            return marked;
        };
        return { runner.Current(), completed, mark(prediction, runner.Prediction()), mark(check, runner.Check()) };
    }

    bool Lesson::Resume(const Bookmark& mark)
    {
        auto markedPrediction = PosePrediction(mark.prediction.seed);
        auto markedCheck = PoseCheck(mark.check.seed);
        lesson::Runner resumed{ markedPrediction.question, markedCheck.question };
        const auto fits = Fingerprint(markedPrediction.question, markedPrediction.values) == mark.prediction.fingerprint && Fingerprint(markedCheck.question, markedCheck.values) == mark.check.fingerprint &&
                          resumed.Resume(mark.step, mark.prediction.chosen, mark.check.chosen);
        if (!fits)
        {
            StartOver(check.question.seed);
            completed = mark.completed;
            return mark.step == Step::claim;
        }

        prediction = std::move(markedPrediction);
        check = std::move(markedCheck);
        runner = std::move(resumed);
        completed = mark.completed || mark.step == Step::complete;
        UseValuesOfStep();
        return true;
    }

    void Lesson::StartOver(std::uint32_t seed)
    {
        prediction = PosePrediction(fixedNumbers);
        check = AnotherCheck(seed);
        runner = lesson::Runner{ prediction.question, check.question };
        completed = false;
        UseValuesOfStep();
    }

    void Lesson::UseValuesOfStep()
    {
        const auto step = runner.Current();
        hypothesisHolds = true;
        if (step == Step::predict || step == Step::test)
            values = prediction.values;
        else if (step == Step::check || step == Step::complete)
            values = check.values;
        else
            values = neutral;
    }

    std::vector<float> Lesson::Between(const std::vector<float>& from, float progress) const
    {
        auto between = values;
        std::size_t index = 0;
        for (const auto& group : Controls())
            for (std::size_t i = 0; i < group.names.size(); ++i, ++index)
                if (group.step < 1.0f)
                    between[index] = from.at(index) * (1.0f - progress) + values[index] * progress;
        return between;
    }

    std::vector<float> Lesson::ValuesFor(bool) const
    {
        return values;
    }

    void Lesson::EnterStep()
    {
        // The learner keeps the scene of the break step while reading the proof and the takeaway.
        const auto step = runner.Current();
        if (step != Step::prove && step != Step::keep)
            UseValuesOfStep();
    }

    bool Lesson::Allows(std::size_t index, float value) const
    {
        for (const auto& group : Controls())
        {
            if (index < group.names.size())
                return value >= group.minimum && value <= group.maximum;
            index -= group.names.size();
        }
        return false;
    }

    std::vector<Paragraph> Lesson::Paragraphs() const
    {
        switch (runner.Current())
        {
            case Step::claim:
                return ClaimParagraphs();
            case Step::predict:
            case Step::check:
                return { { ParagraphStyle::body, runner.OpenQuestion()->prompt }, { ParagraphStyle::note, "Guess. A wrong guess is useful. Your answer is final." } };
            case Step::test:
                return VerdictAndTestParagraphs();
            case Step::breaking:
                return BreakParagraphs();
            case Step::prove:
                return ProofParagraphs();
            case Step::keep:
                return KeepParagraphs();
            case Step::complete:
                break;
        }
        return { { ParagraphStyle::verdict, runner.LastVerdict() }, { ParagraphStyle::body, "The lesson is complete. A repeat uses new numbers." } };
    }

    std::vector<Paragraph> Lesson::VerdictAndTestParagraphs() const
    {
        auto paragraphs = TestParagraphs();
        paragraphs.insert(paragraphs.begin(), { ParagraphStyle::verdict, runner.LastVerdict() });
        paragraphs.push_back({ ParagraphStyle::note, "Examples do not prove an “every” claim. The proof does." });
        return paragraphs;
    }

    std::vector<Paragraph> Lesson::ClaimParagraphs() const
    {
        const auto& claim = text.claim;
        std::vector<Paragraph> paragraphs{ { ParagraphStyle::heading, claim.kind }, { ParagraphStyle::body, claim.sentence }, { ParagraphStyle::heading, "You assume" } };
        for (const auto& hypothesis : claim.hypotheses)
            paragraphs.push_back({ ParagraphStyle::body, hypothesis });
        paragraphs.push_back({ ParagraphStyle::heading, "You get" });
        paragraphs.push_back({ ParagraphStyle::body, claim.conclusion });
        paragraphs.push_back({ ParagraphStyle::formula, claim.symbols });

        std::string legend;
        for (const auto& line : claim.legend)
            legend += (legend.empty() ? "" : "\n") + line;
        paragraphs.push_back({ ParagraphStyle::note, legend });
        return paragraphs;
    }

    std::vector<Paragraph> Lesson::ProofParagraphs() const
    {
        std::vector<Paragraph> paragraphs{ { ParagraphStyle::heading, "Sketch of the proof" } };
        for (std::size_t i = 0; i < text.proof.size(); ++i)
        {
            paragraphs.push_back({ ParagraphStyle::body, std::to_string(i + 1) + ". " + text.proof[i].text });
            paragraphs.push_back({ ParagraphStyle::note, "Why: " + text.proof[i].reason });
        }
        paragraphs.push_back({ ParagraphStyle::note, text.proofGap });
        return paragraphs;
    }

    std::vector<Paragraph> Lesson::KeepParagraphs() const
    {
        return { { ParagraphStyle::body, text.keep.sentence }, { ParagraphStyle::heading, "In embedded software" }, { ParagraphStyle::body, text.keep.embeddedUse },
            { ParagraphStyle::note, text.keep.scope } };
    }
}
