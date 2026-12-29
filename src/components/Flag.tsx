import React from "react";

type FlagProps = {
  value?: string | null;
  className?: string;
  alt?: string;
};

/** Renders stored flag emoji or ISO country code as an actual SVG image. */
export function Flag({ value, className = "h-5 w-auto", alt }: FlagProps) {
  const raw = (value ?? "").trim();
  if (!raw) return null;

  const emoji = raw.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u)?.[0];
  const codeFromEmoji = emoji
    ? Array.from(emoji).map(char => String.fromCharCode(char.codePointAt(0)! - 0x1f1e6 + 65)).join("").toLowerCase()
    : "";

  const alpha2 = raw.match(/\b([a-z]{2})\b/i)?.[1]?.toLowerCase();
  const alpha3Map: Record<string, string> = {
    FIN: "fi", SWE: "se", NOR: "no", DEN: "dk", ISL: "is", GBR: "gb",
    USA: "us", CAN: "ca", AUS: "au", NZL: "nz", GER: "de", FRA: "fr",
    ITA: "it", ESP: "es", NED: "nl", BEL: "be", SUI: "ch", AUT: "at",
    POL: "pl", CZE: "cz", SVK: "sk", HUN: "hu", RUS: "ru", JPN: "jp",
    CHN: "cn", KOR: "kr", BRA: "br", MEX: "mx", ARG: "ar", MON: "mc",
    UAE: "ae", SAU: "sa", QAT: "qa", TUR: "tr", POR: "pt", IRL: "ie",
    UKR: "ua", IND: "in", THA: "th", ZAF: "za",
  };
  const alpha3 = raw.match(/\b([a-z]{3})\b/i)?.[1]?.toUpperCase();
  const code = codeFromEmoji || alpha2 || (alpha3 ? alpha3Map[alpha3] : "") || "";
  if (!/^[a-z]{2}$/.test(code)) return null;

  return (
    <img
      src={`https://flagcdn.com/${code}.svg`}
      alt={alt ?? raw}
      className={`inline-block shrink-0 object-contain align-middle ${className}`}
      loading="lazy"
      decoding="async"
    />
  );
}
