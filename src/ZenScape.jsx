/* ─── ZEN SCAPE ──────────────────────────────────────────────────────────────
   The wallpaper scene: a planted tank drawn for the actual screen size.

   Layers, back to front (each shifts a little with the mouse for parallax):
     water → far silhouettes (+ depth fog) → back plants (sway) → hardscape
     (+ fog) → mid plants → sand + carpet (+ caustics) → light shafts → fish
     → surface floaters → particles → vignette / night dimming.

   Everything is generated once from a fixed seed, so the tank looks the same
   every time. Static layers are rasterised once by the browser; anything that
   moves only animates transform/opacity, so it stays on the GPU compositor.
   Power: ambient animation (class "amb") pauses and particles (class "bub")
   hide when on battery; see usePowerMode in AquariumGame.jsx. */
import { useEffect, useMemo, useRef, useState } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SPECIES, FISH_COMPS, STAGE_SCALE, getStage, useBehaviorPositions, usePowerMode, useAudio, useElementSize, ZEN_FISH } from "./AquariumGame.jsx";

var SEED = 20261221;          // Kenya's birthday
var NIGHT_DIMMING = !/[?&]day\b|#day/.test(typeof window !== "undefined" ? window.location.search + window.location.hash : "");  // dim at night like a light timer; ?day turns it off
var ZEN_SCALE = 1.5;
var ZEN_SIZE = { dwarf_gourami:1.3, corydoras:1.3, kuhli_loach:1.15, neon_tetra:1.15, ember_tetra:1.1, otocinclus:1.1, cherry_shrimp:1.3, nerite_snail:1.25 };
// Depth ranges for this scene (fraction of height): bottom-dwellers rest on the sand line.
var ZEN_Y = { corydoras:[0.83,0.862], kuhli_loach:[0.855,0.895], nerite_snail:[0.852,0.872], cherry_shrimp:[0.55,0.865] };
var GROUND = 0.875;           // sand line, as a fraction of height (matches SPECIES y ranges)

var CSS = [
  "*{box-sizing:border-box;margin:0;padding:0;}",
  "@keyframes zSwim{0%,100%{transform:rotate(-1.8deg) translateY(0)}50%{transform:rotate(1.8deg) translateY(-1px)}}",
  "@keyframes zWrig{0%,100%{transform:skewX(-5deg) rotate(-1deg)}50%{transform:skewX(5deg) rotate(1deg)}}",
  "@keyframes zHover{0%,100%{transform:translateY(0) rotate(-0.8deg)}50%{transform:translateY(-2px) rotate(0.8deg)}}",
  ".pm-eco .amb,.pm-rest .amb{animation-play-state:paused !important;}",
].join("\n");

/* ── helpers ── */
function rng(seed) {
  var a = seed >>> 0;
  return function() {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function lerp(a, b, t) { return a + (b - a) * t; }
function hex(c) { return [parseInt(c.slice(1,3),16), parseInt(c.slice(3,5),16), parseInt(c.slice(5,7),16)]; }
function mix(c1, c2, t) {
  var a = hex(c1), b = hex(c2);
  return "rgb(" + Math.round(lerp(a[0],b[0],t)) + "," + Math.round(lerp(a[1],b[1],t)) + "," + Math.round(lerp(a[2],b[2],t)) + ")";
}
function n1(v) { return Math.round(v * 10) / 10; }
function pt(p) { return n1(p[0]) + "," + n1(p[1]); }
function pick(R, arr) { return arr[Math.floor(R() * arr.length)]; }
// Smooth open path through points (quadratic curves through midpoints).
function smooth(pts, move) {
  var s = (move ? "M" : "L") + pt(pts[0]);
  for (var i = 1; i < pts.length - 1; i++) {
    var m = [(pts[i][0] + pts[i+1][0]) / 2, (pts[i][1] + pts[i+1][1]) / 2];
    s += " Q" + pt(pts[i]) + " " + pt(m);
  }
  return s + " L" + pt(pts[pts.length - 1]);
}
// Filled ribbon around a centre line with per-point widths.
function ribbon(pts, ws) {
  var L = [], Rt = [], n = pts.length;
  for (var i = 0; i < n; i++) {
    var o = pts[Math.max(i - 1, 0)], q = pts[Math.min(i + 1, n - 1)];
    var dx = q[0] - o[0], dy = q[1] - o[1], len = Math.hypot(dx, dy) || 1;
    var nx = -dy / len, ny = dx / len, w = ws[i] / 2;
    L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]);
    Rt.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
  }
  return smooth(L, true) + " " + smooth(Rt.reverse(), false) + " Z";
}
function quadPts(p0, p1, p2, n) {
  var out = [];
  for (var i = 0; i <= n; i++) {
    var t = i / n, u = 1 - t;
    out.push([u*u*p0[0] + 2*u*t*p1[0] + t*t*p2[0], u*u*p0[1] + 2*u*t*p1[1] + t*t*p2[1]]);
  }
  return out;
}

/* ── plant generators (local coords: base at 0,0; up is negative y) ── */
var VAL_COLS = ["#4f9a3f", "#5fae48", "#3f8a38", "#6cb850", "#47913c"];
function valCluster(R, n, h, spread, mono) {
  var els = [];
  for (var i = 0; i < n; i++) {
    var bx = (R() - 0.5) * spread, bh = h * (0.55 + 0.45 * R()), lean = (R() - 0.5) * 0.9;
    var w = 4.5 + R() * 4, ph = R() * 6.28, amp = 5 + R() * 10, waves = 0.7 + R() * 0.9;
    var pts = [], ws = [];
    for (var k = 0; k <= 14; k++) {
      var t = k / 14;
      pts.push([bx + lean * t * t * bh * 0.3 + Math.sin(t * Math.PI * waves + ph) * amp * t, -t * bh]);
      ws.push(w * (1 - 0.3 * t) * (k === 14 ? 0.25 : 1));
    }
    var col = mono || mix(pick(R, VAL_COLS), "#2a5a3a", (1 - i / n) * 0.35);
    els.push(<path key={"v" + i} d={ribbon(pts, ws)} fill={col}/>);
    if (!mono) els.push(<path key={"r" + i} d={smooth(pts, true)} stroke="rgba(210,245,180,0.28)" strokeWidth="0.7" fill="none"/>);
  }
  return els;
}

function stemBush(R, kind, h, spread, nStems, mono) {
  var rot = kind === "rotala";
  var tip = rot ? "#f0806a" : "#c95a40", midc = rot ? "#7fbf4a" : "#6d9c3c", low = "#2f6a2c";
  var leafL = rot ? 4.4 : 7.5, leafW = rot ? 2.5 : 4.2, node = rot ? 7.5 : 11;
  var els = [];
  for (var s = 0; s < nStems; s++) {
    var x0 = (R() - 0.5) * spread;
    var hs = h * (0.6 + 0.4 * R()) * (1 - Math.pow(Math.abs(x0) / (spread / 2 + 1), 2) * 0.3);
    var bend = (R() - 0.5) * h * 0.14;
    var p0 = [x0, 0], p1 = [x0 + bend * 0.3, -hs * 0.5], p2 = [x0 + bend, -hs];
    var line = quadPts(p0, p1, p2, 12);
    els.push(<path key={"s" + s} d={smooth(line, true)} stroke={mono || "#3f6f2c"} strokeWidth={rot ? 1.1 : 1.6} fill="none"/>);
    var nodes = Math.floor(hs / node);
    for (var k = 1; k <= nodes; k++) {
      var t = k / nodes;
      if (t < 0.35 && R() < 0.45) continue;            // older, sparser leaves at the bottom
      var u = 1 - t;
      var px = u*u*p0[0] + 2*u*t*p1[0] + t*t*p2[0], py = u*u*p0[1] + 2*u*t*p1[1] + t*t*p2[1];
      var tx = 2*u*(p1[0]-p0[0]) + 2*t*(p2[0]-p1[0]), ty = 2*u*(p1[1]-p0[1]) + 2*t*(p2[1]-p1[1]);
      var ang = Math.atan2(ty, tx) * 57.3;
      var col = mono || (t < 0.55 ? mix(low, midc, t / 0.55) : t < 0.78 ? midc : mix(midc, tip, (t - 0.78) / 0.22));
      var sz = (0.75 + 0.45 * Math.sin(Math.PI * Math.min(1, t * 1.05))) * (t > 0.94 ? 0.6 : 1);
      for (var side = -1; side <= 1; side += 2) {
        var a = (ang + side * (62 + R() * 18) - (t > 0.8 ? side * 18 : 0)) / 57.3;
        var cx = px + Math.cos(a) * leafL * sz * 0.9, cy = py + Math.sin(a) * leafL * sz * 0.9;
        els.push(<ellipse key={"l" + s + "_" + k + "_" + side} cx={n1(cx)} cy={n1(cy)} rx={n1(leafL * sz)} ry={n1(leafW * sz)} transform={"rotate(" + n1(a * 57.3) + " " + n1(cx) + " " + n1(cy) + ")"} fill={col}/>);
      }
    }
  }
  return els;
}

