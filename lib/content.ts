// Every fact on the site lives here, and every one of them can be checked:
// it comes from Aditya's résumé, a project README, or the project's own code.

export const person = {
  name: "Aditya Wagh",
  role: "Software developer",
  place: "Jalgaon, India",
  timezone: "IST (UTC+5:30)",
  email: "waghaditya312@gmail.com",
  github: "https://github.com/DragAditya",
  linkedin: "https://www.linkedin.com/in/dragaditya",
  resume: "https://dragaditya.github.io/resume/resume.pdf",
  status: "Open to SDE roles and internships",
};

export type RealShot = { src: string; alt: string; width: number; height: number };

export type Panel =
  | { kind: "drawing"; drawing: "notchly-music" | "notchly-agents" | "fitos-desk" | "fitos-member" | "ask-upload" | "ask-chat"; real: RealShot }
  | { kind: "image"; src: string; alt: string; width: number; height: number; fit?: "cover" | "contain"; position?: string; tone?: "light" | "dark" }
  | { kind: "diagram"; diagram: "peerlock" | "movement" }
  | { kind: "note"; title: string; lines: { k: string; v: string }[] };

export type Project = {
  slug: string;
  name: string;
  kind: string;
  line: string;
  stack: string[];
  idea: string;
  ideaMuted: string;
  facts: { k: string; v: string }[];
  hard: string;
  panelTwo: { label: string; panel: Panel };
  panelThree: { label: string; panel: Panel };
  columns: string;
  links: { label: string; href: string }[];
};

