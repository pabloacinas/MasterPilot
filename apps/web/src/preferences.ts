import { create } from "zustand";
import { persist } from "zustand/middleware";

type Preferences = {
  theme: "light" | "dark" | "system";
  locale: "es" | "en";
  setTheme: (theme: Preferences["theme"]) => void;
  setLocale: (locale: Preferences["locale"]) => void;
};
export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      theme: "light",
      locale: "es",
      setTheme: (theme) => set({ theme }),
      setLocale: (locale) => set({ locale }),
    }),
    { name: "masterpilot.preferences.v1" },
  ),
);
