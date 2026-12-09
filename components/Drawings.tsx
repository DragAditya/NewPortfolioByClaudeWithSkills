// On-palette drawings of each project's real screens. Every label, number and
// list item is taken from that project's own screenshot or README; the real
// screenshot stays one click away in the panel ("See the real screen").

const FG = "#ECE9E3";
const MUTED = "#8C8A86";
const DIM = "#5E5D5A";
const LINE = "#2E2E34";
const CARD = "#141417";
const INK = "#0A0A0C";
const ACCENT = "#4361FF";
const ACCENT_SOFT = "#A9B6FF";
const CREAM = "#F5F2EC";

function T({ x, y, s = 12, c = FG, w = 500, mono = false, a = "start", children }: { x: number; y: number; s?: number; c?: string; w?: number; mono?: boolean; a?: "start" | "middle" | "end"; children: React.ReactNode }) {
  return (
    <text x={x} y={y} fontSize={s} fill={c} fontWeight={w} textAnchor={a} className={mono ? "dm" : "ds"} letterSpacing={mono ? "0.08em" : "-0.01em"}>
      {children}
    </text>
  );
}

/* ---------------------------------------------------------------- Notchly */

export function NotchlyMusic() {
  return (
    <svg viewBox="0 0 640 420" className="dw" role="img" aria-labelledby="nm-t">
      <title id="nm-t">Drawing of Notchly&apos;s music view: the island at the top of the screen with the track, progress and synced lyrics</title>
      {/* the top edge of a desktop */}
      <rect x="20" y="40" width="600" height="360" rx="10" fill={INK} stroke={LINE} />
      <rect x="20" y="40" width="600" height="26" rx="10" fill="#101013" />
      <circle cx="38" cy="53" r="4" fill={LINE} />
      <circle cx="52" cy="53" r="4" fill={LINE} />
      <circle cx="66" cy="53" r="4" fill={LINE} />
      {/* the island, opened */}
      <g className="dw-drop">
        <rect x="60" y="86" width="520" height="160" rx="34" fill="#050506" stroke="#26262c" />
        <rect x="84" y="110" width="112" height="112" rx="16" fill={ACCENT} />
        <circle cx="140" cy="166" r="30" fill="#2B45D6" />
        <circle cx="140" cy="166" r="9" fill={ACCENT} />
        <T x={216} y={130} s={17} w={600}>Midnight City (Extended Version)</T>
        <T x={216} y={150} s={12} c={MUTED}>M83 · Hurry Up, We&apos;re Dreaming</T>
        <g className="dw-eq" transform="translate(500 117)">
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={i * 7} y={0} width={4} height={16} rx={2} fill={ACCENT_SOFT} style={{ animationDelay: `${i * -0.17}s` }} />
          ))}
        </g>
        <rect x="216" y="170" width="300" height="4" rx="2" fill="#26262c" />
        <rect x="216" y="170" width="300" height="4" rx="2" fill={FG} className="dw-progress" />
        <T x={216} y={192} s={10} c={DIM} mono>0:34</T>
        <T x={516} y={192} s={10} c={DIM} mono a="end">-4:08</T>
        {/* controls */}
        <path d="M232 206 l-12 8 l12 8 z M220 206 h3 v16 h-3 z" fill={FG} />
        <rect x="262" y="205" width="5" height="18" rx="1" fill={FG} />
        <rect x="272" y="205" width="5" height="18" rx="1" fill={FG} />
        <path d="M306 206 l12 8 l-12 8 z M318 206 h3 v16 h-3 z" fill={FG} />
      </g>
      {/* synced lyrics, the current line lit */}
      <g transform="translate(84 270)">
        <T x={0} y={0} s={10} c={MUTED} mono>SYNCED LYRICS · 3 SOURCES, RANKED</T>
        <g className="dw-lyrics">
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={0} y={18 + i * 20} width={[300, 240, 330, 210, 280][i]} height={8} rx={4} fill={i === 2 ? FG : "#26262c"} className={i === 2 ? "dw-now" : ""} />
          ))}
        </g>
      </g>
      <g transform="translate(470 290)">
        {["Gemini", "Agents", "Clipboard"].map((l, i) => (
          <g key={l} transform={`translate(0 ${i * 30})`}>
            <rect width="110" height="22" rx="11" fill={i === 0 ? ACCENT : "#17171b"} stroke={i === 0 ? ACCENT : LINE} />
            <T x={55} y={15} s={10.5} c={i === 0 ? CREAM : MUTED} a="middle">{l}</T>
          </g>
        ))}
      </g>
    </svg>
  );
}

