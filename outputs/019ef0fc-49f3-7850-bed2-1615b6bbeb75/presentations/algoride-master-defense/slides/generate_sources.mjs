import fs from "node:fs/promises";
import path from "node:path";

const WORKSPACE = "C:/Users/User/Algoride/outputs/019ef0fc-49f3-7850-bed2-1615b6bbeb75/presentations/algoride-master-defense";
const SLIDES_DIR = path.join(WORKSPACE, "slides");

const common = String.raw`
export const C = {
  ink: "#101418",
  paper: "#F7F4EC",
  paper2: "#EFE8DC",
  white: "#FFFFFF",
  blue: "#1769E8",
  cyan: "#00A6D6",
  green: "#00B778",
  amber: "#E7A321",
  red: "#D95D5D",
  violet: "#6D45C6",
  muted: "#6E7681",
  line: "#C9D0D8",
  dark: "#111827",
  slate: "#1D2A3A"
};

export function rect(slide, x, y, w, h, opts = {}) {
  const sh = slide.shapes.add({
    geometry: opts.geometry || "rect",
    position: { left: x, top: y, width: w, height: h },
    fill: opts.fill === undefined ? "none" : opts.fill,
    line: opts.line === undefined ? { type: "none" } : opts.line,
  });
  if (opts.radius) sh.borderRadius = opts.radius;
  if (opts.name) {
    try { sh.name = opts.name; } catch {}
    if (sh.data) sh.data.name = opts.name;
  }
  return sh;
}

export function txt(slide, value, x, y, w, h, opts = {}) {
  const sh = slide.shapes.add({
    geometry: "textbox",
    position: { left: x, top: y, width: w, height: h },
    fill: opts.fill === undefined ? "none" : opts.fill,
    line: opts.line === undefined ? { type: "none" } : opts.line,
  });
  if (opts.name) {
    try { sh.name = opts.name; } catch {}
    if (sh.data) sh.data.name = opts.name;
  }
  sh.text = String(value);
  const t = sh.text;
  t.typeface = opts.font || "Segoe UI";
  t.fontSize = opts.size || 18;
  t.color = opts.color || C.ink;
  t.wrap = "square";
  t.insets = {
    top: opts.padTop ?? opts.pad ?? 0,
    right: opts.padRight ?? opts.pad ?? 0,
    bottom: opts.padBottom ?? opts.pad ?? 0,
    left: opts.padLeft ?? opts.pad ?? 0,
  };
  if (opts.bold !== undefined) t.bold = opts.bold;
  if (opts.italic) t.italic = true;
  if (opts.align) t.alignment = opts.align;
  if (opts.valign) t.verticalAlignment = opts.valign;
  if (opts.lineSpacing) t.lineSpacing = opts.lineSpacing;
  return sh;
}

export function bg(slide, mode = "paper") {
  if (mode === "dark") {
    rect(slide, 0, 0, 1280, 720, { fill: C.dark });
    rect(slide, 0, 0, 1280, 6, { fill: C.blue });
    return;
  }
  rect(slide, 0, 0, 1280, 720, { fill: C.paper });
  rect(slide, 0, 0, 1280, 6, { fill: C.blue });
}

export function kicker(slide, label, x = 56, y = 42, color = C.blue, suffix = "01") {
  rect(slide, x, y + 7, 12, 12, { fill: color, name: "kicker-" + suffix + "-marker" });
  txt(slide, label.toUpperCase(), x + 22, y, 280, 28, {
    size: 12, bold: true, color: C.muted, name: "kicker-" + suffix + "-label", valign: "middle"
  });
}

export function claim(slide, line1, line2 = "", opts = {}) {
  const color = opts.color || C.ink;
  const y = opts.y || 78;
  txt(slide, line1 + (line2 ? "\n" + line2 : ""), opts.x || 56, y, opts.w || 820, opts.h || 110, {
    font: opts.font || "Georgia", size: opts.size || 36, bold: true, color, lineSpacing: 92
  });
}

export function footer(slide, source, page, mode = "paper") {
  const color = mode === "dark" ? "#AAB4C0" : C.muted;
  txt(slide, source, 56, 688, 930, 18, { size: 9.5, color });
  txt(slide, String(page).padStart(2, "0"), 1175, 684, 48, 24, { size: 11, bold: true, color, align: "right" });
}

export function metric(slide, value, label, x, y, w, color = C.blue, dark = false) {
  rect(slide, x, y, w, 86, { fill: dark ? "#162333" : C.white, line: { fill: dark ? "#2B3B4C" : C.line, width: 1 }, radius: 6 });
  txt(slide, value, x + 16, y + 14, w - 32, 30, { size: 24, bold: true, color });
  txt(slide, label, x + 16, y + 50, w - 32, 22, { size: 12, color: dark ? "#AAB4C0" : C.muted });
}

export function labelBox(slide, label, x, y, w, h, opts = {}) {
  rect(slide, x, y, w, h, {
    fill: opts.fill || C.white,
    line: opts.line || { fill: C.line, width: 1 },
    radius: opts.radius || 6,
  });
  txt(slide, label, x + 14, y + 12, w - 28, h - 20, {
    size: opts.size || 16, bold: opts.bold ?? true, color: opts.color || C.ink, lineSpacing: 92
  });
}

export function note(slide, value, x, y, w, h, color = C.muted) {
  txt(slide, value, x, y, w, h, { size: 14, color, lineSpacing: 92 });
}

export function line(slide, x, y, w, h, color = C.line, width = 1) {
  return rect(slide, x, y, w, h, { fill: color, line: { type: "none" } });
}

export function img(slide, src, x, y, w, h, opts = {}) {
  rect(slide, x - 5, y - 5, w + 10, h + 10, {
    fill: opts.back || C.white,
    line: opts.line || { fill: C.line, width: 1 },
    radius: opts.radius || 6,
  });
  const im = slide.images.add({ src, position: { left: x, top: y, width: w, height: h } });
  if (opts.radius) im.borderRadius = opts.radius;
  return im;
}

export function connect(slide, a, b, color = C.line) {
  const c = slide.shapes.connect(a, b);
  c.line = { fill: color, width: 2 };
  return c;
}

export function smallSource(slide, text, x, y, w, mode = "paper") {
  txt(slide, text, x, y, w, 18, { size: 9, color: mode === "dark" ? "#95A3B3" : C.muted });
}

export function miniTable(slide, rows, x, y, widths, rowH = 34, opts = {}) {
  const totalW = widths.reduce((a, b) => a + b, 0);
  rect(slide, x, y, totalW, rowH * rows.length, { fill: opts.fill || C.white, line: { fill: C.line, width: 1 }, radius: 6 });
  let cy = y;
  rows.forEach((row, r) => {
    if (r > 0) line(slide, x, cy, totalW, 1, opts.rule || "#E0E4E8");
    let cx = x;
    row.forEach((cell, c) => {
      txt(slide, cell, cx + 10, cy + 7, widths[c] - 20, rowH - 10, {
        size: r === 0 ? 12 : 13,
        bold: r === 0,
        color: r === 0 ? C.muted : C.ink,
      });
      cx += widths[c];
    });
    cy += rowH;
  });
}
`;

