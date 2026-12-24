import type { ImportCheck, Session } from "../progress/Session";
import type { Lesson } from "../lesson/Lesson";
import { Find, Make, MakeButton } from "./Elements";

const fileName = "engineering-math-visual-lab-progress.txt";
const refusals: Record<Exclude<ImportCheck, "good">, string> = {
    newerVersion: "A newer version of the page wrote this record. Nothing changed.",
    unreadable: "The page cannot read progress from this text. Nothing changed."
};

function SaveFile(text: string): void
{
    const address = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    Make("a", { href: address, download: fileName }).click();
    setTimeout(() => URL.revokeObjectURL(address), 60_000);
}

// Export, import and erase. Some browsers refuse downloads, so the learner can also copy and paste the record.
export class ProgressDialog
{
    private readonly dialog = Find<HTMLDialogElement>("#progress");

    constructor(private readonly session: Session, private readonly open: (lesson: Lesson) => void)
    {}

    Open(): void
    {
        this.ShowChoices();
        this.dialog.showModal();
    }

    private Fill(...content: HTMLElement[]): void
    {
        const title = Make("h2", { id: "progressTitle", textContent: "Progress", tabIndex: -1 });
        this.dialog.replaceChildren(title, ...content);
        // The button that had the focus is gone.
        title.focus();
    }

    private ShowChoices(): void
    {
        const setAside = this.session.SetAside();
        const mayChange = this.session.MayChange();
        const choices = [MakeButton("Export", () => this.ShowRecord(this.session.Export())), MakeButton("Import", () => this.ShowImport()), MakeButton("Erase", () => this.AskErase())];
        choices[1]!.disabled = choices[2]!.disabled = !mayChange;
        if (setAside !== undefined)
            choices.push(MakeButton("Show the old record", () => this.ShowRecord(setAside)));
        this.Fill(
            Make("p", { textContent: "This browser keeps your progress on this device. Nothing leaves it. Export your progress to move it to another device, or to keep a copy: Safari erases it after seven days without a visit." }),
            Make("div", { className: "row" }, ...choices),
            Make("div", { className: "row" }, this.MakeClose()));
    }

    private MakeClose(text = "Close"): HTMLButtonElement
    {
        return MakeButton(text, () => this.dialog.close());
    }

    private ShowRecord(text: string): void
    {
        const area = Make("textarea", { id: "record", readOnly: true, value: text, ariaLabel: "Your progress", spellcheck: false });
        const result = Make("p", { role: "status" });
        const copy = MakeButton("Copy", () =>
        {
            area.select();
            navigator.clipboard.writeText(text).then(() => (result.textContent = "Copied."), () => (result.textContent = "The browser refused. The text is selected: copy it yourself."));
        });
        this.Fill(Make("p", { textContent: "Copy this text or save it as a file. Import it on the other device." }), area,
            Make("div", { className: "row" }, copy, MakeButton("Save as a file", () => SaveFile(text)), this.MakeClose()), result);
    }

    private ShowImport(): void
    {
        const area = Make("textarea", { id: "record", ariaLabel: "Exported progress", spellcheck: false });
        const file = Make("input", { type: "file", id: "recordFile", accept: ".txt,text/plain", ariaLabel: "Exported file" });
        const result = Make("p", { role: "status" });
        file.addEventListener("change", async () =>
        {
            area.value = (await file.files?.[0]?.text()) ?? "";
        });
        const go = MakeButton("Import", () =>
        {
            const text = area.value.trimEnd() + "\n";
            const check = this.session.CheckImport(text);
            if (check === "good")
                this.Ask("The import replaces all your progress on this device.", "Replace my progress", () => this.session.Import(text));
            else
                result.textContent = refusals[check];
        });
        this.Fill(Make("p", { textContent: "Paste the exported text, or choose the exported file." }), area, Make("div", { className: "row" }, file),
            Make("div", { className: "row" }, go, this.MakeClose("Cancel")), result);
    }

    private AskErase(): void
    {
        this.Ask("This erases every answer and every completed lesson on this device.", "Erase my progress", () => this.session.Erase());
    }

    private Ask(question: string, yes: string, act: () => Lesson): void
    {
        const cancel = this.MakeClose("Cancel");
        this.Fill(Make("p", { textContent: question }), Make("div", { className: "row" }, MakeButton(yes, () =>
        {
            this.dialog.close();
            this.open(act());
        }), cancel));
        cancel.focus();
    }
}
