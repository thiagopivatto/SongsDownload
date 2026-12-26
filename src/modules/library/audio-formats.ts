export const AUDIO_EXTENSIONS = [
  ".mp3",
  ".flac",
  ".wav",
  ".m4a",
  ".aac",
  ".ogg",
  ".opus",
  ".aiff",
  ".aif",
  ".alac",
  ".wma",
] as const;

export function extensionOf(name: string): string {
  const index = name.lastIndexOf(".");
  return index >= 0 ? name.slice(index).toLowerCase() : "";
}

export function isAudioFileName(name: string): boolean {
  return AUDIO_EXTENSIONS.includes(extensionOf(name) as (typeof AUDIO_EXTENSIONS)[number]);
}

export function isPlaylistFileName(name: string): boolean {
  const extension = extensionOf(name);
  return extension === ".m3u" || extension === ".m3u8";
}

export function classifyLossless(codec: string | null | undefined, container: string | null | undefined): boolean {
  const value = `${codec ?? ""} ${container ?? ""}`.toLowerCase();
  return ["flac", "alac", "wav", "aiff", "pcm"].some((token) => value.includes(token));
}
