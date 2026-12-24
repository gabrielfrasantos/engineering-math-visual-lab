import type { Shelf } from "../progress/Session";

// The browser then keeps the record when the device is short of space. Firefox asks the learner, so call it after an answer.
export function AskToKeep(): void
{
    void navigator.storage?.persist?.().catch(() => false);
}

// The storage of the browser throws when it is blocked or full.
export const browserShelf: Shelf = {
    Get(key: string): string | undefined
    {
        try
        {
            return localStorage.getItem(key) ?? undefined;
        }
        catch
        {
            return undefined;
        }
    },

    Put(key: string, text: string): boolean
    {
        try
        {
            localStorage.setItem(key, text);
            return true;
        }
        catch
        {
            return false;
        }
    }
};