const slides = [
  {
    n: 1,
    body: String.raw`
import { C, bg, txt, rect, metric, footer, img } from "./common.mjs";
export async function slide01(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide, "dark");
  rect(slide, 0, 0, 1280, 720, { fill: "#0F1724" });
  rect(slide, 0, 0, 420, 720, { fill: "#F7F4EC" });
  rect(slide, 420, 0, 6, 720, { fill: C.green });
  txt(slide, "AlgoRide", 58, 72, 320, 60, { font: "Georgia", size: 48, bold: true, color: C.ink });
  txt(slide, "Decentralized ride-hailing on Algorand", 60, 136, 300, 52, { size: 18, color: C.slate, lineSpacing: 94 });
  txt(slide, "Master's Project Presentation\nJune 2026", 60, 212, 290, 58, { size: 15, color: C.muted, lineSpacing: 94 });
  txt(slide, "Trust is moved from platform promise into visible settlement rules.", 470, 72, 690, 116, { font: "Georgia", size: 40, bold: true, color: C.white, lineSpacing: 94 });
  txt(slide, "A Taichung ride-hailing prototype combines a familiar rider/driver flow with wallet checks, QR payment, atomic grouped transactions, fare logic, and admin evidence.", 474, 198, 610, 72, { size: 17, color: "#C8D2DE", lineSpacing: 96 });
  img(slide, ctx.assetDir + "/algoride-rider-route.png", 470, 312, 520, 347, { back: "#162333", line: { fill: "#2B3B4C", width: 1 }, radius: 6 });
  slide.images.add({ src: "C:/Users/User/Algoride/src/assets/hero.png", position: { left: 1020, top: 336, width: 180, height: 180 } });
  metric(slide, "3", "Rider, driver, admin views", 60, 396, 142, C.blue);
  metric(slide, "2", "ALGO and USDC payment rails", 218, 396, 142, C.green);
  metric(slide, "6", "Taichung landmarks modeled", 60, 502, 142, C.amber);
  metric(slide, "95/5", "Contract-level split target", 218, 502, 142, C.violet);
  footer(slide, "Sources: local AlgoRide README, src/App.tsx, src/assets/hero.png, live app screenshot", 1, "dark");
  return slide;
}
`
  },
  {
    n: 2,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer, labelBox, connect } from "./common.mjs";
export async function slide02(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Presentation model", 56, 42, C.blue, "02");
  claim(slide, "The deck follows a defense pattern:", "question, method, artifact, evidence.", { w: 830 });
  const a = labelBox(slide, "1. Context\nWhy the system matters", 74, 240, 190, 96, { fill: "#FFFFFF" });
  const b = labelBox(slide, "2. Research questions\nWhat this prototype tests", 304, 240, 210, 96, { fill: "#FFFFFF" });
  const c = labelBox(slide, "3. System design\nHow AlgoRide works", 554, 240, 190, 96, { fill: "#FFFFFF" });
  const d = labelBox(slide, "4. Evaluation\nWhat the prototype proves", 784, 240, 200, 96, { fill: "#FFFFFF" });
  const e = labelBox(slide, "5. Limits and future work\nWhat remains unsolved", 1024, 240, 190, 96, { fill: "#FFFFFF" });
  connect(slide, a, b, C.blue); connect(slide, b, c, C.blue); connect(slide, c, d, C.blue); connect(slide, d, e, C.blue);
  rect(slide, 74, 414, 338, 128, { fill: "#111827", line: { type: "none" }, radius: 6 });
  txt(slide, "Examples followed", 96, 432, 260, 24, { size: 15, bold: true, color: C.white });
  txt(slide, "- Use concise summary statements\n- Build around diagrams and evidence\n- Keep one main message per slide\n- Do not present code as the main artifact", 96, 466, 280, 74, { size: 14, color: "#C8D2DE", lineSpacing: 92 });
  rect(slide, 456, 414, 682, 128, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
  txt(slide, "Translation for AlgoRide", 480, 432, 300, 24, { size: 15, bold: true, color: C.ink });
  txt(slide, "The structure is academic, but the evidence is implementation-native: architecture maps, state transitions, fare calculations, payment guardrails, and screenshots from the running prototype.", 480, 466, 612, 56, { size: 15, color: C.slate, lineSpacing: 94 });
  footer(slide, "Examples audited: MSVU thesis defense guidance; SlideModel thesis defense structure; Knowledge Kitchen software project presentation rules; Yale CS defense roadmap", 2);
  return slide;
}
`
  },
  {
    n: 3,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer, miniTable } from "./common.mjs";
export async function slide03(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Research framing", 56, 42, C.green, "03");
  claim(slide, "AlgoRide asks whether blockchain settlement", "can fit inside a familiar ride-hailing flow.", { w: 900 });
  miniTable(slide, [
    ["Research question", "Prototype evidence", "Defense criterion"],
    ["RQ1: Can fare settlement be transparent?", "Grouped ALGO/USDC payment transactions; split contract", "Rules are inspectable and enforceable"],
    ["RQ2: Can wallet UX stay bounded?", "Pera wallet connect, guard checks, QR payment path", "Users see failure before signing"],
    ["RQ3: What remains to productionize?", "Simulated drivers, local history, hardcoded landmarks", "Limits are explicit and testable"]
  ], 74, 238, [360, 390, 310], 58);
  rect(slide, 74, 536, 498, 72, { fill: "#E9F7F1", line: { fill: "#B7E5D2", width: 1 }, radius: 6 });
  txt(slide, "Primary objective", 96, 552, 190, 20, { size: 13, bold: true, color: C.green });
  txt(slide, "Build a proof-of-concept ride-hailing app where payment settlement is part of the system design, not an afterthought.", 96, 578, 430, 28, { size: 14, color: C.ink });
  rect(slide, 626, 536, 498, 72, { fill: "#EDF3FF", line: { fill: "#BFD1F7", width: 1 }, radius: 6 });
  txt(slide, "Secondary objective", 648, 552, 190, 20, { size: 13, bold: true, color: C.blue });
  txt(slide, "Keep the interface close enough to Uber-like mental models that blockchain complexity can be isolated and studied.", 648, 578, 430, 28, { size: 14, color: C.ink });
  footer(slide, "Sources: README ride flow; src/App.tsx role model; src/utils/algorandPayment.ts; contracts/ride_split.py", 3);
  return slide;
}
`
  },
  {
    n: 4,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer, labelBox } from "./common.mjs";
export async function slide04(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Problem context", 56, 42, C.amber, "04");
  claim(slide, "Ride-hailing already solved matching UX;", "this project isolates settlement trust.", { w: 930 });
  txt(slide, "The prototype is not trying to replace every production ride-hailing function. Its research wedge is narrower: make fare calculation, split routing, payment confirmation, and receipt evidence more visible.", 74, 194, 820, 48, { size: 16, color: C.slate, lineSpacing: 96 });
  const items = [
    ["Opaque settlement", "Driver/platform split is usually hidden behind platform accounting."],
    ["Wallet friction", "A decentralized payment path fails if users learn about opt-in or balance problems too late."],
    ["Receipt portability", "Ride history, ratings, and transaction evidence tend to live in app silos."],
    ["Prototype realism", "A thesis artifact must show workflows, not only a smart contract in isolation."]
  ];
  items.forEach((it, i) => {
    const x = 74 + (i % 2) * 530;
    const y = 304 + Math.floor(i / 2) * 128;
    rect(slide, x, y, 470, 92, { fill: i % 2 === 0 ? "#FFFFFF" : "#F2F6FC", line: { fill: C.line, width: 1 }, radius: 6 });
    rect(slide, x, y, 8, 92, { fill: [C.blue, C.green, C.amber, C.violet][i], line: { type: "none" } });
    txt(slide, it[0], x + 26, y + 16, 220, 22, { size: 17, bold: true, color: C.ink });
    txt(slide, it[1], x + 26, y + 46, 400, 34, { size: 14, color: C.slate, lineSpacing: 94 });
  });
  labelBox(slide, "Project stance\nKeep matching and maps simple; spend complexity on payment, guardrails, and proof of completion.", 914, 168, 250, 96, { fill: "#111827", color: "#FFFFFF", line: { type: "none" } });
  footer(slide, "Source: local project README and implementation scope; problem framing synthesized for master's project defense", 4);
  return slide;
}
`
  },
  {
    n: 5,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer } from "./common.mjs";
export async function slide05(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Contribution scope", 56, 42, C.violet, "05");
  claim(slide, "The artifact is a working vertical slice,", "not a full mobility marketplace.", { w: 860 });
  rect(slide, 74, 210, 500, 390, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
  rect(slide, 74, 210, 500, 44, { fill: "#E9F7F1", line: { type: "none" } });
  txt(slide, "Implemented in the prototype", 96, 222, 360, 22, { size: 16, bold: true, color: C.green });
  txt(slide, "- React 19 + Vite + TypeScript frontend\n- Rider, driver, admin, and history views\n- Six Taichung landmarks and route estimates\n- Simulated driver availability and movement\n- Fare formula with ALGO and USDC display\n- Surge tiers from request/driver ratio\n- Pera Wallet connection and signing path\n- QR payment request and confirmation polling\n- Local ride history and driver ratings\n- ARC4/algopy contract for split verification", 96, 278, 420, 250, { size: 15, color: C.ink, lineSpacing: 88 });
  rect(slide, 650, 210, 500, 390, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
  rect(slide, 650, 210, 500, 44, { fill: "#FFF4DA", line: { type: "none" } });
  txt(slide, "Deliberately out of scope", 672, 222, 360, 22, { size: 16, bold: true, color: C.amber });
  txt(slide, "- Production rider/driver identity\n- Real dispatch marketplace economics\n- GPS, geocoding, and live traffic APIs\n- Regulatory, insurance, and safety workflows\n- On-chain matching or escrow lifecycle\n- Shared backend database for all users\n- Formal usability study or field trial\n- Mainnet deployment evidence\n- Production fee reconciliation\n- Fraud and dispute resolution policy", 672, 278, 420, 250, { size: 15, color: C.ink, lineSpacing: 88 });
  txt(slide, "This boundary makes the thesis defendable: the prototype can be evaluated as a settlement-and-workflow experiment without claiming production readiness.", 140, 630, 940, 38, { size: 17, color: C.slate, align: "center" });
  footer(slide, "Sources: README tech stack and feature list; src/hooks; src/components; contracts/ride_split.py", 5);
  return slide;
}
`
  },
  {
    n: 6,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer, labelBox, connect } from "./common.mjs";
