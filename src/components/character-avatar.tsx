import { buildAvatarTraits, type AvatarInput, type AvatarTraits } from "@/lib/avatar";
import { cn } from "@/lib/utils";

/* ════════════════════════════════════════════════════════════════
 *   EMBERFALL — Ritratti illustrati (stile anime/manga)
 *
 *   Line art nera pulita a spessore variabile, cel-shading morbido,
 *   volto affusolato con mento a punta, occhi a mandorla dettagliati,
 *   capelli con ciocche e riflessi, mantello con cappuccio e sciarpa.
 *
 *   Tutto resta procedurale e deterministico: razza, classe,
 *   allineamento e colore del sigillo guidano ogni tratto.
 * ════════════════════════════════════════════════════════════════ */

const INK = "#1a1512";
const INK_SOFT = "#3a2f28";
const CHEEK = "#e8907e";
const SCARF = "#e8e2d0";
const SCARF_SHADE = "#c9c1ac";

/** Copricapi che coprono la chioma. */
const COVERS_HAIR = new Set(["hood", "maskedHood", "wizardHat", "helm", "wingedHelm"]);

function shadeHex(hex: string, amount: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return hex;
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const mix = (c: number) =>
    amount >= 0 ? clamp(c + (255 - c) * amount) : clamp(c * (1 + amount));
  const r = mix((num >> 16) & 255);
  const g = mix((num >> 8) & 255);
  const b = mix(num & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

/* ── Sagoma del volto (condivisa per clip e disegno) ─────────── */

const FACE_PATH =
  "M31.5 41 C31.5 26.5 38.5 18.5 50 18.5 C61.5 18.5 68.5 26.5 68.5 41 " +
  "C68.5 50 66 57 61.5 62.5 C57.5 67.5 53 70.5 50 70.5 " +
  "C47 70.5 42.5 67.5 38.5 62.5 C34 57 31.5 50 31.5 41 Z";

/* ── Orecchie ────────────────────────────────────────────────── */

function Ears({ t }: { t: AvatarTraits }) {
  if (t.ear === "none") return null;
  const S = { fill: t.skin, stroke: INK, strokeWidth: 1.5, strokeLinejoin: "round" as const };
  switch (t.ear) {
    case "long": // elfico, lungo e affusolato come nel riferimento
      return (
        <g {...S}>
          <path d="M33 40 C28 37 21 30 19.5 26.5 C24 28 30 33 33.5 36.5 C34.2 38 34 39.5 33 40 Z" />
          <path d="M67 40 C72 37 79 30 80.5 26.5 C76 28 70 33 66.5 36.5 C65.8 38 66 39.5 67 40 Z" />
          <path d="M25 29 C28.5 31.5 31 34 32.8 36.5" fill="none" stroke={INK_SOFT} strokeWidth="0.8" />
          <path d="M75 29 C71.5 31.5 69 34 67.2 36.5" fill="none" stroke={INK_SOFT} strokeWidth="0.8" />
        </g>
      );
    case "pointed":
      return (
        <g {...S}>
          <path d="M33 40 C29.5 38.5 25.5 34 24.5 31 C28 32.5 31.5 35.5 33.6 38 Z" />
          <path d="M67 40 C70.5 38.5 74.5 34 75.5 31 C72 32.5 68.5 35.5 66.4 38 Z" />
        </g>
      );
    case "wide":
      return (
        <g {...S}>
          <path d="M32.5 39 C28 38.5 24.5 40 24 43 C26.5 45.5 30 45.5 33 44 Z" />
          <path d="M67.5 39 C72 38.5 75.5 40 76 43 C73.5 45.5 70 45.5 67 44 Z" />
        </g>
      );
    default: // round
      return (
        <g {...S}>
          <path d="M32.5 40 C29 40 27.5 42.5 28 45.5 C28.5 48 30.5 49 32.8 48.5 Z" />
          <path d="M67.5 40 C71 40 72.5 42.5 72 45.5 C71.5 48 69.5 49 67.2 48.5 Z" />
        </g>
      );
  }
}

/* ── Corna ───────────────────────────────────────────────────── */

function Horns({ t }: { t: AvatarTraits }) {
  if (t.horns === "none") return null;
  const horn = shadeHex(t.accentDark, -0.2);
  if (t.horns === "curved") {
    return (
      <g fill={horn} stroke={INK} strokeWidth="1.3" strokeLinejoin="round">
        <path d="M37 21 C33 15 32 9 34 5 C37 8 39.5 13 40.5 18.5 C39.5 19.5 38 20.5 37 21 Z" />
        <path d="M63 21 C67 15 68 9 66 5 C63 8 60.5 13 59.5 18.5 C60.5 19.5 62 20.5 63 21 Z" />
        <path d="M35.5 8 C36.5 12 37.5 15.5 38.8 18.5" fill="none" stroke={INK_SOFT} strokeWidth="0.7" />
        <path d="M64.5 8 C63.5 12 62.5 15.5 61.2 18.5" fill="none" stroke={INK_SOFT} strokeWidth="0.7" />
      </g>
    );
  }
  return (
    <g fill={horn} stroke={INK} strokeWidth="1.3" strokeLinejoin="round">
      <path d="M38 20 L32 6 L43.5 15.5 Z" />
      <path d="M62 20 L68 6 L56.5 15.5 Z" />
    </g>
  );
}

/* ── Occhi a mandorla ────────────────────────────────────────── */

function Eye({
  cx,
  y,
  flip,
  t,
  uid,
}: {
  cx: number;
  y: number;
  flip: boolean;
  t: AvatarTraits;
  uid: string;
}) {
  const s = flip ? -1 : 1;
  const p = (dx: number) => cx + dx * s;
  const clipId = `${uid}eye${flip ? "R" : "L"}`;

  // Mandorla: angolo interno basso, angolo esterno alto e appuntito
  const almond =
    `M${p(-6.2)} ${y + 1.2} ` +
    `C${p(-5)} ${y - 3.2} ${p(-1.5)} ${y - 5.2} ${p(1.8)} ${y - 4.8} ` +
    `C${p(4.6)} ${y - 4.4} ${p(6.4)} ${y - 2.4} ${p(7)} ${y - 0.6} ` +
    `C${p(6)} ${y + 3} ${p(2.5)} ${y + 4.8} ${p(-0.8)} ${y + 4.4} ` +
    `C${p(-3.6)} ${y + 4} ${p(-5.6)} ${y + 2.8} ${p(-6.2)} ${y + 1.2} Z`;

  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <path d={almond} />
        </clipPath>
      </defs>

      {/* Sclera */}
      <path d={almond} fill="#fbf7f0" />

      {/* Iride + pupilla, ritagliati nella mandorla */}
      <g clipPath={`url(#${clipId})`}>
        <ellipse cx={p(0.4)} cy={y - 0.2} rx="4" ry="5.2" fill={`url(#${uid}iris)`} />
        <ellipse cx={p(0.4)} cy={y - 0.2} rx="4" ry="5.2" fill="none" stroke={shadeHex(t.eye, -0.55)} strokeWidth="0.9" />
        <ellipse cx={p(0.4)} cy={y + 0.1} rx="1.7" ry="2.6" fill="#17120f" />
        {/* ombra della palpebra */}
        <path d={`M${p(-7)} ${y - 5.5} h15 v3.4 h-15 Z`} fill="#17120f" opacity="0.26" />
        {/* riflesso principale */}
        <circle cx={p(-1.7)} cy={y - 2.4} r="1.5" fill="#fff" />
        <circle cx={p(2.6)} cy={y + 1.9} r="0.7" fill="#fff" opacity="0.85" />
      </g>

      {/* Palpebra superiore spessa, con coda verso l'esterno */}
      <path
        d={
          `M${p(-6.4)} ${y + 1} ` +
          `C${p(-5.2)} ${y - 3.6} ${p(-1.5)} ${y - 5.8} ${p(1.9)} ${y - 5.3} ` +
          `C${p(5)} ${y - 4.9} ${p(6.8)} ${y - 2.8} ${p(7.6)} ${y - 1.4}`
        }
        fill="none"
        stroke={INK}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Palpebra inferiore sottile */}
      <path
        d={`M${p(-4.6)} ${y + 3.4} C${p(-2)} ${y + 4.8} ${p(2)} ${y + 4.8} ${p(5.4)} ${y + 2.6}`}
        fill="none"
        stroke={INK_SOFT}
        strokeWidth="0.85"
        strokeLinecap="round"
      />
      {/* Ciglia all'angolo esterno */}
      <path d={`M${p(7.4)} ${y - 1.6} l${s * 1.8} ${-1.5}`} stroke={INK} strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

function Eyes({ t, y, uid }: { t: AvatarTraits; y: number; uid: string }) {
  return (
    <g>
      <Eye cx={40.5} y={y} flip={false} t={t} uid={uid} />
      <Eye cx={59.5} y={y} flip t={t} uid={uid} />
      {/* Sopracciglia sottili e arcuate */}
      <path d="M34.8 37.5 C37.5 34.8 42 34.4 45.4 36.2" fill="none" stroke={t.browColor} strokeWidth="1.5" strokeLinecap="round" />
      <path d="M65.2 37.5 C62.5 34.8 58 34.4 54.6 36.2" fill="none" stroke={t.browColor} strokeWidth="1.5" strokeLinecap="round" />
    </g>
  );
}

/* ── Capelli ─────────────────────────────────────────────────── */

/** Massa posteriore: lunga e fluente, con ciocche separate. */
function HairBack({ t, uid }: { t: AvatarTraits; uid: string }) {
  if (t.hairStyle === "bald" || t.hairStyle === "mohawk") return null;
  const long = t.hairStyle === "long";
  const bottom = long ? 100 : 74;

  return (
    <g fill={`url(#${uid}hair)`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
      {/* Lato sinistro */}
      <path
        d={
          long
            ? `M33 34 C24 44 20 62 22 82 C23 90 25 96 26 ${bottom} L38 ${bottom} C34 88 32 72 34 56 C34.5 47 34 39 33 34 Z`
            : `M33 34 C27 42 25 56 27 68 C28 71 29 73 30 ${bottom} L39 ${bottom} C36 68 34.5 56 35 46 C35.2 40 34 36 33 34 Z`
        }
      />
      {/* Lato destro */}
      <path
        d={
          long
            ? `M67 34 C76 44 80 62 78 82 C77 90 75 96 74 ${bottom} L62 ${bottom} C66 88 68 72 66 56 C65.5 47 66 39 67 34 Z`
            : `M67 34 C73 42 75 56 73 68 C72 71 71 73 70 ${bottom} L61 ${bottom} C64 68 65.5 56 65 46 C64.8 40 66 36 67 34 Z`
        }
      />
      {/* Linee di ciocca */}
      <g fill="none" stroke={INK_SOFT} strokeWidth="0.8" opacity="0.65">
        {long ? (
          <>
            <path d="M29 44 C25 58 24 72 25.5 88" />
            <path d="M33 46 C30.5 60 30 74 31 90" />
            <path d="M71 44 C75 58 76 72 74.5 88" />
            <path d="M67 46 C69.5 60 70 74 69 90" />
          </>
        ) : (
          <>
            <path d="M30 44 C28 54 27.5 62 28.5 72" />
            <path d="M70 44 C72 54 72.5 62 71.5 72" />
          </>
        )}
      </g>
    </g>
  );
}

/** Frangia e ciocche frontali. */
function HairFront({ t, uid }: { t: AvatarTraits; uid: string }) {
  if (t.hairStyle === "bald") return null;

  if (t.hairStyle === "mohawk") {
    return (
      <g fill={`url(#${uid}hair)`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <path d="M42 26 C40 15 43 6 50 2 C57 6 60 15 58 26 C55 17 45 17 42 26 Z" />
        <path d="M46 24 C46 15 48 8 50 5" fill="none" stroke={INK_SOFT} strokeWidth="0.8" />
      </g>
    );
  }

  if (t.hairStyle === "wild") {
    return (
      <g fill={`url(#${uid}hair)`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
        <path
          d="M31 40 L24.5 27 L32 30 L28.5 17 L37 25 L36 11 L44 21 L46.5 6 L52 19 L56 5 L60 20 L67 10 L66.5 24 L73.5 17 L71 30 L78 27 L69 40
             C66 31 61 27 50 27 C39 27 34 31 31 40 Z"
        />
      </g>
    );
  }

  // Frangia divisa al centro con ciocche laterali (stile del riferimento)
  const topknot = t.hairStyle === "bun";
  return (
    <g fill={`url(#${uid}hair)`} stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
      {topknot && (
        <>
          <path d="M50 12 C45 12 42 9 42.5 5.5 C45 8 55 8 57.5 5.5 C58 9 55 12 50 12 Z" />
          <path d="M43.5 9.5 C46 11 54 11 56.5 9.5" fill="none" stroke={t.accent} strokeWidth="1.3" strokeLinecap="round" />
        </>
      )}
      {/* Calotta + frangia a ciocche */}
      <path
        d="M31 42
           C30 26 37 16 50 16
           C63 16 70 26 69 42
           C68 36 66.5 31 64 28
           C62.5 33 60 36 56.5 37.5
           C57.5 31 56 26 53 23
           C52 28 49 32 45 34.5
           C45.5 29.5 44.5 25.5 42.5 22.5
           C40 27 36.5 31 34.5 35
           C33.5 38 32.5 40 31 42 Z"
      />
      {/* Ciocche che incorniciano il viso */}
      <path d="M32 34 C30 44 30.5 54 33 62 L36.5 60 C34.5 52 34 43 34.8 35.5 Z" />
      <path d="M68 34 C70 44 69.5 54 67 62 L63.5 60 C65.5 52 66 43 65.2 35.5 Z" />
      {/* Dettagli di ciocca sulla frangia */}
      <g fill="none" stroke={INK_SOFT} strokeWidth="0.8" opacity="0.6">
        <path d="M44 20 C42.5 25 41 29 39 33" />
        <path d="M54 21 C55 26 56 30 57.5 33.5" />
        <path d="M50 17 C50 22 50 26 50 29" />
      </g>
    </g>
  );
}

/** Riflesso lucido a banda sui capelli. */
function HairShine({ t }: { t: AvatarTraits }) {
  if (t.hairStyle === "bald" || COVERS_HAIR.has(t.headgear)) return null;
  return (
    <g fill="#fff" opacity="0.3">
      <path d="M37 24 C41 20 46 18.5 50.5 18.5 C46.5 20.5 42.5 23.5 39.5 27.5 Z" />
      <path d="M57 20.5 C60.5 22 63 24.5 64.5 27.5 C62 24.5 59 22.5 56 21.5 Z" opacity="0.7" />
    </g>
  );
}

/* ── Barba ───────────────────────────────────────────────────── */

function Beard({ t, uid }: { t: AvatarTraits; uid: string }) {
  if (t.beard === "none") return null;
  if (t.beard === "stubble") {
    return <path d="M38 57 C40 67 45 71.5 50 71.5 C55 71.5 60 67 62 57 C57 64 43 64 38 57 Z" fill={t.hair} opacity="0.28" />;
  }
  const long = t.beard === "full" || t.beard === "braided";
  return (
    <g fill={`url(#${uid}hair)`} stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
      <path
        d={
          long
            ? "M36 54 C37 70 42 84 50 86 C58 84 63 70 64 54 C60 64 54 67 50 67 C46 67 40 64 36 54 Z"
            : "M38 55 C39 66 44 73 50 73 C56 73 61 66 62 55 C58 63 53 65.5 50 65.5 C47 65.5 42 63 38 55 Z"
        }
      />
      {/* Baffi */}
      <path d="M43 57.5 C46 59.5 54 59.5 57 57.5" fill="none" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round" />
      {t.beard === "braided" && (
        <>
          <path d="M45.5 74 h9 M46 78.5 h8 M46.5 83 h7" stroke={INK_SOFT} strokeWidth="0.9" strokeLinecap="round" />
          <ellipse cx="50" cy="87" rx="2.6" ry="2" fill={t.accent} stroke={INK} strokeWidth="1" />
        </>
      )}
    </g>
  );
}

/* ── Abbigliamento: mantello, cappuccio, sciarpa ─────────────── */

function Garment({ t, uid }: { t: AvatarTraits; uid: string }) {
  return (
    <g>
      {/* Mantello / spalle */}
      <path
        d="M14 100 C16 84 26 75 38 71.5 L50 78 L62 71.5 C74 75 84 84 86 100 Z"
        fill={`url(#${uid}cloak)`}
        stroke={INK}
        strokeWidth="1.7"
        strokeLinejoin="round"
      />
      {/* Pieghe del mantello */}
      <g fill="none" stroke={INK_SOFT} strokeWidth="0.9" opacity="0.55">
        <path d="M24 100 C25 90 29 82 35 77" />
        <path d="M76 100 C75 90 71 82 65 77" />
      </g>
      {/* Ombra interna del mantello */}
      <path d="M38 71.5 C34 80 32 90 31.5 100 L24 100 C25 88 30 78 38 71.5 Z" fill={INK} opacity="0.13" />

      {/* Sciarpa / colletto chiaro */}
      <path
        d="M39 70 C42 76 46.5 78.5 50 78.5 C53.5 78.5 58 76 61 70
           C64 72.5 65.5 76 65 80 C60 85 55 87 50 87 C45 87 40 85 35 80
           C34.5 76 36 72.5 39 70 Z"
        fill={SCARF}
        stroke={INK}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M41 78 C44.5 81.5 55.5 81.5 59 78" fill="none" stroke={SCARF_SHADE} strokeWidth="1" strokeLinecap="round" />

      {/* Cappuccio abbassato dietro le spalle */}
      <path
        d="M31 76 C28 84 27.5 92 29 100 L22 100 C20.5 90 22.5 81 27 75 Z"
        fill={t.accentDark}
        stroke={INK}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M69 76 C72 84 72.5 92 71 100 L78 100 C79.5 90 77.5 81 73 75 Z"
        fill={t.accentDark}
        stroke={INK}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />

      {/* Tracolla di cuoio + spilla */}
      <path d="M34 92 L64 74" stroke="#7a5433" strokeWidth="4.4" strokeLinecap="round" />
      <path d="M34 92 L64 74" stroke={INK} strokeWidth="5.6" strokeLinecap="round" opacity="0.18" />
      <circle cx="57.5" cy="79" r="4.6" fill={shadeHex(t.accent, 0.25)} stroke={INK} strokeWidth="1.4" />
      <circle cx="57.5" cy="79" r="1.9" fill={t.accentDark} stroke={INK} strokeWidth="0.8" />
    </g>
  );
}

/* ── Copricapo ───────────────────────────────────────────────── */

function Headgear({ t }: { t: AvatarTraits }) {
  switch (t.headgear) {
    case "hood":
    case "maskedHood":
      return (
        <>
          <path
            d="M26 54 C21 30 32 8 50 8 C68 8 79 30 74 54
               C72 36 64 22 50 22 C36 22 28 36 26 54 Z"
            fill={t.accentDark}
            stroke={INK}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path d="M29 48 C32 32 39 24 50 24 C61 24 68 32 71 48" fill="none" stroke={shadeHex(t.accent, 0.3)} strokeWidth="1" opacity="0.5" />
          {t.headgear === "maskedHood" && (
            <>
              <path d="M33 56 C36 64 43 68 50 68 C57 68 64 64 67 56 L67 63 C64 72 57 76 50 76 C43 76 36 72 33 63 Z" fill={t.accentDark} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
              <path d="M37 61 C42 64 58 64 63 61" fill="none" stroke={shadeHex(t.accent, 0.25)} strokeWidth="0.9" opacity="0.6" />
            </>
          )}
        </>
      );
    case "wizardHat":
      return (
        <g stroke={INK} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M18 26 C28 21 72 21 82 26 C72 32 28 32 18 26 Z" fill={t.accentDark} />
          <path d="M34 25 C38 13 45 4 42 -5 C53 1 61 12 65 25 C55 28 43 28 34 25 Z" fill={t.accent} />
          <path d="M33.5 22.5 C43 25.5 57 25.5 66 22.5 L65.2 27 C56 30 44 30 34.4 27 Z" fill={t.accentDark} />
          <circle cx="42.5" cy="-4" r="2.4" fill="#f2d98c" />
        </g>
      );
    case "featherHat":
      return (
        <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M24 25 C32 19 68 19 76 25 C68 30 32 30 24 25 Z" fill={t.accentDark} />
          <path d="M32 23 C35 13 42 8 50 8 C58 8 65 13 68 23 C57 26 43 26 32 23 Z" fill={t.accent} />
          <path d="M64 16 C78 3 74 -3 70 -1 C66 3 64 9 63.5 16 Z" fill="#c2452f" />
          <path d="M65 14 L71.5 1" stroke="#fff" strokeWidth="0.9" opacity="0.55" />
        </g>
      );
    case "helm":
      return (
        <g stroke={INK} strokeWidth="1.6" strokeLinejoin="round">
          <path d="M30 40 C29 22 37 11 50 11 C63 11 71 22 70 40 C64 32 36 32 30 40 Z" fill="#9c968b" />
          <path d="M31 38 C37 31 63 31 69 38" fill="none" stroke="#6a655d" strokeWidth="1.1" />
          <path d="M48.4 30 L48.4 46" stroke="#6a655d" strokeWidth="1.9" strokeLinecap="round" />
          <circle cx="38" cy="29" r="1.1" fill="#6a655d" />
          <circle cx="62" cy="29" r="1.1" fill="#6a655d" />
        </g>
      );
    case "wingedHelm":
      return (
        <g stroke={INK} strokeWidth="1.5" strokeLinejoin="round">
          <path d="M30 34 C14 27 12 12 14 4 C24 9 31 20 34 30 Z" fill="#f0e6d0" />
          <path d="M70 34 C86 27 88 12 86 4 C76 9 69 20 66 30 Z" fill="#f0e6d0" />
          <path d="M16 7 C24 12 29 20 32.5 28" fill="none" stroke="#bfb392" strokeWidth="0.9" />
          <path d="M84 7 C76 12 71 20 67.5 28" fill="none" stroke="#bfb392" strokeWidth="0.9" />
          <path d="M30 40 C29 22 37 11 50 11 C63 11 71 22 70 40 C64 32 36 32 30 40 Z" fill="#d8c47a" />
          <path d="M31 38 C37 31 63 31 69 38" fill="none" stroke="#a8975a" strokeWidth="1.1" />
        </g>
      );
    case "circlet":
      return (
        <g>
          <path d="M33 32 C39 25.5 61 25.5 67 32" fill="none" stroke="#d8c47a" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M33 32 C39 25.5 61 25.5 67 32" fill="none" stroke={INK} strokeWidth="0.7" opacity="0.4" />
          <path d="M50 24 L53.2 28.5 L50 33 L46.8 28.5 Z" fill={t.accent} stroke={INK} strokeWidth="1.1" strokeLinejoin="round" />
        </g>
      );
    case "leafCrown":
      return (
        <g stroke={INK} strokeWidth="1.1" strokeLinejoin="round">
          <path d="M33 33 C39 26.5 61 26.5 67 33" fill="none" stroke="#6f5436" strokeWidth="1.9" strokeLinecap="round" />
          {[
            { x: 37, a: -34 },
            { x: 44, a: -13 },
            { x: 56, a: 13 },
            { x: 63, a: 34 },
          ].map((l, i) => (
            <path key={i} d="M0 -4 C3.4 -1.6 3.4 1.6 0 4 C-3.4 1.6 -3.4 -1.6 0 -4 Z" fill="#7fa860" transform={`translate(${l.x} 29) rotate(${l.a})`} />
          ))}
          <circle cx="50" cy="24.5" r="2.8" fill="#8fbb6a" />
        </g>
      );
    case "furMantle":
      return (
        <g fill="#6b5540" stroke={INK} strokeWidth="1.4" strokeLinejoin="round">
          <path d="M13 100 C12 84 22 74 33 70 L38 75 L32 77 L39 81 L33 84 L40 88 L34 91 L41 96 C31 97 26 100 25 100 Z" />
          <path d="M87 100 C88 84 78 74 67 70 L62 75 L68 77 L61 81 L67 84 L60 88 L66 91 L59 96 C69 97 74 100 75 100 Z" />
        </g>
      );
    case "goggles":
      return (
        <g stroke={INK} strokeWidth="1.4">
          <path d="M30 32 C38 25 62 25 70 32" fill="none" stroke="#5d4a35" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="41" cy="29.5" r="5.4" fill="#3d5a6a" stroke="#b08d57" strokeWidth="1.7" />
          <circle cx="59" cy="29.5" r="5.4" fill="#3d5a6a" stroke="#b08d57" strokeWidth="1.7" />
          <path d="M39 27 l2.4 -2.2" stroke="#a8d8ea" strokeWidth="1.1" strokeLinecap="round" />
          <path d="M57 27 l2.4 -2.2" stroke="#a8d8ea" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      );
    case "topknot":
      return (
        <g fill="none" strokeLinecap="round">
          <path d="M44 13 C39 7 43 2 46 0" stroke={t.hair} strokeWidth="3.4" />
          <path d="M56 13 C61 7 57 2 54 0" stroke={t.hair} strokeWidth="3.4" />
          <path d="M44.5 11 L55.5 11" stroke="#c2452f" strokeWidth="2" />
        </g>
      );
    default:
      return null;
  }
}

/* ── Componente principale ───────────────────────────────────── */

export function CharacterAvatar({
  character,
  size = 48,
  className,
  ring = true,
}: {
  character: AvatarInput;
  size?: number;
  className?: string;
  ring?: boolean;
}) {
  const t = buildAvatarTraits(character);
  const uid = `av${t.seed.toString(36)}`;
  const eyeY = t.snout ? 45 : 47.5;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={cn("shrink-0 select-none", className)}
      role="img"
      aria-label={`Ritratto di ${character.name}, ${character.race} ${character.charClass}`}
    >
      <defs>
        {/* Fondo chiaro tipo illustrazione su carta */}
        <radialGradient id={`${uid}bg`} cx="50%" cy="34%" r="76%">
          <stop offset="0%" stopColor="#fdfaf3" />
          <stop offset="72%" stopColor={shadeHex(t.bgTint, 0.7)} />
          <stop offset="100%" stopColor={shadeHex(t.bgTint, 0.36)} />
        </radialGradient>
        <linearGradient id={`${uid}iris`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={shadeHex(t.eye, -0.4)} />
          <stop offset="55%" stopColor={t.eye} />
          <stop offset="100%" stopColor={shadeHex(t.eye, 0.45)} />
        </linearGradient>
        <linearGradient id={`${uid}hair`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={shadeHex(t.hair, 0.2)} />
          <stop offset="60%" stopColor={t.hair} />
          <stop offset="100%" stopColor={shadeHex(t.hair, -0.22)} />
        </linearGradient>
        <linearGradient id={`${uid}cloak`} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={shadeHex(t.accent, 0.12)} />
          <stop offset="100%" stopColor={t.accentDark} />
        </linearGradient>
        <linearGradient id={`${uid}ring`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={shadeHex(t.accent, 0.5)} />
          <stop offset="50%" stopColor={t.accent} />
          <stop offset="100%" stopColor={shadeHex(t.accent, -0.4)} />
        </linearGradient>
        <clipPath id={`${uid}clip`}>
          <circle cx="50" cy="50" r="49" />
        </clipPath>
        <clipPath id={`${uid}face`}>
          <path d={FACE_PATH} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${uid}clip)`}>
        <circle cx="50" cy="50" r="49" fill={`url(#${uid}bg)`} />

        {/* Aureola (Aasimar) */}
        {t.halo && (
          <ellipse cx="50" cy="13" rx="16" ry="3.6" fill="none" stroke="#e0b93f" strokeWidth="2" opacity="0.9" />
        )}

        <Horns t={t} />
        <HairBack t={t} uid={uid} />
        <Garment t={t} uid={uid} />

        {/* Collo */}
        <path d="M42.5 62 L42.5 74 C45 77 55 77 57.5 74 L57.5 62 Z" fill={t.skin} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M42.5 62 L42.5 69 C46 72 54 72 57.5 69 L57.5 62 Z" fill={t.skinShadow} opacity="0.5" />

        {/* Volto */}
        <path d={FACE_PATH} fill={t.skin} stroke={INK} strokeWidth="1.7" strokeLinejoin="round" />
        <Ears t={t} />

        {/* Cel-shading del volto */}
        <g clipPath={`url(#${uid}face)`}>
          <path d="M28 16 L72 16 L72 30 C62 26 38 26 28 32 Z" fill={t.skinShadow} opacity="0.4" />
          <path d="M31.5 38 C32.5 52 35.5 60 40 66 C34 60 31.5 51 31.5 41 Z" fill={t.skinShadow} opacity="0.32" />
          <path d="M68.5 38 C67.5 52 64.5 60 60 66 C66 60 68.5 51 68.5 41 Z" fill={t.skinShadow} opacity="0.32" />
        </g>

        {/* Squame (Dragonide) */}
        {t.scales && (
          <g fill="none" stroke={t.accentDark} strokeWidth="1" strokeLinecap="round" opacity="0.55">
            <path d="M34 44 q4 2.4 8 0.6" />
            <path d="M66 44 q-4 2.4 -8 0.6" />
            <path d="M36 50 q3.5 2 7 0.5" />
            <path d="M64 50 q-3.5 2 -7 0.5" />
          </g>
        )}

        {/* Segni tribali (Golia) */}
        {t.markings && (
          <g stroke={t.accentDark} strokeWidth="1.5" strokeLinecap="round" opacity="0.6">
            <path d="M35 41 l4 6" />
            <path d="M38.5 39.5 l3.5 6.5" />
            <path d="M65 41 l-4 6" />
          </g>
        )}

        {/* Muso (Dragonide) */}
        {t.snout && (
          <g>
            <path d="M37 52 C42 57 58 57 63 52 C61 63 55 68 50 68 C45 68 39 63 37 52 Z" fill={t.skin} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
            <ellipse cx="46.5" cy="56" rx="1.1" ry="0.8" fill={INK} />
            <ellipse cx="53.5" cy="56" rx="1.1" ry="0.8" fill={INK} />
          </g>
        )}

        <Eyes t={t} y={eyeY} uid={uid} />

        {/* Blush */}
        <ellipse cx="35.5" cy={eyeY + 7} rx="4.4" ry="2.2" fill={CHEEK} opacity="0.4" />
        <ellipse cx="64.5" cy={eyeY + 7} rx="4.4" ry="2.2" fill={CHEEK} opacity="0.4" />

        {/* Naso */}
        {!t.snout && <path d="M50.6 53 C51.4 55.5 51 56.6 49.6 57" fill="none" stroke={INK_SOFT} strokeWidth="1" strokeLinecap="round" />}

        {/* Bocca */}
        {!t.snout && (
          <path d="M46.8 61.6 C48.4 62.8 51.6 62.8 53.2 61.6" fill="none" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
        )}

        {/* Zanne (Mezzorco) */}
        {t.tusks && (
          <g fill="#f6f1e6" stroke={INK} strokeWidth="1" strokeLinejoin="round">
            <path d="M44 63 L42 56 L47 61 Z" />
            <path d="M56 63 L58 56 L53 61 Z" />
          </g>
        )}

        <Beard t={t} uid={uid} />
        <HairFront t={t} uid={uid} />
        <HairShine t={t} />
        <Headgear t={t} />
      </g>

      {/* Cornice */}
      {ring && (
        <>
          <circle cx="50" cy="50" r="47" fill="none" stroke={t.accent} strokeWidth="5" opacity="0.12" />
          <circle cx="50" cy="50" r="48" fill="none" stroke={`url(#${uid}ring)`} strokeWidth="2.6" />
        </>
      )}
    </svg>
  );
}