function rosette(R, opts) {
  // Generic rosette: sword (tall, broad), crypt (short, wavy, bronze), fern.
  var els = [], n = opts.n, order = [];
  for (var i = 0; i < n; i++) order.push(i);
  order.sort(function(a, b) { return Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2); });
  order.forEach(function(i) {
    var a = lerp(-opts.spreadA, opts.spreadA, n === 1 ? 0.5 : i / (n - 1)) + (R() - 0.5) * 0.2;
    var L = opts.h * (0.6 + 0.4 * (1 - Math.abs(a) / (opts.spreadA + 0.01))) * (0.85 + 0.25 * R());
    var sgn = a < 0 ? -1 : 1;
    var p0 = [0, 0], p1 = [Math.sin(a) * L * 0.35, -Math.cos(a) * L * 0.6];
    var p2 = [Math.sin(a) * L * 0.9 + sgn * L * opts.droop * Math.abs(a), -Math.cos(a) * L * 0.9 + Math.abs(a) * L * opts.droop];
    var pts = quadPts(p0, p1, p2, 18), ws = [];
    for (var k = 0; k <= 18; k++) {
      var t = k / 18, wv = 1 + (opts.wavy ? 0.14 * Math.sin(t * 46 + i) : 0);
      ws.push(t < opts.petiole ? 1.6 : Math.max(0.6, opts.wmax * L * Math.pow(Math.sin(Math.PI * (t - opts.petiole) / (1 - opts.petiole)), 0.75) * wv));
    }
    var shade = Math.abs(a) / (opts.spreadA + 0.01);
    var col = mix(pick(R, opts.cols), "#203a24", shade * 0.35);
    els.push(<path key={"f" + i} d={ribbon(pts, ws)} fill={col}/>);
    els.push(<path key={"m" + i} d={smooth(pts.slice(Math.floor(18 * opts.petiole)), true)} stroke={opts.rib} strokeWidth="0.8" fill="none"/>);
  });
  return els;
}
function sword(R, h) { return rosette(R, { n: 13, h: h, spreadA: 1.2, droop: 0.22, petiole: 0.3, wmax: 0.11, wavy: false, cols: ["#3f8f3a","#4c9e40","#5aae4a","#367f33"], rib: "rgba(205,240,170,0.35)" }); }
function crypt(R, h) { return rosette(R, { n: 10, h: h, spreadA: 1.1, droop: 0.15, petiole: 0.32, wmax: 0.16, wavy: true, cols: ["#6f7d3c","#7b6a3a","#5f7a3a","#8a6a40"], rib: "rgba(60,40,20,0.45)" }); }
function fern(R, h) { return rosette(R, { n: 7, h: h, spreadA: 1.0, droop: 0.3, petiole: 0.08, wmax: 0.09, wavy: true, cols: ["#3d6f33","#4a7d3a","#36652e"], rib: "rgba(20,40,15,0.5)" }); }
function anubias(R) {
  var els = [], n = 6 + Math.floor(R() * 3);
  for (var i = 0; i < n; i++) {
    var a = (R() - 0.5) * 2.6, pl = 8 + R() * 12, L = 24 + R() * 14;
    var bx = Math.sin(a) * pl, by = -Math.cos(a) * pl;
    els.push(<path key={"p" + i} d={"M0,0 L" + n1(bx) + "," + n1(by)} stroke="#2f5a26" strokeWidth="1.6"/>);
    var ex = bx + Math.sin(a) * L, ey = by - Math.cos(a) * L;
    var pts = quadPts([bx, by], [(bx + ex) / 2 + Math.cos(a) * 3, (by + ey) / 2], [ex, ey], 12), ws = [];
    for (var k = 0; k <= 12; k++) ws.push(Math.max(0.8, 15 * Math.pow(Math.sin(Math.PI * k / 12), 0.6)));
    els.push(<path key={"l" + i} d={ribbon(pts, ws)} fill={pick(R, ["#2f5f2a", "#356a2e", "#2a5426"])}/>);
    els.push(<path key={"r" + i} d={smooth(pts, true)} stroke="rgba(150,200,120,0.35)" strokeWidth="0.7" fill="none"/>);
  }
  return els;
}
function moss(R, x, y, r) {
  var els = [];
  // A soft clump: many short curly strands inside an ellipse.
  for (var i = 0; i < 70; i++) {
    var a = R() * 6.28, l = 3 + R() * 5, ra = Math.sqrt(R()), th = R() * 6.28;
    var sx = x + Math.cos(th) * ra * r, sy = y + Math.sin(th) * ra * r * 0.55;
    els.push(<path key={"m" + i} d={"M" + n1(sx) + "," + n1(sy) + " q" + n1(Math.cos(a) * l * 0.5) + "," + n1(Math.sin(a) * l * 0.5 - 2) + " " + n1(Math.cos(a) * l) + "," + n1(Math.sin(a) * l)} stroke={pick(R, ["#2f5a2a", "#3d6e33", "#466f30"])} strokeWidth="1.2" fill="none" strokeLinecap="round"/>);
  }
  return els;
}

/* ── hardscape ── */
function branch(R, out, joints, x, y, ang, len, w, depth) {
  var bend = (R() - 0.5) * 0.7;
  var ex = x + Math.cos(ang) * len, ey = y + Math.sin(ang) * len;
  var mx = x + Math.cos(ang + bend * 0.5) * len * 0.5, my = y + Math.sin(ang + bend * 0.5) * len * 0.5;
  var pts = quadPts([x, y], [mx, my], [ex, ey], 8), ws = [];
  for (var k = 0; k <= 8; k++) ws.push(lerp(w, w * 0.6, k / 8));
  out.push(<path key={"b" + out.length} d={ribbon(pts, ws)} fill="#4a3322"/>);
  out.push(<path key={"h" + out.length} d={smooth(pts.map(function(p, i) { return [p[0], p[1] - ws[i] * 0.22]; }), true)} stroke="#80603f" strokeWidth={n1(Math.max(0.6, w * 0.22))} fill="none" opacity="0.7"/>);
  joints.push([ex, ey, w]);
  if (depth > 0) {
    var kids = depth > 2 ? 2 : (R() < 0.6 ? 2 : 1);
    for (var c = 0; c < kids; c++) branch(R, out, joints, ex, ey, ang + (R() - 0.5) * 0.9 + (c ? -0.4 : 0.4), len * (0.6 + R() * 0.2), w * 0.64, depth - 1);
  }
}
function rock(R, key, cx, base, w, h, cave) {
  var pts = [], n = 9;
  for (var k = 0; k <= n; k++) {
    var a = Math.PI + (k / n) * Math.PI;
    pts.push([cx + Math.cos(a) * w / 2 * (0.85 + 0.25 * R()), base + Math.sin(a) * h * (0.75 + 0.35 * R())]);
  }
  pts[0][1] = base + 4; pts[n][1] = base + 4;
  var d = smooth(pts, true) + " Z";
  var hi = pts.map(function(p) { return [cx + (p[0] - cx) * 0.8 - w * 0.06, base + (p[1] - base) * 0.92 - h * 0.05]; });
  var els = [
    <ellipse key={key + "sh"} cx={cx} cy={base + 3} rx={w * 0.6} ry={6} fill="rgba(0,0,0,0.28)"/>,
    <path key={key + "b"} d={d} fill="url(#zRock)"/>,
    <path key={key + "h"} d={smooth(hi, true) + " Z"} fill="rgba(190,198,202,0.22)"/>,
    <path key={key + "s1"} d={"M" + n1(cx - w * 0.35) + "," + n1(base - h * 0.35) + " Q" + n1(cx) + "," + n1(base - h * 0.48) + " " + n1(cx + w * 0.32) + "," + n1(base - h * 0.3)} stroke="rgba(40,44,48,0.45)" strokeWidth="1.1" fill="none"/>,
    <path key={key + "s2"} d={"M" + n1(cx - w * 0.3) + "," + n1(base - h * 0.15) + " Q" + n1(cx + w * 0.05) + "," + n1(base - h * 0.24) + " " + n1(cx + w * 0.38) + "," + n1(base - h * 0.12)} stroke="rgba(40,44,48,0.35)" strokeWidth="0.9" fill="none"/>,
  ];
  if (cave) els.push(<path key={key + "c"} d={"M" + n1(cx - w * 0.18) + "," + (base + 3) + " Q" + n1(cx - w * 0.17) + "," + n1(base - h * 0.42) + " " + n1(cx) + "," + n1(base - h * 0.44) + " Q" + n1(cx + w * 0.17) + "," + n1(base - h * 0.42) + " " + n1(cx + w * 0.18) + "," + (base + 3) + " Z"} fill="#120d0a"/>);
  return els;
}