export async function slide06(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "System architecture", 56, 42, C.blue, "06");
  claim(slide, "The React app coordinates ride state,", "while Algorand handles payment evidence.", { w: 900 });
  const browser = labelBox(slide, "React/Vite browser app\nApp.tsx + RideContext", 446, 248, 300, 78, { fill: "#111827", color: "#FFFFFF", line: { type: "none" } });
  const rider = labelBox(slide, "RiderView\nselect route, choose currency,\nscan QR, rate driver", 88, 156, 250, 92, { fill: "#FFFFFF" });
  const driver = labelBox(slide, "DriverView\naccept ride, start trip,\nshow payment QR", 88, 388, 250, 92, { fill: "#FFFFFF" });
  const admin = labelBox(slide, "AdminView + History\nfees, rides, ratings,\nreceipt evidence", 854, 156, 250, 92, { fill: "#FFFFFF" });
  const wallet = labelBox(slide, "Pera Wallet\nconnect + sign grouped txns", 854, 388, 250, 78, { fill: "#FFFFFF" });
  const algo = labelBox(slide, "Algorand clients\nAlgoNode algod + indexer", 452, 464, 288, 72, { fill: "#E9F7F1", line: { fill: "#B7E5D2", width: 1 } });
  const map = labelBox(slide, "Leaflet + OSM\nmap proof and route display", 452, 126, 288, 72, { fill: "#EDF3FF", line: { fill: "#BFD1F7", width: 1 } });
  const local = labelBox(slide, "localStorage\nride history + ratings cap", 452, 574, 288, 60, { fill: "#FFF4DA", line: { fill: "#E8D29B", width: 1 } });
  connect(slide, rider, browser, C.blue);
  connect(slide, driver, browser, C.blue);
  connect(slide, browser, admin, C.blue);
  connect(slide, browser, wallet, C.green);
  connect(slide, browser, algo, C.green);
  connect(slide, map, browser, C.cyan);
  connect(slide, browser, local, C.amber);
  txt(slide, "Key design choice: keep the mobility layer simple enough to make the payment and trust layer observable.", 180, 646, 850, 28, { size: 16, color: C.slate, align: "center" });
  footer(slide, "Sources: src/App.tsx; src/context/RideContext.tsx; src/utils/algorandPayment.ts; src/components; README tech stack", 6);
  return slide;
}
`
  },
  {
    n: 7,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer, connect } from "./common.mjs";
export async function slide07(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Ride lifecycle", 56, 42, C.green, "07");
  claim(slide, "A small state machine keeps rider,", "driver, map, payment, and receipt views synchronized.", { w: 940 });
  const states = [
    ["IDLE", "choose pickup,\ndestination,\ncurrency"],
    ["REQUESTED", "fare locked;\nrider waits"],
    ["DRIVER_ACCEPTED", "driver assigned;\nETA counts down"],
    ["IN_PROGRESS", "path records;\nQR payment shown"],
    ["COMPLETED", "tx id stored;\nrating modal opens"]
  ];
  const nodes = [];
  states.forEach((s, i) => {
    const x = 64 + i * 236;
    rect(slide, x, 250, 172, 104, { fill: i === 0 ? "#FFFFFF" : "#F2F6FC", line: { fill: C.line, width: 1 }, radius: 6 });
    txt(slide, s[0], x + 16, 268, 140, 22, { size: 15, bold: true, color: [C.blue, C.violet, C.amber, C.green, C.cyan][i], align: "center" });
    txt(slide, s[1], x + 16, 300, 140, 44, { size: 12.5, color: C.slate, align: "center", lineSpacing: 90 });
    nodes.push(slide.shapes.getItemAt(slide.shapes.items.length - 2));
  });
  for (let i = 0; i < nodes.length - 1; i++) connect(slide, nodes[i], nodes[i + 1], C.blue);
  rect(slide, 300, 414, 680, 78, { fill: "#111827", line: { type: "none" }, radius: 6 });
  txt(slide, "Cancellation is modeled as a side path from REQUESTED or DRIVER_ACCEPTED, with a fixed cancellation fee once a driver has accepted.", 330, 436, 620, 28, { size: 15, color: "#D9E1EA", align: "center" });
  rect(slide, 128, 546, 310, 58, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
  txt(slide, "State source", 150, 558, 120, 18, { size: 12, bold: true, color: C.muted });
  txt(slide, "RideContext reducer", 150, 580, 220, 18, { size: 15, bold: true, color: C.ink });
  rect(slide, 486, 546, 310, 58, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
  txt(slide, "Motion source", 508, 558, 120, 18, { size: 12, bold: true, color: C.muted });
  txt(slide, "useDriverSimulation", 508, 580, 220, 18, { size: 15, bold: true, color: C.ink });
  rect(slide, 844, 546, 310, 58, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
  txt(slide, "Evidence source", 866, 558, 130, 18, { size: 12, bold: true, color: C.muted });
  txt(slide, "ride history + tx id", 866, 580, 220, 18, { size: 15, bold: true, color: C.ink });
  footer(slide, "Source: src/context/RideContext.tsx; src/hooks/useDriverSimulation.ts; src/components/RiderView.tsx; src/components/DriverView.tsx", 7);
  return slide;
}
`
  },
  {
    n: 8,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer, line } from "./common.mjs";
