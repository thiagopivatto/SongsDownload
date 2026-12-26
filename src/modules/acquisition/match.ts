function normalize(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(value: string) {
  return normalize(value)
    .split(" ")
    .filter((token) => token.length > 1);
}

export function archiveItemMatchesQuery(
  item: { title: string; creator: string | null },
  query: string,
) {
  const queryTokens = tokens(query);
  if (!queryTokens.length) {
    return false;
  }

  const title = normalize(item.title);
  const creator = normalize(item.creator ?? "");
  const creatorParts = (item.creator ?? "")
    .split(/,|\/|&| feat\.? /i)
    .map((part) => part.trim())
    .filter(Boolean);

  if (creatorParts.length >= 3) {
    return false;
  }

  const haystack = `${title} ${creator}`;
  if (!queryTokens.every((token) => haystack.includes(token))) {
    return false;
  }

  const blocked = ["mashup", "remake", "tribute", "karaoke"];
  const queryText = normalize(query);
  if (blocked.some((word) => title.includes(word) && !queryText.includes(word))) {
    return false;
  }

  return true;
}