/* ── scene generation ── */
function groundAt(W, H, x) {
  return H * GROUND + H * 0.012 * Math.sin(x / W * 6.28 * 1.3 + 1) + H * 0.007 * Math.sin(x / W * 6.28 * 3.1);
}

function buildScene(W, H) {
  var R = rng(SEED);
  var OV = 60;                              // overscan so parallax never shows edges
  var surfY = Math.round(H * 0.022);
  var g = function(x) { return groundAt(W, H, x); };
  var avail = H * GROUND - surfY;           // sand-to-surface height

  // Far silhouettes
  var far = [];
  for (var i = 0; i < 46; i++) {
    var fx = -OV + R() * (W + OV * 2);
    far.push(<g key={"fv" + i} transform={"translate(" + n1(fx) + "," + n1(g(fx) + 6) + ")"}>{valCluster(R, 3, avail * (0.45 + R() * 0.45), 30, "rgba(24,70,58,0.55)")}</g>);
  }
  [0.18, 0.5, 0.83].forEach(function(fx, j) {
    far.push(<g key={"fb" + j} transform={"translate(" + n1(fx * W) + "," + n1(g(fx * W) + 6) + ")"}>{stemBush(R, "rotala", avail * 0.55, 220, 12, "rgba(28,78,62,0.5)")}</g>);
  });

  // Back plants: each cluster is its own swaying element.
  var back = [];
  function addSway(list, key, x, h, w, els, dur, kind) {
    list.push({ key: key, x: x, base: g(x) + 8, h: h, w: w, els: els, dur: dur, kind: kind, delay: -R() * dur });
  }
  addSway(back, "v1", W * 0.035, avail * 0.95, 160, valCluster(R, 16, avail * 0.9, 70), 9, "zsA");
  addSway(back, "v2", W * 0.14, avail * 0.75, 130, valCluster(R, 11, avail * 0.7, 50), 8, "zsB");
  addSway(back, "r1", W * 0.25, avail * 0.62, 220, stemBush(R, "rotala", avail * 0.58, 170, 15), 11, "zsA");
  addSway(back, "l1", W * 0.45, avail * 0.52, 170, stemBush(R, "ludwigia", avail * 0.48, 120, 9), 10, "zsB");
  addSway(back, "r2", W * 0.61, avail * 0.68, 240, stemBush(R, "rotala", avail * 0.64, 190, 17), 12, "zsA");
  addSway(back, "r3", W * 0.77, avail * 0.55, 180, stemBush(R, "rotala", avail * 0.5, 130, 11), 10, "zsB");
  addSway(back, "v3", W * 0.875, avail * 0.92, 150, valCluster(R, 14, avail * 0.88, 60), 9, "zsB");
  addSway(back, "v4", W * 0.965, avail * 0.98, 150, valCluster(R, 13, avail * 0.95, 55), 8.5, "zsA");

  // Hardscape: driftwood, stones, kuhli cave, plus epiphytes on them.
  var hard = [], joints = [];
  var wx = W * 0.34, wy = g(wx) + 4;
  branch(R, hard, joints, wx, wy, -Math.PI / 2 - 0.55, avail * 0.2, 15, 4);
  branch(R, hard, joints, wx + 10, wy, -Math.PI / 2 + 0.42, avail * 0.18, 13, 4);
  branch(R, hard, joints, W * 0.22, g(W * 0.22) + 6, -0.12, W * 0.12, 12, 2);
  var epi = [];
  joints.slice(0, 18).forEach(function(j, k) { if (k % 3 === 0) epi.push.apply(epi, moss(R, j[0], j[1], 16 + j[2])); });
  epi.push(<g key="an1" transform={"translate(" + n1(wx - 18) + "," + n1(wy - 6) + ")"}>{anubias(R)}</g>);
  epi.push(<g key="jf1" transform={"translate(" + n1(wx + 30) + "," + n1(wy - avail * 0.06) + ")"}>{fern(R, avail * 0.15)}</g>);
  var stones = [];
  stones.push.apply(stones, rock(R, "k1", W * 0.7, g(W * 0.7), W * 0.1, avail * 0.15, false));
  stones.push.apply(stones, rock(R, "k2", W * 0.765, g(W * 0.765), W * 0.065, avail * 0.1, false));
  stones.push.apply(stones, rock(R, "k3", W * 0.655, g(W * 0.655), W * 0.04, avail * 0.06, false));
  stones.push.apply(stones, rock(R, "cv", W * 0.86, g(W * 0.86), W * 0.075, avail * 0.09, true));
  epi.push(<g key="an2" transform={"translate(" + n1(W * 0.735) + "," + n1(g(W * 0.735) - avail * 0.1) + ")"}>{anubias(R)}</g>);

  // Mid plants
  var mid = [];
  addSway(mid, "sw", W * 0.535, avail * 0.48, 300, sword(R, avail * 0.42), 13, "zsA");
  addSway(mid, "c1", W * 0.11, avail * 0.2, 130, crypt(R, avail * 0.17), 10, "zsB");
  addSway(mid, "c2", W * 0.62, avail * 0.15, 110, crypt(R, avail * 0.13), 11, "zsA");
  addSway(mid, "c3", W * 0.93, avail * 0.2, 130, crypt(R, avail * 0.18), 10, "zsB");
  addSway(mid, "c4", W * 0.4, avail * 0.13, 100, crypt(R, avail * 0.11), 12, "zsA");

  // Sand, pebbles, carpet, grass tufts
  var front = [];
  var top = [];
  for (var x = -OV; x <= W + OV; x += 16) top.push([x, g(x)]);
  front.push(<path key="sand" d={smooth(top, true) + " L" + (W + OV) + "," + (H + 30) + " L" + (-OV) + "," + (H + 30) + " Z"} fill="url(#zSand)"/>);
  front.push(<path key="lip" d={smooth(top, true)} stroke="rgba(245,235,205,0.55)" strokeWidth="2" fill="none"/>);
  var specks = ["#e8dcc0", "#8a7350", "#5a4a34", "#f3ecdc", "#a89068"];
  for (var sp = 0; sp < 1300; sp++) {
    var sx = -OV + R() * (W + OV * 2), sy = g(sx) + 3 + Math.pow(R(), 0.8) * (H - g(sx));
    front.push(<circle key={"sp" + sp} cx={n1(sx)} cy={n1(sy)} r={n1(0.5 + R() * 1.2)} fill={pick(R, specks)} opacity="0.7"/>);
  }
  for (var pb = 0; pb < 110; pb++) {
    var bx = -OV + R() * (W + OV * 2), by = g(bx) + 2 + R() * 30;
    front.push(<ellipse key={"pb" + pb} cx={n1(bx)} cy={n1(by)} rx={n1(2 + R() * 3.5)} ry={n1(1.4 + R() * 2)} fill={pick(R, ["#9b8b72", "#7d705c", "#bfae8e", "#6b6152", "#d1c3a4"])}/>);
  }
  [[0.0, 0.2], [0.29, 0.47], [0.57, 0.66], [0.74, 1.0]].forEach(function(seg, si) {
    var x0 = seg[0] * W - (si === 0 ? OV : 0), x1 = seg[1] * W + (si === 3 ? OV : 0), mh = 14 + R() * 14;
    var count = Math.floor((x1 - x0) * mh / 9);
    for (var c = 0; c < count; c++) {
      var t = R(), cx = lerp(x0, x1, t), prof = Math.pow(Math.sin(Math.PI * t), 0.35);
      var cy = g(cx) + 3 - R() * mh * prof * (0.75 + 0.25 * Math.sin(cx * 0.05));
      front.push(<ellipse key={"cp" + si + "_" + c} cx={n1(cx)} cy={n1(cy)} rx={n1(1.8 + R() * 1.2)} ry={n1(1.1 + R() * 0.7)} transform={"rotate(" + Math.round((R() - 0.5) * 70) + " " + n1(cx) + " " + n1(cy) + ")"} fill={pick(R, ["#6fcf4a", "#4fb03a", "#8fe060", "#5cc046", "#3f9a34"])}/>);
    }
  });
  for (var tf = 0; tf < 14; tf++) {
    var tx = R() * W, ty = g(tx) + 4;
    front.push(<g key={"tf" + tf} transform={"translate(" + n1(tx) + "," + n1(ty) + ")"}>{valCluster(R, 5, 26 + R() * 22, 16)}</g>);
  }

  // Caustic blobs over the sand band
  var caus = [];
  for (var cb = 0; cb < 70; cb++) {
    var ccx = -OV + R() * (W + OV * 2), ccy = g(ccx) - 6 + R() * (H - g(ccx)) * 0.6;
    caus.push(<ellipse key={"cb" + cb} cx={n1(ccx)} cy={n1(ccy)} rx={n1(14 + R() * 30)} ry={n1(3 + R() * 6)} fill="rgba(255,250,215,0.10)"/>);
  }

  // Surface: frogbit rosettes with dangling roots, duckweed
  var surf = [], roots = [];
  var gaps = [[0.27, 0.36], [0.66, 0.74]];   // light comes through here
  var fx2 = -20;
  while (fx2 < W + 20) {
    var inGap = gaps.some(function(gp) { return fx2 > gp[0] * W && fx2 < gp[1] * W; });
    if (!inGap) {
      var nl = 2 + Math.floor(R() * 4);
      for (var l = 0; l < nl; l++) {
        var lx = fx2 + (R() - 0.5) * 26, ly = surfY + R() * 3, rx = 8 + R() * 9;
        surf.push(<ellipse key={"fl" + surf.length} cx={n1(lx)} cy={n1(ly + 1.6)} rx={n1(rx)} ry={n1(2.8 + R() * 1.4)} fill="#4a8a32"/>);
        surf.push(<ellipse key={"fl" + surf.length} cx={n1(lx)} cy={n1(ly)} rx={n1(rx)} ry={n1(2 + R())} fill={pick(R, ["#7cc24a", "#86cc52", "#6fb840"])}/>);
      }
      var nr = 3 + Math.floor(R() * 6);
      for (var rr = 0; rr < nr; rr++) {
        var rx0 = fx2 + (R() - 0.5) * 16, rl = 25 + Math.pow(R(), 1.5) * 130, wv = (R() - 0.5) * 14;
        var d = "M" + n1(rx0) + "," + (surfY + 3) + " q" + n1(wv) + "," + n1(rl * 0.5) + " " + n1(wv * 0.3) + "," + n1(rl);
        roots.push(<path key={"rw" + roots.length} d={d} stroke="rgba(225,220,195,0.12)" strokeWidth="3" fill="none"/>);
        roots.push(<path key={"rt" + roots.length} d={d} stroke="rgba(230,225,200,0.5)" strokeWidth="0.8" fill="none"/>);
      }
    }
    fx2 += 22 + R() * 40;
  }
  for (var dw = 0; dw < 140; dw++) {
    var dx = R() * W;
    if (gaps.some(function(gp) { return dx > gp[0] * W && dx < gp[1] * W; })) continue;
    surf.push(<ellipse key={"dw" + dw} cx={n1(dx)} cy={n1(surfY + R() * 2)} rx={n1(1.8 + R() * 1.4)} ry="1" fill={pick(R, ["#8fe060", "#70d840", "#a0e870"])}/>);
  }

  var shafts = [];
  gaps.forEach(function(gp, k) {
    var cx = (gp[0] + gp[1]) / 2 * W;
    shafts.push({ x: cx - 90, w: 180, dur: 9 + k * 3 });
    shafts.push({ x: cx - 40 + k * 30, w: 70, dur: 7 + k * 2 });
  });
  shafts.push({ x: W * 0.08, w: 110, dur: 11 });
  shafts.push({ x: W * 0.52, w: 90, dur: 13 });

  var parts = [];
  for (var p = 0; p < 30; p++) {
    parts.push({ x: R() * W, y: surfY + R() * avail, s: 1.2 + R() * 2.2, dur: 22 + R() * 26, delay: -R() * 40, dx: (R() - 0.5) * 120, dy: -40 - R() * 140, o: 0.25 + R() * 0.4 });
  }

  return { OV: OV, surfY: surfY, far: far, back: back, hard: hard, stones: stones, epi: epi, mid: mid, front: front, caus: caus, surf: surf, roots: roots, shafts: shafts, parts: parts };
}

