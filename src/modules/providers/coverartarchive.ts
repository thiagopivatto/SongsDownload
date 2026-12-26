export function coverArtUrl(kind: "release" | "release-group", id: string | null | undefined) {
  return id ? `https://coverartarchive.org/${kind}/${id}/front-250` : null;
}

export function snapshotCoverUrl(
  snapshot: { artworkUrl: string | null; releaseId: string | null },
  collectionType?: string | null,
) {
  if (snapshot.artworkUrl) {
    return snapshot.artworkUrl;
  }
  if (!snapshot.releaseId) {
    return null;
  }
  return collectionType === "artist"
    ? coverArtUrl("release-group", snapshot.releaseId)
    : coverArtUrl("release", snapshot.releaseId);
}

export type CoverArtImage = {
  front: boolean;
  back: boolean;
  types: string[];
  image: string;
  thumbnails: {
    small?: string;
    large?: string;
    "250"?: string;
    "500"?: string;
    "1200"?: string;
  };
};

export type CoverArtRelease = {
  releaseId: string;
  images: CoverArtImage[];
  frontUrl: string | null;
};

export async function fetchCoverArt(releaseId: string): Promise<CoverArtRelease | null> {
  const response = await fetch(`https://coverartarchive.org/release/${releaseId}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    redirect: "follow",
  });

  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`Cover Art Archive request failed with status ${response.status}.`);
  }

  const payload = (await response.json()) as { images?: CoverArtImage[] };
  const images = payload.images ?? [];
  const front = images.find((image) => image.front) ?? images[0];
  return {
    releaseId,
    images,
    frontUrl: front?.thumbnails["500"] ?? front?.image ?? null,
  };
}
