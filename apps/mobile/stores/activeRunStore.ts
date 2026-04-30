import { create } from "zustand";

export type ActiveRunStatus = "idle" | "running" | "paused";

type ActiveRunState = {
  status: ActiveRunStatus;
  elapsedSeconds: number;
  distanceMeters: number;
  start: () => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  tick: () => void;
  setDistanceMeters: (meters: number) => void;
};

export const useActiveRunStore = create<ActiveRunState>((set, get) => ({
  status: "idle",
  elapsedSeconds: 0,
  distanceMeters: 0,

  start: () => {
    set({
      status: "running",
      elapsedSeconds: 0,
      distanceMeters: 0,
    });
  },

  pause: () => {
    if (get().status === "running") {
      set({ status: "paused" });
    }
  },

  resume: () => {
    if (get().status === "paused") {
      set({ status: "running" });
    }
  },

  stop: () => {
    set({
      status: "idle",
      elapsedSeconds: 0,
      distanceMeters: 0,
    });
  },

  tick: () => {
    if (get().status === "running") {
      set((s) => ({ elapsedSeconds: s.elapsedSeconds + 1 }));
    }
  },

  setDistanceMeters: (meters) => {
    set({ distanceMeters: meters });
  },
}));