/* ── renderer ────────────────────────────────────────────────────────────────
   Everything is pre-baked into bitmaps once (SVG → canvas), then drawn onto a
   single <canvas>:
     normal (plugged in): full redraw at 30 fps, plants sway, light moves.
     eco (battery):       ambient motion frozen; the frame without fish is cached
                          and only the small rectangles around moving fish are
                          redrawn, ~20 times a second. Nothing moving = no draw.
     rest (≤20% battery): one frame, then nothing.
   One canvas means one compositor layer instead of dozens. */

function svgMarkup(inner, vb, dpr, defs) {
  var w = Math.max(1, Math.ceil(vb[2] * dpr)), h = Math.max(1, Math.ceil(vb[3] * dpr));
  var markup = renderToStaticMarkup(<svg xmlns="http://www.w3.org/2000/svg" width={w} height={h} viewBox={vb.join(" ")}>{defs || null}{inner}</svg>);
  return { markup: markup, w: w, h: h };
}
function markupToCanvas(markup, w, h) {
  return new Promise(function(resolve) {
    var url = URL.createObjectURL(new Blob([markup], { type: "image/svg+xml" }));
    var img = new Image();
    img.onload = function() {
      var c = document.createElement("canvas"); c.width = w; c.height = h;
      c.getContext("2d").drawImage(img, 0, 0, w, h);
      URL.revokeObjectURL(url); resolve(c);
    };
    img.onerror = function() { URL.revokeObjectURL(url); var c = document.createElement("canvas"); c.width = 1; c.height = 1; resolve(c); };
    img.src = url;
  });
}
function svgToCanvas(inner, vb, dpr, defs) {
  var m = svgMarkup(inner, vb, dpr, defs);
  return markupToCanvas(m.markup, m.w, m.h);
}
function mkCanvas(w, h) { var c = document.createElement("canvas"); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

var SWAY_AMP = { zsA: 0.9, zsB: 1.05 };
function bakeSway(c, dpr, tint) {
  var mx = c.h * 0.35 + 24, mt = c.h * 0.12 + 24, mb = 8;
  var vb = [-c.w / 2 - mx, -c.h - mt, c.w + mx * 2, c.h + mt + mb];
  return svgToCanvas(c.els, vb, dpr).then(function(img) {
    if (tint) {
      var g = img.getContext("2d"); g.globalCompositeOperation = "source-atop"; g.fillStyle = tint; g.fillRect(0, 0, img.width, img.height);
    }
    var t = trimCanvas(img), k = vb[2] / img.width;
    return { img: t.c, x: c.x, base: c.base, ox: vb[0] + t.x * k, oy: vb[1] + t.y * k, w: t.c.width * k, h: t.c.height * k, dur: c.dur, amp: SWAY_AMP[c.kind] || 1, ph: -c.delay / c.dur };
  });
}
function trimCanvas(c) {
  try {
    var d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data, W = c.width, H = c.height;
    var x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return { c: c, x: 0, y: 0 };
    x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
    var out = mkCanvas(x1 - x0 + 1, y1 - y0 + 1);
    out.getContext("2d").drawImage(c, -x0, -y0);
    return { c: out, x: x0, y: y0 };
  } catch { return { c: c, x: 0, y: 0 }; }    // canvas unreadable: keep it whole
}
function bakeShaft(w, h, dpr) {
  var c = mkCanvas(w * dpr, h * dpr), g = c.getContext("2d");
  var hg = g.createLinearGradient(0, 0, c.width, 0);
  hg.addColorStop(0, "rgba(225,255,235,0)"); hg.addColorStop(0.35, "rgba(225,255,235,0.13)");
  hg.addColorStop(0.65, "rgba(225,255,235,0.13)"); hg.addColorStop(1, "rgba(225,255,235,0)");
  g.fillStyle = hg; g.fillRect(0, 0, c.width, c.height);
  g.globalCompositeOperation = "destination-in";
  var vg = g.createLinearGradient(0, 0, 0, c.height);
  vg.addColorStop(0, "rgba(0,0,0,1)"); vg.addColorStop(0.5, "rgba(0,0,0,0.5)"); vg.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = vg; g.fillRect(0, 0, c.width, c.height);
  return c;
}

function bake(sc, W, H, dpr) {
  var OV = sc.OV;
  var rockDefs = <defs><linearGradient id="zRock" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#a3a9ad"/><stop offset="45%" stopColor="#6b7176"/><stop offset="100%" stopColor="#3b4044"/></linearGradient></defs>;
  var sandDefs = <defs><linearGradient id="zSand" gradientUnits="userSpaceOnUse" x1="0" y1={H * GROUND - 12} x2="0" y2={H}><stop offset="0" stopColor="#d6c296"/><stop offset="0.3" stopColor="#b8a073"/><stop offset="1" stopColor="#7d6847"/></linearGradient></defs>;
  var surfDefs = <defs><linearGradient id="zSurf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(190,240,225,0.35)"/><stop offset="1" stopColor="rgba(150,220,205,0.12)"/></linearGradient></defs>;
  var hy0 = Math.floor(H * GROUND - (H * GROUND - sc.surfY) * 0.62);
  var fy0 = Math.floor(H * GROUND - 64);
  var cy0 = Math.round(H * (GROUND - 0.04));
  return Promise.all([
    svgToCanvas(sc.far, [-OV, -12, W + OV * 2, H + 24], dpr),
    Promise.all(sc.back.map(function(c) { return bakeSway(c, dpr, "rgba(30,88,82,0.16)"); })),
    svgToCanvas([<g key="w">{sc.hard}</g>, <g key="s">{sc.stones}</g>, <g key="e">{sc.epi}</g>], [-OV, hy0, W + OV * 2, H - hy0], dpr, rockDefs),
    Promise.all(sc.mid.map(function(c) { return bakeSway(c, dpr, null); })),
    svgToCanvas(sc.front, [-OV, fy0, W + OV * 2, H + 20 - fy0], dpr, sandDefs),
    svgToCanvas(sc.caus.slice(0, 35), [-OV, cy0, W + OV * 2, H - cy0], dpr),
    svgToCanvas(sc.caus.slice(35), [-OV, cy0, W + OV * 2, H - cy0], dpr),
    svgToCanvas(sc.roots, [-OV, sc.surfY, W + OV * 2, 175], dpr),
    svgToCanvas([<rect key="b" x={-OV} y="0" width={W + OV * 2} height={sc.surfY + 4} fill="url(#zSurf)"/>, <line key="l" x1={-OV} x2={W + OV} y1={sc.surfY + 4} y2={sc.surfY + 4} stroke="rgba(220,255,240,0.25)"/>, <g key="s">{sc.surf}</g>], [-OV, 0, W + OV * 2, sc.surfY + 14], dpr, surfDefs),
  ]).then(function(r) {
    // Background = water + glow + far silhouettes + depth fog, all in one opaque bitmap.
    var bg = mkCanvas((W + OV * 2) * dpr, (H + 24) * dpr), g = bg.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, OV * dpr, 12 * dpr);
    var wg = g.createLinearGradient(0, 0, 0, H);
    [[0, "#3b847c"], [0.22, "#23645f"], [0.55, "#164a48"], [0.8, "#0e3536"], [1, "#0a2a2b"]].forEach(function(s) { wg.addColorStop(s[0], s[1]); });
    g.fillStyle = wg; g.fillRect(-OV, -12, W + OV * 2, H + 24);
    var gl = g.createRadialGradient(W / 2, -H * 0.05, 0, W / 2, -H * 0.05, H * 0.8);
    gl.addColorStop(0, "rgba(200,255,230,0.20)"); gl.addColorStop(0.45, "rgba(200,255,230,0.06)"); gl.addColorStop(1, "rgba(200,255,230,0)");
    g.fillStyle = gl; g.fillRect(-OV, -12, W + OV * 2, H + 24);
    g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(r[0], 0, 0);
    g.fillStyle = "rgba(30,88,82,0.38)"; g.fillRect(0, 0, bg.width, bg.height);
    return {
      W: W, H: H, dpr: dpr, OV: OV, bg: bg, back: r[1], hard: { img: r[2], y0: hy0 }, mid: r[3], front: { img: r[4], y0: fy0 },
      caus: [r[5], r[6]], causY: cy0, roots: { img: r[7], y0: sc.surfY }, surf: { img: r[8] },
      shafts: sc.shafts.map(function(s) { return { x: s.x, w: s.w, dur: s.dur, img: bakeShaft(s.w, H * 0.92, dpr) }; }),
      parts: sc.parts,
    };
  });
}

