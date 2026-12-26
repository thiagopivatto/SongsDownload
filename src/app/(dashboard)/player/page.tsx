import { MusicPlayer } from "@/components/player/music-player";

export default function PlayerPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Music Player</h1>
        <p className="text-sm text-muted-foreground">
          Playback uses files you selected or indexed. The browser cannot play arbitrary folders without permission.
        </p>
      </div>
      <MusicPlayer />
    </div>
  );
}
