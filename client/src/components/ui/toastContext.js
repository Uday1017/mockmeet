import { createContext, useContext } from "react";

export const ToastContext = createContext(null);

// Falls back to no-ops so components still work outside the provider.
const noop = () => { };
export const useToast = () => useContext(ToastContext) || { success: noop, error: noop, info: noop, dismiss: noop };