/* ── drawing ──────────────────────────────────────────────────────────────────
   Measured on this laptop (Lively/WebView2, Iris Xe): every frame in which a
   full-screen surface changes costs a fixed slice of GPU, however little moved.
   So:
     - Scenery is pre-baked bitmaps (<canvas> elements) that sit still.
     - Fish are small DOM elements moved by the compositor (CSS transitions),
       so a frame only repaints the few pixels each fish covers. 60 fps, cheap.
     - Slow ambient motion (plant sway, light shafts, caustics, specks) is
       redrawn 12x/s into three canvases when plugged in, and frozen on battery.
       It moves a fraction of a pixel per frame, so 12 fps looks continuous. */
var TAN10 = Math.tan(-10 * Math.PI / 180);
var AMBIENT_FPS = 10;
function wave(t, dur, ph) { return Math.sin((t / 1000 / dur + ph) * Math.PI * 2); }

function drawSways(ctx, B, list, t) {
  var d = B.dpr;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  list.forEach(function(s) {
    ctx.setTransform(d, 0, 0, d, (s.x + B.OV) * d, s.base * d);
    ctx.rotate(wave(t, s.dur, s.ph) * s.amp * Math.PI / 180);
    ctx.drawImage(s.img, s.ox, s.oy, s.w, s.h);
  });
}
function drawAmbient(ctx, B, t, night, withParts) {
  var d = B.dpr, OV = B.OV;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.drawImage(B.caus[0], Math.round(wave(t, 14, 0) * 30 * d), Math.round(B.causY * d));
  ctx.drawImage(B.caus[1], Math.round(-wave(t, 17, 0.3) * 25 * d), Math.round(B.causY * d));
  var sa = 1 - night * 0.85;
  if (sa > 0.02) {
    B.shafts.forEach(function(s, i) {
      ctx.globalAlpha = sa * (0.35 + 0.65 * (0.5 + 0.5 * wave(t, s.dur, i * 0.23)));
      ctx.setTransform(d, 0, TAN10 * d, d, (s.x + OV) * d, 0);
      ctx.drawImage(s.img, 0, 0, s.w, B.H * 0.92);
    });
    ctx.globalAlpha = 1;
  }
  if (withParts) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = "rgb(235,245,225)";
    B.parts.forEach(function(p) {
      var q = (((t / 1000 - p.delay) % p.dur) + p.dur) % p.dur / p.dur;
      ctx.globalAlpha = q < 0.12 ? p.o * q / 0.12 : q > 0.88 ? p.o * (1 - q) / 0.12 : p.o;
      ctx.beginPath(); ctx.arc((p.x + p.dx * q + OV) * d, (p.y + p.dy * q) * d, p.s * 0.5 * d, 0, Math.PI * 2); ctx.fill();
    });
    ctx.globalAlpha = 1;
  }
}

/* Bitmaps drawn every ambient frame become ImageBitmaps: immutable and kept on
   the GPU, so redraws don't re-upload them. */
function toBitmap(c) {
  if (typeof createImageBitmap !== "function") return Promise.resolve(c);
  return createImageBitmap(c).catch(function() { return c; });
}
function toBitmaps(B) {
  var jobs = [];
  B.back.concat(B.mid).forEach(function(s) { jobs.push(toBitmap(s.img).then(function(b) { s.img = b; })); });
  B.shafts.forEach(function(s) { jobs.push(toBitmap(s.img).then(function(b) { s.img = b; })); });
  B.caus.forEach(function(c, i) { jobs.push(toBitmap(c).then(function(b) { B.caus[i] = b; })); });
  return Promise.all(jobs).then(function() { return B; });
}