export function NotchlyAgents() {
  const agents = [
    { n: "api-server", s: "Running bun test", p: "18%" },
    { n: "notchly", s: "Editing Island.tsx", p: "42%" },
    { n: "rust-cli", s: "Running cargo test", p: "23%" },
    { n: "landing-page", s: "Hero section", p: "67%" },
  ];
  return (
    <svg viewBox="0 0 320 470" className="dw" role="img" aria-labelledby="na-t">
      <title id="na-t">Drawing of Notchly&apos;s AI agents view: Claude session and weekly limits, tokens and the agents running now</title>
      <rect x="14" y="40" width="292" height="150" rx="14" fill={CARD} stroke={LINE} />
      <T x={30} y={68} s={14} w={600}>Claude</T>
      <rect x="244" y="54" width="46" height="20" rx="10" fill={ACCENT} />
      <T x={267} y={68} s={10} c={CREAM} a="middle">Opus</T>
      <T x={30} y={98} s={11} c={MUTED}>Session · 5h</T>
      <T x={290} y={98} s={11} c={ACCENT_SOFT} a="end" mono>38%</T>
      <rect x="30" y="106" width="260" height="6" rx="3" fill="#26262c" />
      <rect x="30" y="106" width="99" height="6" rx="3" fill={ACCENT} className="dw-grow" />
      <T x={30} y={144} s={11} c={MUTED}>Week · 7d</T>
      <T x={290} y={144} s={11} c={ACCENT_SOFT} a="end" mono>61%</T>
      <rect x="30" y="152" width="260" height="6" rx="3" fill="#26262c" />
      <rect x="30" y="152" width="159" height="6" rx="3" fill={ACCENT} className="dw-grow" style={{ animationDelay: "0.15s" }} />
      <T x={30} y={178} s={9.5} c={DIM} mono>RESETS IN 3D 0H</T>

      <T x={14} y={226} s={9.5} c={MUTED} mono>7 DAYS</T>
      <T x={14} y={252} s={22} w={600}>39M</T>
      <T x={120} y={226} s={9.5} c={MUTED} mono>LAST 5H</T>
      <T x={120} y={252} s={22} w={600}>2.3M</T>
      <g transform="translate(220 212)">
        {[14, 22, 6, 2, 34, 18, 12].map((h, i) => (
          <rect key={i} x={i * 12} y={40 - h} width={8} height={h} rx={2} fill={i === 6 ? ACCENT : "#34343b"} className="dw-bar" style={{ animationDelay: `${i * 0.06}s` }} />
        ))}
      </g>
      <T x={14} y={290} s={9.5} c={MUTED} mono>NOW</T>
      {agents.map((a, i) => (
        <g key={a.n} transform={`translate(14 ${306 + i * 38})`}>
          <rect width="292" height="30" rx="8" fill={i === 1 ? "#17171d" : "transparent"} stroke={i === 1 ? "#26262c" : "none"} />
          <circle cx="12" cy="15" r="4" fill={i === 3 ? "#3FBF7F" : ACCENT} className={i === 3 ? "" : "dw-pulse"} style={{ animationDelay: `${i * 0.4}s` }} />
          <T x={24} y={19} s={11.5} w={600}>{a.n}</T>
          <T x={110} y={19} s={11} c={MUTED}>{a.s}</T>
          <T x={286} y={19} s={10} c={DIM} mono a="end">{a.p}</T>
        </g>
      ))}
    </svg>
  );
}

/* ---------------------------------------------------------------- FitOS */

// A fixed pseudo-random check-in code. Two of them swap, the way the real
// front-desk code rotates.
function qr(seed: number) {
  const cells: Array<[number, number]> = [];
  let s = seed;
  const rnd = () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
  const N = 21;
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x > N - 8 && y < 7) || (x < 7 && y > N - 8);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!finder(x, y) && rnd() > 0.52) cells.push([x, y]);
  return cells;
}
const QR_A = qr(7);
const QR_B = qr(91);