export const projects: Project[] = [
  {
    slug: "notchly",
    name: "Notchly",
    kind: "Desktop app",
    line: "A Dynamic Island for Windows. Built solo, from design to installer.",
    stack: ["Tauri", "Rust", "React", "TypeScript"],
    idea: "Windows never got a Dynamic Island, so I built one.",
    ideaMuted: "Music with synced lyrics, Gemini and AI agent status in one quiet strip at the top of the screen.",
    facts: [
      { k: "Release", v: "v1.3.1" },
      { k: "Install", v: "installer + Scoop" },
      { k: "Lyrics", v: "3 sources, ranked" },
    ],
    hard: "Browsers kept pushing the island behind them. Since 1.3.1 it stays on top, even while its click-through style changes under your pointer.",
    panelTwo: {
      label: "The music view",
      panel: { kind: "drawing", drawing: "notchly-music", real: { src: "/work/notchly-island.webp", alt: "Notchly's music view: album art, track title, progress bar, playback controls and synced lyrics", width: 1078, height: 336 } },
    },
    panelThree: {
      label: "The AI agents view",
      panel: { kind: "drawing", drawing: "notchly-agents", real: { src: "/work/notchly-agents-panel.webp", alt: "Notchly's AI agents view showing Claude session limits, token use and running agent tasks", width: 678, height: 556 } },
    },
    columns: "280px 1.7fr 0.9fr",
    links: [
      { label: "Website", href: "https://dragaditya.github.io/Notchly/" },
      { label: "GitHub", href: "https://github.com/DragAditya/Notchly" },
    ],
  },
  {
    slug: "fitos",
    name: "FitOS",
    kind: "Web app",
    line: "A front desk for independent gyms. Built solo, full stack.",
    stack: ["Next.js 16", "Postgres", "Vitest", "Playwright"],
    idea: "One calm screen for a gym owner.",
    ideaMuted: "Members, plans, payments and check-ins, all in one place.",
    facts: [
      { k: "QR check-in", v: "HMAC-signed" },
      { k: "Money", v: "stored in paise" },
      { k: "Data", v: "scoped per gym" },
    ],
    hard: "Stopping a screenshot of the QR from working twice. The gym's code rotates, and every scan is checked on the server.",
    panelTwo: {
      label: "The owner's dashboard",
      panel: { kind: "drawing", drawing: "fitos-desk", real: { src: "/work/fitos-dashboard.webp", alt: "FitOS owner dashboard with active members, check-ins, revenue and the rotating front-desk check-in code", width: 1440, height: 1000 } },
    },
    panelThree: {
      label: "The member's app",
      panel: { kind: "drawing", drawing: "fitos-member", real: { src: "/work/fitos-member.webp", alt: "FitOS member app on a phone showing the membership card, visits this month and a weekly chart", width: 585, height: 1266 } },
    },
    columns: "300px 1fr 236px",
    links: [
      { label: "Live app", href: "https://fitos-app-wheat.vercel.app" },
      { label: "GitHub", href: "https://github.com/DragAditya/fitos-app" },
    ],
  },
  {
    slug: "peerlock",
    name: "PeerLock",
    kind: "Collaboration",
    line: "A local-first editor for small teams. Documents travel between browsers, not through my server.",
    stack: ["React", "Yjs", "WebRTC", "Express"],
    idea: "A shared editor where the server never sees the document.",
    ideaMuted: "Up to ten people edit together, and the text and room chat go straight from browser to browser.",
    facts: [
      { k: "Sync", v: "Yjs CRDTs" },
      { k: "Transport", v: "encrypted WebRTC" },
      { k: "Offline", v: "IndexedDB" },
    ],
    hard: "Peers still need someone to introduce them. So the server only relays signals for hashed room topics, and never stores a document body.",
    panelTwo: { label: "How a room connects", panel: { kind: "diagram", diagram: "peerlock" } },
    panelThree: {
      label: "What the server sees",
      panel: {
        kind: "note",
        title: "A room, from the server's side",
        lines: [
          { k: "topic, e.g.", v: "peerlock-3f9a…c41e" },
          { k: "format", v: "40 hex characters" },
          { k: "document", v: "not stored" },
          { k: "room chat", v: "not stored" },
          { k: "job", v: "relay signals, then step aside" },
        ],
      },
    },
    columns: "300px 1.35fr 1fr",
    links: [
      { label: "Live app", href: "https://peerlock.onrender.com" },
      { label: "GitHub", href: "https://github.com/DragAditya/PeerLock-Workspace" },
    ],
  },
  {
    slug: "movement",
    name: "Movement",
    kind: "Web app",
    line: "An image-first gallery with a studio for uploading, sorting and presenting collections.",
    stack: ["React 19", "Express", "tRPC", "TiDB", "Backblaze B2"],
    idea: "A gallery built around real uploads.",
    ideaMuted: "Albums, covers, slideshows and a studio to manage it all, with Gemini suggestions you approve first.",
    facts: [
      { k: "Uploads", v: "straight to private B2" },
      { k: "Duplicates", v: "SHA-256 + visual" },
      { k: "Gemini", v: "approval only" },
    ],
    hard: "Serverless functions can't take big uploads. So the browser sends each image straight to private storage with a short-lived URL, and the function only does the processing.",
    panelTwo: { label: "Where an upload goes", panel: { kind: "diagram", diagram: "movement" } },
    panelThree: {
      label: "When the same photo comes back",
      panel: {
        kind: "note",
        title: "Duplicate check",
        lines: [
          { k: "exact match", v: "SHA-256 of the file" },
          { k: "near match", v: "visual fingerprint" },
          { k: "then", v: "Needs Review queue" },
          { k: "never", v: "silently dropped" },
        ],
      },
    },
    columns: "300px 1.35fr 1fr",
    links: [
      { label: "Live app", href: "https://movement-tawny-gamma.vercel.app" },
      { label: "GitHub", href: "https://github.com/DragAditya/movement" },
    ],
  },
  {
    slug: "askmydocs",
    name: "AskMyDocs",
    kind: "AI tool",
    line: "Chat with a PDF, Word file, CSV or notes, right in your browser.",
    stack: ["JavaScript", "Gemini API", "PWA"],
    idea: "Ask a document a question and get an answer from it.",
    ideaMuted: "PDF, TXT, Markdown, CSV and Word files, with follow-up questions that remember the chat.",
    facts: [
      { k: "Backend", v: "none" },
      { k: "AI", v: "Gemini API" },
      { k: "Your key", v: "stays in your browser" },
    ],
    hard: "Doing it with no server of my own. Files are read in the browser and sent to Gemini with your own key, which is kept only in local storage.",
    panelTwo: {
      label: "Upload",
      panel: { kind: "drawing", drawing: "ask-upload", real: { src: "/work/askmydocs-upload.webp", alt: "AskMyDocs upload screen with a drop zone for PDF, TXT, MD, CSV and DOCX files", width: 1080, height: 1392 } },
    },
    panelThree: {
      label: "Chat",
      panel: { kind: "drawing", drawing: "ask-chat", real: { src: "/work/askmydocs-chat.webp", alt: "AskMyDocs chat screen with suggested questions such as summarise this document and list all action items", width: 1080, height: 1815 } },
    },
    columns: "300px 1fr 1fr",
    links: [
      { label: "Live app", href: "https://host-askmydocs.netlify.app/" },
      { label: "GitHub", href: "https://github.com/DragAditya/AskMyDocs" },
    ],
  },
];