/* A baked canvas shown as a DOM layer. */
function BakedLayer(props) {
  var ref = useRef(null), c = props.canvas, d = props.dpr;
  useEffect(function() {
    var host = ref.current; if (!host || !c) return;
    c.style.position = "absolute"; c.style.left = "0px"; c.style.top = "0px";
    c.style.width = (c.width / d) + "px"; c.style.height = (c.height / d) + "px";
    host.appendChild(c);
    return function() { if (c.parentNode === host) host.removeChild(c); };
  }, [c, d]);
  return <div ref={ref} style={{position:"absolute", left: props.x, top: props.y}}/>;
}
function Par(props) {
  return <div data-par={props.f} style={{position:"absolute", inset:0, willChange:"transform", pointerEvents:"none"}}>{props.children}</div>;
}

/* Fish. Movement is a CSS transition per hop. A turn is a bend, not a card
   flip: the sprite is drawn as two halves hinged at the body's middle, and each
   half swings round in real 3D (perspective + rotateY). The head half goes
   first and the tail follows a beat later, so mid-turn the fish is kinked, the
   head coming toward or away from you while the tail still points the old way.
   All of it is compositor transforms on two small layers per fish. The swim
   starts partway through the turn. Kuhlis do their own U-bend (KuhliEel). */
// Zebrafish C-turns take ~400 ms (Biomimetics 2024); small tetras a bit quicker.
var TURN_MS = { neon_tetra: 340, ember_tetra: 320, dwarf_gourami: 560, corydoras: 420, kuhli_loach: 1000, otocinclus: 420, cherry_shrimp: 320, nerite_snail: 1400 };
var HEAD_SHARE = 0.7;   // each half rotates over 70% of the turn; the tail starts 30% later
function depthOf(id) { var r = rng(id * 7919 + 13); r(); return r(); }
function swimCss(sp) {
  if (sp.cat === "snail") return null;
  if (sp.beh === "bottom" && sp.size > 30) return null;          // kuhli: KuhliEel animates itself
  if (sp.beh === "school" || sp.beh === "surface") return "zSwim 0.75s";
  if (sp.beh === "bottom-school") return "zSwim 1.1s";
  return "zHover 2.4s";
}
function easeCss(sp) {
  if (sp.beh === "school" || sp.beh === "surface") return "cubic-bezier(0.16,0.6,0.3,1)";
  if (sp.cat === "snail") return "linear";
  return "cubic-bezier(0.45,0.05,0.45,0.95)";
}
var TURN_EASE = [0.45, 0, 0.35, 1];
function bezierY(x) {   // CSS cubic-bezier(TURN_EASE) at x, by bisection
  var a = TURN_EASE, lo = 0, hi = 1, t = 0.5;
  for (var k = 0; k < 30; k++) { t = (lo + hi) / 2; var bx = 3 * (1 - t) * (1 - t) * t * a[0] + 3 * (1 - t) * t * t * a[2] + t * t * t; if (bx < x) lo = t; else hi = t; }
  return 3 * (1 - t) * (1 - t) * t * a[1] + 3 * (1 - t) * t * t * a[3] + t * t * t;
}
function turnFrames(persp, sgn) {
  return [{ transform: "perspective(" + persp + "px) rotateY(0deg)" }, { transform: "perspective(" + persp + "px) rotateY(" + (sgn * 180) + "deg)" }];
}
/* The body's cross-section at the hinge: it covers the cut between the halves
   while they are out of line, and is the fish's face while the head points at
   you. Computed once from the same easing the halves use. */
// The eyes belong to the face only while the head points at you (before ~110°);
// past that the head half shows its own eye, so they fade and only the plain
// edge stays to hide the seam.
var CAP_FRAMES = [], EYE_FRAMES = [];
(function() {
  function ang(p, d) { var q = Math.max(0, Math.min(1, (p - d) / HEAD_SHARE)); return 180 * bezierY(q); }
  for (var i = 0; i <= 16; i++) {
    var p = i / 16, h = ang(p, 0), t = ang(p, 1 - HEAD_SHARE), c = Math.abs(Math.cos(h * Math.PI / 180));
    var face = c < 0.6 ? Math.pow(1 - c / 0.6, 1.3) : 0;
    if (h > 90) face *= Math.max(0, 1 - (h - 90) / 20);
    var o = Math.max(face, Math.min(1, Math.max(0, (Math.abs(h - t) - 30) / 40)));
    CAP_FRAMES.push({ opacity: +o.toFixed(3) });
    EYE_FRAMES.push({ opacity: o > 0.01 ? +Math.min(1, face / o).toFixed(3) : 0 });
  }
})();
var FRONT = {
  neon_tetra: ["#56634f", "#22c8e0", "#e3262c"], ember_tetra: ["#e0561a", "#ff7428", "#ffb070"],
  dwarf_gourami: ["#3a78d0", "#e0582a", "#3a6fd6"], corydoras: ["#e3b9a7", "#f2d7ca", "#fbefe8"],
  otocinclus: ["#8a7754", "#bfae86", "#e6dcc4"], cherry_shrimp: ["#a8201c", "#d83a30", "#f07060"],
  nerite_snail: ["#2a1c0c", "#d2aa3c", "#8a8478"],
};

/* Kuhli loach as an eel. The body wave is the propulsion, so it is driven by
   distance, not by the clock: the wave travels tail-ward about 1/0.7 times
   faster than the fish moves forward (anguilliform slip), so it speeds up and
   slows down with the hop's easing and stops when the fish stops. Amplitude
   follows speed (quick rise, slow decay), so a stopped loach keeps the last
   curve it swam into and lies still, like the real ones do. A weaker second
   wave of a different length and per-hop slip/strength keep the shape from
   repeating. While turning, the body folds into a C so the flip reads as a bend. */