function Qr({ x, y, size }: { x: number; y: number; size: number }) {
  const c = size / 21;
  const finder = (fx: number, fy: number) => (
    <g key={`${fx}-${fy}`}>
      <rect x={fx * c} y={fy * c} width={7 * c} height={7 * c} fill={INK} />
      <rect x={(fx + 1) * c} y={(fy + 1) * c} width={5 * c} height={5 * c} fill={CREAM} />
      <rect x={(fx + 2) * c} y={(fy + 2) * c} width={3 * c} height={3 * c} fill={INK} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x={-c * 1.5} y={-c * 1.5} width={size + c * 3} height={size + c * 3} rx={8} fill={CREAM} />
      <g className="dw-qa">
        {QR_A.map(([qx, qy]) => (
          <rect key={`a${qx}-${qy}`} x={qx * c} y={qy * c} width={c} height={c} fill={INK} />
        ))}
      </g>
      <g className="dw-qb">
        {QR_B.map(([qx, qy]) => (
          <rect key={`b${qx}-${qy}`} x={qx * c} y={qy * c} width={c} height={c} fill={INK} />
        ))}
      </g>
      {finder(0, 0)}
      {finder(14, 0)}
      {finder(0, 14)}
    </g>
  );
}

export function FitosDesk() {
  const stats = [
    ["Active members", "21"],
    ["Check-ins today", "0"],
    ["Revenue this month", "₹1.3L"],
    ["Needs attention", "2"],
  ];
  return (
    <svg viewBox="0 0 640 430" className="dw" role="img" aria-labelledby="fd-t">
      <title id="fd-t">Drawing of the FitOS owner dashboard: four live numbers and the front-desk check-in code that rotates on its own</title>
      <T x={20} y={34} s={10} c={MUTED} mono>IRONCLAD STRENGTH CLUB · OVERVIEW</T>
      <T x={20} y={62} s={22} w={600}>Good evening, Aarav</T>
      {stats.map(([k, v], i) => (
        <g key={k} transform={`translate(${20 + i * 152} 80)`} className="dw-rise" style={{ animationDelay: `${i * 0.08}s` }}>
          <rect width="140" height="76" rx="10" fill={CARD} stroke={LINE} />
          <T x={14} y={24} s={10.5} c={MUTED}>{k}</T>
          <T x={14} y={58} s={24} w={600}>{v}</T>
        </g>
      ))}
      <g transform="translate(20 172)">
        <rect width="600" height="236" rx="14" fill="#0B0B12" stroke="#262a44" />
        <circle cx="26" cy="28" r="5" fill="#3FBF7F" className="dw-pulse" />
        <T x={40} y={32} s={12} w={600}>Front desk check-in</T>
        <rect x="532" y="16" width="52" height="22" rx="11" fill="none" stroke="#3FBF7F" />
        <T x={558} y={31} s={10} c="#3FBF7F" a="middle">Live</T>
        <line x1="0" y1="52" x2="600" y2="52" stroke="#262a44" />
        <g transform="translate(46 100)">
          <circle r="22" fill="none" stroke="#262a44" strokeWidth="3" />
          <circle r="22" fill="none" stroke={ACCENT_SOFT} strokeWidth="3" strokeDasharray="138.2" className="dw-ring" transform="rotate(-90)" />
          <T x={0} y={4} s={11} w={600} a="middle" mono>60s</T>
        </g>
        <T x={84} y={94} s={9.5} c={ACCENT_SOFT} mono>ROTATING ACCESS CODE</T>
        <T x={84} y={118} s={20} w={600}>Scan. Confirm. Train.</T>
        <T x={24} y={160} s={11} c={MUTED}>The code changes on its own; an expired code</T>
        <T x={24} y={176} s={11} c={MUTED}>can&apos;t be reused. Every scan is checked on the server.</T>
        <T x={24} y={212} s={9.5} c={DIM} mono>HMAC-SIGNED · SCOPED PER GYM</T>
        <Qr x={432} y={72} size={136} />
      </g>
    </svg>
  );
}

