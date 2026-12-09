// Architecture diagrams for the two projects that have no screenshots yet.
// They describe how the code actually works (see each project's README and source).

const FG = "#ECE9E3";
const MUTED = "#8C8A86";
const LINE = "#3A3A40";
// Each diagram wears its own project's colours, set as CSS variables on the SVG.
const ACCENT = "var(--dg-accent)";
const PEERLOCK = { "--dg-accent": "#C8F566", "--dg-on": "#17201C", "--dg-sub": "#3D5A1E", "--dg-soft": "#5FC4B8", "--dg-box": "#121A17", "--dg-line": "#24413A" } as React.CSSProperties;
const MOVEMENT = { "--dg-accent": "#4C3EE7", "--dg-on": "#FFFFFF", "--dg-sub": "#D6D1FF", "--dg-soft": "#A49BFF", "--dg-box": "#141320", "--dg-line": "#2E2A4A" } as React.CSSProperties;

function Box({ x, y, w, h, title, sub, accent = false }: { x: number; y: number; w: number; h: number; title: string; sub?: string; accent?: boolean }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={3} fill={accent ? ACCENT : "var(--dg-box)"} stroke={accent ? ACCENT : "var(--dg-line)"} />
      <text x={x + 14} y={y + 26} fill={accent ? "var(--dg-on)" : FG} fontSize={14} fontWeight={500} fontFamily="var(--font-geist-sans)">
        {title}
      </text>
      {sub && (
        <text x={x + 14} y={y + 46} fill={accent ? "var(--dg-sub)" : MUTED} fontSize={10.5} fontFamily="var(--font-geist-mono)" letterSpacing="0.06em">
          {sub}
        </text>
      )}
    </g>
  );
}

function Arrow({ id, d, dashed = false, label, lx, ly, accent = false }: { id: string; d: string; dashed?: boolean; label?: string; lx?: number; ly?: number; accent?: boolean }) {
  return (
    <g>
      <path d={d} fill="none" stroke={accent ? ACCENT : MUTED} strokeWidth={1.4} strokeDasharray={dashed ? "4 5" : undefined} markerEnd={`url(#${id}-${accent ? "ah-a" : "ah"})`} />
      {label && (
        <text x={lx} y={ly} fill={accent ? "var(--dg-soft)" : MUTED} fontSize={10.5} fontFamily="var(--font-geist-mono)" letterSpacing="0.06em" textAnchor="middle">
          {label}
        </text>
      )}
    </g>
  );
}

function Defs({ id }: { id: string }) {
  return (
    <defs>
      <marker id={`${id}-ah`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill={MUTED} />
      </marker>
      <marker id={`${id}-ah-a`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill={ACCENT} />
      </marker>
    </defs>
  );
}

export function PeerLockDiagram() {
  return (
    <svg viewBox="0 0 600 400" role="img" aria-labelledby="pl-t pl-d" preserveAspectRatio="xMidYMid meet" style={PEERLOCK}>
      <title id="pl-t">How a PeerLock room connects</title>
      <desc id="pl-d">
        Two browsers find each other through a signalling relay that only sees a hashed room topic. After that, the document syncs directly between them over encrypted WebRTC, and each browser keeps a copy in IndexedDB.
      </desc>
      <Defs id="pl" />
      <Box x={200} y={24} w={200} h={62} title="Signalling relay" sub="SEES: HASHED TOPIC ONLY" />
      <Box x={20} y={176} w={180} h={62} title="Browser A" sub="YJS DOCUMENT" />
      <Box x={400} y={176} w={180} h={62} title="Browser B" sub="YJS DOCUMENT" />
      <Arrow id="pl" d="M110 172 C 110 110, 170 70, 196 60" dashed label="1 · find peers" lx={118} ly={112} />
      <Arrow id="pl" d="M490 172 C 490 110, 430 70, 404 60" dashed label="1 · find peers" lx={482} ly={112} />
      <Arrow id="pl" d="M204 200 L 396 200" accent label="2 · encrypted WebRTC" lx={300} ly={190} />
      <Arrow id="pl" d="M396 216 L 204 216" accent />
      <text x={300} y={236} fill="var(--dg-soft)" fontSize={10.5} fontFamily="var(--font-geist-mono)" letterSpacing="0.06em" textAnchor="middle">
        TEXT + ROOM CHAT
      </text>
      <Box x={20} y={300} w={180} h={62} title="IndexedDB" sub="WORKS OFFLINE" />
      <Box x={400} y={300} w={180} h={62} title="IndexedDB" sub="WORKS OFFLINE" />
      <Arrow id="pl" d="M110 242 L 110 296" />
      <Arrow id="pl" d="M490 242 L 490 296" />
      <text x={300} y={340} fill={MUTED} fontSize={11} fontFamily="var(--font-geist-mono)" letterSpacing="0.06em" textAnchor="middle">
        NO DOCUMENT ON THE SERVER
      </text>
    </svg>
  );
}

export function MovementDiagram() {
  return (
    <svg viewBox="0 0 600 400" role="img" aria-labelledby="mv-t mv-d" preserveAspectRatio="xMidYMid meet" style={MOVEMENT}>
      <title id="mv-t">Where a Movement upload goes</title>
      <desc id="mv-d">
        The browser asks the API for a short-lived upload URL, sends the image straight to a private Backblaze B2 bucket, then the serverless function makes thumbnails, fingerprints the image and indexes it in TiDB. Possible duplicates go to a review queue.
      </desc>
      <Defs id="mv" />
      <Box x={20} y={40} w={170} h={62} title="Browser" sub="STUDIO UPLOAD" />
      <Box x={410} y={40} w={170} h={62} title="Private B2 bucket" sub="ORIGINAL IMAGE" accent />
      <Box x={20} y={196} w={170} h={62} title="API on Vercel" sub="EXPRESS + TRPC" />
      <Box x={230} y={196} w={170} h={62} title="Processing" sub="THUMBS · SHA-256 · VISUAL" />
      <Box x={410} y={196} w={170} h={62} title="TiDB" sub="ALBUMS + INDEX" />
      <Box x={230} y={318} w={170} h={62} title="Needs Review" sub="POSSIBLE DUPLICATES" />
      <Arrow id="mv" d="M105 106 L 105 192" dashed label="1 · ask for a URL" lx={150} ly={152} />
      <Arrow id="mv" d="M194 64 L 406 64" accent label="2 · upload straight to storage" lx={300} ly={54} />
      <Arrow id="mv" d="M194 227 L 226 227" />
      <Arrow id="mv" d="M495 106 C 495 150, 360 150, 330 192" dashed label="3 · process" lx={430} ly={146} />
      <Arrow id="mv" d="M404 227 L 406 227" />
      <Arrow id="mv" d="M315 262 L 315 314" label="match?" lx={350} ly={292} />
    </svg>
  );
}