function KuhliEel(props) {
  var size = props.size, L = size * 2.7, T = size * 0.19, seed = props.seed;
  var body = useRef(null), bands = useRef(null), belly = useRef(null), eye = useRef(null), fin = useRef(null);
  useEffect(function() {
    var raf = 0, to = 0, N = 14, LAM = L / 1.1;           // ~1.1 waves along the body
    var phase = seed * 3, amp = 0.035 * L, last = 0, hopKey = null, slip = 0.7, kick = 1, r = rng(Math.round(seed * 1000) + 7);
    function wave(u) {
      return amp * (0.18 + 0.82 * u) * (Math.sin(u * L / LAM * 2 * Math.PI - phase) + 0.3 * Math.sin(u * 4.1 - phase * 1.37 + seed));
    }
    // U-turn path, in the pre-flip frame (head toward +x): the line the body lies
    // on, a flat half-ellipse ahead of the head (reads as turning in depth), then
    // the way back, easing to the original line.
    var UR = L * 0.17, Ur = L * 0.065, UA = Math.PI * Math.sqrt((UR * UR + Ur * Ur) / 2), usg = 1;
    function upath(s) {
      if (s <= L) return [s - L / 2, 0];
      if (s <= L + UA) { var th = Math.PI * (s - L) / UA; return [L / 2 + UR * Math.sin(th), usg * Ur * (1 - Math.cos(th))]; }
      var q = Math.min(1, (s - L - UA) / (0.7 * L));
      return [L / 2 - (s - L - UA), usg * 2 * Ur * (1 - q * q * (3 - 2 * q))];
    }
    function draw(turnP) {
      var pts = [], low = [], i, u;
      for (i = 0; i <= N; i++) { u = i / N; pts.push([L / 2 - u * L, wave(u)]); }
      if (turnP >= 0) {
        // Head runs along the U; every body point follows it at its own distance
        // behind. Near the end, blend into the mirrored swimming pose so the
        // outer flip lands on exactly the same picture.
        var e = 0.5 - 0.5 * Math.cos(Math.PI * turnP), sh = L + e * (L + UA);
        var b = turnP < 0.78 ? 0 : (turnP - 0.78) / 0.22; b = b * b * (3 - 2 * b);
        for (i = 0; i <= N; i++) {
          u = i / N; var p = upath(sh - u * L), wy = pts[i][1];
          pts[i] = [p[0] + (-pts[i][0] - p[0]) * b, p[1] * (1 - b) + wy];
        }
      }
      for (i = 0; i <= N; i++) low.push([pts[i][0], pts[i][1] + T * 0.24]);
      var d = smooth(pts, true);
      body.current.setAttribute("d", d); bands.current.setAttribute("d", d); belly.current.setAttribute("d", smooth(low, true));
      var hx = pts[0][0] - pts[1][0], hy = pts[0][1] - pts[1][1], hl = Math.hypot(hx, hy) || 1;
      eye.current.setAttribute("cx", n1(pts[0][0] - hx / hl * T * 0.55)); eye.current.setAttribute("cy", n1(pts[0][1] - hy / hl * T * 0.55 - T * 0.15));
      fin.current.setAttribute("cx", n1(pts[N][0])); fin.current.setAttribute("cy", n1(pts[N][1]));
    }
    function frame(t) {
      var I = props.hops.current[props.id] || {};
      if (I.key !== hopKey) { hopKey = I.key; slip = 0.62 + 0.16 * r(); kick = 0.8 + 0.4 * r(); usg = r() < 0.5 ? -1 : 1; }
      if (I.turnStart > 0 && !I.flipped && t >= I.turnStart + I.turnMs) {
        // The U is done: flip the wrapper in the same frame the unflipped pose is drawn.
        var side = body.current.ownerSVGElement.parentNode.parentNode;
        side.style.transform = "scaleX(" + I.face + ")"; I.flipped = true;
      }
      var dt = last ? Math.min(100, t - last) : 16; last = t;
      var dur = I.end - I.start, v = 0;                       // forward speed, px/ms
      if (t >= I.start && t < I.end && dur > 0 && I.dist > 0) v = I.dist / dur * (Math.PI / 2) * Math.sin(Math.PI * (t - I.start) / dur);
      phase += 2 * Math.PI * v * dt / (slip * LAM);
      var bls = v * 1000 / L;                                  // body lengths per second
      var target = L * (0.03 + 0.06 * kick * Math.min(1, bls / 0.8));
      amp += (target - amp) * (1 - Math.exp(-dt / (target > amp ? 160 : 1100)));
      var turnP = (t >= I.turnStart && t < I.turnStart + I.turnMs) ? (t - I.turnStart) / I.turnMs : -1;
      draw(turnP);
      var busy = v > 0 || turnP >= 0 || Math.abs(target - amp) > 0.002 * L || t < I.start;
      if (busy) raf = requestAnimationFrame(frame);
      else { last = 0; to = setTimeout(function() { raf = requestAnimationFrame(frame); }, props.live ? 120 : 400); }   // still: just watch for the next hop
    }
    raf = requestAnimationFrame(frame);
    return function() { cancelAnimationFrame(raf); clearTimeout(to); };
  }, [props.live, L]);
  var vb = (-L / 2 - T * 2) + " " + (-L * 0.25) + " " + (L + T * 4) + " " + (L * 0.5);
  return (
    <svg width={L + T * 4} height={L * 0.5} viewBox={vb} style={{display:"block", overflow:"visible"}}>
      <ellipse ref={fin} rx={T * 0.9} ry={T * 0.6} fill="rgba(220,150,70,0.6)"/>
      <path ref={body} stroke="#e4a146" strokeWidth={T} fill="none" strokeLinecap="round"/>
      <path ref={belly} stroke="#f3d08a" strokeWidth={T * 0.42} fill="none" strokeLinecap="round" opacity="0.9"/>
      <path ref={bands} stroke="#3b2412" strokeWidth={T * 1.02} fill="none" strokeDasharray={n1(L * 0.06) + "," + n1(L * 0.085)} opacity="0.85"/>
      <circle ref={eye} r={Math.max(0.8, T * 0.16)} fill="#120a04"/>
    </svg>
  );
}

function ZenFishLayer(props) {
  var fish = props.fish, positions = props.positions, W = props.W, H = props.H;
  var facing = useRef({}), els = useRef({}), hops = useRef({});
  var turned = [];
  var nodes = fish.map(function(f) {
    var pos = positions[f.id]; if (!pos) return null;
    var sp = SPECIES[f.speciesId], FC = FISH_COMPS[f.speciesId]; if (!sp || !FC) return null;
    var d = depthOf(f.id);
    var size = sp.size * ZEN_SCALE * (ZEN_SIZE[f.speciesId] || 1) * STAGE_SCALE[getStage(f.age || 0)] * (0.82 + 0.22 * d);
    var face = pos.facing === -1 ? -1 : 1, prev = facing.current[f.id];
    var turnMs = TURN_MS[f.speciesId] || 300;
    var tx = Math.round(pos.x * W), ty = Math.round(pos.y * H);
    // The turn-then-swim delay belongs to one hop. Keep it stable across
    // re-renders (other fish moving); changing it mid-flight cancels the move.
    var hopKey = tx + "," + ty, hop = hops.current[f.id];
    if (!hop || hop.key !== hopKey) {
      var turning = prev !== undefined && prev !== face;
      var now = performance.now(), dl = turning ? Math.round(turnMs * 0.55) + 60 : 0;
      var dist = hop ? Math.hypot(tx - hop.x, ty - hop.y) : 0;
      hop = hops.current[f.id] = { key: hopKey, x: tx, y: ty, dist: dist, face: face, from: prev, flipped: !turning, delay: dl, start: now + dl, end: now + dl + (pos.dur || 0), turnStart: turning ? now : -1e9, turnMs: turnMs };
      if (turning && f.speciesId !== "kuhli_loach") turned.push({ id: f.id, hop: hop, ms: turnMs, persp: Math.round(size * 3.5) });
    }
    var delay = hop.delay, eel = f.speciesId === "kuhli_loach";   // eels turn with a U-bend (KuhliEel), not a spin
    var swim = swimCss(sp), cols = FRONT[f.speciesId] || ["#556", "#889", "#bbc"];
    var bh = size * 0.62, bw = Math.max(3, bh * 0.42);
    // Until its turn has finished, a fish keeps its old facing on the wrapper, even
    // if something else re-renders the layer mid-turn.
    var sideFace = !hop.flipped ? hop.from : prev === undefined ? face : prev;
    function half(which) {
      return (
        <div ref={function(el) { if (el) { els.current[f.id] = els.current[f.id] || {}; els.current[f.id][which] = el; } }}
          style={{position:"absolute", left:0, top:0, transformOrigin:"0 0"}}>
          <div style={{transform:"translate(-50%,-50%)", clipPath: which === "tail" ? "inset(0 calc(50% - 0.5px) 0 0)" : "inset(0 0 0 calc(50% - 0.5px))"}}>
            <FC size={size} color={f.color}/></div>
        </div>
      );
    }
    return (
      <div key={f.id} style={{position:"absolute", left:0, top:0, zIndex: 1 + Math.round(d * 10), opacity: 0.86 + 0.14 * d, willChange:"transform",
          transform:"translate3d(" + tx + "px," + ty + "px,0)",
          transition: pos.dur ? "transform " + pos.dur + "ms " + easeCss(sp) + " " + delay + "ms" : "none"}}>
        <div className={swim ? "amb" : ""} style={swim ? {animation: swim + " ease-in-out infinite", animationDelay: (-(f.id % 7) * 0.31) + "s"} : null}>
          <div ref={function(el) { if (el) { els.current[f.id] = els.current[f.id] || {}; els.current[f.id].side = el; } }}
            style={{position:"absolute", left:0, top:0, transformOrigin:"0 0", transform:"scaleX(" + sideFace + ")"}}>
            {eel
              ? <div style={{transform:"translate(-50%,-50%)"}}><KuhliEel size={size} id={f.id} hops={hops} seed={f.id * 1.7} live={props.live}/></div>
              : <div ref={function(el) { if (el) { els.current[f.id] = els.current[f.id] || {}; els.current[f.id].tilt = el; } }}
                  style={{position:"absolute", left:0, top:0, transformOrigin:"0 0"}}>
                  {half("tail")}{half("head")}
                  <div ref={function(el) { if (el) { els.current[f.id] = els.current[f.id] || {}; els.current[f.id].cap = el; } }}
                    style={{position:"absolute", left: -bw / 2, top: -bh / 2, width: bw, height: bh, borderRadius:"50%", opacity: 0,
                      background:"linear-gradient(180deg," + cols[0] + "," + cols[1] + " 50%," + cols[2] + ")"}}>
                    <div ref={function(el) { if (el) { els.current[f.id] = els.current[f.id] || {}; els.current[f.id].eyes = el; } }}
                      style={{position:"absolute", inset:0, opacity:0}}>
                      {[0.02, 0.98].map(function(ex) {   // head-on, the eyes sit on either side of the face
                        var er = Math.max(1, bw * 0.17);
                        return <div key={ex} style={{position:"absolute", left: bw * ex - er, top: bh * 0.3 - er, width: er * 2, height: er * 2, borderRadius:"50%", background:"#06090a"}}/>;
                      })}
                    </div>
                  </div>
                </div>}
          </div>
        </div>
      </div>
    );
  });
  useEffect(function() {
    fish.forEach(function(f) { var p = positions[f.id]; if (p) facing.current[f.id] = p.facing === -1 ? -1 : 1; });
    turned.forEach(function(t) {
      var e = els.current[t.id]; if (!e || !e.side || !e.head || !e.tail) return;
      // Head toward or away from the viewer, at random. At 180° both halves
      // match the mirrored sprite exactly, so the wrapper flip is seamless.
      var fr = turnFrames(t.persp, Math.random() < 0.5 ? -1 : 1), ease = "cubic-bezier(" + TURN_EASE.join(",") + ")";
      if (e.cap) e.cap.animate(CAP_FRAMES, { duration: t.ms, easing: "linear" });
      if (e.eyes) e.eyes.animate(EYE_FRAMES, { duration: t.ms, easing: "linear" });
      // Turn on a slant, nose up or down, as fish do when they wheel round.
      var tilt = (Math.random() < 0.5 ? -1 : 1) * (6 + Math.random() * 8);
      if (e.tilt) e.tilt.animate([{ transform: "rotate(0deg)" }, { transform: "rotate(" + tilt.toFixed(1) + "deg)", offset: 0.45 }, { transform: "rotate(0deg)" }],
        { duration: t.ms, easing: "ease-in-out" });
      var hd = Math.round(t.ms * HEAD_SHARE), tl = t.ms - hd;
      var a1 = e.head.animate(fr, { duration: hd, easing: ease, fill: "forwards" });
      var a2 = e.tail.animate(fr, { duration: hd, delay: tl, easing: ease, fill: "both" });
      a2.onfinish = function() {
        t.hop.flipped = true;
        e.side.style.transform = "scaleX(" + t.hop.face + ")";
        a1.cancel(); a2.cancel();
      };
    });
  });
  return <>{nodes}</>;
}

