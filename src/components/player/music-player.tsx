"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { getFileHandle, listFiles } from "@/modules/library/idb";
import { usePlayerStore } from "@/stores/player-store";

export function MusicPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null);
  const { queue, index, playing, setQueue, play, pause, next, previous } = usePlayerStore();
  const [error, setError] = useState<string | null>(null);
  const current = queue[index];

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !current) return;
    audio.src = current.url;
    if (playing) {
      audio.play().catch(() => setError("Playback was blocked by the browser."));
    } else {
      audio.pause();
    }
  }, [current, playing]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.code === "Space") {
        event.preventDefault();
        if (playing) pause();
        else play();
      }
      if (event.code === "ArrowRight") next();
      if (event.code === "ArrowLeft") previous();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [playing, play, pause, next, previous]);

  async function loadLibrary() {
    const files = await listFiles();
    const tracks = [];
    for (const file of files.slice(0, 200)) {
      const handle = await getFileHandle(file.id);
      if (!handle) continue;
      const blob = handle instanceof File ? handle : await handle.getFile();
      tracks.push({
        id: file.id,
        title: file.metadata?.title || file.displayName,
        artist: file.metadata?.artist ?? null,
        url: URL.createObjectURL(blob),
      });
    }
    if (!tracks.length) {
      setError("No playable local files are indexed. Scan a folder first.");
      return;
    }
    setQueue(tracks, 0);
  }

  async function onPickFiles(fileList: FileList | null) {
    if (!fileList?.length) return;
    setQueue(
      [...fileList].map((file) => ({
        id: `${file.name}-${file.size}`,
        title: file.name,
        artist: null,
        url: URL.createObjectURL(file),
      })),
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={loadLibrary}>
          Load indexed library
        </Button>
        <label className="inline-flex">
          <input
            type="file"
            accept="audio/*"
            multiple
            className="hidden"
            onChange={(event) => onPickFiles(event.target.files)}
          />
          <span className="inline-flex h-10 cursor-pointer items-center rounded-md border border-border px-4 text-sm">
            Choose audio files
          </span>
        </label>
      </div>
      <div className="rounded-xl border border-border p-4">
        <p className="font-medium">{current?.title ?? "Nothing queued"}</p>
        <p className="text-sm text-muted-foreground">{current?.artist ?? "Select files you are allowed to play."}</p>
        <audio ref={audioRef} className="mt-4 w-full" controls onEnded={next} />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={previous}>
            Previous
          </Button>
          <Button type="button" onClick={() => (playing ? pause() : play())}>
            {playing ? "Pause" : "Play"}
          </Button>
          <Button type="button" variant="outline" onClick={next}>
            Next
          </Button>
        </div>
      </div>
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <ol className="space-y-1 text-sm">
        {queue.map((track, trackIndex) => (
          <li key={track.id} className={trackIndex === index ? "text-primary" : "text-muted-foreground"}>
            {track.title}
          </li>
        ))}
      </ol>
    </div>
  );
}