export async function slide08(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Fare model", 56, 42, C.amber, "08");
  claim(slide, "Pricing is transparent enough to audit,", "but simple enough for a prototype.", { w: 900 });
  rect(slide, 74, 208, 470, 88, { fill: "#111827", line: { type: "none" }, radius: 6 });
  txt(slide, "Formula", 96, 228, 120, 20, { size: 13, bold: true, color: C.amber });
  txt(slide, "total = max((base + km fee + min fee) x surge, minimum)", 96, 254, 400, 22, { size: 16, color: "#E8EEF5" });
  rect(slide, 614, 208, 492, 88, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
  txt(slide, "Example route", 636, 228, 160, 20, { size: 13, bold: true, color: C.muted });
  txt(slide, "Tunghai University -> Fengjia Night Market: 4.43 km, 9 min", 636, 254, 430, 22, { size: 16, color: C.ink });
  const x = 126, y = 384, h = 48, scale = 210;
  const segs = [
    ["Base", 0.5, C.blue],
    ["Distance", 0.8856, C.green],
    ["Time", 0.4428, C.amber]
  ];
  let cx = x;
  segs.forEach(([label, val, color]) => {
    const w = val * scale;
    rect(slide, cx, y, w, h, { fill: color, line: { type: "none" } });
    txt(slide, label, cx + 6, y + 12, w - 12, 18, { size: 11, bold: true, color: "#FFFFFF", align: "center" });
    txt(slide, Number(val).toFixed(4), cx + 6, y + 30, w - 12, 14, { size: 9, color: "#FFFFFF", align: "center" });
    cx += w;
  });
  line(slide, x, y + h + 18, 386, 1, C.line);
  txt(slide, "1.8283 ALGO total", x, y + h + 28, 260, 24, { size: 19, bold: true, color: C.ink });
  txt(slide, "$0.3657 USDC equivalent display", x + 270, y + h + 31, 260, 20, { size: 14, color: C.muted });
  rect(slide, 706, 346, 380, 170, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
  txt(slide, "Surge tiers", 730, 364, 150, 20, { size: 16, bold: true, color: C.ink });
  const tiers = [
    ["<1.5", "1x", C.green],
    ["1.5-2.5", "1.25x", C.amber],
    ["2.5-4.0", "1.5x", "#E77E3D"],
    [">4.0", "2x", C.red]
  ];
  tiers.forEach((t, i) => {
    const yy = 404 + i * 28;
    rect(slide, 730, yy + 5, 14, 14, { fill: t[2] });
    txt(slide, "request/driver ratio " + t[0], 752, yy, 190, 22, { size: 13, color: C.slate });
    txt(slide, t[1], 1006, yy, 50, 22, { size: 13, bold: true, color: t[2], align: "right" });
  });
  footer(slide, "Source: src/utils/fareCalc.ts; src/utils/surgeCalc.ts; src/locations.ts; rider screenshot generated from local app", 8);
  return slide;
}
`
  },
  {
    n: 9,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer, labelBox, connect } from "./common.mjs";
export async function slide09(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Payment trust model", 56, 42, C.green, "09");
  claim(slide, "The payment path reduces hidden settlement,", "but the fee implementation needs reconciliation.", { w: 980 });
  const guard = labelBox(slide, "1. Guard before request\nUSDC opt-in, balance, network check", 84, 244, 260, 86, { fill: "#FFFFFF" });
  const qr = labelBox(slide, "2. QR payment handoff\nDriver shows Algorand URI to rider", 392, 244, 260, 86, { fill: "#FFFFFF" });
  const group = labelBox(slide, "3. Grouped transaction\nDriver payment + platform fee", 700, 244, 260, 86, { fill: "#FFFFFF" });
  const confirm = labelBox(slide, "4. Confirmation evidence\nPoll algod, store tx id, show receipt", 1008, 244, 220, 86, { fill: "#FFFFFF" });
  connect(slide, guard, qr, C.green); connect(slide, qr, group, C.green); connect(slide, group, confirm, C.green);
  rect(slide, 84, 406, 522, 126, { fill: "#E9F7F1", line: { fill: "#B7E5D2", width: 1 }, radius: 6 });
  txt(slide, "What is strong", 110, 426, 180, 22, { size: 16, bold: true, color: C.green });
  txt(slide, "- The frontend builds a 2-transaction atomic group.\n- The contract specifies a 95% driver / 5% fee split.\n- ALGO and USDC transfer paths share one settlement concept.\n- Ratings can attach compact evidence to an on-chain note.", 110, 458, 450, 66, { size: 14, color: C.ink, lineSpacing: 90 });
  rect(slide, 660, 406, 522, 126, { fill: "#FFF4DA", line: { fill: "#E8D29B", width: 1 }, radius: 6 });
  txt(slide, "What must be fixed before deployment", 686, 426, 300, 22, { size: 16, bold: true, color: C.amber });
  txt(slide, "- README and contract describe percentage split.\n- fareCalc currently stores platformFee as baseFee.\n- The frontend should call contract verification or align the fee amount to the percentage invariant.", 686, 458, 440, 58, { size: 14, color: C.ink, lineSpacing: 92 });
  txt(slide, "Defense reading: this is not a failure of the thesis. It is a precise integration finding: the prototype exposes where contract truth and UI accounting must converge.", 178, 590, 920, 44, { size: 16, color: C.slate, align: "center", lineSpacing: 96 });
  footer(slide, "Sources: src/utils/algorandPayment.ts; src/utils/fareCalc.ts; contracts/ride_split.py; Algorand atomic transaction and ASA docs", 9);
  return slide;
}
`
  },
  {
    n: 10,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer, img, metric } from "./common.mjs";
export async function slide10(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Prototype evidence", 56, 42, C.blue, "10");
  claim(slide, "The running app demonstrates the full", "rider estimate and admin evidence surfaces.", { w: 920 });
  img(slide, ctx.assetDir + "/algoride-rider-route.png", 76, 218, 530, 354, { radius: 6 });
  img(slide, ctx.assetDir + "/algoride-admin-dashboard.png", 676, 218, 470, 313, { radius: 6 });
  txt(slide, "Rider evidence: route, fare estimate, payment rail choice, and map context are visible before payment.", 96, 596, 470, 34, { size: 14, color: C.slate, lineSpacing: 94 });
  txt(slide, "Admin evidence: completed rides, platform fees, ratings, and recent route records can be inspected.", 698, 550, 420, 34, { size: 14, color: C.slate, lineSpacing: 94 });
  metric(slide, "PASS", "npm run build completed", 960, 592, 166, C.green);
  footer(slide, "Sources: local Vite app screenshots captured from http://127.0.0.1:5173; npm run build output; sample admin records marked as prototype data", 10);
  return slide;
}
`
  },
  {
    n: 11,
    body: String.raw`
import { C, bg, kicker, claim, txt, rect, footer } from "./common.mjs";
export async function slide11(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide);
  kicker(slide, "Evaluation and next work", 56, 42, C.violet, "11");
  claim(slide, "The prototype validates a vertical slice;", "the next work turns it into a testable system.", { w: 960 });
  const evals = [
    ["Functional coverage", "Rider, driver, admin, and history flows exist in one UI."],
    ["Settlement design", "Grouped transactions and split contract show the intended trust boundary."],
    ["UX observability", "Guard errors, QR handoff, receipt, and ratings make failure states visible."],
    ["Academic defensibility", "Limitations are concrete enough to become future experiments."]
  ];
  evals.forEach((e, i) => {
    const x = 80 + (i % 2) * 540;
    const y = 220 + Math.floor(i / 2) * 108;
    rect(slide, x, y, 470, 76, { fill: "#FFFFFF", line: { fill: C.line, width: 1 }, radius: 6 });
    txt(slide, e[0], x + 22, y + 14, 200, 20, { size: 15, bold: true, color: [C.blue, C.green, C.amber, C.violet][i] });
    txt(slide, e[1], x + 22, y + 42, 400, 22, { size: 13.5, color: C.slate });
  });
  rect(slide, 80, 482, 1040, 92, { fill: "#111827", line: { type: "none" }, radius: 6 });
  txt(slide, "Next experiments", 110, 504, 160, 24, { size: 16, bold: true, color: C.white });
  txt(slide, "1. Reconcile frontend fee amount with 95/5 contract invariant.   2. Add shared backend state and deterministic test data.   3. Measure wallet-task completion with real users.   4. Integrate live routing and contract invocation.", 110, 538, 970, 24, { size: 14, color: "#D9E1EA" });
  txt(slide, "Master's contribution: a concrete, inspectable prototype that identifies the exact boundary between familiar mobility UX and decentralized settlement design.", 176, 620, 900, 38, { size: 17, color: C.slate, align: "center", lineSpacing: 96 });
  footer(slide, "Sources: implementation review across README, src, and contracts; build verification; prototype screenshots", 11);
  return slide;
}
`
  },
  {
    n: 12,
    body: String.raw`