/* Night dimming follows the clock, like a tank light on a timer. */
function nightLevel(date) {
  var h = date.getHours() + date.getMinutes() / 60;
  if (h >= 8 && h < 20) return 0;
  if (h >= 20 && h < 22) return (h - 20) / 2;
  if (h >= 6.5 && h < 8) return 1 - (h - 6.5) / 1.5;
  return 1;
}
function useNight() {
  var [n, setN] = useState(NIGHT_DIMMING ? nightLevel(new Date()) : 0);
  useEffect(function() {
    if (!NIGHT_DIMMING) return;
    var iv = setInterval(function() { setN(nightLevel(new Date())); }, 60000);
    return function() { clearInterval(iv); };
  }, []);
  return n;
}

/* Mouse parallax: eases layers toward the pointer, only while it moves. */
function useParallax(rootRef, enabled, key) {
  useEffect(function() {
    var root = rootRef.current; if (!root || !enabled) return;
    var tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    var layers = Array.prototype.slice.call(root.querySelectorAll("[data-par]")).map(function(el) { return { el: el, f: parseFloat(el.getAttribute("data-par")) }; });
    function apply() { layers.forEach(function(l) { l.el.style.transform = "translate3d(" + n1(-cx * l.f * 30) + "px," + n1(-cy * l.f * 8) + "px,0)"; }); }
    function tick() {
      cx += (tx - cx) * 0.07; cy += (ty - cy) * 0.07; apply();
      raf = (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) ? requestAnimationFrame(tick) : 0;
    }
    function onMove(e) {
      tx = (e.clientX / window.innerWidth - 0.5) * 2; ty = (e.clientY / window.innerHeight - 0.5) * 2;
      if (!raf) raf = requestAnimationFrame(tick);
    }
    window.addEventListener("mousemove", onMove);
    return function() { window.removeEventListener("mousemove", onMove); if (raf) cancelAnimationFrame(raf); };
  }, [enabled, key]);
}

export default function ZenScape() {
  var rootRef = useRef(null);
  var measured = useElementSize(rootRef);
  var W = measured.w || window.innerWidth, H = measured.h || window.innerHeight;
  var dpr = Math.min(2, window.devicePixelRatio || 1);
  var powerMode = usePowerMode();
  var night = useNight();
  var positions = useBehaviorPositions(ZEN_FISH, powerMode, { w: W, h: H, scale: ZEN_SCALE * 1.2, yr: ZEN_Y });
  var audio = useAudio();
  var sw = Math.round(W / 8) * 8, sh = Math.round(H / 8) * 8;
  var scene = useMemo(function() { return buildScene(sw, sh); }, [sw, sh]);
  var [baked, setBaked] = useState(null);
  var dyn = useMemo(function() {
    if (!baked) return null;
    var w = (baked.W + baked.OV * 2) * dpr, h = baked.H * dpr;
    return { back: mkCanvas(w, h), mid: mkCanvas(w, h), amb: mkCanvas(w, h) };
  }, [baked, dpr]);

  useEffect(function() { if (powerMode === "normal") audio.start(); else audio.stop(); }, [powerMode]);
  useEffect(function() { return function() { audio.stop(); }; }, []);

  useEffect(function() {
    if (!measured.w) return;
    var dead = false;
    bake(scene, sw, sh, dpr).then(toBitmaps).then(function(B) { if (!dead) setBaked(B); });
    return function() { dead = true; };
  }, [scene, measured.w > 0, dpr]);

  // Ambient motion: 12 fps when plugged in; one still frame otherwise.
  useEffect(function() {
    if (!baked || !dyn) return;
    var bc = dyn.back.getContext("2d"), mc = dyn.mid.getContext("2d"), ac = dyn.amb.getContext("2d");
    function draw(t) {
      drawSways(bc, baked, baked.back, t);
      drawSways(mc, baked, baked.mid, t);
      drawAmbient(ac, baked, t, night, powerMode === "normal");
    }
    draw(performance.now());
    if (powerMode !== "normal") return;
    var iv = setInterval(function() { draw(performance.now()); }, 1000 / AMBIENT_FPS);
    return function() { clearInterval(iv); };
  }, [baked, dyn, powerMode, night]);

  useParallax(rootRef, powerMode !== "rest" && !!baked, baked);

  var B = baked;
  return (
    <div ref={rootRef} className={"pm-" + powerMode} style={{position:"fixed", inset:0, overflow:"hidden", background:"#0e3536", cursor:"default"}}>
      <style>{CSS}</style>
      {B && dyn && (
        <>
          <Par f={0.12}><BakedLayer canvas={B.bg} dpr={dpr} x={-B.OV} y={-12}/></Par>
          <Par f={0.3}><BakedLayer canvas={dyn.back} dpr={dpr} x={-B.OV} y={0}/></Par>
          <Par f={0.5}><BakedLayer canvas={B.hard.img} dpr={dpr} x={-B.OV} y={B.hard.y0}/></Par>
          <Par f={0.62}><BakedLayer canvas={dyn.mid} dpr={dpr} x={-B.OV} y={0}/></Par>
          <Par f={0.85}><BakedLayer canvas={B.front.img} dpr={dpr} x={-B.OV} y={B.front.y0}/></Par>
          <Par f={0.8}><BakedLayer canvas={dyn.amb} dpr={dpr} x={-B.OV} y={0}/></Par>
          <Par f={0.7}><ZenFishLayer fish={ZEN_FISH} positions={positions} W={W} H={H} live={powerMode === "normal"}/></Par>
          <Par f={0.75}>
            <BakedLayer canvas={B.roots.img} dpr={dpr} x={-B.OV} y={B.roots.y0}/>
            <BakedLayer canvas={B.surf.img} dpr={dpr} x={-B.OV} y={0}/>
          </Par>
          <div style={{position:"absolute", inset:0, pointerEvents:"none", background:"rgb(4,10,32)", opacity: night * 0.55}}/>
        </>
      )}
    </div>
  );
}
