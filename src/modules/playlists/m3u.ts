export type PlaylistEntry = {
  path: string;
  title?: string | null;
  durationSeconds?: number | null;
};

export function buildM3u8(entries: PlaylistEntry[]): string {
  const lines = ["#EXTM3U"];
  for (const entry of entries) {
    const duration = entry.durationSeconds ?? -1;
    const title = entry.title ?? entry.path;
    lines.push(`#EXTINF:${duration},${title}`);
    lines.push(entry.path.replace(/\\/g, "/"));
  }
  return `${lines.join("\n")}\n`;
}

export function parseM3u(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
}