import { C, bg, kicker, txt, rect, footer } from "./common.mjs";
export async function slide12(presentation, ctx) {
  const slide = presentation.slides.add();
  bg(slide, "dark");
  rect(slide, 0, 0, 1280, 720, { fill: "#0F1724" });
  kicker(slide, "References", 56, 42, C.green, "12");
  txt(slide, "Questions", 56, 88, 420, 74, { font: "Georgia", size: 50, bold: true, color: C.white });
  txt(slide, "What should move on-chain, and what should stay in the ride-hailing application layer?", 60, 164, 560, 52, { size: 18, color: "#C8D2DE", lineSpacing: 96 });
  rect(slide, 660, 72, 500, 560, { fill: "#F7F4EC", line: { type: "none" }, radius: 6 });
  txt(slide, "Referenced examples and technical sources", 694, 104, 390, 28, { size: 18, bold: true, color: C.ink });
  txt(slide, "- MSVU, Preparing for a Thesis Defense\n- SlideModel, thesis defense presentation structure\n- Knowledge Kitchen, software engineering presentation guidance\n- Yale CS defense slides, roadmap and system architecture precedent\n- Algorand Developer Portal, atomic transaction groups\n- Algorand Developer Portal, Algorand Standard Assets\n- Pera Wallet docs, Pera Connect\n- Local AlgoRide repository: README, src, contracts", 694, 154, 404, 300, { size: 14, color: C.slate, lineSpacing: 92 });
  rect(slide, 694, 498, 400, 76, { fill: "#111827", line: { type: "none" }, radius: 6 });
  txt(slide, "Presenter placeholders", 718, 514, 200, 20, { size: 13, bold: true, color: C.green });
  txt(slide, "Student: [Name]\nAdvisor: [Name]\nProgram: [Master's program]", 718, 540, 320, 42, { size: 13, color: "#D9E1EA", lineSpacing: 92 });
  footer(slide, "Full URLs are in the speaker handoff/final response; deck sources also cite local project files", 12, "dark");
  return slide;
}
`
  },
];

const docs = {
  "profile-plan.txt": `task mode: create
