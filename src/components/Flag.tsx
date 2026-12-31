import { useState } from "react";

type FlagProps = {
  value?: string | null;
  className?: string;
  alt?: string;
};

/** Renders stored flag emoji or ISO country code as an SVG, with an emoji fallback. */
export function Flag({ value, className = "h-5 w-auto", alt }: FlagProps) {
  const raw = (value ?? "").trim();
  const [imageFailed, setImageFailed] = useState(false);
  if (!raw) return null;

  const emoji = raw.match(/[\\u{1F1E6}-\\u{1F1FF}]{2}/u)?.[0];
  const codeFromEmoji = emoji
    ? Array.from(emoji).map(char => String.fromCharCode(char.codePointAt(0)! - 0x1f1e6 + 65)).join("").toLowerCase()
    : "";

  const alpha2 = raw.match(/\\b([a-z]{2})\\b/i)?.[1]?.toLowerCase();
  const alpha3Map: Record<string, string> = {
    FIN: "fi", SWE: "se", NOR: "no", DEN: "dk", ISL: "is", GBR: "gb",
    USA: "us", CAN: "ca", AUS: "au", NZL: "nz", GER: "de", FRA: "fr",
    ITA: "it", ESP: "es", NED: "nl", BEL: "be", SUI: "ch", AUT: "at",
    POL: "pl", CZE: "cz", SVK: "sk", HUN: "hu", RUS: "ru", JPN: "jp",
    CHN: "cn", KOR: "kr", BRA: "br", MEX: "mx", ARG: "ar", MON: "mc",
    UAE: "ae", SAU: "sa", QAT: "qa", TUR: "tr", POR: "pt", IRL: "ie",
    UKR: "ua", IND: "in", THA: "th", ZAF: "za",
  };
  const alpha3 = raw.match(/\\b([a-z]{3})\\b/i)?.[1]?.toUpperCase();
  const code = codeFromEmoji || alpha2 || (alpha3 ? alpha3Map[alpha3] : "") || "";
  if (!/^[a-z]{2}$/.test(code)) return null;

  const fallbackEmoji = emoji || String.fromCodePoint(
    ...Array.from(code.toUpperCase()).map(char => 0x1f1e6 + char.charCodeAt(0) - 65),
  );
  const label = alt ?? raw;

  if (imageFailed) {
    return <span role="img" aria-label={label} className={`inline-flex items-center leading-none ${className}`}>{fallbackEmoji}</span>;
  }

  return (
    <img
      src={`https://flagcdn.com/${code}.svg`}
      alt={label}
      className={`inline-block shrink-0 object-contain align-middle ${className}`}
      loading="lazy"
      decoding="async"
      onError={() => setImageFailed(true)}
    />
  );
}
