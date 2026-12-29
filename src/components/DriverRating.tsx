import { useId } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Flag } from "@/components/Flag";
import { getDriverRatingHistory } from "@/lib/content.functions";

export function RatingShield({ rating, className = "" }: { rating: number; className?: string }) {
  const rawId = useId();
  const id = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  const safeRating = Math.max(1, Math.min(100, Math.round(Number(rating) || 50)));
  return (
    <svg viewBox="0 0 300 400" role="img" aria-label={`Kuljettajarating ${safeRating}/100`} className={className} style={{ height: "auto", flexShrink: 0 }}>
      <defs>
        <linearGradient id={`${id}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFF2A6" /><stop offset="25%" stopColor="#D4AF37" /><stop offset="50%" stopColor="#AA7C11" /><stop offset="75%" stopColor="#F3D060" /><stop offset="100%" stopColor="#8A6008" />
        </linearGradient>
        <linearGradient id={`${id}-dark`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#1E2028" stopOpacity="0.96" /><stop offset="100%" stopColor="#0D0E12" stopOpacity="0.99" />
        </linearGradient>
      </defs>
      <polygon points="45,30 150,15 255,30 275,55 275,235 235,315 150,385 65,315 25,235 25,55" fill={`url(#${id}-dark)`} stroke={`url(#${id}-gold)`} strokeWidth="6" strokeLinejoin="miter" />
      <polygon points="52,39 150,25 248,39 265,60 265,231 227,306 150,371 73,306 35,231 35,60" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="1.5" strokeOpacity="0.7" />
      <polyline points="25,85 50,85 65,70" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2" />
      <polyline points="275,85 250,85 235,70" fill="none" stroke={`url(#${id}-gold)`} strokeWidth="2" />
      <line x1="50" y1="230" x2="250" y2="230" stroke={`url(#${id}-gold)`} strokeWidth="2.5" />
      <line x1="150" y1="242" x2="150" y2="330" stroke={`url(#${id}-gold)`} strokeWidth="1.5" strokeOpacity="0.8" />
      <text x="150" y="169" textAnchor="middle" fill="#FFF2A6" fontFamily="Arial, sans-serif" fontSize="92" fontWeight="800" letterSpacing="-5">{safeRating}</text>
      <text x="150" y="211" textAnchor="middle" fill="#D4AF37" fontFamily="Arial, sans-serif" fontSize="20" fontWeight="700" letterSpacing="5">RATING</text>
      <text x="150" y="276" textAnchor="middle" fill="#E8E8E8" fontFamily="Arial, sans-serif" fontSize="14" letterSpacing="2">RYHÄMONOPOSTO</text>
    </svg>
  );
}

type RatingPoint = { id: string; race_id: string | null; race_flag: string | null; rating: number; created_at: string };

export function DriverRatingHistory({ slug }: { slug: string }) {
  const getHistory = useServerFn(getDriverRatingHistory);
  const query = useQuery({
    queryKey: ["driver-rating-history", slug],
    queryFn: () => getHistory({ data: { slug } }),
  });
  if (query.isLoading) return <div className="card-dark p-4 text-sm text-muted-foreground">Ladataan rating-historiaa…</div>;
  if (query.isError) return <div className="card-dark p-4 text-sm text-red-400">Rating-historian lataaminen epäonnistui.</div>;
  const points = ((query.data ?? []) as RatingPoint[]).filter(p => p.race_id && p.race_flag);
  if (!points.length) return <div className="card-dark p-5 text-sm text-muted-foreground">Rating-kaavio alkaa muodostua, kun kuljettajan ensimmäinen rating tallennetaan käynnissä olevan kilpailuviikonlopun aikana. Kaaviossa kilpailut tunnistetaan niiden lipuista, ei päivämääristä.</div>;

  const width = Math.max(500, points.length * 88);
  const height = 270;
  const left = 38, right = width - 34, top = 24, bottom = 216;
  const x = (index: number) => points.length === 1 ? (left + right) / 2 : left + index / (points.length - 1) * (right - left);
  const y = (rating: number) => bottom - ((Math.max(1, Math.min(100, rating)) - 1) / 99) * (bottom - top);
  const line = points.map((p, i) => `${x(i)},${y(p.rating)}`).join(" ");
  return (
    <div className="card-dark p-4">
      <div className="flex items-center justify-between gap-3 mb-3">
        <div><h3 className="font-display uppercase tracking-widest text-primary">Ratingin kehitys</h3><p className="text-xs text-muted-foreground mt-1">Jokainen piste vastaa yhtä kilpailuviikonloppua.</p></div>
        <span className="text-xs text-muted-foreground">{points.length} viikonloppua</span>
      </div>
      <div className="overflow-x-auto">
        <div style={{ width, height }} className="relative">
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Kuljettajan ratingin kehitys kilpailuviikonlopuittain">
            {[1, 25, 50, 75, 100].map(value => <g key={value}>
              <line x1={left} x2={right} y1={y(value)} y2={y(value)} stroke="rgba(255,255,255,0.14)" strokeDasharray="4 5" />
              <text x="2" y={y(value) + 4} fill="#a1a1aa" fontSize="11">{value}</text>
            </g>)}
            {points.length > 1 && <polyline points={line} fill="none" stroke="#D4AF37" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />}
            {points.map((point, index) => <g key={point.id}>
              <circle cx={x(index)} cy={y(point.rating)} r="6" fill="#D4AF37" stroke="#FFF2A6" strokeWidth="2" />
              <text x={x(index)} y={y(point.rating) - 13} fill="#FFF2A6" fontSize="13" fontWeight="700" textAnchor="middle">{point.rating}</text>
            </g>)}
          </svg>
          <div className="absolute left-0 right-0 bottom-0 h-9">
            {points.map((point, index) => <div key={point.id} title={`Rating ${point.rating}/100`} className="absolute top-0 -translate-x-1/2 inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-full border border-primary/70 bg-black" style={{ left: x(index) }}>
              <Flag value={point.race_flag} alt="Kilpailuviikonlopun lippu" className="!h-full !w-full !max-w-none !object-cover" />
            </div>)}
          </div>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-muted-foreground">Vaaka-akselilla näkyvät vain kilpailuviikonloppujen SVG-liput. Päivämääriä ei näytetä.</p>
    </div>
  );
}