primary deck-profile: product-platform
secondary profile gates: engineering-platform, academic defense
required proof objects: defense structure audit; research questions; platform architecture; user workflow/state machine; fare/surge proof; payment settlement proof; prototype screenshots; limitations/roadmap
source/asset requirements: local repository files, live app screenshots, project hero image, official Algorand/Pera docs, online thesis/project presentation examples
brand constraints: AlgoRide text is project-local naming, not an official logo; no fabricated Algorand or Pera marks used
profile QA gates: show product system, tie capabilities to trust/settlement/adoption logic, preserve technical labels, no generic feature-card deck
known missing inputs: student name, advisor, institution, formal evaluation data, production deployment evidence
`,
  "reference-audit.txt": `Reference examples used:
- MSVU defense preparation: findings/recommendations should drive the defense; slides should be concise and visual.
- SlideModel thesis defense structure: title, introduction, literature/context, methodology, results, discussion, conclusion, references/Q&A.
- Knowledge Kitchen software project guidance: one message per slide, short text, visual hierarchy, avoid code slides for software project presentations.
- Yale CS thesis defense slides: roadmap includes background, work overview, system architecture, evaluation, conclusions.
Deck implication: combine academic defense sequence with implementation-native evidence for AlgoRide.
`,
  "source-notes.txt": `Local project sources:
- README.md: project premise, ride flow, payment guards, payment split target, fare/surge descriptions, tech stack.
- src/App.tsx: role orchestration, ride completion, rating submission, Algorand transaction usage.
- src/context/RideContext.tsx: state machine.
- src/utils/fareCalc.ts: fare constants and platformFee implementation.
- src/utils/surgeCalc.ts: surge tier thresholds.
- src/utils/algorandPayment.ts: Algorand/Pera payment transaction construction, confirmation polling, balance checks.
- contracts/ride_split.py: ARC4 split verification for ALGO and USDC.
- src/assets/hero.png: project-local graphic asset, used as a visual cue only.
Generated assets:
- algoride-rider-route.png, algoride-admin-dashboard.png, algoride-driver-view.png: local screenshots from http://127.0.0.1:5173; admin data is sample prototype data inserted into localStorage.
Web sources:
- MSVU: https://www.msvu.ca/wp-content/uploads/2020/05/DefensePreparation.pdf
- SlideModel: https://slidemodel.com/proper-thesis-defense-using-right-powerpoint-presentation/
- Knowledge Kitchen: https://knowledge.kitchen/content/courses/software-engineering/presentations/
- Yale CS defense PDF: https://www.cs.yale.edu/homes/maheswaran/slides.pdf
- Algorand atomic transaction groups: https://dev.algorand.co/concepts/transactions/atomic-txn-groups/
- Algorand Standard Assets: https://dev.algorand.co/concepts/assets/overview/
- Pera Connect docs: https://docs.perawallet.app/references/pera-connect
`,
  "claim-spine.txt": `Thesis: AlgoRide demonstrates a defensible vertical slice of decentralized ride-hailing by combining familiar ride UX with visible settlement rules on Algorand.
