import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  BETTER_AUTH_SECRET: z.string().min(32, "BETTER_AUTH_SECRET must be at least 32 characters"),
  BETTER_AUTH_URL: z.string().url().default("http://localhost:3000"),
  MUSICBRAINZ_USER_AGENT: z
    .string()
    .default("SongsDownload/0.1.0 ( https://github.com/songsdownload )"),
  MUSICBRAINZ_CONTACT: z.string().optional(),
  SPOTIFY_CLIENT_ID: z.string().optional(),
  SPOTIFY_CLIENT_SECRET: z.string().optional(),
  YOUTUBE_API_KEY: z.string().optional(),
  DISCOGS_TOKEN: z.string().optional(),
  ACOUSTID_CLIENT_KEY: z.string().optional(),
  JAMENDO_CLIENT_ID: z.string().optional(),
  APPLE_MUSIC_TEAM_ID: z.string().optional(),
  APPLE_MUSIC_KEY_ID: z.string().optional(),
  APPLE_MUSIC_PRIVATE_KEY: z.string().optional(),
  TIDAL_CLIENT_ID: z.string().optional(),
  TIDAL_CLIENT_SECRET: z.string().optional(),
  DEEZER_APP_ID: z.string().optional(),
  DEEZER_APP_SECRET: z.string().optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  CREDENTIALS_ENCRYPTION_KEY: z.string().optional(),
  SENTRY_DSN: z.string().optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

let cached: AppEnv | null = null;

export function getEnv(): AppEnv {
  if (cached) {
    return cached;
  }

  const parsed = envSchema.safeParse({
    NODE_ENV: process.env.NODE_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
    BETTER_AUTH_SECRET: process.env.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: process.env.BETTER_AUTH_URL ?? process.env.NEXT_PUBLIC_APP_URL,
    MUSICBRAINZ_USER_AGENT: process.env.MUSICBRAINZ_USER_AGENT,
    MUSICBRAINZ_CONTACT: process.env.MUSICBRAINZ_CONTACT,
    SPOTIFY_CLIENT_ID: process.env.SPOTIFY_CLIENT_ID,
    SPOTIFY_CLIENT_SECRET: process.env.SPOTIFY_CLIENT_SECRET,
    YOUTUBE_API_KEY: process.env.YOUTUBE_API_KEY,
    DISCOGS_TOKEN: process.env.DISCOGS_TOKEN,
    ACOUSTID_CLIENT_KEY: process.env.ACOUSTID_CLIENT_KEY,
    JAMENDO_CLIENT_ID: process.env.JAMENDO_CLIENT_ID,
    APPLE_MUSIC_TEAM_ID: process.env.APPLE_MUSIC_TEAM_ID,
    APPLE_MUSIC_KEY_ID: process.env.APPLE_MUSIC_KEY_ID,
    APPLE_MUSIC_PRIVATE_KEY: process.env.APPLE_MUSIC_PRIVATE_KEY,
    TIDAL_CLIENT_ID: process.env.TIDAL_CLIENT_ID,
    TIDAL_CLIENT_SECRET: process.env.TIDAL_CLIENT_SECRET,
    DEEZER_APP_ID: process.env.DEEZER_APP_ID,
    DEEZER_APP_SECRET: process.env.DEEZER_APP_SECRET,
    GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET,
    CREDENTIALS_ENCRYPTION_KEY: process.env.CREDENTIALS_ENCRYPTION_KEY,
    SENTRY_DSN: process.env.SENTRY_DSN,
  });

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  cached = parsed.data;
  return cached;
}

export function isProviderConfigured(provider: string): boolean {
  const env = process.env;
  switch (provider) {
    case "musicbrainz":
    case "coverartarchive":
    case "internet_archive":
      return true;
    case "spotify":
      return Boolean(env.SPOTIFY_CLIENT_ID && env.SPOTIFY_CLIENT_SECRET);
    case "youtube":
      return Boolean(env.YOUTUBE_API_KEY);
    case "discogs":
      return Boolean(env.DISCOGS_TOKEN);
    case "acoustid":
      return Boolean(env.ACOUSTID_CLIENT_KEY);
    case "jamendo":
      return Boolean(env.JAMENDO_CLIENT_ID);
    case "apple_music":
      return Boolean(
        env.APPLE_MUSIC_TEAM_ID && env.APPLE_MUSIC_KEY_ID && env.APPLE_MUSIC_PRIVATE_KEY,
      );
    case "tidal":
      return Boolean(env.TIDAL_CLIENT_ID && env.TIDAL_CLIENT_SECRET);
    case "deezer":
      return Boolean(env.DEEZER_APP_ID);
    default:
      return false;
  }
}
