/**
 * Team branding for the sports fixtures: brand colours and short names.
 *
 * Fixture cards are typographic — a team is drawn as its short name on its
 * brand colour, so every team renders identically with no artwork to load.
 */

const TEAM_THEMES: Array<{
  aliases: string[];
  backgroundColor: string;
  color: string;
  shortName: string;
}> = [
  {
    aliases: ["csk", "chennai super kings"],
    backgroundColor: "#F9D423",
    color: "#1F2937",
    shortName: "CSK",
  },
  {
    aliases: ["mi", "mumbai indians"],
    backgroundColor: "#004BA0",
    color: "#FFFFFF",
    shortName: "MI",
  },
  {
    aliases: ["rcb", "royal challengers bengaluru", "royal challengers bangalore"],
    backgroundColor: "#D71920",
    color: "#FFFFFF",
    shortName: "RCB",
  },
  {
    aliases: ["kkr", "kolkata knight riders"],
    backgroundColor: "#3A225D",
    color: "#FFFFFF",
    shortName: "KKR",
  },
  {
    aliases: ["srh", "sunrisers hyderabad"],
    backgroundColor: "#F15A29",
    color: "#FFFFFF",
    shortName: "SRH",
  },
  {
    aliases: ["rr", "rajasthan royals"],
    backgroundColor: "#E91E63",
    color: "#FFFFFF",
    shortName: "RR",
  },
  {
    aliases: ["pbks", "punjab kings", "kings xi punjab", "kxip"],
    backgroundColor: "#C8102E",
    color: "#FFFFFF",
    shortName: "PBKS",
  },
  {
    aliases: ["dc", "delhi capitals", "delhi daredevils"],
    backgroundColor: "#17479E",
    color: "#FFFFFF",
    shortName: "DC",
  },
  {
    aliases: ["gt", "gujarat titans"],
    backgroundColor: "#0B1C3D",
    color: "#FFFFFF",
    shortName: "GT",
  },
  {
    aliases: ["lsg", "lucknow super giants"],
    backgroundColor: "#00A3A3",
    color: "#0F172A",
    shortName: "LSG",
  },
];

const FALLBACK_PALETTE: Array<{ backgroundColor: string; color: string }> = [
  { backgroundColor: "#E2E8F0", color: "#0F172A" },
  { backgroundColor: "#DBEAFE", color: "#1E3A8A" },
  { backgroundColor: "#FCE7F3", color: "#9D174D" },
  { backgroundColor: "#DCFCE7", color: "#166534" },
  { backgroundColor: "#FEF3C7", color: "#92400E" },
  { backgroundColor: "#EDE9FE", color: "#5B21B6" },
];

const normalizeTeamName = (value: string) =>
  value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const matchesAlias = (normalized: string, alias: string) => {
  if (alias.length <= 3) {
    return normalized.split(" ").includes(alias);
  }
  return normalized.includes(alias);
};

const hashString = (value: string) => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) % 2147483647;
  }
  return hash;
};

const getFallbackShortName = (teamName: string) =>
  teamName
    .replace(/[^a-zA-Z\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => word[0]?.toUpperCase())
    .join("")
    .slice(0, 4) || teamName.slice(0, 3).toUpperCase();

export type TeamVisual = {
  shortName: string;
  backgroundColor: string;
  color: string;
};

export const getTeamVisual = (teamName: string): TeamVisual => {
  const normalized = normalizeTeamName(teamName);
  const theme = TEAM_THEMES.find((t) =>
    t.aliases.some((alias) => matchesAlias(normalized, alias))
  );

  if (theme) {
    return {
      shortName: theme.shortName,
      backgroundColor: theme.backgroundColor,
      color: theme.color,
    };
  }

  // Unknown team: a stable colour from the name, with initials as the short name.
  const fallback = FALLBACK_PALETTE[Math.abs(hashString(normalized)) % FALLBACK_PALETTE.length];
  return {
    shortName: getFallbackShortName(teamName),
    backgroundColor: fallback.backgroundColor,
    color: fallback.color,
  };
};
