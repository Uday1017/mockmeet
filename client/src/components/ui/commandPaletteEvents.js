// Open the command palette from anywhere (e.g. a "Search" button).
export const OPEN_PALETTE_EVENT = "mockmeet:open-command-palette";
export const openCommandPalette = () => window.dispatchEvent(new Event(OPEN_PALETTE_EVENT));