Audience: master's degree project committee and technical classmates.
One-line arc: presentation examples shape the academic sequence; the implementation provides architecture, workflow, pricing, payment, prototype evidence, and future work.
Slides:
1. AlgoRide moves trust from platform promise into visible settlement rules. Proof: app screenshot + metric rail.
2. The deck follows a defense pattern: question, method, artifact, evidence. Proof: example-informed arc.
3. Research questions map to prototype evidence. Proof: RQ matrix.
4. Ride-hailing matching UX is familiar; settlement trust is the research wedge. Proof: problem map.
5. The artifact is a vertical slice, not a production marketplace. Proof: scope matrix.
6. React coordinates ride state while Algorand handles payment evidence. Proof: architecture map.
7. A state machine synchronizes the workflow. Proof: lifecycle diagram.
8. Pricing is auditable and intentionally simple. Proof: fare stack and surge tiers.
9. Payment path reduces hidden settlement, but fee logic must reconcile. Proof: settlement flow and integration finding.
10. The running app demonstrates rider and admin surfaces. Proof: screenshots and build pass.
11. Prototype validates a vertical slice; next work makes it testable. Proof: evaluation matrix and roadmap.
12. Questions and references. Proof: source list.
`,
  "design-system.txt": `Slide size: 1280x720.
Background system: warm paper for analytical slides; deep ink for cover and Q&A.
Typography: Georgia for claim/title; Segoe UI for body, labels, tables.
Palette: paper #F7F4EC; ink #101418; blue #1769E8; green #00B778; amber #E7A321; violet #6D45C6; restrained dark ink.
Chart grammar: direct labels, simple bars, no legends unless needed.
Diagram grammar: rounded rectangles at <=6px radius, semantic connectors, no decorative arrows.
Source/footer grammar: quiet 9.5px footer with slide marker.
Kicker grammar: named marker and label pair for each slide.
Brand policy: no fabricated official logos; project text and project-local hero image only.
Layout families: cover split, reference arc, matrix, problem map, two-column scope, architecture, state machine, chart, payment flow, screenshot evidence, evaluation roadmap, references/Q&A.
Banned motifs: decorative orbs, pseudo-logos, generic icon grids, unproven metrics.
`,
  "contact-sheet-plan.txt": `12-slide contact sheet plan:
1 cover split with screenshot and metric rail
2 horizontal defense arc with reference note
3 research-question matrix
4 problem map with side stance
5 two-column scope matrix
6 system architecture node map
7 lifecycle/state machine
8 pricing chart plus surge table
9 payment trust flow with implementation gap
10 two-screenshot prototype evidence
11 evaluation matrix and next experiments
12 dark Q&A/references page
Rhythm gate: no more than two repeated macro layouts in a row; no generic feature-card-only cadence.
`,
  "data.json": JSON.stringify({
    routeExample: {
      pickup: "Tunghai University",
      destination: "Fengjia Night Market",
      distanceKm: 4.43,
      durationMin: 9,
      baseFeeAlgo: 0.5,
      distanceFeeAlgo: 0.8856,
      timeFeeAlgo: 0.4428,
      totalAlgo: 1.8283,
      totalUsdcDisplay: 0.3657
    },
    splitTarget: { driver: 0.95, platform: 0.05 },
    surgeTiers: [
      { ratio: "<1.5", multiplier: 1 },
      { ratio: "1.5-2.5", multiplier: 1.25 },
      { ratio: "2.5-4.0", multiplier: 1.5 },
      { ratio: ">4.0", multiplier: 2 }
    ]
  }, null, 2) + "\n"
};

await fs.mkdir(SLIDES_DIR, { recursive: true });
await fs.writeFile(path.join(SLIDES_DIR, "common.mjs"), common, "utf8");
for (const slide of slides) {
  await fs.writeFile(path.join(SLIDES_DIR, `slide-${String(slide.n).padStart(2, "0")}.mjs`), slide.body, "utf8");
}
for (const [name, content] of Object.entries(docs)) {
  await fs.writeFile(path.join(WORKSPACE, name), content, "utf8");
}
console.log(`Wrote ${slides.length} slide modules and planning docs to ${WORKSPACE}`);