export type Coin = {
  ring: string;
  big: string;
  sup?: string;
  kicker: string;
  title: string;
  body: string;
  list: string;
};

export const coins: Coin[] = [
  {
    ring: "CODE CARNIVAL 1.0 · HACKATHON · 2025–26 · ",
    big: "2",
    sup: "nd",
    kicker: "Hackathon",
    title: "2nd at Code Carnival 1.0",
    body: "Second place, for an AI-driven build.",
    list: "Code Carnival 1.0 · 2nd place",
  },
  {
    ring: "CSI PROJECT COMPETITION · IMRD SHIRPUR · ",
    big: "1",
    sup: "st",
    kicker: "Project competition",
    title: "1st at the CSI project competition",
    body: "Won with DaemonDoc, a project about smarter documentation and productivity, at the Computer Society of India student branch, IMRD Shirpur.",
    list: "CSI project competition · 1st, DaemonDoc",
  },
  {
    ring: "AAVISHKAR 2025 · RESEARCH CONVENTION · ",
    big: "’25",
    kicker: "Research",
    title: "Presented at Aavishkar 2025",
    body: "Presented research at KBC North Maharashtra University's district-level research convention, postgraduate category.",
    list: "Aavishkar 2025 · research presenter",
  },
  {
    ring: "MCA · RCPET'S IMRD SHIRPUR · 2025–27 · ",
    big: "9.23",
    kicker: "Master's",
    title: "9.23 CGPA in my MCA",
    body: "First year of the Master of Computer Applications at RCPET's IMRD, Shirpur.",
    list: "MCA CGPA · 9.23, first year",
  },
  {
    ring: "BCA · PRATAP COLLEGE JALGAON · 2022–25 · ",
    big: "8.93",
    kicker: "Bachelor's",
    title: "8.93 CGPA in my BCA",
    body: "Bachelor of Computer Applications at Pratap College (Autonomous), Jalgaon.",
    list: "BCA CGPA · 8.93",
  },
];

export const moreProjects = [
  { name: "DragX CLI", what: "A Git and GitHub helper you talk to in plain Hinglish, built on Gemini. On npm.", href: "https://github.com/DragAditya/DragX-CLI" },
  { name: "VoidScan", what: "Scans a GitHub repo for dead functions, unused imports and orphaned files.", href: "https://github.com/DragAditya/VoidScan" },
  { name: "HomeExtension", what: "A private new-tab page for Chromium with search, notes, weather and Spotify.", href: "https://github.com/DragAditya/HomeExtension" },
  { name: "Padmavati Jewellers", what: "A bilingual English and Marathi website for a jewellery shop in Amalner.", href: "https://github.com/DragAditya/padmavati-jewellers" },
  { name: "CodeScan", what: "Finds bugs and security issues in pasted code using Gemini, all client-side.", href: "https://dragaditya.github.io/CodeScan_Advance/" },
  { name: "TheClock", what: "An analogue clock with themes and smooth hands, built in plain HTML and CSS.", href: "https://dragaditya.github.io/TheClock/" },
];

export const stack = [
  { k: "Languages", v: "TypeScript, JavaScript, Rust, Python, Java, C++, SQL" },
  { k: "Frontend", v: "React, Next.js, Tailwind CSS, GSAP" },
  { k: "Backend", v: "Node.js, Express, tRPC, Flask, Postgres, MySQL" },
  { k: "Desktop", v: "Tauri" },
  { k: "Tools", v: "Git, GitHub, Linux, Vitest, Playwright, Gemini API" },
];
