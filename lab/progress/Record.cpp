#include "lab/progress/Record.hpp"
#include <algorithm>
#include <array>
#include <charconv>
#include <optional>
#include <utility>

namespace lab::progress
{
    namespace
    {
        using lesson::Step;

        constexpr std::string_view header{ "engineering-math-visual-lab-progress" };
        constexpr std::uint32_t version{ 1 };
        constexpr std::string_view nothing{ "-" };
        constexpr std::array<std::pair<std::string_view, Step>, 8> stepWords{ { { "claim", Step::claim }, { "predict", Step::predict }, { "test", Step::test }, { "break", Step::breaking },
            { "prove", Step::prove }, { "keep", Step::keep }, { "check", Step::check }, { "complete", Step::complete } } };

        std::string ToWord(Step step)
        {
            return std::string{ stepWords[static_cast<std::size_t>(step)].first };
        }

        std::string ToWords(const lesson::BookmarkedQuestion& question)
        {
            return std::to_string(question.seed) + " " + std::to_string(question.fingerprint) + " " + (question.chosen ? std::to_string(*question.chosen) : std::string{ nothing });
        }

        std::vector<std::string_view> Split(std::string_view text, char separator)
        {
            std::vector<std::string_view> parts;
            for (auto end = text.find(separator); end != std::string_view::npos; end = text.find(separator))
            {
                parts.push_back(text.substr(0, end));
                text.remove_prefix(end + 1);
            }
            parts.push_back(text);
            return parts;
        }

        template<class Number>
        bool Parse(std::string_view word, Number& number)
        {
            const auto [end, error] = std::from_chars(word.data(), word.data() + word.size(), number);
            return error == std::errc{} && end == word.data() + word.size();
        }

        bool Parse(std::string_view word, Step& step)
        {
            const auto found = std::find_if(stepWords.begin(), stepWords.end(), [word](const auto& candidate)
                {
                    return candidate.first == word;
                });
            if (found == stepWords.end())
                return false;
            step = found->second;
            return true;
        }

        bool Parse(std::string_view word, std::string_view no, std::string_view yes, bool& value)
        {
            value = word == yes;
            return word == yes || word == no;
        }

        bool Parse(const std::vector<std::string_view>& words, std::size_t first, lesson::BookmarkedQuestion& question)
        {
            if (!Parse(words[first], question.seed) || !Parse(words[first + 1], question.fingerprint))
                return false;
            return words[first + 2] == nothing || Parse(words[first + 2], question.chosen.emplace());
        }

        bool ParseBookmark(const std::vector<std::string_view>& words, Record& record)
        {
            lesson::Bookmark mark;
            return words.size() == 10 && !words[1].empty() && Parse(words[2], mark.step) && Parse(words[3], "open", "complete", mark.completed) &&
                   Parse(words, 4, mark.prediction) && Parse(words, 7, mark.check) && record.bookmarks.emplace(words[1], mark).second;
        }

        bool ParseAttempt(const std::vector<std::string_view>& words, Record& record)
        {
            Attempt attempt;
            const auto good = words.size() == 7 && !words[1].empty() && Parse(words[2], attempt.step) && (attempt.step == Step::predict || attempt.step == Step::check) &&
                              Parse(words[3], attempt.seed) && Parse(words[4], attempt.chosen) && Parse(words[5], "wrong", "right", attempt.right) && Parse(words[6], attempt.time);
            if (good)
            {
                attempt.lesson = words[1];
                record.attempts.push_back(attempt);
            }
            return good;
        }

        bool ParseEntry(std::string_view line, Record& record)
        {
            const auto words = Split(line, ' ');
            if (words[0] == "lesson")
                return ParseBookmark(words, record);
            return words[0] == "attempt" && ParseAttempt(words, record);
        }

        bool ParseOpen(std::string_view line, Record& record)
        {
            const auto words = Split(line, ' ');
            if (words.size() != 2 || words[0] != "open" || words[1].empty())
                return false;
            if (words[1] != nothing)
                record.openLesson = words[1];
            return true;
        }

        std::string_view WithoutReturn(std::string_view line)
        {
            return !line.empty() && line.back() == '\r' ? line.substr(0, line.size() - 1) : line;
        }

        // Nothing when the text does not end with a complete line.
        std::optional<std::vector<std::string_view>> Lines(std::string_view text)
        {
            if (text.empty() || text.back() != '\n')
                return std::nullopt;

            auto lines = Split(text.substr(0, text.size() - 1), '\n');
            for (auto& line : lines)
                line = WithoutReturn(line);
            return lines;
        }

        std::uint32_t VersionOf(std::string_view text)
        {
            const auto line = WithoutReturn(text.substr(0, text.find('\n')));
            const auto words = Split(line, ' ');
            std::uint32_t found{ 0 };
            return words.size() == 2 && words[0] == header && Parse(words[1], found) ? found : 0;
        }
    }

    std::string Write(const Record& record)
    {
        std::string text = std::string{ header } + " " + std::to_string(version) + "\n";
        text += "open " + (record.openLesson.empty() ? std::string{ nothing } : record.openLesson) + "\n";
        for (const auto& [id, mark] : record.bookmarks)
            text += "lesson " + id + " " + ToWord(mark.step) + (mark.completed ? " complete " : " open ") + ToWords(mark.prediction) + " " + ToWords(mark.check) + "\n";
        for (const auto& attempt : record.attempts)
            text += "attempt " + attempt.lesson + " " + ToWord(attempt.step) + " " + std::to_string(attempt.seed) + " " + std::to_string(attempt.chosen) +
                    (attempt.right ? " right " : " wrong ") + std::to_string(attempt.time) + "\n";
        return text + "end " + std::to_string(std::count(text.begin(), text.end(), '\n')) + "\n";
    }

    ReadResult Read(std::string_view text)
    {
        const auto found = VersionOf(text);
        if (found > version)
            return { ReadStatus::newerVersion, {} };
        const auto lines = Lines(text);
        if (found != version || !lines || lines->size() < 3 || lines->back() != "end " + std::to_string(lines->size() - 1))
            return {};

        Record record;
        auto good = ParseOpen((*lines)[1], record);
        for (std::size_t i = 2; good && i + 1 < lines->size(); ++i)
            good = ParseEntry((*lines)[i], record);
        return good ? ReadResult{ ReadStatus::good, record } : ReadResult{};
    }
}
