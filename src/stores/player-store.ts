import { create } from "zustand";

export type PlayerTrack = {
  id: string;
  title: string;
  artist: string | null;
  url: string;
};

type PlayerState = {
  queue: PlayerTrack[];
  index: number;
  playing: boolean;
  setQueue: (queue: PlayerTrack[], index?: number) => void;
  play: () => void;
  pause: () => void;
  next: () => void;
  previous: () => void;
};

export const usePlayerStore = create<PlayerState>((set, get) => ({
  queue: [],
  index: 0,
  playing: false,
  setQueue: (queue, index = 0) => set({ queue, index, playing: queue.length > 0 }),
  play: () => set({ playing: true }),
  pause: () => set({ playing: false }),
  next: () => {
    const { queue, index } = get();
    if (!queue.length) return;
    set({ index: (index + 1) % queue.length, playing: true });
  },
  previous: () => {
    const { queue, index } = get();
    if (!queue.length) return;
    set({ index: (index - 1 + queue.length) % queue.length, playing: true });
  },
}));