export function FitosMember() {
  return (
    <svg viewBox="0 0 240 470" className="dw" role="img" aria-labelledby="fm-t">
      <title id="fm-t">Drawing of the FitOS member app: membership card, check-in button, visits this month and a week of visits</title>
      <rect x="10" y="10" width="220" height="450" rx="30" fill={INK} stroke={LINE} strokeWidth="2" />
      <rect x="90" y="22" width="60" height="16" rx="8" fill="#050506" />
      <T x={28} y={70} s={9} c={MUTED} mono>GOOD EVENING</T>
      <T x={28} y={92} s={18} w={600}>Riya</T>
      <g transform="translate(24 108)" className="dw-rise">
        <rect width="192" height="132" rx="14" fill={CARD} stroke={LINE} />
        <T x={14} y={24} s={8.5} c={ACCENT_SOFT} mono>YOUR MEMBERSHIP</T>
        <rect x="132" y="12" width="48" height="18" rx="9" fill="none" stroke="#3FBF7F" />
        <T x={156} y={25} s={9} c="#3FBF7F" a="middle">Active</T>
        <T x={14} y={50} s={14} w={600}>Annual Unlimited</T>
        <T x={14} y={68} s={9.5} c={MUTED}>24 Jun 2026 → 23 Jun 2027</T>
        <rect x="14" y="82" width="164" height="4" rx="2" fill="#26262c" />
        <rect x="14" y="82" width="54" height="4" rx="2" fill={ACCENT} className="dw-grow" />
        <rect x="14" y="96" width="80" height="26" rx="8" fill={ACCENT} />
        <T x={54} y={113} s={10.5} c={CREAM} a="middle" w={600}>Check in</T>
        <rect x="100" y="96" width="78" height="26" rx="8" fill="none" stroke={LINE} />
        <T x={139} y={113} s={10.5} a="middle">Details</T>
      </g>
      <g transform="translate(24 252)">
        <rect width="92" height="62" rx="12" fill={CARD} stroke={LINE} />
        <T x={12} y={32} s={20} w={600}>10</T>
        <T x={12} y={50} s={9} c={MUTED}>visits this month</T>
        <rect x="100" width="92" height="62" rx="12" fill={CARD} stroke={LINE} />
        <T x={112} y={32} s={20} w={600}>5</T>
        <T x={112} y={50} s={9} c={MUTED}>day streak</T>
      </g>
      <g transform="translate(24 326)">
        <rect width="192" height="116" rx="14" fill={CARD} stroke={LINE} />
        <T x={14} y={24} s={11} w={600}>This week</T>
        {["S", "S", "M", "T", "W", "T", "F"].map((d, i) => {
          const on = i > 0 && i < 6;
          return (
            <g key={i} transform={`translate(${16 + i * 24} 36)`}>
              <rect y={on ? 0 : 50} width="16" height={on ? 54 : 4} rx="4" fill={on ? ACCENT : "#26262c"} className={on ? "dw-bar" : ""} style={{ animationDelay: `${i * 0.07}s` }} />
              <T x={8} y={70} s={8.5} c={on ? FG : DIM} a="middle">{d}</T>
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/* ---------------------------------------------------------------- AskMyDocs */

export function AskUpload() {
  const types = ["PDF", "TXT", "MD", "CSV", "DOCX"];
  return (
    <svg viewBox="0 0 420 460" className="dw" role="img" aria-labelledby="au-t">
      <title id="au-t">Drawing of the AskMyDocs upload screen: a drop zone that takes PDF, TXT, Markdown, CSV and Word files</title>
      <rect x="20" y="24" width="38" height="38" rx="10" fill={ACCENT} />
      <rect x="31" y="33" width="16" height="20" rx="2" fill={CREAM} />
      <T x={70} y={50} s={18} w={600}>Ask</T>
      <T x={108} y={50} s={18} w={600} c={ACCENT_SOFT}>MyDocs</T>
      <circle cx="372" cy="43" r="5" fill="#3FBF7F" className="dw-pulse" />
      <rect x="20" y="84" width="380" height="250" rx="18" fill={CARD} stroke={LINE} />
      <T x={40} y={114} s={9.5} c={MUTED} mono>UPLOAD DOCUMENT</T>
      <rect x="40" y="130" width="340" height="140" rx="12" fill="none" stroke="#3a3a42" strokeDasharray="5 6" className="dw-dash" />
      {/* a file dropping into the zone */}
      <g className="dw-file">
        <path d="M190 158 h28 l12 12 v38 h-40 z" fill={CREAM} />
        <path d="M218 158 v12 h12" fill="none" stroke="#c9c5bd" />
        <rect x="196" y="182" width="26" height="3" rx="1.5" fill="#c9c5bd" />
        <rect x="196" y="190" width="20" height="3" rx="1.5" fill="#c9c5bd" />
        <rect x="196" y="198" width="24" height="3" rx="1.5" fill="#c9c5bd" />
      </g>
      <T x={210} y={238} s={14} w={600} a="middle">Drop files here</T>
      <T x={210} y={256} s={10.5} c={MUTED} a="middle">or click to browse</T>
      {types.map((t, i) => (
        <g key={t} transform={`translate(${40 + i * 66} 288)`}>
          <rect width="58" height="26" rx="8" fill="#101018" stroke="#2b3460" />
          <T x={29} y={17} s={10.5} c={ACCENT_SOFT} a="middle" w={600}>{t}</T>
        </g>
      ))}
      <rect x="20" y="350" width="380" height="88" rx="18" fill={CARD} stroke={LINE} />
      <T x={40} y={380} s={9.5} c={MUTED} mono>DOCUMENTS</T>
      <T x={40} y={410} s={11} c={DIM}>Read in your browser, never uploaded to a server of mine.</T>
    </svg>
  );
}

export function AskChat() {
  const chips = ["Summarize this document", "What are the key points?", "Extract all dates and deadlines", "List all action items"];
  return (
    <svg viewBox="0 0 420 460" className="dw" role="img" aria-labelledby="ac-t">
      <title id="ac-t">Drawing of the AskMyDocs chat: suggested questions, a question being asked and the answer arriving</title>
      <rect x="20" y="20" width="380" height="420" rx="20" fill={CARD} stroke={LINE} />
      <rect x="40" y="40" width="34" height="34" rx="9" fill={ACCENT} />
      <circle cx="51" cy="57" r="2.2" fill={CREAM} />
      <circle cx="57" cy="57" r="2.2" fill={CREAM} />
      <circle cx="63" cy="57" r="2.2" fill={CREAM} />
      <T x={86} y={55} s={13} w={600}>AskMyDocs</T>
      <T x={86} y={71} s={10} c={MUTED}>Gemini API · your own key</T>
      <line x1="20" y1="92" x2="400" y2="92" stroke={LINE} />
      {chips.map((c, i) => (
        <g key={c} transform={`translate(40 ${110 + i * 34})`} className="dw-rise" style={{ animationDelay: `${i * 0.07}s` }}>
          <rect width={c.length * 6.4 + 24} height="26" rx="13" fill="none" stroke={i === 0 ? ACCENT : "#34343b"} />
          <T x={12} y={17} s={11} c={i === 0 ? ACCENT_SOFT : MUTED}>{c}</T>
        </g>
      ))}
      {/* the question, then the answer being written */}
      <g transform="translate(180 262)" className="dw-ask">
        <rect width="200" height="30" rx="12" fill={ACCENT} />
        <T x={14} y={19} s={11} c={CREAM}>Summarize this document</T>
      </g>
      <g transform="translate(40 304)" className="dw-answer">
        <rect width="250" height="62" rx="12" fill="#1b1b20" stroke={LINE} />
        <rect x="14" y="16" width="200" height="6" rx="3" fill="#3a3a42" className="dw-line" />
        <rect x="14" y="29" width="214" height="6" rx="3" fill="#3a3a42" className="dw-line" style={{ animationDelay: "0.25s" }} />
        <rect x="14" y="42" width="150" height="6" rx="3" fill="#3a3a42" className="dw-line" style={{ animationDelay: "0.5s" }} />
      </g>
      <rect x="40" y="388" width="340" height="36" rx="18" fill={INK} stroke={LINE} />
      <T x={58} y={410} s={11} c={DIM}>Ask anything about your document…</T>
      <circle cx="362" cy="406" r="13" fill={ACCENT} />
      <path d="M357 400 l11 6 l-11 6 z" fill={CREAM} />
    </svg>
  );
}

export const drawings = {
  "notchly-music": NotchlyMusic,
  "notchly-agents": NotchlyAgents,
  "fitos-desk": FitosDesk,
  "fitos-member": FitosMember,
  "ask-upload": AskUpload,
  "ask-chat": AskChat,
} as const;

export type DrawingName = keyof typeof drawings;
