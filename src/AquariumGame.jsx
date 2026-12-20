import { useState, useEffect, useRef, useCallback, memo } from "react";

/* â”€â”€â”€ POWER MODE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
   "normal": plugged in (or battery state unknown, e.g. Firefox).
   "eco":    on battery, or the OS asks for reduced motion. Ambient CSS
             animation is paused, bubbles hidden, fish move half as often,
             audio suspended.
   "rest":   on battery at 20% or less. Fish stop moving too, so the page
             produces no new frames at all.
   Add ?eco to the URL (or #eco) to force eco for testing. */
function usePowerMode() {
  var forced = typeof window !== "undefined" && (/[?&]eco\b/.test(window.location.search) || window.location.hash === "#eco");
  var [mode, setMode] = useState(forced ? "eco" : "normal");
  useEffect(function() {
    if (forced) return;
    var battery = null; var dead = false;
    var mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;
    function update() {
      if (dead) return;
      var m = "normal";
      if (battery && !battery.charging) m = battery.level <= 0.2 ? "rest" : "eco";
      if (m === "normal" && mq && mq.matches) m = "eco";
      if (document.hidden) m = "rest";             // not on screen: stop everything
      setMode(m);
    }
    if (navigator.getBattery) {
      navigator.getBattery().then(function(b) {
        battery = b;
        b.addEventListener("chargingchange", update);
        b.addEventListener("levelchange", update);
        update();
      }).catch(function(){});
    }
    if (mq && mq.addEventListener) mq.addEventListener("change", update);
    document.addEventListener("visibilitychange", update);
    update();
    return function() {
      dead = true;
      if (battery) { battery.removeEventListener("chargingchange", update); battery.removeEventListener("levelchange", update); }
      if (mq && mq.removeEventListener) mq.removeEventListener("change", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return mode;
}

/* â”€â”€â”€ SAFE STRING HELPERS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function px(n) { return n + "px"; }
function pct(n) { return n + "%"; }
function grad(a, b) { return "linear-gradient(135deg," + a + "," + b + ")"; }
function grad180(a, b) { return "linear-gradient(180deg," + a + " 0%," + b + " 100%)"; }
function rgb(r, g, b, a) { return "rgba(" + r + "," + g + "," + b + "," + a + ")"; }

/* â”€â”€â”€ THEME â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var W = "#140A02";
var WL = "#1E0D04";
var WM = "#2C1206";
var WH = "#3D1A08";
var AMB = "#C8873C";
var AMBL = "#E0A050";
var GOLD = "#E8B050";
var GOLDL = "#F5D080";
var PARCH = "#F0E6C8";
var MUTED = "rgba(240,225,195,0.40)";
var TEAL = "#1AA890";
var ACC = "#28C4A8";

/* â”€â”€â”€ SEEDED RNG â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function makeLCG(seed) {
  var s = (seed ^ 0x5DEECE66D) >>> 0;
  return function() {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/* â”€â”€â”€ SHRIMP GENETICS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var SCOLS = {
  red:    { f:"#E02828", h:"#FF6050", d:"#A01010" },
  blue:   { f:"#2050D8", h:"#5888FF", d:"#102060" },
  green:  { f:"#22A040", h:"#58CC68", d:"#106828" },
  yellow: { f:"#D0B018", h:"#FFD848", d:"#887008" },
  orange: { f:"#D05818", h:"#FF9840", d:"#983808" },
  black:  { f:"#202028", h:"#404050", d:"#0A0A12" },
  white:  { f:"#D0D0E0", h:"#FFFFFF", d:"#A0A0B8" },
  pink:   { f:"#D04098", h:"#FF78B8", d:"#982068" },
  violet: { f:"#7030C8", h:"#A868FF", d:"#401078" },
  golden: { f:"#C09030", h:"#FFD060", d:"#886008" },
};
var SCOL_KEYS = ["red","blue","green","yellow","orange","black","white","pink","violet","golden"];
function breedColor(c1, c2) {
  var r = Math.random();
  if (r < 0.42) return c1;
  if (r < 0.84) return c2;
  return SCOL_KEYS[Math.floor(Math.random() * SCOL_KEYS.length)];
}

/* â”€â”€â”€ SPECIES â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var SPECIES = {
  cherry_shrimp:  { name:"Cherry Shrimp",      price:4,  sell:2,  yMin:.72, yMax:.90, size:16, speed:3200, cat:"shrimp",    beh:"slow",         desc:"Color-morphing algae grazers. Genetics-based breeding." },
  amano_shrimp:   { name:"Amano Shrimp",        price:6,  sell:3,  yMin:.68, yMax:.93, size:22, speed:3400, cat:"shrimp",    beh:"slow",         desc:"Transparent algae powerhouse. Larger than cherry." },
  vampire_shrimp: { name:"Vampire Shrimp",      price:12, sell:6,  yMin:.60, yMax:.90, size:28, speed:4800, cat:"shrimp",    beh:"slow",         desc:"Filter-feeder with fan appendages. Fascinating." },
  neon_tetra:     { name:"Neon Tetra",          price:3,  sell:1,  yMin:.22, yMax:.68, size:17, speed:1800, cat:"fish",      beh:"school",       desc:"Electric blue-red schooler. Needs 6+ to shoal." },
  cardinal_tetra: { name:"Cardinal Tetra",      price:4,  sell:2,  yMin:.20, yMax:.65, size:18, speed:1900, cat:"fish",      beh:"school",       desc:"Full-length red belly. Bolder than the neon." },
  ember_tetra:    { name:"Ember Tetra",         price:3,  sell:1,  yMin:.06, yMax:.50, size:12, speed:1700, cat:"fish",      beh:"school",       desc:"Glowing amber nano fish. Prefers upper water." },
  rummy_nose:     { name:"Rummy Nose",          price:4,  sell:2,  yMin:.22, yMax:.62, size:19, speed:1700, cat:"fish",      beh:"school",       desc:"Bright red snout, striped tail. Tightest schooler." },
  harlequin:      { name:"Harlequin Rasbora",   price:3,  sell:1,  yMin:.16, yMax:.60, size:19, speed:2000, cat:"fish",      beh:"school",       desc:"Orange body, bold black triangle. Natural shoaler." },
  zebra_danio:    { name:"Zebra Danio",         price:3,  sell:1,  yMin:.04, yMax:.40, size:17, speed:1400, cat:"fish",      beh:"school",       desc:"Active striped surface schooler. Very hardy." },
  cherry_barb:    { name:"Cherry Barb",         price:4,  sell:2,  yMin:.18, yMax:.68, size:17, speed:2200, cat:"fish",      beh:"school",       desc:"Males glow deep red. Peaceful shoaler." },
  corydoras:      { name:"Peppered Corydoras",  price:5,  sell:2,  yMin:.86, yMax:.91, size:22, speed:3800, cat:"fish",      beh:"bottom-school",desc:"Armored bottom schooler. Twitches along substrate." },
  betta:          { name:"Betta",               price:12, sell:6,  yMin:.08, yMax:.55, size:26, speed:4800, cat:"fish",      beh:"betta",        desc:"Veil-tail splendor. Solo only â€” fights own species." },
  angelfish:      { name:"Angelfish",           price:14, sell:7,  yMin:.08, yMax:.68, size:34, speed:4200, cat:"fish",      beh:"slow",         desc:"Disc profile, trailing pelvic fins, vertical stripes." },
  goldfish:       { name:"Fancy Goldfish",      price:8,  sell:4,  yMin:.12, yMax:.75, size:28, speed:3600, cat:"fish",      beh:"slow",         desc:"Flowing double tail, metallic scales. Classic." },
  ram_cichlid:    { name:"German Blue Ram",     price:10, sell:5,  yMin:.45, yMax:.85, size:22, speed:4000, cat:"fish",      beh:"solo",         desc:"Jeweled bottom-dweller. Iridescent blue spangles." },
  pea_puffer:     { name:"Pea Puffer",          price:8,  sell:4,  yMin:.20, yMax:.78, size:14, speed:4400, cat:"fish",      beh:"solo",         desc:"Round and curious. Solitary snail hunter." },
  guppy:          { name:"Guppy",               price:3,  sell:1,  yMin:.04, yMax:.45, size:19, speed:2200, cat:"fish",      beh:"surface",      desc:"Fantail males glow at the surface. Easy and colorful." },
  dwarf_gourami:  { name:"Dwarf Gourami",       price:9,  sell:4,  yMin:.04, yMax:.50, size:24, speed:3800, cat:"fish",      beh:"solo",         desc:"Labyrinth fish. Breathes air at surface. Vivid." },
  otocinclus:     { name:"Otocinclus",          price:6,  sell:3,  yMin:.08, yMax:.92, size:20, speed:3200, cat:"fish",      beh:"glass",        desc:"Glass-grazer. Suctions on every surface." },
  kuhli_loach:    { name:"Kuhli Loach",         price:5,  sell:2,  yMin:.87, yMax:.92, size:42, speed:3800, cat:"fish",      beh:"bottom",       desc:"Sinuous banded substrate explorer." },
  bristlenose:    { name:"Bristlenose Pleco",   price:10, sell:5,  yMin:.72, yMax:.96, size:30, speed:6800, cat:"fish",      beh:"glass",        desc:"Bristled snout. Methodical glass cleaner." },
  adf:            { name:"Dwarf Frog",          price:8,  sell:4,  yMin:.55, yMax:.93, size:18, speed:5000, cat:"amphibian", beh:"slow",         desc:"Fully aquatic. Floats then darts to surface." },
  axolotl:        { name:"Axolotl",             price:22, sell:10, yMin:.60, yMax:.95, size:38, speed:5500, cat:"amphibian", beh:"slow",         desc:"Feathery gills, permanent larval state. Enchanting." },
  nerite_snail:   { name:"Nerite Snail",        price:5,  sell:2,  yMin:.87, yMax:.91, size:14, speed:7000, cat:"snail",     beh:"bottom",       desc:"Tiger-striped algae machine." },
  trumpet_snail:  { name:"Trumpet Snail",       price:2,  sell:1,  yMin:.88, yMax:.93, size:11, speed:8500, cat:"snail",     beh:"bottom",       desc:"Burrowing conical shell. Aerates substrate." },
  apple_snail:    { name:"Apple Snail",         price:7,  sell:3,  yMin:.72, yMax:.91, size:18, speed:6000, cat:"snail",     beh:"bottom",       desc:"Round golden globe. Climbs glass at night." },
  assassin_snail: { name:"Assassin Snail",      price:4,  sell:2,  yMin:.87, yMax:.91, size:13, speed:8500, cat:"snail",     beh:"bottom",       desc:"Yellow-brown cone. Hunts pest snails." },
};

/* â”€â”€â”€ FISH GROWTH â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var STAGE_SCALE = [0.38, 0.64, 1.0];
var STAGE_LABEL = ["Baby", "Juv.", "Adult"];
function getStage(age) {
  if (age >= 9) return 2;
  if (age >= 4) return 1;
  return 0;
}

/* â”€â”€â”€ PLANTS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var PLANTS = {
  dwarf_tears:   { name:"Dwarf Baby Tears",    layer:"carpet", price:8,  sell:3, spread:true,  desc:"Dense emerald lawn." },
  monte_carlo:   { name:"Monte Carlo",          layer:"carpet", price:7,  sell:3, spread:true,  desc:"Larger carpet, easier than baby tears." },
  java_moss:     { name:"Java Moss",            layer:"carpet", price:5,  sell:2, spread:true,  desc:"Feathery. Attaches to anything." },
  staurogyne:    { name:"Staurogyne repens",    layer:"carpet", price:10, sell:4, spread:true,  desc:"Bushy low carpet. Deep green." },
  dwarf_sag:     { name:"Dwarf Sagittaria",     layer:"carpet", price:6,  sell:2, spread:true,  desc:"Grass blades spread by runners." },
  anubias:       { name:"Anubias Nana",         layer:"mid",    price:12, sell:5, spread:false, desc:"Thick waxy rhizome. Indestructible." },
  java_fern:     { name:"Java Fern",            layer:"mid",    price:10, sell:4, spread:false, desc:"Long fronds. Plantlets on tips." },
  buce:          { name:"Bucephalandra",         layer:"mid",    price:15, sell:6, spread:false, desc:"Iridescent wavy leaves." },
  crypt:         { name:"Cryptocoryne wendtii", layer:"mid",    price:9,  sell:4, spread:false, desc:"Wavy leaves. Melts then rebounds." },
  vallisneria:   { name:"Vallisneria",           layer:"back",   price:6,  sell:2, spread:true,  desc:"Ribbon grass sways in current." },
  amazon_sword:  { name:"Amazon Sword",          layer:"back",   price:9,  sell:4, spread:false, desc:"Large bold leaves. Classic centerpiece." },
  hornwort:      { name:"Hornwort",              layer:"back",   price:5,  sell:2, spread:true,  desc:"Feathery stems absorb nutrients." },
  rotala:        { name:"Rotala rotundifolia",   layer:"back",   price:8,  sell:3, spread:true,  desc:"Stems flush red under strong light." },
  ludwigia:      { name:"Ludwigia repens",       layer:"back",   price:8,  sell:3, spread:false, desc:"Red undersides, green tops." },
  frogbit:       { name:"Amazon Frogbit",        layer:"float",  price:5,  sell:2, spread:true,  desc:"Round rosettes shade the tank." },
  duckweed:      { name:"Duckweed",              layer:"float",  price:3,  sell:1, spread:true,  desc:"Tiny bright-green discs. Fast." },
  water_lettuce: { name:"Water Lettuce",         layer:"float",  price:7,  sell:3, spread:false, desc:"Ribbed rosette with dangling roots." },
  salvinia:      { name:"Salvinia natans",       layer:"float",  price:5,  sell:2, spread:true,  desc:"Furry paired leaves. Dense cover." },
};
var PLANT_LAYERS = ["carpet","mid","back","float"];
var LAYER_LABEL = { carpet:"ðŸŒ¿ Carpet", mid:"ðŸŒ± Midground", back:"ðŸŒ¾ Background", float:"ðŸ€ Floating" };

/* â”€â”€â”€ DECOS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var DECOS = {
  bubbler:   { name:"Air Bubbler",    price:8,  sell:3, desc:"Produces fine rising bubbles." },
  castle:    { name:"Resin Castle",   price:14, sell:5, desc:"Medieval fortress with archway." },
  chest:     { name:"Treasure Chest", price:10, sell:4, desc:"Opens slowly in the current." },
  driftwood: { name:"Driftwood",      price:16, sell:6, desc:"Natural wood. Loved by plecos." },
  rocks:     { name:"Rock Formation", price:12, sell:4, desc:"Stacked stones with cave opening." },
  skull:     { name:"Pirate Skull",   price:8,  sell:3, desc:"Classic skull with cracked finish." },
  column:    { name:"Ruins Column",   price:14, sell:5, desc:"Ancient mossy column fragment." },
  crystal:   { name:"Crystal Cave",   price:18, sell:7, desc:"Purple amethyst cluster." },
};

/* â”€â”€â”€ CSS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var CSS = [
  "@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Lato:wght@300;400;700&display=swap');",
  "*{box-sizing:border-box;margin:0;padding:0;}",
  "::-webkit-scrollbar{width:4px;}::-webkit-scrollbar-thumb{background:rgba(200,135,60,0.4);border-radius:2px;}",
  "@keyframes bubUp{0%{transform:translateY(0);opacity:0.6}100%{transform:translateY(-320px);opacity:0}}",
  "@keyframes swayA{0%,100%{transform:rotate(-2.8deg)}50%{transform:rotate(2.8deg)}}",
  "@keyframes swayB{0%,100%{transform:rotate(2.2deg)}50%{transform:rotate(-3.4deg)}}",
  "@keyframes swayC{0%,100%{transform:rotate(-1.8deg)}50%{transform:rotate(3.4deg)}}",
  "@keyframes swayD{0%,100%{transform:rotate(3.2deg)}50%{transform:rotate(-2deg)}}",
  "@keyframes causticA{0%,100%{transform:translate(0,0)}50%{transform:translate(18px,8px)}}",
  "@keyframes causticB{0%,100%{transform:translate(0,0)}50%{transform:translate(-14px,-9px)}}",
  "@keyframes lray{0%,100%{opacity:0.05}50%{opacity:0.13}}",
  "@keyframes slideUp{from{transform:translateY(55px);opacity:0}to{transform:translateY(0);opacity:1}}",
  "@keyframes heartbeat{0%,100%{transform:scale(1)}50%{transform:scale(1.04)}}",
  "@keyframes coinPop{0%{transform:translateY(0);opacity:1}100%{transform:translateY(-28px);opacity:0}}",
  "@keyframes ripple{0%{transform:translate(-50%,-50%) scale(0.1);opacity:0.8}100%{transform:translate(-50%,-50%) scale(1);opacity:0}}",
  "@keyframes plantPop{0%{transform:scale(0.8);opacity:0}100%{transform:scale(1);opacity:1}}",
  "@keyframes babyBurst{0%{transform:scale(0.5);opacity:0}60%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}",
  ".slide-up{animation:slideUp 0.33s cubic-bezier(0.22,1,0.36,1) forwards;}",
  ".plant-pop{animation:plantPop 0.2s ease forwards;}",
  "button{font-family:'Lato',sans-serif;}",
  ".pm-eco .amb,.pm-rest .amb{animation-play-state:paused !important;}",
  ".pm-eco .bub,.pm-rest .bub{display:none;}",
].join("\n");

/* â”€â”€â”€ FISH SVGs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function FishShrimp(props) {
  var size = props.size || 16; var flip = props.flip; var color = props.color || "red";
  var sc = SCOLS[color] || SCOLS.red;
  var uid = "sg" + color;
  var W2 = size * 2.8; var H = size;
  return (
    <svg width={W2} height={H} viewBox="0 0 56 20" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><linearGradient id={uid} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor={sc.h}/><stop offset="55%" stopColor={sc.f}/><stop offset="100%" stopColor={sc.d}/>
      </linearGradient></defs>
      <line x1="44" y1="7" x2="57" y2="1" stroke={sc.f} strokeWidth="0.75" opacity="0.82"/>
      <line x1="44" y1="7" x2="59" y2="5" stroke={sc.f} strokeWidth="0.75" opacity="0.78"/>
      <path d="M10,11 Q19,4 31,8 Q39,10 43,7.5 Q46,5 44,9 Q42,13 39,11 Q29,16 19,17 Q11,16 8,13 Z" fill={"url(#" + uid + ")"}/>
      <ellipse cx="31" cy="8" rx="8" ry="3.5" fill="rgba(255,255,255,0.2)" transform="rotate(-8,31,8)"/>
      <path d="M9,12 L1,5.5 L4,12 L1,18 Z" fill={sc.f} opacity="0.9"/>
      <circle cx="43" cy="8" r="2.1" fill="#080000"/>
      <circle cx="43.6" cy="7.4" r="0.55" fill="rgba(255,255,255,0.8)"/>
    </svg>
  );
}
function FishAmano(props) {
  var size = props.size || 22; var flip = props.flip;
  return (
    <svg width={size*2.8} height={size} viewBox="0 0 62 22" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <defs><linearGradient id="amg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="rgba(210,220,210,0.92)"/><stop offset="100%" stopColor="rgba(158,175,162,0.88)"/>
      </linearGradient></defs>
      <line x1="48" y1="8" x2="63" y2="1" stroke="#9AB0A0" strokeWidth="0.8" opacity="0.8"/>
      <line x1="48" y1="8" x2="65" y2="6" stroke="#9AB0A0" strokeWidth="0.8" opacity="0.78"/>
      <path d="M10,12 Q21,4 35,9 Q45,11 48,8.5 Q51,6 49,10 Q47,14 43,12 Q31,18 21,19 Q11,17 8,13 Z" fill="url(#amg)"/>
      <path d="M9,12 L1,6 L4,12 L1,18 Z" fill="#8AAA94" opacity="0.9"/>
      <circle cx="47" cy="9" r="2.2" fill="#080A08"/>
      <circle cx="47.6" cy="8.3" r="0.6" fill="rgba(255,255,255,0.78)"/>
    </svg>
  );
}
function FishVampire(props) {
  var size = props.size || 28; var flip = props.flip;
  return (
    <svg width={size*2.5} height={size} viewBox="0 0 70 26" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><linearGradient id="vsg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6888B8"/><stop offset="55%" stopColor="#4A6898"/><stop offset="100%" stopColor="#2A4878"/>
      </linearGradient></defs>
      <line x1="54" y1="9" x2="67" y2="2" stroke="#6888B8" strokeWidth="0.9" opacity="0.8"/>
      <line x1="54" y1="9" x2="69" y2="7" stroke="#6888B8" strokeWidth="0.9" opacity="0.78"/>
      <line x1="10" y1="12" x2="2" y2="1" stroke="#8AAAD8" strokeWidth="0.7" opacity="0.6"/>
      <line x1="10" y1="12" x2="6" y2="0" stroke="#8AAAD8" strokeWidth="0.7" opacity="0.6"/>
      <line x1="10" y1="12" x2="10" y2="-2" stroke="#8AAAD8" strokeWidth="0.7" opacity="0.6"/>
      <line x1="10" y1="12" x2="14" y2="0" stroke="#8AAAD8" strokeWidth="0.7" opacity="0.6"/>
      <line x1="10" y1="12" x2="18" y2="1" stroke="#8AAAD8" strokeWidth="0.7" opacity="0.6"/>
      <path d="M12,13 Q22,5 38,10 Q50,12 52,9.5 Q55,7 53,11 Q51,15 47,13 Q35,19 24,20 Q13,18 10,14 Z" fill="url(#vsg)"/>
      <path d="M10,13 L2,7 L5,13 L2,19 Z" fill="#5878A8" opacity="0.88"/>
      <circle cx="52" cy="10" r="2.4" fill="#080C18"/>
      <circle cx="52.6" cy="9.3" r="0.65" fill="rgba(255,255,255,0.75)"/>
    </svg>
  );
}
function FishNeon(props) {
  var size = props.size || 17; var flip = props.flip;
  return (
    <svg width={size*2.6} height={size} viewBox="0 0 44 17" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><clipPath id="neBody"><path d="M8,8.5 C8,5.5 16,3.6 26,3.8 C34,4 39,6 41.5,8.3 C39,10.8 33,12.6 26,12.8 C16,13 8,11.5 8,8.5 Z"/></clipPath></defs>
      <path d="M9,8.5 L1.5,3.5 C3,6.5 3,10.5 1.5,13.5 Z" fill="rgba(190,205,200,0.35)"/>
      <path d="M19,4.6 L22.5,0.8 L25.5,4.2 Z" fill="rgba(190,205,200,0.35)"/>
      <path d="M17,12.2 L20,15.6 L24,12.6 Z" fill="rgba(220,230,230,0.35)"/>
      <g clipPath="url(#neBody)">
        <rect x="6" y="0" width="40" height="17" fill="#8e9c8c"/>
        <rect x="6" y="0" width="40" height="6" fill="#56634f"/>
        <path d="M6,9 L29,9.4 C27,12.5 18,13.6 6,12.5 Z" fill="#e3262c"/>
        <ellipse cx="33" cy="11.2" rx="7.5" ry="2" fill="rgba(240,245,248,0.75)"/>
        <path d="M10,7.6 C18,6.4 28,6.2 38,7.4" stroke="rgba(30,230,255,0.35)" strokeWidth="3.6" fill="none"/>
        <path d="M10,7.6 C18,6.4 28,6.2 38,7.4" stroke="#22e6ff" strokeWidth="1.7" fill="none"/>
      </g>
      <circle cx="37.2" cy="7.6" r="1.7" fill="#06090a"/><circle cx="37.2" cy="7.6" r="1.7" fill="none" stroke="#9fc8d8" strokeWidth="0.5"/><circle cx="37.8" cy="7.1" r="0.5" fill="#fff"/>
    </svg>
  );
}
function FishCardinal(props) {
  var size = props.size || 18; var flip = props.flip;
  return (
    <svg width={size*2.3} height={size} viewBox="0 0 41 19" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="21" cy="9.5" rx="14" ry="7" fill="#1A2A18"/>
      <path d="M6,8.5 Q21,4.5 36,8" stroke="rgba(0,200,255,0.3)" strokeWidth="5" fill="none"/>
      <path d="M6,8.5 Q21,4.5 36,8" stroke="#00C8FF" strokeWidth="2.2" fill="none" opacity="0.95"/>
      <ellipse cx="21" cy="13" rx="15" ry="5" fill="#D82020" opacity="0.92"/>
      <path d="M6,9.5 L0,4.5 L3,9.5 L0,14.5 Z" fill="#142015" opacity="0.88"/>
      <circle cx="33" cy="9" r="2.1" fill="#040806"/>
      <circle cx="33.6" cy="8.3" r="0.62" fill="rgba(255,255,255,0.88)"/>
    </svg>
  );
}
function FishEmber(props) {
  var size = props.size || 12; var flip = props.flip;
  return (
    <svg width={size*2} height={size} viewBox="0 0 30 15" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><clipPath id="emBody"><path d="M7,7.5 C7,4.5 13,2.6 20,2.8 C25,3 28,5.2 29,7.4 C28,9.6 25,11.8 20,12.1 C13,12.4 7,10.5 7,7.5 Z"/></clipPath></defs>
      <path d="M8,7.5 L1.5,3 C2.6,6 2.6,9 1.5,12 Z" fill="rgba(255,110,40,0.55)"/>
      <path d="M15,3.4 L17.5,0.6 L20,3.2 Z" fill="rgba(255,120,50,0.55)"/>
      <path d="M13,11.6 L15,14.4 L19,11.8 Z" fill="rgba(255,100,40,0.5)"/><path d="M13,11.6 L15,14.4" stroke="#1a0a05" strokeWidth="0.6"/>
      <g clipPath="url(#emBody)">
        <rect x="5" y="0" width="30" height="15" fill="#ff7428"/>
        <rect x="5" y="0" width="30" height="5" fill="#e0561a"/>
        <ellipse cx="21" cy="10.2" rx="7" ry="2" fill="rgba(255,190,120,0.6)"/>
        <ellipse cx="19" cy="5.8" rx="6" ry="1.2" fill="rgba(255,255,255,0.18)"/>
      </g>
      <circle cx="25.2" cy="6.8" r="1.4" fill="#120502"/><circle cx="25.2" cy="6.8" r="1.4" fill="none" stroke="#ff9a50" strokeWidth="0.5"/><circle cx="25.7" cy="6.4" r="0.45" fill="#fff"/>
    </svg>
  );
}
function FishRummy(props) {
  var size = props.size || 19; var flip = props.flip;
  return (
    <svg width={size*2.4} height={size} viewBox="0 0 46 20" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="25" cy="10" rx="15" ry="7.5" fill="#C8C8C0"/>
      <ellipse cx="38" cy="9.5" rx="8" ry="6.5" fill="#E02828"/>
      <path d="M6,9 L0,4.5 L2.5,9 L0,13.5 Z" fill="#B0B0A8" opacity="0.85"/>
      <circle cx="41" cy="8" r="2" fill="#080400"/>
      <circle cx="41.6" cy="7.4" r="0.6" fill="rgba(255,255,255,0.88)"/>
    </svg>
  );
}
function FishHarlequin(props) {
  var size = props.size || 19; var flip = props.flip;
  return (
    <svg width={size*2.2} height={size} viewBox="0 0 42 20" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="23" cy="10" rx="15" ry="7.5" fill="#D86030"/>
      <path d="M8,9 Q14,4 22,8 L22,14 Q14,16 8,11 Z" fill="#1A1A18" opacity="0.88"/>
      <path d="M6,8.5 L0,4 L2.5,8.5 L0,13 Z" fill="#C05028" opacity="0.85"/>
      <circle cx="34.5" cy="9.5" r="2" fill="#080400"/>
      <circle cx="35.1" cy="8.9" r="0.6" fill="rgba(255,255,255,0.85)"/>
    </svg>
  );
}
function FishZebra(props) {
  var size = props.size || 17; var flip = props.flip;
  return (
    <svg width={size*2.4} height={size} viewBox="0 0 41 17" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="22" cy="8.5" rx="15" ry="6.5" fill="#D8C890"/>
      <line x1="5" y1="6" x2="38" y2="6" stroke="#2848B0" strokeWidth="1.6" opacity="0.85"/>
      <line x1="5" y1="8.5" x2="38" y2="8.5" stroke="#3860C8" strokeWidth="1.4" opacity="0.82"/>
      <line x1="5" y1="11" x2="38" y2="11" stroke="#2848B0" strokeWidth="1.4" opacity="0.78"/>
      <line x1="5" y1="13.5" x2="38" y2="13.5" stroke="#3860C8" strokeWidth="1.2" opacity="0.72"/>
      <path d="M5,8.5 L0,4 L2.5,8.5 L0,13 Z" fill="#C8A870" opacity="0.88"/>
      <circle cx="33" cy="8" r="2" fill="#080400"/>
      <circle cx="33.5" cy="7.5" r="0.58" fill="rgba(255,255,255,0.88)"/>
    </svg>
  );
}
function FishCherryBarb(props) {
  var size = props.size || 17; var flip = props.flip;
  return (
    <svg width={size*2.4} height={size} viewBox="0 0 41 17" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="22" cy="9" rx="15" ry="6.5" fill="#C02828"/>
      <ellipse cx="24" cy="7.5" rx="9.5" ry="4" fill="rgba(255,80,80,0.28)"/>
      <path d="M5,9 L0,4.5 L2.5,9 L0,13.5 Z" fill="#A82020" opacity="0.85"/>
      <circle cx="35" cy="8.5" r="2" fill="#080400"/>
      <circle cx="35.5" cy="8" r="0.58" fill="rgba(255,255,255,0.88)"/>
    </svg>
  );
}
function FishCorydoras(props) {
  // color "albino" draws Kenya's albino corys; default is peppered.
  var size = props.size || 22; var flip = props.flip; var albino = props.color === "albino";
  var body = albino ? "#f2d7ca" : "#9c8b68"; var back = albino ? "#e3b9a7" : "#6f6248";
  var belly = albino ? "#fbefe8" : "#d9c9a2"; var fin = albino ? "rgba(245,200,190,0.55)" : "rgba(150,135,105,0.6)";
  var eye = albino ? "#c3263c" : "#141008";
  var spots = [[16,13,1.4],[22,12,1.1],[28,13.5,1.5],[34,12.5,1.2],[19,17,1.2],[26,18,1],[31,17.5,1.3],[37,16.5,1]];
  return (
    <svg width={size*2} height={size*1.17} viewBox="0 0 48 28" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><clipPath id={albino?"coBodyA":"coBodyP"}><path d="M8,17.5 C8,12.5 14,9.2 24,8.6 C33,8.1 40,10 45,14.5 C46.5,17.5 44.5,21 40,22.2 L14,23.2 C10,22.8 8,20.5 8,17.5 Z"/></clipPath></defs>
      <path d="M9.5,17 L2,10.5 L5.5,17 L2,23.5 Z" fill={fin}/>
      <path d="M21,9.2 L24.5,1.5 C27,3.5 30,6.5 31,9 Z" fill={fin}/><path d="M21.5,9 L24.5,1.5" stroke={back} strokeWidth="1"/>
      <path d="M12,10.8 L14,8 L16,10.4 Z" fill={fin}/>
      <g clipPath={albino?"url(#coBodyA)":"url(#coBodyP)"}>
        <rect x="6" y="6" width="42" height="20" fill={body}/>
        <rect x="6" y="6" width="42" height="7" fill={back}/>
        <rect x="6" y="19" width="42" height="6" fill={belly}/>
        <path d="M10,16 C20,14.5 32,14.3 44,15.5" stroke={albino?"rgba(200,130,115,0.45)":"rgba(60,50,35,0.55)"} strokeWidth="0.8" fill="none"/>
        {!albino && spots.map(function(p,i){ return <circle key={i} cx={p[0]} cy={p[1]} r={p[2]} fill="#3a3020" opacity="0.8"/>; })}
        <ellipse cx="30" cy="11" rx="10" ry="1.6" fill="rgba(255,255,255,0.2)"/>
      </g>
      <path d="M31,19.5 L25.5,25.5 L34,21.5 Z" fill={fin}/>
      <path d="M44.5,19.5 L47.5,21.5 M44,20.5 L46.5,23" stroke={albino?"#e7b8a8":"#8a7a5a"} strokeWidth="0.6"/>
      <circle cx="39.8" cy="12.6" r="2.4" fill={eye}/><circle cx="40.5" cy="11.9" r="0.7" fill="rgba(255,255,255,0.85)"/>
    </svg>
  );
}
function FishGuppy(props) {
  var size = props.size || 19; var flip = props.flip;
  return (
    <svg width={size*2.6} height={size} viewBox="0 0 49 22" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <path d="M4,10 L0,2 L2,10 L0,18 L4,10 Z" fill="#E08028" opacity="0.88"/>
      <ellipse cx="27" cy="11" rx="17" ry="7.5" fill="#D07030"/>
      <ellipse cx="29" cy="9.5" rx="11" ry="4.5" fill="rgba(255,180,80,0.3)"/>
      <path d="M23,3 Q29,1 35,4 L33,8 L24,8 Z" fill="#E08838" opacity="0.7"/>
      <circle cx="41" cy="8.5" r="2" fill="#080400"/>
      <circle cx="41.5" cy="7.9" r="0.58" fill="rgba(255,255,255,0.88)"/>
    </svg>
  );
}
function FishBetta(props) {
  var size = props.size || 26; var flip = props.flip;
  return (
    <svg width={size*3.2} height={size} viewBox="0 0 83 28" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs>
        <linearGradient id="betg" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4828B8"/><stop offset="100%" stopColor="#7848D8"/>
        </linearGradient>
        <linearGradient id="bett" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#6848D0"/><stop offset="100%" stopColor="#3020A0"/>
        </linearGradient>
      </defs>
      <path d="M28,14 Q15,2 0,0 Q6,9 10,14 Q6,19 0,28 Q15,26 28,14 Z" fill="url(#bett)" opacity="0.94"/>
      <path d="M34,17 Q38,24 46,28 Q54,30 62,27 L62,21 Z" fill="#4828B8" opacity="0.82"/>
      <path d="M34,11 Q42,3 50,1 Q58,0 64,4 Q66,8 66,11 L60,11 Z" fill="#5838C8" opacity="0.86"/>
      <ellipse cx="50" cy="14" rx="16" ry="9.5" fill="url(#betg)"/>
      <ellipse cx="50" cy="12" rx="11" ry="6" fill="rgba(200,160,255,0.2)"/>
      <path d="M60,11 Q70,9 72,14 Q70,18 60,17 Z" fill="#5838C8"/>
      <path d="M70,12.5 Q74,10.5 76,14 Q74,17 70,15.5 Z" fill="#4828B0"/>
      <circle cx="67" cy="13" r="2.6" fill="#0A0608"/>
      <circle cx="67.7" cy="12.3" r="0.72" fill="rgba(255,255,255,0.82)"/>
    </svg>
  );
}
function FishAngelfish(props) {
  var size = props.size || 34; var flip = props.flip;
  return (
    <svg width={size*1.4} height={size*2.1} viewBox="0 0 48 72" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><linearGradient id="ang" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#B0A888"/><stop offset="48%" stopColor="#D8D0B0"/><stop offset="100%" stopColor="#B0A888"/>
      </linearGradient></defs>
      <path d="M24,56 L8,68 L18,56 L8,44 Z" fill="#A09878" opacity="0.82"/>
      <ellipse cx="29" cy="42" rx="15" ry="19" fill="url(#ang)"/>
      <line x1="29" y1="24" x2="27" y2="62" stroke="#2A2018" strokeWidth="3.2" opacity="0.58"/>
      <line x1="21" y1="28" x2="20" y2="60" stroke="#2A2018" strokeWidth="2.6" opacity="0.48"/>
      <line x1="37" y1="28" x2="39" y2="60" stroke="#2A2018" strokeWidth="2.6" opacity="0.48"/>
      <path d="M17,27 Q21,13 26,7 Q29,3 32,7 Q35,13 39,27 Z" fill="#A09878" opacity="0.88"/>
      <path d="M15,56 Q19,66 24,70 Q27,72 30,70 Q35,66 39,56 Z" fill="#A09878" opacity="0.85"/>
      <path d="M21,50 Q15,60 9,70 Q13,66 19,68 L23,56 Z" fill="#B0A888" opacity="0.7"/>
      <path d="M35,50 Q41,60 45,70 Q41,66 37,68 L33,56 Z" fill="#B0A888" opacity="0.7"/>
      <circle cx="39" cy="39" r="3.2" fill="#0A0806"/>
      <circle cx="39.8" cy="38.2" r="0.88" fill="rgba(255,255,255,0.82)"/>
    </svg>
  );
}
function FishGoldfish(props) {
  var size = props.size || 28; var flip = props.flip;
  return (
    <svg width={size*2.2} height={size} viewBox="0 0 62 30" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><linearGradient id="gfg" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#E88820"/><stop offset="50%" stopColor="#F8B840"/><stop offset="100%" stopColor="#D87018"/>
      </linearGradient></defs>
      <path d="M8,15 L0,4 L4,15 L0,26 L8,15 Z" fill="#E88820" opacity="0.88"/>
      <path d="M8,13 L1,5 L5,13 L1,21 Z" fill="#D87018" opacity="0.5"/>
      <path d="M28,4 Q36,0 44,4 L44,10 L28,10 Z" fill="#F0A030" opacity="0.8"/>
      <ellipse cx="33" cy="17" rx="22" ry="14" fill="url(#gfg)"/>
      <ellipse cx="32" cy="14" rx="14" ry="8" fill="rgba(255,220,100,0.3)"/>
      <path d="M26,5 Q32,1 38,5 Q36,9 30,10 L26,9 Z" fill="#E89830" opacity="0.78"/>
      <circle cx="50" cy="14.5" r="3.5" fill="#0A0600"/>
      <circle cx="50.7" cy="13.7" r="0.9" fill="rgba(255,255,255,0.82)"/>
    </svg>
  );
}
function FishRam(props) {
  var size = props.size || 22; var flip = props.flip;
  return (
    <svg width={size*2} height={size} viewBox="0 0 44 24" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <defs><linearGradient id="ramg" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#8090D0"/><stop offset="40%" stopColor="#B0C0E8"/><stop offset="100%" stopColor="#7080C0"/>
      </linearGradient></defs>
      <ellipse cx="24" cy="13" rx="18" ry="10" fill="url(#ramg)"/>
      <circle cx="18" cy="11" r="1.5" fill="#4060FF" opacity="0.5"/>
      <circle cx="22" cy="9.5" r="1.5" fill="#4060FF" opacity="0.5"/>
      <circle cx="26" cy="9" r="1.5" fill="#4060FF" opacity="0.5"/>
      <circle cx="30" cy="9.5" r="1.5" fill="#4060FF" opacity="0.5"/>
      <circle cx="34" cy="11" r="1.5" fill="#4060FF" opacity="0.5"/>
      <path d="M12,3 Q22,0 32,4 L30,8 L13,8 Z" fill="#C04030" opacity="0.78"/>
      <path d="M6,13 L0,7 L3,13 L0,19 Z" fill="#C04030" opacity="0.88"/>
      <circle cx="36.5" cy="11" r="2.8" fill="#0A0810"/>
      <circle cx="37.2" cy="10.3" r="0.75" fill="rgba(255,255,255,0.82)"/>
    </svg>
  );
}
function FishPeaPuffer(props) {
  var size = props.size || 14; var flip = props.flip;
  return (
    <svg width={size*1.9} height={size} viewBox="0 0 27 17" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="13.5" cy="9" rx="11" ry="9" fill="#A8C030"/>
      <ellipse cx="12.5" cy="7.5" rx="7.5" ry="6" fill="rgba(200,220,80,0.32)"/>
      <circle cx="9" cy="7.5" r="1.4" fill="#2A3808" opacity="0.68"/>
      <circle cx="13" cy="10.5" r="1.7" fill="#2A3808" opacity="0.68"/>
      <circle cx="7.5" cy="11" r="1.3" fill="#2A3808" opacity="0.68"/>
      <circle cx="15" cy="6.5" r="1.1" fill="#2A3808" opacity="0.68"/>
      <path d="M21.5,8.5 L25,6 L23.5,8.5 L25,11 Z" fill="#88A828" opacity="0.8"/>
      <circle cx="21.5" cy="8" r="3" fill="#0A0C04"/>
      <circle cx="22.2" cy="7.3" r="0.78" fill="rgba(255,255,255,0.88)"/>
    </svg>
  );
}
function FishGourami(props) {
  // Male dwarf gourami: deep oval body, slanted turquoise bars kept inside the
  // body outline, blue throat, long low dorsal and anal fins, fan tail and
  // thread-like pelvic feelers.
  var size = props.size || 24; var flip = props.flip;
  var bars = [19,24.5,30,35.5,41];
  return (
    <svg width={size*2.3} height={size*1.3} viewBox="0 0 60 34" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><clipPath id="dgBody"><path d="M14,17 C14,9 25,4.5 37,5 C46,5.5 53,10 55,16 C54,21.5 47,26 37,27 C25,28 14,25 14,17 Z"/></clipPath></defs>
      <path d="M15,16 C10,10 4,8.5 1.5,10.5 C3,14.5 3,19.5 1.5,23.5 C4,25.5 10,24 15,18 Z" fill="#d9542e" opacity="0.82"/>
      <path d="M4,12 L12,16 M3.5,17 L12,17 M4,22 L12,18" stroke="#3d7fd8" strokeWidth="0.9" opacity="0.55"/>
      <path d="M21,8.5 C26,2 38,0.5 47,5.5 L45,8 C38,5.5 29,6 21,10.5 Z" fill="#3a78d0" opacity="0.82"/>
      <circle cx="30" cy="5" r="0.8" fill="#e0582a" opacity="0.8"/><circle cx="36" cy="3.6" r="0.8" fill="#e0582a" opacity="0.8"/><circle cx="41" cy="4" r="0.7" fill="#e0582a" opacity="0.8"/>
      <path d="M17,23 C22,31 37,33 47,25 L45,23.5 C37,28.5 26,28 17,21 Z" fill="#d9542e" opacity="0.82"/>
      <path d="M17.5,23.5 C22,31 37,33 47,25" stroke="#4a8be0" strokeWidth="0.9" fill="none" opacity="0.8"/>
      <g clipPath="url(#dgBody)">
        <rect x="10" y="0" width="50" height="34" fill="#e0582a"/>
        {bars.map(function(x){ return <path key={x} d={"M"+x+",3 L"+(x+2.6)+",3 L"+(x-2.4)+",31 L"+(x-5)+",31 Z"} fill="#3f86da" opacity="0.85"/>; })}
        <ellipse cx="45" cy="23" rx="10" ry="5.5" fill="#3a6fd6" opacity="0.9"/>
        <ellipse cx="34" cy="6" rx="22" ry="4" fill="rgba(0,0,0,0.13)"/>
        <ellipse cx="38" cy="11" rx="11" ry="2.6" fill="rgba(255,255,255,0.16)"/>
      </g>
      <path d="M45,24 C40,29 35,32 30,34" stroke="#e8743c" strokeWidth="0.7" fill="none"/>
      <path d="M45.5,24 C42,30 39,33 36,34.5" stroke="#e8743c" strokeWidth="0.6" fill="none" opacity="0.8"/>
      <path d="M41,17 L36,21 L42,19.5 Z" fill="rgba(240,150,110,0.5)"/>
      <circle cx="49" cy="14" r="2.5" fill="#160804"/><circle cx="49" cy="14" r="2.5" fill="none" stroke="#b9572c" strokeWidth="0.8"/><circle cx="49.8" cy="13.2" r="0.7" fill="rgba(255,255,255,0.85)"/>
      <path d="M54.6,15.8 L55.6,16.6" stroke="#7a2a14" strokeWidth="0.7"/>
    </svg>
  );
}
function FishOtoclincus(props) {
  var size = props.size || 20; var flip = props.flip;
  return (
    <svg width={size*2.4} height={size} viewBox="0 0 44 18" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><clipPath id="otBody"><path d="M7,10 C7,7.2 14,5.4 24,5.4 C33,5.4 39,7.2 42,9.6 C40.5,12.6 34,14 24,14 C14,14 7,12.8 7,10 Z"/></clipPath></defs>
      <path d="M8,10 L1.5,5.2 C2.6,8 2.6,12 1.5,14.8 Z" fill="rgba(160,140,100,0.65)"/>
      <path d="M18,5.8 L21,1.8 L24.5,5.6 Z" fill="rgba(170,150,110,0.6)"/>
      <g clipPath="url(#otBody)">
        <rect x="5" y="3" width="40" height="13" fill="#bfae86"/>
        <rect x="5" y="3" width="40" height="4.6" fill="#8a7754"/>
        <circle cx="16" cy="6.5" r="1.2" fill="#6e5c3e"/><circle cx="25" cy="6" r="1.4" fill="#6e5c3e"/><circle cx="32" cy="6.8" r="1" fill="#6e5c3e"/>
        <path d="M8,10 C18,9.2 30,9.2 41,9.8" stroke="#2c2116" strokeWidth="2.2" fill="none"/>
        <rect x="5" y="11.6" width="40" height="4" fill="#e6dcc4"/>
      </g>
      <circle cx="5" cy="10" r="1.5" fill="#2c2116"/>
      <circle cx="41" cy="11.4" r="1.5" fill="#6b5a40"/>
      <circle cx="36.5" cy="8.4" r="1.5" fill="#0c0904"/><circle cx="37" cy="8" r="0.45" fill="rgba(255,255,255,0.8)"/>
    </svg>
  );
}
function FishKuhli(props) {
  var size = props.size || 42; var flip = props.flip;
  var bands = [0,1,2,3,4,5,6,7,8,9,10,11];
  return (
    <svg width={size*2.9} height={size*0.53} viewBox="0 0 120 22" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><clipPath id="kuBody"><path d="M117,10.5 C114,7.2 106,7.4 96,8.6 C80,10.4 64,7.6 48,8.8 C32,10 18,8.4 7,10 C5,10.6 5,12.6 7,13.2 C18,14.8 32,13.4 48,14.2 C64,15 80,12.6 96,13.6 C106,14.2 114,14 117,12.6 C118,11.9 118,11.2 117,10.5 Z"/></clipPath></defs>
      <path d="M8,11.6 C4,8.5 1.5,9 0.8,11.6 C1.5,14.2 4,14.7 8,11.6 Z" fill="rgba(220,150,70,0.6)"/>
      <g clipPath="url(#kuBody)">
        <rect x="0" y="0" width="120" height="22" fill="#e4a146"/>
        <rect x="0" y="12.6" width="120" height="6" fill="#f3d08a"/>
        {bands.map(function(i){ var x = 12+i*8.6; return <path key={i} d={"M"+x+",4 L"+(x+4.2)+",4 L"+(x+3.2)+",13.2 L"+(x-0.4)+",13.6 Z"} fill="#3b2412"/>; })}
        <ellipse cx="60" cy="9.6" rx="55" ry="0.9" fill="rgba(255,255,255,0.18)"/>
      </g>
      <path d="M117.5,12.4 L120,13.8 M117,12.8 L119,15" stroke="#c88a40" strokeWidth="0.5"/>
      <circle cx="113" cy="10" r="1.1" fill="#120a04"/>
    </svg>
  );
}
function FishBristlenose(props) {
  var size = props.size || 30; var flip = props.flip;
  return (
    <svg width={size*2.2} height={size} viewBox="0 0 66 34" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="34" cy="21" rx="28" ry="13" fill="#5A4A2A"/>
      <ellipse cx="34" cy="27" rx="24" ry="8.5" fill="#8A7848" opacity="0.5"/>
      <ellipse cx="10" cy="17" rx="4.5" ry="4" fill="#4A3820" opacity="0.58"/>
      <ellipse cx="18" cy="13" rx="4.5" ry="4" fill="#4A3820" opacity="0.58"/>
      <ellipse cx="26" cy="11" rx="4.5" ry="4" fill="#4A3820" opacity="0.58"/>
      <ellipse cx="34" cy="10" rx="4.5" ry="4" fill="#4A3820" opacity="0.58"/>
      <ellipse cx="42" cy="11" rx="4.5" ry="4" fill="#4A3820" opacity="0.58"/>
      <ellipse cx="50" cy="13" rx="4.5" ry="4" fill="#4A3820" opacity="0.58"/>
      <ellipse cx="58" cy="17" rx="4.5" ry="4" fill="#4A3820" opacity="0.58"/>
      <path d="M20,9 Q26,5 34,7 Q40,5 46,8 L44,13 L22,13 Z" fill="#3A2810" opacity="0.78"/>
      <circle cx="57" cy="19" r="4.5" fill="#3A2810"/>
      <circle cx="57" cy="19" r="2.5" fill="#1A0C04"/>
      <circle cx="55" cy="13" r="2.6" fill="#0A0604"/>
      <circle cx="55.6" cy="12.3" r="0.7" fill="rgba(255,255,255,0.68)"/>
    </svg>
  );
}
function FishADF(props) {
  var size = props.size || 18; var flip = props.flip;
  return (
    <svg width={size*2} height={size} viewBox="0 0 36 22" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="18" cy="16" rx="14" ry="8" fill="#708040"/>
      <ellipse cx="22" cy="10.5" rx="9" ry="7.5" fill="#7A9C50"/>
      <circle cx="19" cy="7.5" r="3.8" fill="#8AAE60"/>
      <circle cx="27" cy="7.5" r="3.8" fill="#8AAE60"/>
      <circle cx="19" cy="7.5" r="2.3" fill="#080E00"/>
      <circle cx="27" cy="7.5" r="2.3" fill="#080E00"/>
      <circle cx="19.6" cy="6.9" r="0.65" fill="rgba(255,255,255,0.75)"/>
      <circle cx="27.6" cy="6.9" r="0.65" fill="rgba(255,255,255,0.75)"/>
    </svg>
  );
}
function FishAxolotl(props) {
  var size = props.size || 38; var flip = props.flip;
  return (
    <svg width={size*2.4} height={size*0.8} viewBox="0 0 91 31" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <defs><linearGradient id="axg" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#F0A0C0"/><stop offset="50%" stopColor="#F8C0D8"/><stop offset="100%" stopColor="#E890B0"/>
      </linearGradient></defs>
      <path d="M6,16 Q0,10 2,16 Q0,22 6,16 Z" fill="#F0A0C0" opacity="0.85"/>
      <ellipse cx="44" cy="17" rx="36" ry="12" fill="url(#axg)"/>
      <path d="M24,27 Q22,32 18,35 Q20,30 24,29 Z" fill="#F0A0C0" opacity="0.8"/>
      <path d="M40,28 Q38,33 34,36 Q36,31 40,30 Z" fill="#F0A0C0" opacity="0.78"/>
      <path d="M56,28 Q54,33 50,36 Q52,31 56,30 Z" fill="#F0A0C0" opacity="0.75"/>
      <path d="M70,27 Q68,32 64,35 Q66,30 70,29 Z" fill="#F0A0C0" opacity="0.72"/>
      <path d="M76,12 Q72,2 76,2 Q80,2 76,12" stroke="#FF6090" strokeWidth="1.8" fill="none"/>
      <path d="M82,12 Q78,2 82,2 Q86,2 82,12" stroke="#FF6090" strokeWidth="1.8" fill="none"/>
      <path d="M88,12 Q84,2 88,2 Q92,2 88,12" stroke="#FF6090" strokeWidth="1.8" fill="none"/>
      <ellipse cx="78" cy="15" rx="12" ry="10" fill="#F8C0D8"/>
      <circle cx="82" cy="12" r="3.2" fill="#080408"/>
      <circle cx="82.8" cy="11.2" r="0.85" fill="rgba(255,255,255,0.82)"/>
      <circle cx="74" cy="12" r="3.2" fill="#080408"/>
      <circle cx="74.8" cy="11.2" r="0.85" fill="rgba(255,255,255,0.82)"/>
      <path d="M74,18 Q78,21 82,18" fill="none" stroke="#D080A8" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  );
}
function FishNerite(props) {
  // Zebra nerite: golden shell with dark wavy stripes.
  var size = props.size || 14; var flip = props.flip;
  var stripes = [0,1,2,3,4,5,6,7];
  return (
    <svg width={size*1.8} height={size*1.4} viewBox="0 0 26 20" style={{transform:flip?"scaleX(-1)":"none",display:"block",overflow:"visible"}}>
      <ellipse cx="13" cy="17.6" rx="11" ry="2.2" fill="#8a8478"/>
      <path d="M21.5,16.5 L25.5,13 M20.5,16.8 L24,12.2" stroke="#7a7468" strokeWidth="0.6"/>
      <defs><clipPath id="nrShell"><path d="M2.5,16 C2,8 7,2.5 14,2.5 C20.5,2.5 24.5,8 24,16 Z"/></clipPath></defs>
      <g clipPath="url(#nrShell)">
        <rect x="0" y="0" width="26" height="20" fill="#d2aa3c"/>
        {stripes.map(function(i){ var x = 3+i*2.9; return <path key={i} d={"M"+x+",2 C"+(x+2)+",6 "+(x-1.5)+",10 "+(x+1)+",16"} stroke="#2a1c0c" strokeWidth="1.3" fill="none"/>; })}
        <ellipse cx="11" cy="6.5" rx="6" ry="2" fill="rgba(255,255,255,0.22)"/>
      </g>
      <path d="M2.5,16 L24,16" stroke="#5a4520" strokeWidth="0.8"/>
    </svg>
  );
}
function FishTrumpet(props) {
  var size = props.size || 11; var flip = props.flip;
  return (
    <svg width={size*1.2} height={size*2} viewBox="0 0 13 22" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <path d="M3.5,2 Q5,0 6.5,0 Q8,0 9,2 L11,20 Q8.5,22 4.5,22 L2,20 Z" fill="#C09850"/>
      <path d="M3.5,2 Q6.5,1 9,2 L10,7 Q6.5,9 3,7 Z" fill="#A07838" opacity="0.7"/>
      <path d="M3,7 Q6.5,9 10,7 L10.5,13 Q6.5,15 2.5,13 Z" fill="#B08040" opacity="0.65"/>
    </svg>
  );
}
function FishApple(props) {
  var size = props.size || 18; var flip = props.flip;
  return (
    <svg width={size*1.8} height={size} viewBox="0 0 32 22" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <ellipse cx="18" cy="14" rx="12.5" ry="9.5" fill="#D4A030"/>
      <path d="M9,13 Q12,7 18,8 Q24,7 27,13" fill="none" stroke="rgba(0,0,0,0.18)" strokeWidth="1.4"/>
      <circle cx="18" cy="10" r="4" fill="#B07820" opacity="0.48"/>
      <ellipse cx="18" cy="17" rx="9.5" ry="5" fill="#F8CC58" opacity="0.42"/>
      <circle cx="10" cy="1.5" r="0.8" fill="#080400"/>
      <circle cx="22.5" cy="1.5" r="0.8" fill="#080400"/>
    </svg>
  );
}
function FishAssassin(props) {
  var size = props.size || 13; var flip = props.flip;
  return (
    <svg width={size*1.1} height={size*1.9} viewBox="0 0 14 25" style={{transform:flip?"scaleX(-1)":"none",display:"block"}}>
      <path d="M3.5,2 Q5,0 7,0 Q9,0 10,2 L12,22 Q9,25 5,25 L2,22 Z" fill="#D4A830"/>
      <path d="M4,2 Q7,1.5 10,2 L11,7 Q7,9.5 3,7 Z" fill="#1A1408" opacity="0.75"/>
      <path d="M3,7 Q7,9.5 11,7 L11.5,13 Q7,15.5 2.5,13 Z" fill="#D4A830" opacity="0.9"/>
      <path d="M2.5,13 Q7,15.5 11.5,13 L12,22 Q7,24.5 2,22 Z" fill="#1A1408" opacity="0.7"/>
    </svg>
  );
}

var FISH_COMPS = {
  cherry_shrimp: FishShrimp, amano_shrimp: FishAmano, vampire_shrimp: FishVampire,
  neon_tetra: FishNeon, cardinal_tetra: FishCardinal, ember_tetra: FishEmber,
  rummy_nose: FishRummy, harlequin: FishHarlequin, zebra_danio: FishZebra,
  cherry_barb: FishCherryBarb, corydoras: FishCorydoras, guppy: FishGuppy,
  betta: FishBetta, angelfish: FishAngelfish, goldfish: FishGoldfish,
  ram_cichlid: FishRam, pea_puffer: FishPeaPuffer, dwarf_gourami: FishGourami,
  otocinclus: FishOtoclincus, kuhli_loach: FishKuhli, bristlenose: FishBristlenose,
  adf: FishADF, axolotl: FishAxolotl,
  nerite_snail: FishNerite, trumpet_snail: FishTrumpet, apple_snail: FishApple,
  assassin_snail: FishAssassin,
};

/* â”€â”€â”€ PLANT RENDERER â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function PlantSVG(props) {
  var type = props.type; var stage = props.stage || 0; var pid = props.pid || 0; var hl = props.hl;
  var rng = makeLCG(Math.round(pid * 1000) % 9999 + stage * 100);
  var R = function() { return rng(); };
  var s = stage;
  var filter = hl ? "drop-shadow(0 0 5px rgba(120,255,160,0.9))" : "none";
  var st = { display:"block", filter:filter, opacity:0.9 };

  if (type === "dwarf_tears" || type === "monte_carlo") {
    var col = type === "dwarf_tears" ? "#40CC58" : "#30B848";
    var spread = [1.2,2.2,3.4,5][s]; var W2 = Math.round(spread*20+6); var H = [10,16,22,30][s];
    var dots = Math.round(spread*3.5+2);
    var rx = [2.5,3.8,5,6.5][s]; var ry = [1.8,2.6,3.5,4.5][s];
    var els = [];
    for (var i = 0; i < dots; i++) {
      var bx = 2 + (i / (dots - 1 || 1)) * (W2 - 4); var by = H - 1 + (R() - 0.5) * 3;
      els.push(<ellipse key={i} cx={bx} cy={by} rx={rx} ry={ry} fill={i%2===0?col:col+"BB"}/>);
    }
    return <svg width={W2} height={H+4} style={st}>{els}</svg>;
  }

  if (type === "java_moss") {
    var W3 = [16,28,42,58][s]; var H2 = [10,16,23,32][s]; var n = [4,8,14,22][s];
    var pts = []; for (var i2=0;i2<=n;i2++){var t=i2/n; pts.push([2+t*(W3-4), H2-2-(R()-0.5)*H2*0.7]);}
    var dPath = "M"+pts[0][0]+","+pts[0][1];
    for(var i3=1;i3<=n;i3++) dPath += " L"+pts[i3][0]+","+pts[i3][1];
    dPath += " L"+(W3-2)+","+(H2+3)+" L2,"+(H2+3)+" Z";
    var fronds = [];
    for (var i4=0;i4<n;i4++){
      var x4=3+(i4/(n-1||1))*(W3-6); var y4=H2-2-(R()-0.5)*H2*0.65;
      var dx1=(R()-0.5)*10; var dy1=5+R()*5; var dx2=(R()-0.5)*12; var dy2=8+R()*6;
      fronds.push(<path key={i4} d={"M"+x4+","+y4+" Q"+(x4+dx1)+","+(y4-dy1)+" "+(x4+dx2)+","+(y4-dy2)} stroke={i4%3===0?"#28A038":"#38B848"} strokeWidth={0.8+R()*0.4} fill="none" strokeLinecap="round" opacity="0.88"/>);
    }
    return <svg width={W3} height={H2+4} style={st}><path d={dPath} fill="#3A8848" opacity="0.65"/>{fronds}</svg>;
  }

  if (type === "staurogyne") {
    var cols = Math.round(1.5+s*1.2); var W4=cols*18+4; var H3=[12,18,26,34][s]; var nl=[2,3,4,5][s];
    var gs = [];
    for(var i5=0;i5<cols;i5++){
      var x5=4+i5*17; var leaves=[];
      for(var j=0;j<nl;j++){
        var lh=H3-5-j*((H3-5)/(nl-1||1)); var side=j%2===0?1:-1; var len=[6,8,10,12][s];
        leaves.push(<path key={j} d={"M"+(x5+7)+","+lh+" Q"+(x5+7+side*len*0.6)+","+(lh-3)+" "+(x5+7+side*len)+","+(lh-6)} stroke="#3A8848" strokeWidth={0.9+s*0.2} fill="none" strokeLinecap="round"/>);
      }
      gs.push(<g key={i5}><line x1={x5+7} y1={H3+3} x2={x5+7} y2={H3-5} stroke="#2A6838" strokeWidth="1.5"/>{leaves}</g>);
    }
    return <svg width={W4} height={H3+4} style={st}>{gs}</svg>;
  }

  if (type === "dwarf_sag") {
    var blades=[2,4,6,9][s]; var hh=[14,22,34,48][s]; var beels=[];
    for(var i6=0;i6<blades;i6++){var x6=4+i6*9; var w6=[1.8,2.3,2.8,3.2][s]; var wave=(i6%2===0?1:-1)*(3+R()*4); beels.push(<path key={i6} d={"M"+x6+","+(hh+2)+" Q"+(x6+wave)+","+(hh*0.5)+" "+(x6+wave*0.6)+",2"} stroke={i6%2===0?"#30A050":"#3AB860"} strokeWidth={w6} fill="none" strokeLinecap="round"/>);}
    return <svg width={blades*10+4} height={hh+4} style={st}>{beels}</svg>;
  }

  if (type === "anubias") {
    var lc=[1,2,3,5][s]; var ls=[12,18,26,34][s]; var cx=lc*8.5+4; var aels=[];
    for(var i7=0;i7<lc;i7++){var ang=(i7/(lc-1||1)-0.5)*80*(Math.PI/180); var d=[10,14,18,22][s]; var lx=cx+Math.sin(ang)*d; var ly=ls-i7*([9,12,14,16][s]/(lc||1)); var rx2=[6,8.5,11,13.5][s]; var ry2=[3.5,5.5,7,9][s]; var rot="rotate("+(ang*57-22)+","+(lx+3)+","+(ly-20)+")"; aels.push(<g key={i7}><path d={"M"+cx+","+ly+" Q"+lx+","+(ly-9)+" "+(lx+3)+","+(ly-18)} stroke="#3A5C18" strokeWidth="1.2" fill="none"/><ellipse cx={lx+3} cy={ly-20} rx={rx2} ry={ry2} fill="#4A7C28" transform={rot}/></g>);}
    return <svg width={lc*17+8} height={ls+14} style={st}><line x1={cx} y1={ls+12} x2={cx} y2={ls-6} stroke="#3A5C18" strokeWidth="2.2"/>{aels}</svg>;
  }

  if (type === "java_fern") {
    var lc2=[1,2,3,5][s]; var jfels=[];
    for(var i8=0;i8<lc2;i8++){var x8=4+i8*18; var h8=[16,26,36,50][s]; var wave8=(R()-0.5)*10; jfels.push(<g key={i8}><path d={"M"+(x8+8)+","+(h8+4)+" Q"+(x8+8+wave8)+","+(h8*0.5)+" "+(x8+6+wave8*2)+",3"} stroke="#2A6C38" strokeWidth="1.6" fill="none"/><path d={"M"+(x8+6)+",3 Q"+(x8+15)+",10 "+(x8+5)+","+(h8+4)} fill="#3A8C48" opacity="0.78"/></g>);}
    return <svg width={lc2*19+8} height={[20,30,42,56][s]} style={st}>{jfels}</svg>;
  }

  if (type === "buce") {
    var lc3=[1,2,3,4][s]; var bels=[];
    for(var i9=0;i9<lc3;i9++){var x9=3+i9*20; var h9=[12,19,25,32][s]; var wave9=(R()-0.5)*4; bels.push(<g key={i9}><path d={"M"+(x9+10)+","+(h9+2)+" Q"+(x9+6+wave9)+","+(h9*0.6)+" "+(x9+10)+",2"} stroke="#306848" strokeWidth="1.6" fill="none"/><path d={"M"+(x9+2)+","+(h9*0.42)+" Q"+(x9+10)+",2 "+(x9+19)+","+(h9*0.42)+" Q"+(x9+15)+","+h9+" "+(x9+2)+","+(h9*0.42)} fill="#4A9868" opacity="0.84"/></g>);}
    return <svg width={lc3*21+6} height={[16,23,31,40][s]} style={st}>{bels}</svg>;
  }

  if (type === "crypt") {
    var lc4=[1,2,3,5][s]; var cels=[];
    for(var i10=0;i10<lc4;i10++){var x10=4+i10*17; var h10=[12,20,28,38][s]; var wave10=(R()-0.5)*10; var rx3=[4,5,6,7.5][s]; var rot2="rotate("+(wave10*4)+","+(x10+9)+","+(h10*0.5)+")"; cels.push(<g key={i10}><path d={"M"+(x10+8)+","+(h10+4)+" Q"+(x10+5+wave10)+","+(h10*0.5)+" "+(x10+8)+",3"} stroke="#4A5828" strokeWidth="1.5" fill="none"/><path d={"M"+(x10+2)+","+(h10*0.45)+" Q"+(x10+8+wave10)+",3 "+(x10+16)+","+(h10*0.5)+" Q"+(x10+12)+","+(h10+2)+" "+(x10+2)+","+(h10*0.45)} fill="#5A7040" opacity="0.82"/><ellipse cx={x10+9} cy={h10*0.5} rx={rx3} ry="1" fill="#3A4820" opacity="0.38" transform={rot2}/></g>);}
    return <svg width={lc4*18+8} height={[16,24,34,46][s]} style={st}>{cels}</svg>;
  }

  if (type === "vallisneria") {
    var vblades=[2,4,7,10][s]; var vh=[26,42,62,82][s]; var vels=[];
    for(var i11=0;i11<vblades;i11++){var x11=4+i11*9; var w11=[2,2.5,3,3.5][s]; var wave11=(i11%2===0?5:-5)+(R()-0.5)*4; vels.push(<path key={i11} d={"M"+x11+","+(vh+2)+" Q"+(x11+wave11)+","+(vh*0.5)+" "+(x11+wave11*0.5)+",2"} stroke={i11%2===0?"#2A8C48":"#38A058"} strokeWidth={w11} fill="none" strokeLinecap="round"/>);}
    return <svg width={vblades*10+4} height={vh+4} style={st}>{vels}</svg>;
  }

  if (type === "amazon_sword") {
    var lc5=[1,3,5,8][s]; var ah=[20,32,46,64][s]; var acx=lc5*9+4; var aswels=[];
    for(var i12=0;i12<lc5;i12++){var ang2=(i12/(lc5-1||1)-0.5)*110*(Math.PI/180); var alx=acx+Math.sin(ang2)*ah*0.62; aswels.push(<g key={i12}><path d={"M"+acx+","+(ah+4)+" Q"+(acx+Math.sin(ang2)*ah*0.3)+","+(ah*0.55)+" "+alx+",6"} stroke="#2A7840" strokeWidth="1.3" fill="none"/><path d={"M"+acx+","+(ah+4)+" Q"+(alx-9)+","+(ah*0.5)+" "+alx+",6 Q"+(alx+11)+","+(ah*0.5)+" "+acx+","+(ah+4)} fill="#3A9858" opacity="0.8"/></g>);}
    return <svg width={lc5*18+8} height={ah+6} style={st}>{aswels}</svg>;
  }

  if (type === "hornwort") {
    var hornh=[18,30,48,66][s]; var hornW=[14,20,26,32][s]; var horncx=hornW/2; var hornn=[4,7,12,19][s]; var hornels=[];
    for(var i13=0;i13<hornn;i13++){var y13=4+i13*(hornh/Math.max(hornn-1,1)); var side13=i13%2===0?1:-1; var len13=[4,6,8,11][s]; hornels.push(<path key={i13} d={"M"+horncx+","+y13+" Q"+(horncx+side13*len13*0.6)+","+(y13-2)+" "+(horncx+side13*len13)+","+(y13-5)} stroke="#4A9858" strokeWidth="0.9" fill="none" strokeLinecap="round"/>);}
    return <svg width={hornW} height={hornh+4} style={st}><path d={"M"+horncx+","+(hornh+2)+" Q"+(horncx+(R()-0.5)*4)+","+(hornh*0.5)+" "+horncx+",2"} stroke="#2A7848" strokeWidth="2.1" fill="none"/>{hornels}</svg>;
  }

  if (type === "rotala") {
    var rlc=[1,2,4,6][s]; var rh=[18,30,44,60][s]; var rels=[];
    for(var i14=0;i14<rlc;i14++){var rx4=4+i14*11; var rbend=(R()-0.5)*6; var isRed=i14%2===0&&s>=2; var rln=[2,4,6,9][s]; var rleaves=[];
      for(var j2=0;j2<rln;j2++){var ry4=rh-j2*(rh/Math.max(rln-1,1)); var rr=[3,4,5,6][s]; var rrot="rotate("+(j2*28-14)+","+rx4+","+ry4+")"; rleaves.push(<ellipse key={j2} cx={rx4} cy={ry4} rx={rr} ry={rr*0.55} fill={isRed?"#E06050":"#48A860"} opacity="0.88" transform={rrot}/>);}
      rels.push(<g key={i14}><path d={"M"+rx4+","+(rh+4)+" Q"+(rx4+rbend)+","+(rh*0.6)+" "+rx4+",4"} stroke={isRed?"#C84838":"#2A8848"} strokeWidth="1.6" fill="none"/>{rleaves}</g>);}
    return <svg width={rlc*12+4} height={rh+4} style={st}>{rels}</svg>;
  }

  if (type === "ludwigia") {
    var llc=[1,2,3,5][s]; var lh=[16,26,38,52][s]; var lels=[];
    for(var i15=0;i15<llc;i15++){var lx2=4+i15*13; var lbend=(R()-0.5)*4; var lln=[2,3,5,7][s]; var lleaves=[];
      for(var j3=0;j3<lln;j3++){var ly2=lh-j3*(lh/Math.max(lln-1,1)); var lside=j3%2===0?1:-1; var llen=[6,8,11,14][s]; lleaves.push(<path key={j3} d={"M"+(lx2+6)+","+ly2+" Q"+(lx2+6+lside*llen*0.6)+","+(ly2-2)+" "+(lx2+6+lside*llen)+","+(ly2-5)} stroke={j3<2&&s>=1?"#B83028":"#4A7830"} strokeWidth="1.4" fill="none" strokeLinecap="round"/>);}
      lels.push(<g key={i15}><path d={"M"+(lx2+6)+","+(lh+4)+" Q"+(lx2+4+lbend)+","+(lh*0.5)+" "+(lx2+6)+",3"} stroke="#3A6028" strokeWidth="1.6" fill="none"/>{lleaves}</g>);}
    return <svg width={llc*14+6} height={lh+4} style={st}>{lels}</svg>;
  }

  if (type === "frogbit" || type === "salvinia") {
    var fr=[9,14,20,28][s]; var fcol=type==="salvinia"?"#6AAE3A":"#5CAC38"; var fels=[];
    if(type==="salvinia"){var fn=Math.round(10+s*8); for(var i16=0;i16<fn;i16++){var fa=(i16/fn)*Math.PI*2; var fex=fr+2+Math.cos(fa)*fr*0.72; var fey=fr+2+Math.sin(fa)*fr*0.72; fels.push(<ellipse key={i16} cx={fex} cy={fey} rx="2" ry="1" fill="rgba(255,255,200,0.28)" transform={"rotate("+(fa*57)+","+fex+","+fey+")"}/>);}}
    return <svg width={fr*2+4} height={fr+10} style={st}><circle cx={fr+2} cy={fr+2} r={fr} fill={fcol}/>{fels}<ellipse cx={fr+2} cy={fr+2} rx={fr*0.52} ry={fr*0.28} fill="rgba(255,255,200,0.2)" transform={"rotate(-30,"+(fr+2)+","+(fr+2)+")+"}/>{s>=2&&<line x1={fr+2} y1={fr+2} x2={fr+2} y2={fr+12} stroke="#3A7828" strokeWidth="0.9"/>}</svg>;
  }

  if (type === "duckweed") {
    var dcount=[4,10,20,32][s]; var dW=[22,36,52,72][s]; var dels=[];
    for(var i17=0;i17<dcount;i17++){var dx=2+R()*(dW-4); var dy=2+R()*9; var drx=[2.5,3.2,3.8,4.2][s]; var dry=[1.5,1.9,2.3,2.7][s]; dels.push(<ellipse key={i17} cx={dx} cy={dy} rx={drx} ry={dry} fill={i17%3===0?"#70D840":i17%3===1?"#58C030":"#88E050"}/>);}
    return <svg width={dW} height={14} style={st}>{dels}</svg>;
  }

  if (type === "water_lettuce") {
    var wlr=[11,17,24,32][s]; var wlb=[4,6,8,10][s]; var wlels=[];
    for(var i18=0;i18<wlb;i18++){var wa=(i18/wlb)*Math.PI*2; var wlr2=wlr*0.88; var wtx=wlr+2+Math.cos(wa)*wlr2; var wty=wlr*0.7+2+Math.sin(wa)*wlr2; wlels.push(<path key={i18} d={"M"+(wlr+2)+","+(wlr*0.7+2)+" Q"+(wlr+2+Math.cos(wa)*wlr2*0.5)+","+(wlr*0.7+2+Math.sin(wa)*wlr2*0.5)+" "+wtx+","+wty} stroke="#5A9C38" strokeWidth={[2,2.5,3,3.5][s]} fill="none" strokeLinecap="round"/>);}
    return <svg width={wlr*2+4} height={wlr*1.4+4} style={st}>{wlels}<circle cx={wlr+2} cy={wlr*0.7+2} r={wlr*0.22} fill="#90CC58"/></svg>;
  }

  return <svg width="12" height="16" style={st}><line x1="6" y1="15" x2="6" y2="7" stroke="#48883A" strokeWidth="1.6"/><ellipse cx="6" cy="6" rx="4.5" ry="2.8" fill="#58A848"/></svg>;
}

/* â”€â”€â”€ BEHAVIOR ENGINE â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var SWAYS = ["swayA","swayB","swayC","swayD"];

/* Movement model: each fish (or each school, as one unit) makes short hops
   measured in its own body lengths, at a cruise speed in body lengths per
   second, then rests. Real small tropicals cruise at roughly 1â€“2 body
   lengths/s, so these are deliberately slow. Hops are mostly horizontal and
   tend to keep going the same way, so fish patrol instead of jittering.
   Tune per behaviour here:
     bl:    cruise speed, body lengths per second
     hop:   [min,max] hop length in body lengths
     rest:  [min,max] pause after a hop, ms
     vy:    how much of a hop may be vertical (0â€“1) */
var MOTION = {
  "school":        { bl:1.6,  hop:[2,6],     rest:[200,1400],  vy:0.35 },
  "surface":       { bl:1.4,  hop:[2,5],     rest:[400,2000],  vy:0.25 },
  "solo":          { bl:0.8,  hop:[1.5,4],   rest:[1200,4500], vy:0.3  },
  "betta":         { bl:0.6,  hop:[1,3],     rest:[1500,5000], vy:0.35 },
  "slow":          { bl:0.6,  hop:[1,3],     rest:[1500,5000], vy:0.3  },
  "glass":         { bl:0.35, hop:[0.5,2],   rest:[2500,8000], vy:1    },
  "bottom":        { bl:0.6,  hop:[1,4],     rest:[1500,6000], vy:0.15 },
  "bottom-school": { bl:0.9,  hop:[1.5,4],   rest:[1200,5000], vy:0.15 },
  "snail":         { bl:0.08, hop:[0.4,1.2], rest:[4000,12000],vy:0.2  },
  "shrimp":        { bl:0.5,  hop:[0.5,2.5], rest:[1500,6000], vy:0.5  },
};
function motionFor(sp) {
  if (sp.cat === "snail") return MOTION.snail;
  if (sp.cat === "shrimp") return MOTION.shrimp;
  return MOTION[sp.beh] || MOTION.solo;
}
function rnd(a, b) { return a + Math.random()*(b-a); }

// view: { w, h, scale } â€” container size in px and the fish draw scale, so
// body lengths can be turned into tank fractions.
function useBehaviorPositions(fishList, powerMode, view) {
  var restMul = powerMode === "eco" ? 2.5 : 1;
  var [positions, setPositions] = useState({});
  var posRef = useRef({});
  var heading = useRef({});
  var timers = useRef([]);
  var viewRef = useRef(view || { w:1000, h:600, scale:1 });
  viewRef.current = view || viewRef.current;
  var fishKey = fishList.map(function(f){ return f.id; }).join(",");

  useEffect(function() {
    var next = {};
    fishList.forEach(function(f) {
      if (posRef.current[f.id]) { next[f.id] = posRef.current[f.id]; return; }
      var sp = SPECIES[f.speciesId];
      var yo = viewRef.current.yr && viewRef.current.yr[f.speciesId];
      var yMin = yo ? yo[0] : sp ? sp.yMin : 0.1; var yMax = yo ? yo[1] : sp ? sp.yMax : 0.9;
      next[f.id] = { x: 0.1 + Math.random()*0.78, y: yMin + Math.random()*(yMax-yMin), facing: Math.random()>0.5?1:-1, dur: 0 };
    });
    posRef.current = next;
    setPositions(next);
  }, [fishKey]);

  useEffect(function() {
    timers.current.forEach(function(t) { clearTimeout(t); });
    timers.current = [];
    if (powerMode === "rest") return;
    var alive = true;
    function later(fn, ms) { var t = setTimeout(function(){ if (alive) fn(); }, ms); timers.current.push(t); }
    function commit(updates) {
      var next = Object.assign({}, posRef.current, updates);
      posRef.current = next;
      setPositions(next);
    }
    // Plan one hop from (x,y). Returns { x, y, dir, dur }.
    function planHop(key, sp, x, y) {
      var m = motionFor(sp);
      var v = viewRef.current;
      var bodyPx = Math.max(6, sp.size * (v.scale || 1));
      var dir = heading.current[key] || (Math.random() > 0.5 ? 1 : -1);
      if (Math.random() < 0.12) dir = -dir;   // fish rarely double back
      var distPx = rnd(m.hop[0], m.hop[1]) * bodyPx;
      var dxF = distPx / Math.max(200, v.w);
      var nx = x + dir*dxF;
      if (nx < 0.04 || nx > 0.96) { dir = -dir; nx = x + dir*dxF; }
      if (sp.beh === "glass") { // hug the side glass, crawl mostly up and down
        if (x > 0.12 && x < 0.88) { nx = x < 0.5 ? rnd(0.02,0.06) : rnd(0.94,0.98); dir = nx < x ? -1 : 1; }
        else nx = x + (Math.random()-0.5)*0.01;
      }
      nx = Math.max(0.02, Math.min(0.98, nx));
      var dyF = (Math.random()-0.5)*2 * m.vy * distPx / Math.max(150, v.h);
      var ny = Math.max(sp.yMin, Math.min(sp.yMax, y + dyF));
      if (sp.beh === "surface" && Math.random() < 0.5) ny = Math.max(sp.yMin, Math.min(sp.yMax, sp.yMin + Math.random()*(sp.yMax-sp.yMin)*0.4));
      var realPx = Math.hypot((nx-x)*v.w, (ny-y)*v.h);
      var dur = Math.max(600, realPx / (m.bl*bodyPx) * 1000);
      heading.current[key] = dir;
      return { x:nx, y:ny, dir:dir, dur:Math.round(dur), rest: rnd(m.rest[0], m.rest[1]) * restMul };
    }

    var bySpecies = {};
    fishList.forEach(function(f) { (bySpecies[f.speciesId] = bySpecies[f.speciesId] || []).push(f); });
    Object.keys(bySpecies).forEach(function(spId) {
      var group = bySpecies[spId]; var sp = SPECIES[spId];
      if (!sp) return;
      var yo = viewRef.current.yr && viewRef.current.yr[spId];
      if (yo) sp = Object.assign({}, sp, { yMin: yo[0], yMax: yo[1] });
      if ((sp.beh === "school" || sp.beh === "bottom-school") && group.length > 1) {
        // School: one leader point; members keep a stable slot around it.
        var first = posRef.current[group[0].id] || { x:0.5, y:(sp.yMin+sp.yMax)/2 };
        var c = { x:first.x, y:first.y };
        var v0 = viewRef.current; var body = sp.size*(v0.scale||1);
        var slots = group.map(function(f, i) {
          var ring = Math.sqrt(i+1) * body * 0.9;
          var ang = i * 2.39996;
          return { ox: Math.cos(ang)*ring*1.4/Math.max(200,v0.w), oy: Math.sin(ang)*ring*0.6/Math.max(150,v0.h) };
        });
        var stepSchool = function() {
          var hop = planHop("s:"+spId, sp, c.x, c.y);
          c = { x:hop.x, y:hop.y };
          var upd = {};
          group.forEach(function(f, i) {
            var sl = slots[i];
            var jx = (Math.random()-0.5)*0.008, jy = (Math.random()-0.5)*0.008;
            upd[f.id] = {
              x: Math.max(0.02, Math.min(0.98, c.x + sl.ox + jx)),
              y: Math.max(sp.yMin, Math.min(sp.yMax, c.y + sl.oy + jy)),
              facing: hop.dir, dur: Math.round(hop.dur * rnd(0.9, 1.12)),
            };
          });
          commit(upd);
          later(stepSchool, hop.dur + hop.rest);
        };
        later(stepSchool, rnd(200, 1500));
      } else {
        group.forEach(function(f) {
          var step = function() {
            var cur = posRef.current[f.id]; if (!cur) return;
            var hop = planHop(f.id, sp, cur.x, cur.y);
            var upd = {}; upd[f.id] = { x:hop.x, y:hop.y, facing: Math.abs(hop.x-cur.x) > 0.002 ? hop.dir : cur.facing, dur:hop.dur };
            commit(upd);
            later(step, hop.dur + hop.rest);
          };
          later(step, rnd(300, 4000));
        });
      }
    });
    return function() { alive = false; timers.current.forEach(function(t){ clearTimeout(t); }); };
  }, [fishKey, powerMode]);

  return positions;
}

/* Fish are moved with GPU-composited transforms instead of animating
   left/top, which forced layout + repaint of the tank on every frame. */
function useElementSize(ref) {
  var [size, setSize] = useState({ w:0, h:0 });
  useEffect(function() {
    var el = ref.current; if (!el) return;
    function measure() { setSize({ w: el.clientWidth, h: el.clientHeight }); }
    measure();
    if (typeof ResizeObserver === "undefined") { window.addEventListener("resize", measure); return function(){ window.removeEventListener("resize", measure); }; }
    var ro = new ResizeObserver(measure); ro.observe(el);
    return function() { ro.disconnect(); };
  }, []);
  return size;
}

function FishLayer(props) {
  var fishList = props.fishList; var positions = props.positions; var size = props.size;
  var scale = props.scale || 1; var onFishClick = props.onFishClick;
  if (!size.w) return null;
  return (
    <div style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:10}}>
      {fishList.map(function(f) {
        var pos = positions[f.id]; if (!pos) return null;
        var sp = SPECIES[f.speciesId]; if (!sp) return null;
        var FC = FISH_COMPS[f.speciesId]; if (!FC) return null;
        var sc = scale * STAGE_SCALE[getStage(f.age || 0)];
        var tx = Math.round(pos.x*size.w), ty = Math.round(pos.y*size.h);
        return (
          <div key={f.id} onClick={onFishClick ? function(e){ e.stopPropagation(); onFishClick(f); } : undefined}
            style={{position:"absolute", left:0, top:0, willChange:"transform",
              transform:"translate3d("+tx+"px,"+ty+"px,0) translate(-50%,-50%)",
              transition: pos.dur ? "transform "+pos.dur+"ms cubic-bezier(0.37,0,0.63,1)" : "none",
              pointerEvents:onFishClick?"auto":"none", cursor:onFishClick?"pointer":"default"}}>
            <FC size={sp.size*sc} flip={pos.facing===-1} color={f.color}/>
          </div>
        );
      })}
    </div>
  );
}

/* â”€â”€â”€ 3D BUTTON â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function Btn(props) {
  var onClick = props.onClick; var disabled = props.disabled; var color = props.color || "teal";
  var extraStyle = props.style || {};
  var COLORS = {
    teal:  { top:"#28C4A8", mid:"#1A9880", bot:"#0E5848", text:"#fff", glow:"rgba(28,196,168,0.4)" },
    gold:  { top:"#F5D080", mid:"#D09A3A", bot:"#7A5010", text:"#1A0A02", glow:"rgba(200,150,50,0.4)" },
    green: { top:"#68D860", mid:"#40A838", bot:"#206018", text:"#fff", glow:"rgba(80,200,80,0.35)" },
    rose:  { top:"#FF88B8", mid:"#D84890", bot:"#881050", text:"#fff", glow:"rgba(255,100,160,0.4)" },
    red:   { top:"#E08070", mid:"#B84040", bot:"#601818", text:"#fff", glow:"rgba(200,80,80,0.3)" },
    dim:   { top:"#484840", mid:"#303028", bot:"#181810", text:"rgba(200,200,180,0.38)", glow:"none" },
  };
  var col = disabled ? COLORS.dim : (COLORS[color] || COLORS.teal);
  var baseStyle = {
    position:"relative", borderRadius:10, border:"none",
    cursor: disabled ? "not-allowed" : "pointer",
    background: "linear-gradient(180deg," + col.top + " 0%," + col.mid + " 40%," + col.bot + " 100%)",
    color: col.text, fontFamily:"'Cinzel',Georgia,serif", fontSize:11, fontWeight:700, letterSpacing:1,
    boxShadow: disabled ? "none" : ("0 4px 0 " + col.bot + ",0 6px 16px " + col.glow + ",inset 0 1px 0 rgba(255,255,255,0.25)"),
    transition:"all 0.1s", textShadow: disabled ? "none" : ("0 1px 2px " + col.bot),
    padding:"10px 20px",
  };
  Object.assign(baseStyle, extraStyle);
  return (
    <button style={baseStyle} onClick={disabled ? undefined : onClick} disabled={disabled}
      onMouseDown={function(e){ if(!disabled){ e.currentTarget.style.transform="translateY(3px)"; e.currentTarget.style.boxShadow="0 1px 0 "+col.bot+",0 2px 8px "+col.glow; }}}
      onMouseUp={function(e){ e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow=""; }}
      onMouseLeave={function(e){ e.currentTarget.style.transform=""; e.currentTarget.style.boxShadow=""; }}>
      {props.children}
    </button>
  );
}

/* â”€â”€â”€ TANK SCENERY COMPONENTS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var TankBG = memo(function TankBG(props) {
  var W2 = props.W; var H = props.H;
  return (
    <div style={{position:"absolute",inset:0}}>
      <div style={{position:"absolute",inset:0,background:"linear-gradient(180deg,#020C18 0%,#041828 45%,#020810 100%)"}}/>
      <div style={{position:"absolute",inset:0,background:"radial-gradient(ellipse at 50% 26%,rgba(8,55,75,0.4) 0%,transparent 72%)",pointerEvents:"none"}}/>
      <svg style={{position:"absolute",bottom:"10%",left:0,width:"100%",pointerEvents:"none",zIndex:1}} height={H*0.6} viewBox={"0 0 "+W2+" "+(H*0.6)}>
        <path d={"M0,"+(H*0.6)+" Q"+(W2*0.08)+","+(H*0.24)+" "+(W2*0.16)+","+(H*0.32)+" Q"+(W2*0.22)+","+(H*0.17)+" "+(W2*0.28)+","+(H*0.28)+" L"+(W2*0.3)+","+(H*0.6)+" Z"} fill="#060E18" opacity="0.85"/>
        <path d={"M"+(W2*0.28)+","+(H*0.6)+" Q"+(W2*0.36)+","+(H*0.29)+" "+(W2*0.43)+","+(H*0.38)+" Q"+(W2*0.49)+","+(H*0.21)+" "+(W2*0.55)+","+(H*0.35)+" L"+(W2*0.57)+","+(H*0.6)+" Z"} fill="#040C15" opacity="0.78"/>
        <path d={"M"+(W2*0.63)+","+(H*0.6)+" Q"+(W2*0.69)+","+(H*0.27)+" "+(W2*0.75)+","+(H*0.36)+" Q"+(W2*0.81)+","+(H*0.15)+" "+(W2*0.89)+","+(H*0.3)+" Q"+(W2*0.95)+","+(H*0.21)+" "+W2+","+(H*0.32)+" L"+W2+","+(H*0.6)+" Z"} fill="#050D16" opacity="0.82"/>
      </svg>
      <div style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:1,overflow:"hidden"}}>
        {[{x:"20%",w:20,dur:3.8,del:0},{x:"45%",w:30,dur:4.6,del:1.2},{x:"70%",w:16,dur:3.2,del:2.4},{x:"85%",w:11,dur:5,del:0.8}].map(function(r,i){
          return <div key={i} className="amb" style={{position:"absolute",top:0,left:r.x,width:r.w,height:"100%",background:"linear-gradient(180deg,rgba(120,220,200,0.09) 0%,transparent 100%)",animation:"lray "+r.dur+"s ease-in-out "+r.del+"s infinite"}}/>;
        })}
      </div>
      <div style={{position:"absolute",top:0,left:0,right:0,height:72,pointerEvents:"none",overflow:"hidden",zIndex:2}}>
        <div className="amb" style={{position:"absolute",top:-22,left:"8%",width:150,height:88,background:"radial-gradient(ellipse,rgba(100,220,200,0.14) 0%,transparent 70%)",animation:"causticA 4.4s ease-in-out infinite",borderRadius:"50%"}}/>
        <div className="amb" style={{position:"absolute",top:-18,left:"55%",width:180,height:80,background:"radial-gradient(ellipse,rgba(80,200,220,0.11) 0%,transparent 70%)",animation:"causticB 5.9s ease-in-out infinite",borderRadius:"50%"}}/>
        <div style={{position:"absolute",top:0,left:0,right:0,height:9,background:"linear-gradient(90deg,rgba(100,220,200,0.07),rgba(60,200,220,0.16),rgba(100,220,200,0.06))"}}/>
      </div>
    </div>
  );
});

var BackStems = memo(function BackStems(props) {
  var W2 = props.W; var H = props.H; var count = props.count || 13;
  var stems = useRef(null);
  if (!stems.current) {
    stems.current = [];
    for (var i=0; i<count; i++) {
      stems.current.push({
        x: Math.round(12 + (i/(Math.max(count-1,1)))*(W2-24) + (i%3-1)*8),
        h: 0.36 + ((i*7)%30)/100, bend: (i%5-2)*7,
        g: 92+(i*7)%60, b: 25+(i*3)%35, op: 0.48+(i%4)*0.08, sw: 1.3+(i%3)*0.45,
        sway: SWAYS[i%4], dur: 2.3+(i%5)*0.55, delay: (i*0.42)%4.2,
      });
    }
  }
  return (
    <div style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:2}}>
      {stems.current.map(function(s,i) {
        var baseY = Math.round(H*0.87); var topY = Math.round(H*(1-s.h));
        var mid1X = s.x+s.bend; var mid1Y = Math.round(H*0.55);
        var mid2X = s.x + Math.round(s.bend*0.5);
        var leaf1X = mid2X+5; var leaf1Y = topY-8; var leaf2X = mid2X-3; var leaf2Y = topY-18;
        var scolor = "rgba(15,"+s.g+","+s.b+","+s.op+")";
        var minX = Math.min(s.x, mid1X, mid2X, leaf1X, leaf2X) - 4;
        var maxX = Math.max(s.x, mid1X, mid2X, leaf1X, leaf2X) + 4;
        var minY = leaf2Y - 4; var w = maxX - minX; var h = baseY - minY + 2;
        return (
          <div key={i} className="amb" style={{position:"absolute", left:minX, top:minY, width:w, height:h, willChange:"transform",
              transformOrigin:(s.x-minX)+"px "+(baseY-minY)+"px", animation:s.sway+" "+s.dur+"s ease-in-out infinite", animationDelay:s.delay+"s"}}>
            <svg width={w} height={h} viewBox={minX+" "+minY+" "+w+" "+h} style={{display:"block",overflow:"visible"}}>
              <path d={"M"+s.x+","+baseY+" Q"+mid1X+","+mid1Y+" "+mid2X+","+topY} stroke={scolor} strokeWidth={s.sw} fill="none" strokeLinecap="round"/>
              <path d={"M"+mid2X+","+topY+" Q"+leaf1X+","+leaf1Y+" "+leaf2X+","+leaf2Y} stroke={scolor} strokeWidth="2" fill="none" strokeLinecap="round"/>
            </svg>
          </div>
        );
      })}
    </div>
  );
});

var Bubbles = memo(function Bubbles(props) {
  var bubblerX = props.bubblerX;
  var bubs = useRef(null);
  if (!bubs.current) {
    bubs.current = [];
    for (var i=0; i<10; i++) {
      bubs.current.push({ xPct: 4+(i*9.3)%90, delay:(i*1.12)%10, dur:4+(i*7)%6, size:1.2+(i%3)*0.9 });
    }
  }
  return (
    <div style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:3}}>
      {bubs.current.map(function(b,i) {
        return <div key={i} className="bub" style={{position:"absolute", bottom:(28+(i*13)%55)+"px", left:b.xPct+"%", width:b.size, height:b.size, borderRadius:"50%", background:"rgba(180,240,255,0.52)", border:"0.5px solid rgba(200,255,255,0.52)", animation:"bubUp "+b.dur+"s ease-in "+b.delay+"s infinite"}}/>;
      })}
      {bubblerX != null && [0,1,2,3,4].map(function(i) {
        return <div key={"b"+i} className="bub" style={{position:"absolute", bottom:"13%", left:bubblerX+"%", width:1.4+(i%2)*1.3, height:1.4+(i%2)*1.3, borderRadius:"50%", background:"rgba(200,248,255,0.65)", animation:"bubUp "+(1.5+(i*0.38))+"s ease-in "+(i*0.3)+"s infinite"}}/>;
      })}
    </div>
  );
});

function TankRim(props) {
  var W2 = props.W; var H = props.H; var compact = props.compact;
  var rimW = compact ? 10 : 16;
  var innerW = W2 - rimW*2; var innerH = H - rimW*2;
  return (
    <div style={{position:"absolute",inset:0,zIndex:30,pointerEvents:"none"}}>
      <svg width={W2} height={H} style={{position:"absolute",inset:0,overflow:"visible"}}>
        <defs>
          <linearGradient id="rimTop" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#5A2E0E"/><stop offset="30%" stopColor="#8A4A1A"/><stop offset="70%" stopColor="#3A1808"/><stop offset="100%" stopColor="#1A0802"/>
          </linearGradient>
          <linearGradient id="rimLeft" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5A2E0E"/><stop offset="30%" stopColor="#8A4A1A"/><stop offset="70%" stopColor="#3A1808"/><stop offset="100%" stopColor="#1A0802"/>
          </linearGradient>
          <linearGradient id="rimRight" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#5A2E0E"/><stop offset="30%" stopColor="#8A4A1A"/><stop offset="70%" stopColor="#3A1808"/><stop offset="100%" stopColor="#1A0802"/>
          </linearGradient>
          <linearGradient id="rimBot" x1="0%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#5A2E0E"/><stop offset="30%" stopColor="#7A3A14"/><stop offset="100%" stopColor="#1A0802"/>
          </linearGradient>
        </defs>
        <rect x="0" y="0" width={W2} height={rimW} fill="url(#rimTop)" rx={compact?7:12}/>
        <rect x="0" y={H-rimW} width={W2} height={rimW} fill="url(#rimBot)" rx={compact?7:12}/>
        <rect x="0" y={rimW} width={rimW} height={innerH} fill="url(#rimLeft)"/>
        <rect x={W2-rimW} y={rimW} width={rimW} height={innerH} fill="url(#rimRight)"/>
        <rect x={rimW} y={rimW} width={innerW} height={innerH} fill="none" stroke="rgba(120,220,255,0.2)" strokeWidth="1.5"/>
        <rect x={rimW+2} y={rimW+2} width={innerW-4} height={innerH-4} fill="none" stroke="rgba(180,240,255,0.08)" strokeWidth="1"/>
        <rect x={rimW} y="2" width={innerW} height={rimW-4} fill="rgba(255,255,255,0.04)" className="amb" style={{animation:"swayA 4s ease-in-out infinite"}}/>
      </svg>
      {[{top:4,left:4},{top:4,right:4},{bottom:4,left:4},{bottom:4,right:4}].map(function(pos,i) {
        return <div key={i} style={Object.assign({position:"absolute",width:compact?7:10,height:compact?7:10,borderRadius:"50%",background:"radial-gradient(circle at 35% 35%,#8A6030,#3A1808)",boxShadow:"0 1px 3px rgba(0,0,0,0.6)",zIndex:31},pos)}/>;
      })}
    </div>
  );
}

var TankPlants = memo(function TankPlants(props) {
  var plants = props.plants; var W2 = props.W; var H = props.H;
  var onPlantClick = props.onPlantClick; var popupId = props.popupId;
  if (!plants || plants.length === 0) return null;
  return (
    <div style={{position:"absolute",inset:0,pointerEvents:"none"}}>
      {plants.map(function(p) {
        var pInfo = PLANTS[p.type];
        if (!pInfo) return null;
        // Roots sit in the gravel (its top edge is at 88%). Back and mid plants
        // are drawn behind the gravel strip so their bases are buried; carpet
        // sits on top of it; floaters hang from the surface.
        var top, shift = "translateY(-100%)", z = 7;
        if (pInfo.layer === "float") { top = "8px"; shift = "translateY(0)"; z = 9; }
        else if (pInfo.layer === "back") top = "90%";
        else if (pInfo.layer === "mid") top = "91.5%";
        else { top = "89.3%"; z = 9; }
        var xPx = p.x*(W2-60)+20;
        var isActive = popupId === p.id;
        return (
          <div key={p.id} onClick={function(e){ e.stopPropagation(); if(onPlantClick) onPlantClick(p.id); }}
            style={{position:"absolute",left:xPx,top:top,transform:"translateX(-50%) "+shift,cursor:"pointer",pointerEvents:"auto",zIndex:isActive?20:z}}>
            <PlantSVG type={p.type} stage={p.growthStage} pid={Math.round(p.id)%999} hl={isActive}/>
            {p.growing && <div style={{position:"absolute",top:-8,left:"50%",transform:"translateX(-50%)",fontSize:7,color:"#80FF80",textShadow:"0 0 5px rgba(100,255,100,0.9)",userSelect:"none",pointerEvents:"none"}}>â–²</div>}
            {p.growthStage >= 3 && !p.growing && <div style={{position:"absolute",top:-8,left:"50%",transform:"translateX(-50%)",fontSize:7,color:"#FFD060",textShadow:"0 0 5px rgba(255,200,0,0.8)",userSelect:"none",pointerEvents:"none"}}>âœ¦</div>}
            {pInfo.spread && p.spreading === false && <div style={{position:"absolute",top:-8,right:-4,fontSize:6,color:"#FF9060",userSelect:"none",pointerEvents:"none"}}>âŠ </div>}
          </div>
        );
      })}
    </div>
  );
});

function PlantPopup(props) {
  var plant = props.plant; var onGrow = props.onGrow; var onSpread = props.onSpread;
  var onProp = props.onProp; var onStore = props.onStore; var onClose = props.onClose;
  var pInfo = PLANTS[plant.type];
  if (!pInfo) return null;
  var canProp = plant.growthStage >= 3;
  return (
    <div className="plant-pop" style={{background:"linear-gradient(145deg,"+WM+","+WH+")",border:"1px solid rgba(200,135,60,0.5)",borderRadius:12,padding:"10px 12px",zIndex:50,minWidth:160,boxShadow:"0 8px 32px rgba(0,0,0,0.7)",pointerEvents:"auto"}}
      onClick={function(e){ e.stopPropagation(); }}>
      <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:10}}>
        <div style={{flexShrink:0}}><PlantSVG type={plant.type} stage={plant.growthStage} pid={Math.round(plant.id)%999}/></div>
        <div style={{flex:1}}>
          <p style={{color:PARCH,fontSize:10,fontWeight:700,fontFamily:"'Cinzel',serif",lineHeight:1.2}}>{pInfo.name}</p>
          <p style={{color:MUTED,fontSize:9,marginTop:2}}>{"Stage "+plant.growthStage+"/3"+(plant.growthStage>=3?" Â· âœ¦ Mature":"")}</p>
        </div>
        <button onClick={onClose} style={{background:"none",border:"none",color:MUTED,fontSize:14,cursor:"pointer",lineHeight:1,padding:"0 2px"}}>Ã—</button>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:6}}>
        <button onClick={onGrow} style={{display:"flex",alignItems:"center",gap:8,background:plant.growing?"rgba(100,255,100,0.12)":"rgba(255,255,255,0.05)",border:"1px solid "+(plant.growing?"rgba(100,255,100,0.4)":"rgba(255,255,255,0.12)"),borderRadius:8,padding:"7px 10px",cursor:"pointer",color:plant.growing?"#80FF80":MUTED,fontSize:10,fontWeight:600,fontFamily:"'Lato',sans-serif"}}>
          {plant.growing ? "â–  Stop Growing" : "â–² Start Growing"}
        </button>
        {pInfo.spread && (
          <button onClick={onSpread} style={{display:"flex",alignItems:"center",gap:8,background:plant.spreading!==false?"rgba(100,200,255,0.1)":"rgba(255,255,255,0.04)",border:"1px solid "+(plant.spreading!==false?"rgba(100,200,255,0.35)":"rgba(255,255,255,0.1)"),borderRadius:8,padding:"7px 10px",cursor:"pointer",color:plant.spreading!==false?"#80CCFF":MUTED,fontSize:10,fontWeight:600,fontFamily:"'Lato',sans-serif"}}>
            {plant.spreading === false ? "â†” Enable Spread" : "âŠ  Stop Spread"}
          </button>
        )}
        {canProp && (
          <button onClick={onProp} style={{background:"rgba(100,255,100,0.14)",border:"1px solid rgba(100,255,100,0.4)",borderRadius:8,padding:"7px 10px",cursor:"pointer",color:"#88FF88",fontSize:10,fontWeight:700,fontFamily:"'Lato',sans-serif"}}>
            âœ‚ Propagate
          </button>
        )}
        <button onClick={onStore} style={{background:"rgba(255,200,60,0.1)",border:"1px solid rgba(255,200,60,0.25)",borderRadius:8,padding:"7px 10px",cursor:"pointer",color:GOLD,fontSize:10,fontWeight:600,fontFamily:"'Lato',sans-serif"}}>
          â†’ Move to Storage
        </button>
      </div>
    </div>
  );
}

/* â”€â”€â”€ DECO SVGs â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function DecoCastle() {
  return (
    <svg width="54" height="52" viewBox="0 0 54 52" style={{display:"block"}}>
      <rect x="8" y="20" width="38" height="32" fill="#6A7080" rx="2"/>
      <rect x="6" y="22" width="42" height="30" fill="#7A8090" rx="2"/>
      <rect x="6" y="16" width="6" height="8" fill="#6A7080"/>
      <rect x="13" y="16" width="6" height="8" fill="#6A7080"/>
      <rect x="20" y="16" width="6" height="8" fill="#6A7080"/>
      <rect x="27" y="16" width="6" height="8" fill="#6A7080"/>
      <rect x="34" y="16" width="6" height="8" fill="#6A7080"/>
      <rect x="41" y="16" width="6" height="8" fill="#6A7080"/>
      <rect x="0" y="10" width="13" height="42" fill="#6A7080" rx="1"/>
      <rect x="41" y="10" width="13" height="42" fill="#6A7080" rx="1"/>
      <rect x="22" y="27" width="8" height="11" fill="#2A3040" rx="4"/>
      <path d="M16,52 L16,38 Q27,28 38,38 L38,52 Z" fill="#1A2030"/>
    </svg>
  );
}
function DecoChest(props) {
  var open = props.open;
  return (
    <svg width="34" height="28" viewBox="0 0 34 28" style={{display:"block"}}>
      <rect x="2" y="13" width="30" height="15" fill="#6A3A10" rx="2"/>
      <rect x="4" y="15" width="26" height="11" fill="#8A5020" rx="1"/>
      <rect x="14" y="17" width="6" height="5" fill="#C89830" rx="1"/>
      <path d="M16,17 Q17,14.5 18,17" fill="none" stroke="#C89830" strokeWidth="1.8"/>
      <rect x="2" y={open?4:7} width="30" height={open?9:7} fill="#8A5020" rx="2" style={{transition:"all 0.8s ease"}}/>
      <rect x="2" y={open?4:7} width="30" height="3" fill="#6A3A10" rx="1"/>
      {open && <ellipse cx="17" cy="13" rx="7" ry="2.5" fill="rgba(255,200,50,0.38)"/>}
    </svg>
  );
}
function DecoDriftwood() {
  return (
    <svg width="76" height="42" viewBox="0 0 76 42" style={{display:"block"}}>
      <path d="M2,34 Q18,26 34,30 Q46,34 58,24 Q66,18 74,20" stroke="#5A3A18" strokeWidth="11" fill="none" strokeLinecap="round"/>
      <path d="M2,34 Q18,26 34,30 Q46,34 58,24 Q66,18 74,20" stroke="#7A5A30" strokeWidth="7.5" fill="none" strokeLinecap="round"/>
      <path d="M34,30 Q28,16 30,6 Q32,2 34,6 Q36,16 38,30" stroke="#5A3A18" strokeWidth="7" fill="none" strokeLinecap="round"/>
      <path d="M34,30 Q28,16 30,6 Q32,2 34,6 Q36,16 38,30" stroke="#7A5A30" strokeWidth="4.2" fill="none" strokeLinecap="round"/>
      <ellipse cx="22" cy="29" rx="6" ry="3" fill="#2A6020" opacity="0.58"/>
    </svg>
  );
}
function DecoRocks() {
  return (
    <svg width="60" height="42" viewBox="0 0 60 42" style={{display:"block"}}>
      <ellipse cx="13" cy="35" rx="11.5" ry="9.5" fill="#6A6870"/>
      <ellipse cx="13" cy="33" rx="9.5" ry="6.5" fill="#7A7A82"/>
      <ellipse cx="30" cy="29" rx="15" ry="13" fill="#585860"/>
      <ellipse cx="30" cy="27" rx="13" ry="10" fill="#686872"/>
      <ellipse cx="48" cy="35" rx="12" ry="9.5" fill="#646468"/>
      <ellipse cx="48" cy="33" rx="10" ry="6.5" fill="#747478"/>
      <ellipse cx="30" cy="37" rx="7.5" ry="4.5" fill="#1A1A22" opacity="0.85"/>
    </svg>
  );
}
function DecoSkull() {
  return (
    <svg width="34" height="40" viewBox="0 0 34 40" style={{display:"block"}}>
      <ellipse cx="17" cy="17" rx="14.5" ry="16.5" fill="#D8D0C0"/>
      <ellipse cx="17" cy="15" rx="12.5" ry="12.5" fill="#E8E0D0"/>
      <ellipse cx="10" cy="15" rx="5" ry="5.5" fill="#1A1820"/>
      <ellipse cx="24" cy="15" rx="5" ry="5.5" fill="#1A1820"/>
      <path d="M14,23 Q17,21 20,23 Q17,27 14,23 Z" fill="#1A1820"/>
      <rect x="7" y="29" width="20" height="9" fill="#C8C0B0" rx="2"/>
      <rect x="7" y="31" width="20" height="7" fill="#D8D0C0" rx="1"/>
      <rect x="8" y="29" width="3" height="5.5" fill="#E8E0D0" rx="1"/>
      <rect x="12" y="29" width="3" height="5.5" fill="#E8E0D0" rx="1"/>
      <rect x="16" y="29" width="3" height="5.5" fill="#E8E0D0" rx="1"/>
      <rect x="20" y="29" width="3" height="5.5" fill="#E8E0D0" rx="1"/>
    </svg>
  );
}
function DecoColumn() {
  return (
    <svg width="28" height="68" viewBox="0 0 28 68" style={{display:"block"}}>
      <rect x="0" y="60" width="28" height="8" fill="#8A8470" rx="1"/>
      <rect x="3" y="10" width="22" height="52" fill="#9A9480"/>
      <line x1="5" y1="10" x2="5" y2="62" stroke="#7A7468" strokeWidth="1.1" opacity="0.52"/>
      <line x1="9" y1="10" x2="9" y2="62" stroke="#7A7468" strokeWidth="1.1" opacity="0.52"/>
      <line x1="13" y1="10" x2="13" y2="62" stroke="#7A7468" strokeWidth="1.1" opacity="0.52"/>
      <line x1="17" y1="10" x2="17" y2="62" stroke="#7A7468" strokeWidth="1.1" opacity="0.52"/>
      <line x1="21" y1="10" x2="21" y2="62" stroke="#7A7468" strokeWidth="1.1" opacity="0.52"/>
      <rect x="0" y="7" width="28" height="6" fill="#8A8470" rx="1"/>
      <path d="M0,8 Q14,2 28,8" fill="#9A9480"/>
      <ellipse cx="7" cy="43" rx="5" ry="2.3" fill="#2A6020" opacity="0.48"/>
    </svg>
  );
}
function DecoCrystal() {
  return (
    <svg width="46" height="54" viewBox="0 0 46 54" style={{display:"block"}}>
      <path d="M23,4 L29,30 L23,54 L17,30 Z" fill="#9060C0" opacity="0.88"/>
      <path d="M23,4 L29,30 L23,54 L17,30 Z" fill="#C090F0" opacity="0.28"/>
      <path d="M13,12 L19,38 L13,52 L7,38 Z" fill="#7840A8" opacity="0.82"/>
      <path d="M33,10 L39,36 L33,50 L27,36 Z" fill="#8050B8" opacity="0.82"/>
      <path d="M5,22 L11,44 L5,54 L0,44 Z" fill="#6030A0" opacity="0.7"/>
      <path d="M41,20 L46,42 L41,54 L36,42 Z" fill="#6838A8" opacity="0.7"/>
      <ellipse cx="23" cy="52" rx="21" ry="3.5" fill="#8040C0" opacity="0.32"/>
    </svg>
  );
}
function DecoBubbler() {
  return (
    <svg width="22" height="16" viewBox="0 0 22 16" style={{display:"block"}}>
      <rect x="1" y="11" width="20" height="5" rx="2.5" fill="#888"/>
      <rect x="3" y="12" width="16" height="3" rx="1.5" fill="#AAA" opacity="0.6"/>
    </svg>
  );
}

var DECO_COMPS = { bubbler:DecoBubbler, castle:DecoCastle, chest:DecoChest, driftwood:DecoDriftwood, rocks:DecoRocks, skull:DecoSkull, column:DecoColumn, crystal:DecoCrystal };

var TankDecos = memo(function TankDecos(props) {
  var decos = props.decos; var W2 = props.W; var H = props.H;
  var [chestOpen, setChestOpen] = useState({});
  useEffect(function() {
    var timers = decos.filter(function(d){ return d.type === "chest"; }).map(function(d) {
      return setInterval(function(){ setChestOpen(function(prev){ var n=Object.assign({},prev); n[d.id]=!prev[d.id]; return n; }); }, 3200+Math.random()*1800);
    });
    return function(){ timers.forEach(clearInterval); };
  }, [decos.map(function(d){ return d.id; }).join(",")]);
  return (
    <div style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:6}}>
      {decos.map(function(d) {
        var info = DECOS[d.type];
        if (!info) return null;
        var xPx = d.x*(W2-90)+25;
        var yBase = "89%";
        if (d.type === "column" || d.type === "crystal") yBase = "87%";
        if (d.type === "driftwood") yBase = "92%";
        var DC = DECO_COMPS[d.type];
        if (!DC) return null;
        return (
          <div key={d.id} style={{position:"absolute",left:xPx,top:yBase,transform:"translateX(-50%) translateY(-100%)"}}>
            <DC open={chestOpen[d.id]}/>
          </div>
        );
      })}
    </div>
  );
});

/* â”€â”€â”€ TANK DISPLAY â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function TankDisplay(props) {
  var fishList = props.fishList; var plants = props.plants || [];
  var decos = props.decos || []; var active = props.active;
  var tankId = props.tankId; var onSelect = props.onSelect; var compact = props.compact;
  var onPlantClick = props.onPlantClick; var popupId = props.popupId;
  var onFishClick = props.onFishClick;

  var H = compact ? 158 : 295; var W2 = 520;
  var rimW = compact ? 8 : 14;
  var powerMode = usePowerMode();
  var innerRef = useRef(null);
  var inner = useElementSize(innerRef);
  var fishScale = compact ? 0.6 : 1;
  var positions = useBehaviorPositions(fishList, powerMode, { w: inner.w || W2, h: inner.h || H, scale: fishScale });
  var hasBubbler = decos.some(function(d){ return d.type === "bubbler"; });
  var bubblerDeco = null;
  for (var di=0; di<decos.length; di++) { if (decos[di].type === "bubbler") { bubblerDeco = decos[di]; break; } }
  var bubblerX = hasBubbler && bubblerDeco ? bubblerDeco.x*100 : null;

  var [ripples, setRipples] = useState([]);

  var handleClick = useCallback(function(e) {
    if (compact) { if (onSelect) onSelect(); return; }
    var rect = e.currentTarget.getBoundingClientRect();
    var x = e.clientX - rect.left; var y = e.clientY - rect.top;
    var id = Date.now();
    setRipples(function(prev){ return prev.concat([{id:id,x:x,y:y}]); });
    setTimeout(function(){ setRipples(function(prev){ return prev.filter(function(r){ return r.id !== id; }); }); }, 900);
    if (typeof navigator !== "undefined" && navigator.vibrate) navigator.vibrate(18);
  }, [compact, onSelect]);

  return (
    <div onClick={handleClick} className={"pm-"+powerMode} style={{position:"relative",width:"100%",height:H,borderRadius:compact?10:18,overflow:"hidden",cursor:compact?"pointer":"default",flexShrink:0}}>
      <div ref={innerRef} style={{position:"absolute",left:rimW,top:rimW,right:rimW,bottom:rimW,overflow:"hidden",borderRadius:4}}>
        <TankBG W={W2} H={H}/>
        <BackStems W={W2} H={H} count={compact?7:13}/>
        <TankDecos decos={decos} W={W2} H={H}/>
        <TankPlants plants={plants} onPlantClick={onPlantClick} W={W2} H={H} popupId={popupId}/>
        <Bubbles bubblerX={bubblerX}/>
        <FishLayer fishList={fishList} positions={positions} size={inner} scale={fishScale} onFishClick={onFishClick}/>
        {ripples.map(function(r) {
          return (
            <div key={r.id} style={{position:"absolute",left:r.x,top:r.y,width:0,height:0,zIndex:14,pointerEvents:"none"}}>
              <div style={{position:"absolute",transform:"translate(-50%,-50%)",width:80,height:80,borderRadius:"50%",border:"2px solid rgba(180,240,255,0.7)",animation:"ripple 0.9s ease-out forwards"}}/>
              <div style={{position:"absolute",transform:"translate(-50%,-50%)",width:40,height:40,borderRadius:"50%",border:"1.5px solid rgba(200,255,255,0.5)",animation:"ripple 0.7s ease-out 0.1s forwards"}}/>
            </div>
          );
        })}
        <div style={{position:"absolute",bottom:0,left:0,right:0,height:"12%",background:"linear-gradient(180deg,#0C1E14 0%,#080E0A 100%)",borderTop:"1px solid rgba(28,58,36,0.5)",zIndex:8}}/>
        <div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,rgba(120,220,255,0.06) 0%,transparent 7%,transparent 93%,rgba(120,220,255,0.06) 100%)",pointerEvents:"none",zIndex:11}}/>
        <div style={{position:"absolute",top:0,left:0,right:0,height:8,background:"rgba(140,230,255,0.08)",borderBottom:"1px solid rgba(120,215,245,0.16)",zIndex:12}}/>
        {fishList.length===0 && plants.length===0 && decos.length===0 && (
          <div style={{position:"absolute",inset:0,display:"flex",alignItems:"center",justifyContent:"center",zIndex:13,pointerEvents:"none"}}>
            <p style={{color:"rgba(100,180,200,0.25)",fontSize:11,letterSpacing:2,fontFamily:"'Cinzel',serif"}}>EMPTY</p>
          </div>
        )}
      </div>
      <TankRim W={W2} H={H} compact={compact}/>
      {compact && <div style={{position:"absolute",top:16,left:18,background:"rgba(0,0,0,0.55)",borderRadius:5,padding:"2px 8px",fontSize:8,color:"rgba(180,220,255,0.72)",letterSpacing:1.2,zIndex:35,fontFamily:"'Cinzel',serif"}}>{"TANK "+tankId+" "+(active?"âœ¦":"")}</div>}
    </div>
  );
}

/* â”€â”€â”€ AUDIO â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function useAudio() {
  var ctx = useRef(null); var gain = useRef(null); var nodes = useRef([]);
  var start = useCallback(function() {
    if (ctx.current) return;
    try {
      ctx.current = new (window.AudioContext || window.webkitAudioContext)();
      gain.current = ctx.current.createGain();
      gain.current.gain.value = 0.22;
      gain.current.connect(ctx.current.destination);
      var bufSize = ctx.current.sampleRate * 3;
      var buf = ctx.current.createBuffer(1, bufSize, ctx.current.sampleRate);
      var data = buf.getChannelData(0);
      var last = 0;
      for (var i=0; i<bufSize; i++) { last = 0.99*last + 0.01*(Math.random()*2-1); data[i] = last*18; }
      var src = ctx.current.createBufferSource(); src.buffer = buf; src.loop = true;
      var lp = ctx.current.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 380;
      var hp = ctx.current.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 60;
      src.connect(lp); lp.connect(hp); hp.connect(gain.current); src.start();
      nodes.current.push(src);
      var myCtx = ctx.current;
      var scheduleBubble = function() {
        if (!ctx.current || ctx.current !== myCtx) return;
        var osc = ctx.current.createOscillator(); var g = ctx.current.createGain();
        var bp = ctx.current.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 800+Math.random()*400; bp.Q.value = 12;
        osc.frequency.value = 200+Math.random()*150; osc.type = "sine";
        g.gain.setValueAtTime(0, ctx.current.currentTime);
        g.gain.linearRampToValueAtTime(0.06+Math.random()*0.04, ctx.current.currentTime+0.01);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.current.currentTime+0.18);
        osc.connect(bp); bp.connect(g); g.connect(gain.current);
        osc.start(); osc.stop(ctx.current.currentTime+0.2);
        setTimeout(scheduleBubble, 1200+Math.random()*2800);
      };
      scheduleBubble();
    } catch(e) {}
  }, []);
  var stop = useCallback(function() {
    nodes.current.forEach(function(n){ try{n.stop();}catch(e){} }); nodes.current = [];
    if (ctx.current) { ctx.current.close(); ctx.current = null; }
  }, []);
  return { start:start, stop:stop };
}

/* â”€â”€â”€ ZEN MODE (wallpaper) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
var ZEN_FISH = [
  // Gouramis â€” Kenya's favorites
  { id:1, speciesId:"dwarf_gourami", age:10 },
  { id:2, speciesId:"dwarf_gourami", age:10 },
  // Kuhli loaches
  { id:3, speciesId:"kuhli_loach", age:10 },
  { id:4, speciesId:"kuhli_loach", age:10 },
  { id:5, speciesId:"kuhli_loach", age:10 },
  // Albino corydoras â€” Qua is id:6 (the one with the fin)
  { id:6, speciesId:"corydoras", color:"albino", age:10, name:"Qua" },
  { id:7, speciesId:"corydoras", color:"albino", age:10 },
  { id:8, speciesId:"corydoras", color:"albino", age:10 },
  { id:9, speciesId:"corydoras", color:"albino", age:10 },
  // Neon tetras â€” schooling color
  { id:10, speciesId:"neon_tetra", age:10 },
  { id:11, speciesId:"neon_tetra", age:10 },
  { id:12, speciesId:"neon_tetra", age:10 },
  { id:13, speciesId:"neon_tetra", age:10 },
  { id:14, speciesId:"neon_tetra", age:10 },
  { id:15, speciesId:"neon_tetra", age:10 },
  // Cherry shrimp â€” mixed colors
  { id:16, speciesId:"cherry_shrimp", color:"red", age:10 },
  { id:17, speciesId:"cherry_shrimp", color:"blue", age:10 },
  { id:18, speciesId:"cherry_shrimp", color:"golden", age:10 },
  { id:19, speciesId:"cherry_shrimp", color:"orange", age:10 },
  // Plants are her thing â€” heavy plant load in ZEN_PLANTS
  { id:20, speciesId:"otocinclus", age:10 },
  { id:21, speciesId:"nerite_snail", age:10 },
  { id:22, speciesId:"nerite_snail", age:10 },
  { id:23, speciesId:"ember_tetra", age:10 },
  { id:24, speciesId:"ember_tetra", age:10 },
  { id:25, speciesId:"ember_tetra", age:10 },
];
var ZEN_PLANTS = [
  // Heavy planted tank â€” Kenya's style
  // Carpet
  { id:101, type:"dwarf_tears", x:0.15, growthStage:3, growing:false },
  { id:102, type:"dwarf_tears", x:0.32, growthStage:3, growing:false },
  { id:103, type:"dwarf_tears", x:0.50, growthStage:3, growing:false },
  { id:104, type:"monte_carlo", x:0.68, growthStage:3, growing:false },
  { id:105, type:"java_moss", x:0.08, growthStage:3, growing:false },
  { id:106, type:"java_moss", x:0.42, growthStage:3, growing:false },
  { id:107, type:"java_moss", x:0.82, growthStage:3, growing:false },
  { id:108, type:"staurogyne", x:0.58, growthStage:3, growing:false },
  // Midground
  { id:109, type:"anubias", x:0.22, growthStage:3, growing:false },
  { id:110, type:"anubias", x:0.72, growthStage:3, growing:false },
  { id:111, type:"java_fern", x:0.38, growthStage:3, growing:false },
  { id:112, type:"java_fern", x:0.88, growthStage:3, growing:false },
  { id:113, type:"buce", x:0.52, growthStage:3, growing:false },
  { id:114, type:"buce", x:0.30, growthStage:3, growing:false },
  { id:115, type:"crypt", x:0.15, growthStage:3, growing:false },
  { id:116, type:"crypt", x:0.62, growthStage:3, growing:false },
  // Background
  { id:117, type:"vallisneria", x:0.05, growthStage:3, growing:false },
  { id:118, type:"vallisneria", x:0.92, growthStage:3, growing:false },
  { id:119, type:"amazon_sword", x:0.48, growthStage:3, growing:false },
  { id:120, type:"rotala", x:0.75, growthStage:3, growing:false },
  { id:121, type:"rotala", x:0.18, growthStage:3, growing:false },
  { id:122, type:"ludwigia", x:0.60, growthStage:3, growing:false },
  { id:123, type:"hornwort", x:0.35, growthStage:3, growing:false },
  // Floating
  { id:124, type:"frogbit", x:0.20, growthStage:2, growing:false },
  { id:125, type:"frogbit", x:0.55, growthStage:2, growing:false },
  { id:126, type:"salvinia", x:0.78, growthStage:2, growing:false },
  { id:127, type:"salvinia", x:0.38, growthStage:2, growing:false },
];
var ZEN_DECOS = [
  { id:201, type:"driftwood", x:0.35 },
  { id:202, type:"rocks", x:0.68 },
  { id:203, type:"bubbler", x:0.82 },
  { id:204, type:"crystal", x:0.15 },
];

export function ZenMode() {
  var rootRef = useRef(null);
  var measured = useElementSize(rootRef);
  var dims = measured.w ? measured : { w: window.innerWidth, h: window.innerHeight };
  var powerMode = usePowerMode();
  var ZEN_SCALE = 1.3;
  var positions = useBehaviorPositions(ZEN_FISH, powerMode, { w: dims.w, h: dims.h, scale: ZEN_SCALE });
  var audio = useAudio();


  // Ambient sound only when plugged in.
  useEffect(function() {
    if (powerMode === "normal") audio.start(); else audio.stop();
  }, [powerMode]);
  useEffect(function() { return function() { audio.stop(); }; }, []);

  var W2 = dims.w;
  var H = dims.h;
  var hasBubbler = ZEN_DECOS.some(function(d){ return d.type === "bubbler"; });
  var bubblerDeco = null;
  for (var di=0; di<ZEN_DECOS.length; di++) { if (ZEN_DECOS[di].type === "bubbler") { bubblerDeco = ZEN_DECOS[di]; break; } }
  var bubblerX = hasBubbler && bubblerDeco ? bubblerDeco.x*100 : null;

  return (
    <div ref={rootRef} className={"pm-"+powerMode} style={{position:"fixed",inset:0,overflow:"hidden",cursor:"default",background:"#020810"}}>
      <style>{CSS}</style>
      <TankBG W={W2} H={H}/>
      {measured.w ? <BackStems key={W2+"x"+H} W={W2} H={H} count={Math.round(W2/38)}/> : null}
      <TankDecos decos={ZEN_DECOS} W={W2} H={H}/>
      <TankPlants plants={ZEN_PLANTS} W={W2} H={H}/>
      <Bubbles bubblerX={bubblerX}/>
      <FishLayer fishList={ZEN_FISH} positions={positions} size={dims} scale={ZEN_SCALE}/>
      <div style={{position:"absolute",bottom:0,left:0,right:0,height:"12%",background:"linear-gradient(180deg,#0C1E14 0%,#080E0A 100%)",borderTop:"1px solid rgba(28,58,36,0.5)",zIndex:8}}/>
      <div style={{position:"absolute",inset:0,background:"linear-gradient(90deg,rgba(120,220,255,0.04) 0%,transparent 5%,transparent 95%,rgba(120,220,255,0.04) 100%)",pointerEvents:"none",zIndex:11}}/>
      <div style={{position:"absolute",top:0,left:0,right:0,height:8,background:"rgba(140,230,255,0.06)",borderBottom:"1px solid rgba(120,215,245,0.1)",zIndex:12}}/>
    </div>
  );
}

/* â”€â”€â”€ MAIN APP â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
export default function AquariumGame() {
  var [money, setMoney] = useState(160);
  var [t1Fish, setT1Fish] = useState([]);
  var [t1Plants, setT1Plants] = useState([]);
  var [t1Decos, setT1Decos] = useState([]);
  var [t2Fish, setT2Fish] = useState(null);
  var [t2Plants, setT2Plants] = useState(null);
  var [t2Decos, setT2Decos] = useState(null);
  var [storage, setStorage] = useState({ fish:[], plants:[] });
  var [breeder, setBreeder] = useState([]);
  var [activeTank, setActiveTank] = useState(1);
  var [shopOpen, setShopOpen] = useState(false);
  var [shopTab, setShopTab] = useState("fish");
  var [plantLayer, setPlantLayer] = useState("carpet");
  var [storeOpen, setStoreOpen] = useState(false);
  var [storeTab, setStoreTab] = useState("fish");
  var [breederOpen, setBreederOpen] = useState(false);
  var [breederMsg, setBreederMsg] = useState("");
  var [breedPct, setBreedPct] = useState(0);
  var [coinPop, setCoinPop] = useState(null);
  var [babyPop, setBabyPop] = useState(null);
  var [plantPopup, setPlantPopup] = useState(null);
  var [sellPopup, setSellPopup] = useState(null);
  var [audioOn, setAudioOn] = useState(false);
  var growthRef = useRef(null);
  var breedTimerRef = useRef(null);
  var audio = useAudio();

  var activeFish = activeTank === 1 ? t1Fish : (t2Fish || []);
  var activePlants = activeTank === 1 ? t1Plants : (t2Plants || []);
  var activeDecos = activeTank === 1 ? t1Decos : (t2Decos || []);
  var allFish = t1Fish.concat(t2Fish || []);
  var allPlants = t1Plants.concat(t2Plants || []);

  function setActiveFish(updater) { if (activeTank === 1) setT1Fish(updater); else setT2Fish(updater); }
  function setActivePlants(updater) { if (activeTank === 1) setT1Plants(updater); else setT2Plants(updater); }
  function setActiveDecos(updater) { if (activeTank === 1) setT1Decos(updater); else setT2Decos(updater); }

  function showCoin(txt) { setCoinPop(txt); setTimeout(function(){ setCoinPop(null); }, 900); }

  // Plant growth
  useEffect(function() {
    clearInterval(growthRef.current);
    function growTank(plants, setPlants) {
      if (!plants || plants.length === 0) return;
      var changed = false;
      var newPlants = [];
      plants.forEach(function(p) {
        if (!p.growing || p.growthStage >= 3) { newPlants.push(p); return; }
        newPlants.push(Object.assign({}, p, { growthStage: p.growthStage+1 }));
        changed = true;
        var pInfo = PLANTS[p.type];
        if (p.growthStage+1 >= 3 && pInfo && pInfo.spread && p.spreading !== false) {
          var nx = Math.max(0.02, Math.min(0.97, p.x + (Math.random()-0.5)*0.13));
          var tooClose = plants.some(function(pp){ return Math.abs(pp.x-nx)<0.04 && pp.type===p.type; });
          if (!tooClose) newPlants.push({ id: Date.now()+Math.random()*9999, type:p.type, x:nx, growthStage:0, growing:false, spreading:p.spreading });
        }
      });
      if (changed) setPlants(newPlants.slice());
    }
    growthRef.current = setInterval(function() {
      growTank(t1Plants, setT1Plants);
      if (t2Plants) growTank(t2Plants, setT2Plants);
    }, 11000);
    return function() { clearInterval(growthRef.current); };
  }, [t1Plants, t2Plants]);

  // Fish aging
  useEffect(function() {
    var iv = setInterval(function() {
      setT1Fish(function(prev){ return prev.map(function(f){ return Object.assign({},f,{age:(f.age||0)+1}); }); });
      setT2Fish(function(prev){ if(!prev) return prev; return prev.map(function(f){ return Object.assign({},f,{age:(f.age||0)+1}); }); });
    }, 8000);
    return function(){ clearInterval(iv); };
  }, []);

  // Breeder msg clear
  useEffect(function() {
    if (!breederMsg) return;
    var t = setTimeout(function(){ setBreederMsg(""); }, 3200);
    return function(){ clearTimeout(t); };
  }, [breederMsg]);

  // Breed progress
  useEffect(function() {
    clearInterval(breedTimerRef.current);
    if (breeder.length === 2 && breeder[0].speciesId === breeder[1].speciesId) {
      setBreedPct(0);
      var p = 0;
      breedTimerRef.current = setInterval(function() {
        p += 2; setBreedPct(p);
        if (p >= 100) {
          clearInterval(breedTimerRef.current);
          setTimeout(spawnBabies, 400);
        }
      }, 180);
    }
    return function(){ clearInterval(breedTimerRef.current); };
  }, [breeder.length, breeder[0] && breeder[0].speciesId]);

  function buyFish(spId) {
    var sp = SPECIES[spId];
    if (money < sp.price) return;
    setMoney(function(m){ return m - sp.price; });
    showCoin("-$"+sp.price);
    var color = spId === "cherry_shrimp" ? SCOL_KEYS[Math.floor(Math.random()*SCOL_KEYS.length)] : undefined;
    setActiveFish(function(prev){ return (prev||[]).concat([{ id:Date.now()+Math.random()*9999, speciesId:spId, color:color, age:0 }]); });
  }

  function sellFish(fishId) {
    var fish = allFish.filter(function(f){ return f.id===fishId; })[0];
    if (!fish) return;
    var sp = SPECIES[fish.speciesId];
    var stage = getStage(fish.age || 0);
    var val = stage===2 ? sp.sell : stage===1 ? Math.ceil(sp.sell*0.6) : Math.ceil(sp.sell*0.3);
    setMoney(function(m){ return m+val; }); showCoin("+$"+val);
    setT1Fish(function(prev){ return prev.filter(function(f){ return f.id!==fishId; }); });
    setT2Fish(function(prev){ if(!prev) return prev; return prev.filter(function(f){ return f.id!==fishId; }); });
    setStorage(function(prev){ return Object.assign({},prev,{fish:prev.fish.filter(function(f){ return f.id!==fishId; })}); });
  }

  function buyPlant(pId) {
    var p = PLANTS[pId];
    if (money < p.price) return;
    setMoney(function(m){ return m-p.price; }); showCoin("-$"+p.price);
    setActivePlants(function(prev){ return (prev||[]).concat([{ id:Date.now()+Math.random()*9999, type:pId, x:0.08+Math.random()*0.82, growthStage:0, growing:false, spreading:undefined }]); });
  }

  function buyDeco(dId) {
    var d = DECOS[dId];
    if (money < d.price) return;
    setMoney(function(m){ return m-d.price; }); showCoin("-$"+d.price);
    setActiveDecos(function(prev){ return (prev||[]).concat([{ id:Date.now()+Math.random()*9999, type:dId, x:0.1+Math.random()*0.78 }]); });
  }

  function buyTank2() {
    if (money < 75) return;
    setMoney(function(m){ return m-75; }); showCoin("-$75");
    setT2Fish([]); setT2Plants([]); setT2Decos([]);
  }

  function updatePlant(plantId, patch) {
    function tog(plants) { if (!plants) return plants; return plants.map(function(p){ return p.id===plantId ? Object.assign({},p,patch) : p; }); }
    setT1Plants(tog); if (t2Plants) setT2Plants(tog);
    setStorage(function(prev){ return Object.assign({},prev,{plants:prev.plants.map(function(p){ return p.id===plantId?Object.assign({},p,patch):p; })}); });
  }

  function propagatePlant(plantId) {
    var plant = allPlants.filter(function(p){ return p.id===plantId; })[0];
    if (!plant || plant.growthStage < 3) return;
    var baby = { id:Date.now()+Math.random()*9999, type:plant.type, x:Math.max(0.02,Math.min(0.97,plant.x+(Math.random()-0.5)*0.1)), growthStage:0, growing:false, spreading:plant.spreading };
    function revert(plants) {
      if (!plants) return plants;
      var r = plants.map(function(p){ return p.id===plantId ? Object.assign({},p,{growthStage:1}) : p; });
      if (r.some(function(p){ return p.id===plantId; })) return r.concat([baby]);
      return r;
    }
    setT1Plants(revert); if (t2Plants) setT2Plants(revert);
    setPlantPopup(null);
  }

  function movePlantToStorage(plantId) {
    var plant = allPlants.filter(function(p){ return p.id===plantId; })[0];
    if (!plant) return;
    setT1Plants(function(prev){ return prev.filter(function(p){ return p.id!==plantId; }); });
    if (t2Plants) setT2Plants(function(prev){ return prev.filter(function(p){ return p.id!==plantId; }); });
    setStorage(function(prev){ return Object.assign({},prev,{plants:prev.plants.concat([plant])}); });
    setPlantPopup(null);
  }

  function releasePlant(plantId) {
    var plant = storage.plants.filter(function(p){ return p.id===plantId; })[0];
    if (!plant) return;
    setStorage(function(prev){ return Object.assign({},prev,{plants:prev.plants.filter(function(p){ return p.id!==plantId; })}); });
    setActivePlants(function(prev){ return (prev||[]).concat([Object.assign({},plant,{x:0.1+Math.random()*0.78})]); });
  }

  function moveToStorage(fishId) {
    var fish = allFish.filter(function(f){ return f.id===fishId; })[0];
    if (!fish) return;
    setT1Fish(function(prev){ return prev.filter(function(f){ return f.id!==fishId; }); });
    if (t2Fish) setT2Fish(function(prev){ return prev.filter(function(f){ return f.id!==fishId; }); });
    setStorage(function(prev){ return Object.assign({},prev,{fish:prev.fish.concat([fish])}); });
  }

  function releaseFish(fishId) {
    var fish = storage.fish.filter(function(f){ return f.id===fishId; })[0];
    if (!fish) return;
    setStorage(function(prev){ return Object.assign({},prev,{fish:prev.fish.filter(function(f){ return f.id!==fishId; })}); });
    setActiveFish(function(prev){ return (prev||[]).concat([fish]); });
  }

  function addToBreeder(fish) {
    if (breeder.length >= 2) { setBreederMsg("Tank full. Remove a fish first."); return; }
    if (breeder.length === 1 && breeder[0].speciesId !== fish.speciesId) {
      var name = SPECIES[breeder[0].speciesId] ? SPECIES[breeder[0].speciesId].name : "same species";
      setBreederMsg("Put a "+name+" in â€” or remove first."); return;
    }
    setBreeder(function(prev){ return prev.concat([fish]); });
    setT1Fish(function(prev){ return prev.filter(function(f){ return f.id!==fish.id; }); });
    if (t2Fish) setT2Fish(function(prev){ return prev.filter(function(f){ return f.id!==fish.id; }); });
  }

  function removeFromBreeder(fishId) {
    var fish = breeder.filter(function(f){ return f.id===fishId; })[0];
    if (!fish) return;
    setBreeder(function(prev){ return prev.filter(function(f){ return f.id!==fishId; }); });
    setActiveFish(function(prev){ return (prev||[]).concat([fish]); });
  }

  function spawnBabies() {
    if (breeder.length !== 2 || breeder[0].speciesId !== breeder[1].speciesId) return;
    var spId = breeder[0].speciesId; var sp = SPECIES[spId];
    var count = sp.cat === "shrimp" ? 3+Math.floor(Math.random()*4) : 1+Math.floor(Math.random()*2);
    var babies = [];
    for (var i=0; i<count; i++) {
      var color = spId === "cherry_shrimp" ? breedColor(breeder[0].color, breeder[1].color) : undefined;
      babies.push({ id:Date.now()+Math.random()*99999, speciesId:spId, color:color, age:0 });
    }
    setT1Fish(function(prev){ return prev.concat(babies); });
    var returned = breeder.slice();
    setBreeder([]);
    setActiveFish(function(prev){ return (prev||[]).concat(returned); });
    setBabyPop("ðŸ£ "+count+" "+sp.name+" born!");
    setTimeout(function(){ setBabyPop(null); }, 3000);
  }

  var popupPlant = plantPopup ? allPlants.filter(function(p){ return p.id===plantPopup.plantId; })[0] : null;

  // Grouped data for shop/roster
  var fishByCat = {};
  var CAT_ORDER = ["fish","shrimp","snail","amphibian"];
  var CAT_LABEL = { fish:"ðŸŸ Fish", shrimp:"ðŸ¦ Shrimp", snail:"ðŸŒ Snails", amphibian:"ðŸ¸ Amphibians" };
  Object.keys(SPECIES).forEach(function(spId) {
    var sp = SPECIES[spId];
    if (!fishByCat[sp.cat]) fishByCat[sp.cat] = [];
    fishByCat[sp.cat].push(spId);
  });

  var ownedCount = {};
  allFish.forEach(function(f){ ownedCount[f.speciesId] = (ownedCount[f.speciesId]||0)+1; });

  var activeFishBySp = {};
  activeFish.forEach(function(f){ if (!activeFishBySp[f.speciesId]) activeFishBySp[f.speciesId]=[]; activeFishBySp[f.speciesId].push(f); });

  var storageFishBySp = {};
  storage.fish.forEach(function(f){ if (!storageFishBySp[f.speciesId]) storageFishBySp[f.speciesId]=[]; storageFishBySp[f.speciesId].push(f); });

  var storagePlantsByType = {};
  storage.plants.forEach(function(p){ if (!storagePlantsByType[p.type]) storagePlantsByType[p.type]=[]; storagePlantsByType[p.type].push(p); });

  var activePlantsByType = {};
  activePlants.forEach(function(p){ if (!activePlantsByType[p.type]) activePlantsByType[p.type]=[]; activePlantsByType[p.type].push(p); });

  function toggleAudio() {
    if (audioOn) { audio.stop(); setAudioOn(false); } else { audio.start(); setAudioOn(true); }
  }

  /* â”€â”€ SHOP PANEL â”€â”€ */
  function ShopPanel() {
    if (!shopOpen) return null;
    return (
      <div style={{position:"fixed",inset:0,zIndex:200,background:"rgba(0,0,0,0.82)",display:"flex",alignItems:"flex-end"}} onClick={function(e){ if(e.target===e.currentTarget) setShopOpen(false); }}>
        <div className="slide-up" style={{width:"100%",maxWidth:540,margin:"0 auto",background:WL,borderRadius:"22px 22px 0 0",maxHeight:"88vh",overflow:"hidden",display:"flex",flexDirection:"column",boxShadow:"0 -8px 50px rgba(0,0,0,0.72)"}}>
          <div style={{background:"linear-gradient(160deg,"+W+","+WL+")",padding:"20px 20px 0",borderBottom:"1px solid rgba(200,135,60,0.28)"}}>
            <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:13}}>
              <div>
                <p style={{fontFamily:"'Cinzel',serif",color:GOLD,fontSize:18,fontWeight:700,letterSpacing:2.5,lineHeight:1.1}}>AQUA SUPPLY CO.</p>
                <p style={{fontSize:9,color:AMB,opacity:0.72,letterSpacing:2.2,marginTop:3}}>FINE SPECIMENS AND BOTANICALS</p>
              </div>
              <div style={{background:"linear-gradient(135deg,"+WH+","+WM+")",border:"1px solid rgba(200,135,60,0.4)",borderRadius:10,padding:"6px 14px",boxShadow:"0 3px 0 "+W+",0 4px 12px rgba(200,135,60,0.2)"}}>
                <p style={{fontFamily:"'Cinzel',serif",fontSize:22,fontWeight:700,color:GOLDL,lineHeight:1}}>{"$"+money}</p>
                <p style={{fontSize:8,color:MUTED,letterSpacing:1.2,textAlign:"center"}}>FUNDS</p>
              </div>
            </div>
            <div style={{display:"flex",gap:2,overflowX:"auto"}}>
              {["fish","plants","decos","sell","upgrades"].map(function(t) {
                return <button key={t} onClick={function(){ setShopTab(t); }} style={{flexShrink:0,padding:"8px 12px",background:shopTab===t?"rgba(200,135,60,0.18)":"transparent",border:"none",borderRadius:"8px 8px 0 0",color:shopTab===t?GOLD:MUTED,fontFamily:"'Cinzel',serif",fontSize:9,letterSpacing:1,cursor:"pointer",textTransform:"uppercase",borderBottom:shopTab===t?"2px solid "+GOLD:"2px solid transparent",transition:"all 0.18s"}}>{t}</button>;
              })}
            </div>
          </div>
          <div style={{overflowY:"auto",padding:16,flex:1}}>
            {shopTab === "fish" && (
              <div>
                {CAT_ORDER.map(function(cat) {
                  var spIds = fishByCat[cat];
                  if (!spIds) return null;
                  return (
                    <div key={cat} style={{marginBottom:22}}>
                      <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
                        <div style={{height:1,flex:1,background:"linear-gradient(90deg,transparent,rgba(200,135,60,0.35))"}}/>
                        <p style={{fontFamily:"'Cinzel',serif",fontSize:10,color:AMB,letterSpacing:2}}>{CAT_LABEL[cat]}</p>
                        <div style={{height:1,flex:1,background:"linear-gradient(90deg,rgba(200,135,60,0.35),transparent)"}}/>
                      </div>
                      <div style={{display:"flex",flexDirection:"column",gap:10}}>
                        {spIds.map(function(spId) {
                          var sp = SPECIES[spId]; var can = money >= sp.price;
                          var FC = FISH_COMPS[spId]; if (!FC) return null;
                          return (
                            <div key={spId} style={{background:"linear-gradient(145deg,"+WM+","+WH+")",borderRadius:14,border:"1px solid rgba(200,135,60,0.22)",overflow:"hidden",boxShadow:"0 2px 8px rgba(0,0,0,0.3)"}}>
                              <div style={{height:62,background:"linear-gradient(180deg,#020C14 0%,#071C2C 100%)",position:"relative",overflow:"hidden",display:"flex",alignItems:"center",justifyContent:"center"}}>
                                <div style={{position:"absolute",bottom:0,left:0,right:0,height:"20%",background:"#061210"}}/>
                                <FC size={sp.size*0.88} flip={false} color={spId==="cherry_shrimp"?"red":undefined}/>
                                {ownedCount[spId]>0 && <div style={{position:"absolute",top:6,right:9,background:"rgba(28,168,144,0.32)",border:"1px solid rgba(40,196,168,0.5)",borderRadius:16,padding:"2px 8px",fontSize:8,color:"#40D4B4",fontFamily:"'Cinzel',serif"}}>{"x"+ownedCount[spId]}</div>}
                              </div>
                              <div style={{padding:"10px 14px"}}>
                                <div style={{display:"flex",alignItems:"flex-start",justifyContent:"space-between",marginBottom:5}}>
                                  <div>
                                    <p style={{color:PARCH,fontFamily:"'Cinzel',serif",fontSize:12,fontWeight:600,lineHeight:1.2}}>{sp.name}</p>
                                  </div>
                                  <div style={{background:"linear-gradient(135deg,"+WH+","+WM+")",border:"1px solid rgba(200,135,60,0.35)",borderRadius:7,padding:"3px 10px",boxShadow:"0 2px 0 "+W}}>
                                    <p style={{color:GOLDL,fontSize:15,fontFamily:"'Cinzel',serif",fontWeight:700}}>{"$"+sp.price}</p>
                                  </div>
                                </div>
                                <p style={{color:MUTED,fontSize:10,lineHeight:1.6,marginBottom:8}}>{sp.desc}</p>
                                <div style={{display:"flex",alignItems:"center",gap:6}}>
                                  <span style={{fontSize:8,color:TEAL,background:"rgba(28,168,144,0.12)",borderRadius:16,padding:"2px 7px",border:"1px solid rgba(28,168,144,0.2)",textTransform:"capitalize"}}>{sp.beh}</span>
                                  <Btn onClick={function(){ buyFish(spId); }} disabled={!can} color="teal" style={{marginLeft:"auto",fontSize:11,padding:"7px 18px"}}>+ Buy</Btn>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {shopTab === "plants" && (
              <div>
                <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap"}}>
                  {PLANT_LAYERS.map(function(l) {
                    return <button key={l} onClick={function(){ setPlantLayer(l); }} style={{padding:"6px 14px",borderRadius:20,fontSize:10,cursor:"pointer",background:plantLayer===l?"rgba(200,135,60,0.25)":"rgba(255,255,255,0.05)",border:"1px solid "+(plantLayer===l?"rgba(200,135,60,0.55)":"rgba(255,255,255,0.12)"),color:plantLayer===l?GOLD:MUTED,fontFamily:"'Cinzel',serif",boxShadow:plantLayer===l?"0 2px 0 "+W:"none"}}>{LAYER_LABEL[l]}</button>;
                  })}
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:10}}>
                  {Object.keys(PLANTS).filter(function(pId){ return PLANTS[pId].layer===plantLayer; }).map(function(pId) {
                    var p = PLANTS[pId]; var can = money >= p.price;
                    return (
                      <div key={pId} style={{background:"linear-gradient(145deg,"+WM+","+WH+")",borderRadius:14,border:"1px solid rgba(200,135,60,0.2)",padding:"12px 14px",boxShadow:"0 2px 8px rgba(0,0,0,0.3)"}}>
                        <div style={{display:"flex",alignItems:"flex-start",gap:12}}>
                          <div style={{flexShrink:0,paddingTop:2,width:44,display:"flex",justifyContent:"center"}}><PlantSVG type={pId} stage={2} pid={0}/></div>
                          <div style={{flex:1}}>
                            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:4}}>
                              <p style={{color:PARCH,fontFamily:"'Cinzel',serif",fontSize:12,fontWeight:600}}>{p.name}</p>
                              <div style={{background:"linear-gradient(135deg,"+WH+","+WM+")",border:"1px solid rgba(200,135,60,0.35)",borderRadius:7,padding:"3px 10px",boxShadow:"0 2px 0 "+W}}>
                                <p style={{color:GOLDL,fontSize:15,fontFamily:"'Cinzel',serif",fontWeight:700}}>{"$"+p.price}</p>
                              </div>
                            </div>
                            <p style={{color:MUTED,fontSize:10,lineHeight:1.6,marginBottom:8}}>{p.desc}{p.spread?" Spreads automatically.":""}</p>
                            <div style={{display:"flex",justifyContent:"flex-end"}}><Btn onClick={function(){ buyPlant(pId); }} disabled={!can} color="green" style={{fontSize:11,padding:"7px 18px"}}>+ Plant</Btn></div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            {shopTab === "decos" && (
              <div style={{display:"flex",flexDirection:"column",gap:12}}>
                {Object.keys(DECOS).map(function(dId) {
                  var d = DECOS[dId]; var can = money >= d.price; var DC = DECO_COMPS[dId]; if (!DC) return null;
                  return (
                    <div key={dId} style={{background:"linear-gradient(145deg,"+WM+","+WH+")",borderRadius:14,border:"1px solid rgba(200,135,60,0.2)",padding:"12px 14px",display:"flex",gap:12,alignItems:"center",boxShadow:"0 2px 8px rgba(0,0,0,0.3)"}}>
                      <div style={{flexShrink:0,width:56,display:"flex",justifyContent:"center"}}><DC/></div>
                      <div style={{flex:1}}>
                        <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:4}}>
                          <p style={{color:PARCH,fontFamily:"'Cinzel',serif",fontSize:12,fontWeight:600}}>{d.name}</p>
                          <div style={{background:"linear-gradient(135deg,"+WH+","+WM+")",border:"1px solid rgba(200,135,60,0.35)",borderRadius:7,padding:"3px 10px",boxShadow:"0 2px 0 "+W}}>
                            <p style={{color:GOLDL,fontSize:15,fontFamily:"'Cinzel',serif",fontWeight:700}}>{"$"+d.price}</p>
                          </div>
                        </div>
                        <p style={{color:MUTED,fontSize:10,lineHeight:1.6,marginBottom:8}}>{d.desc}</p>
                        <div style={{display:"flex",justifyContent:"flex-end"}}><Btn onClick={function(){ buyDeco(dId); }} disabled={!can} color="gold" style={{fontSize:11,padding:"7px 18px"}}>+ Add</Btn></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {shopTab === "sell" && (
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {allFish.length === 0 && <div style={{textAlign:"center",padding:"44px 0",color:MUTED}}><p style={{fontSize:24,marginBottom:10}}>ðŸŸ</p><p style={{fontFamily:"'Cinzel',serif",fontSize:11}}>No fish to sell yet.</p></div>}
                {Object.keys(activeFishBySp).map(function(spId) {
                  var fish = activeFishBySp[spId]; var sp = SPECIES[spId]; if (!sp) return null; var FC = FISH_COMPS[spId];
                  return (
                    <div key={spId} style={{display:"flex",alignItems:"center",gap:12,background:WM,borderRadius:12,padding:"11px 14px",border:"1px solid rgba(200,135,60,0.13)"}}>
                      <div style={{width:55,height:27,display:"flex",alignItems:"center",flexShrink:0}}>{FC && <FC size={sp.size*0.6} flip={false} color={fish[0].color}/>}</div>
                      <div style={{flex:1}}><p style={{color:PARCH,fontSize:12,fontWeight:700,fontFamily:"'Cinzel',serif"}}>{sp.name}</p><p style={{color:MUTED,fontSize:9,marginTop:1}}>{fish.length+" owned Â· $"+sp.sell+" each"}</p></div>
                      <Btn onClick={function(){ sellFish(fish[fish.length-1].id); setSellPopup(null); }} color="red" style={{fontSize:11,padding:"7px 13px"}}>{"Sell $"+sp.sell}</Btn>
                    </div>
                  );
                })}
              </div>
            )}
            {shopTab === "upgrades" && (
              <div style={{display:"flex",flexDirection:"column",gap:14}}>
                <div style={{background:"linear-gradient(145deg,"+WM+","+WH+")",border:"1px solid "+(t2Fish!==null?"rgba(40,196,168,0.4)":"rgba(200,135,60,0.22)"),borderRadius:16,padding:18,boxShadow:"0 4px 20px rgba(0,0,0,0.32)"}}>
                  <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
                    <div><p style={{color:PARCH,fontFamily:"'Cinzel',serif",fontSize:15,fontWeight:700}}>Second Display Tank</p><p style={{color:AMB,fontSize:10,marginTop:3,letterSpacing:1}}>40 GAL RIMLESS</p></div>
                    {t2Fish!==null ? <span style={{color:"#40D4B4",fontSize:13,fontFamily:"'Cinzel',serif"}}>âœ“ Installed</span>
                      : <div style={{background:"linear-gradient(135deg,"+WH+","+WM+")",border:"1px solid rgba(200,135,60,0.4)",borderRadius:8,padding:"4px 12px",boxShadow:"0 2px 0 "+W}}><p style={{color:GOLDL,fontSize:18,fontFamily:"'Cinzel',serif",fontWeight:700}}>$75</p></div>}
                  </div>
                  <p style={{color:MUTED,fontSize:11,lineHeight:1.7,marginBottom:14}}>A second hand-crafted rimless display tank for species separation or a dedicated setup.</p>
                  {t2Fish===null && <Btn onClick={buyTank2} disabled={money<75} color="gold" style={{width:"100%",padding:"13px"}}>{money>=75?"PURCHASE UPGRADE":"Need $"+(75-money)+" more"}</Btn>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  /* â”€â”€ STORE PANEL â”€â”€ */
  function StorePanel() {
    if (!storeOpen) return null;
    return (
      <div style={{position:"fixed",inset:0,zIndex:200,background:"rgba(0,0,0,0.82)",display:"flex",alignItems:"flex-end"}} onClick={function(e){ if(e.target===e.currentTarget) setStoreOpen(false); }}>
        <div className="slide-up" style={{width:"100%",maxWidth:540,margin:"0 auto",background:WL,borderRadius:"22px 22px 0 0",maxHeight:"76vh",overflow:"hidden",display:"flex",flexDirection:"column",boxShadow:"0 -8px 50px rgba(0,0,0,0.72)"}}>
          <div style={{background:"linear-gradient(160deg,"+W+","+WL+")",padding:"18px 20px 0",borderBottom:"1px solid rgba(200,135,60,0.26)"}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-end",marginBottom:11}}>
              <p style={{fontFamily:"'Cinzel',serif",color:GOLD,fontSize:17,fontWeight:700,letterSpacing:2}}>HOLDING TANK</p>
              <p style={{fontSize:11,color:MUTED}}>{storage.fish.length+" fish Â· "+storage.plants.length+" plants"}</p>
            </div>
            <div style={{display:"flex",gap:2}}>
              {["fish","plants"].map(function(t){ return <button key={t} onClick={function(){ setStoreTab(t); }} style={{flex:1,padding:"8px 0",background:storeTab===t?"rgba(200,135,60,0.18)":"transparent",border:"none",borderRadius:"8px 8px 0 0",color:storeTab===t?GOLD:MUTED,fontFamily:"'Cinzel',serif",fontSize:10,letterSpacing:1.5,cursor:"pointer",textTransform:"uppercase",borderBottom:storeTab===t?"2px solid "+GOLD:"2px solid transparent"}}>{t}</button>; })}
            </div>
          </div>
          <div style={{overflowY:"auto",padding:16,flex:1}}>
            {storeTab === "fish" && (
              storage.fish.length === 0
                ? <div style={{textAlign:"center",padding:"44px 0",color:MUTED}}><p style={{fontSize:22,marginBottom:10}}>ðŸ </p><p style={{fontFamily:"'Cinzel',serif",fontSize:11}}>No fish in storage</p></div>
                : Object.keys(storageFishBySp).map(function(spId) {
                    var fish = storageFishBySp[spId]; var sp = SPECIES[spId]; if (!sp) return null; var FC = FISH_COMPS[spId];
                    return (
                      <div key={spId} style={{display:"flex",alignItems:"center",gap:12,background:WM,borderRadius:12,padding:"11px 14px",border:"1px solid rgba(200,135,60,0.13)",marginBottom:8}}>
                        <div style={{width:55,height:27,display:"flex",alignItems:"center",flexShrink:0}}>{FC && <FC size={sp.size*0.6} flip={false} color={fish[0].color}/>}</div>
                        <div style={{flex:1}}><p style={{color:PARCH,fontSize:12,fontWeight:700,fontFamily:"'Cinzel',serif"}}>{sp.name}</p><p style={{color:MUTED,fontSize:9,marginTop:1}}>{"x"+fish.length}</p></div>
                        <Btn onClick={function(){ releaseFish(fish[fish.length-1].id); }} color="teal" style={{fontSize:9,padding:"5px 11px"}}>To Tank</Btn>
                        <Btn onClick={function(){ sellFish(fish[fish.length-1].id); }} color="red" style={{fontSize:9,padding:"5px 10px"}}>{"$"+sp.sell}</Btn>
                      </div>
                    );
                  })
            )}
            {storeTab === "plants" && (
              storage.plants.length === 0
                ? <div style={{textAlign:"center",padding:"44px 0",color:MUTED}}><p style={{fontSize:22,marginBottom:10}}>ðŸŒ¿</p><p style={{fontFamily:"'Cinzel',serif",fontSize:11}}>No plants in storage</p></div>
                : Object.keys(storagePlantsByType).map(function(pId) {
                    var plants = storagePlantsByType[pId]; var pInfo = PLANTS[pId]; if (!pInfo) return null;
                    return (
                      <div key={pId} style={{display:"flex",alignItems:"center",gap:12,background:WM,borderRadius:12,padding:"11px 14px",border:"1px solid rgba(60,200,120,0.13)",marginBottom:8}}>
                        <div style={{width:40,height:28,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}><PlantSVG type={pId} stage={2} pid={0}/></div>
                        <div style={{flex:1}}><p style={{color:PARCH,fontSize:12,fontWeight:700}}>{pInfo.name}</p><p style={{color:MUTED,fontSize:9,marginTop:1}}>{"x"+plants.length}</p></div>
                        <Btn onClick={function(){ releasePlant(plants[0].id); }} color="green" style={{fontSize:9,padding:"5px 11px"}}>To Tank</Btn>
                      </div>
                    );
                  })
            )}
          </div>
        </div>
      </div>
    );
  }

  /* â”€â”€ BREEDER PANEL â”€â”€ */
  function BreederPanel() {
    if (!breederOpen) return null;
    var breederPos = useBehaviorPositions(breeder, "normal", { w:260, h:190, scale:1 });
    var avail = {};
    activeFish.forEach(function(f){ if (!breeder.some(function(b){ return b.id===f.id; })){ if(!avail[f.speciesId]) avail[f.speciesId]=[]; avail[f.speciesId].push(f); } });
    return (
      <div style={{position:"fixed",inset:0,zIndex:300,background:"rgba(0,0,0,0.85)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"flex-end"}} onClick={function(e){ if(e.target===e.currentTarget) setBreederOpen(false); }}>
        <div className="slide-up" style={{width:"100%",maxWidth:540,background:"linear-gradient(160deg,"+W+","+WL+")",borderRadius:"22px 22px 0 0",padding:"20px 20px 38px",boxShadow:"0 -8px 50px rgba(0,0,0,0.72)"}}>
          <div style={{textAlign:"center",marginBottom:14}}>
            <p style={{fontFamily:"'Cinzel',serif",fontSize:10,letterSpacing:3.5,color:AMB,marginBottom:3}}>BREEDING SUITE</p>
            <h2 style={{fontFamily:"'Cinzel',serif",fontSize:19,color:PARCH}}>â™¥ The Love Tank</h2>
          </div>
          <div style={{margin:"0 auto",width:260,height:190,position:"relative",animation:"heartbeat 2.8s ease-in-out infinite"}}>
            <svg width="260" height="190" style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:20}}>
              <path d="M130 165 L15 75 A68 68 0 0 1 130 38 A68 68 0 0 1 245 75 Z" fill="none" stroke="rgba(255,100,160,0.65)" strokeWidth="2.5"/>
            </svg>
            <div style={{position:"absolute",inset:0,clipPath:"path('M130 165 L15 75 A68 68 0 0 1 130 38 A68 68 0 0 1 245 75 Z')",overflow:"hidden"}}>
              <div style={{position:"absolute",inset:0,background:"linear-gradient(180deg,#040C18 0%,#081428 60%,#040810 100%)"}}/>
              {breeder.map(function(f) {
                var pos = breederPos[f.id]; if (!pos) return null;
                var sp = SPECIES[f.speciesId]; if (!sp) return null;
                var FC = FISH_COMPS[f.speciesId]; if (!FC) return null;
                return (
                  <div key={f.id} style={{position:"absolute",left:pct(pos.x*76+12),top:pct(pos.y*60+15),transform:"translateX(-50%) translateY(-50%)",transition:pos.dur?("left "+pos.dur+"ms cubic-bezier(0.37,0,0.63,1),top "+pos.dur+"ms cubic-bezier(0.37,0,0.63,1)"):"none",pointerEvents:"none",zIndex:10}}>
                    <FC size={sp.size*0.8} flip={pos.facing===-1} color={f.color}/>
                  </div>
                );
              })}
              <div style={{position:"absolute",bottom:0,left:0,right:0,height:"14%",background:"#0A1A10",zIndex:8}}/>
            </div>
            {breeder.length===2 && breeder[0].speciesId===breeder[1].speciesId && (
              <div style={{position:"absolute",bottom:-20,left:10,right:10}}>
                <div style={{height:5,background:"rgba(255,255,255,0.1)",borderRadius:3,overflow:"hidden"}}>
                  <div style={{height:"100%",width:breedPct+"%",background:"linear-gradient(90deg,#FF80C0,#FF40A0)",borderRadius:3,transition:"width 0.18s linear"}}/>
                </div>
                {breedPct>=100 && <p style={{textAlign:"center",fontSize:9,color:"#FF80C0",marginTop:4,letterSpacing:1,fontFamily:"'Cinzel',serif"}}>READY TO SPAWN</p>}
              </div>
            )}
          </div>
          {breederMsg && <div style={{margin:"18px 0 10px",background:"rgba(255,120,60,0.14)",border:"1px solid rgba(255,120,60,0.38)",borderRadius:10,padding:"8px 14px",textAlign:"center"}}><p style={{fontSize:12,color:"#FF9870",fontFamily:"'Cinzel',serif"}}>{breederMsg}</p></div>}
          {!breederMsg && breeder.length===0 && <p style={{textAlign:"center",color:MUTED,fontSize:11,margin:"18px 0 8px"}}>Add 2 of the same species below</p>}
          <div style={{display:"flex",gap:10,marginTop:20,marginBottom:14}}>
            {[0,1].map(function(slot) {
              var f = breeder[slot]; var sp = f ? SPECIES[f.speciesId] : null; var FC = f ? FISH_COMPS[f.speciesId] : null;
              return (
                <div key={slot} style={{flex:1,background:f?"rgba(255,100,160,0.1)":"rgba(255,255,255,0.04)",border:"1px solid "+(f?"rgba(255,100,160,0.4)":"rgba(255,255,255,0.1)"),borderRadius:12,padding:"11px 10px",textAlign:"center",minHeight:62}}>
                  {f ? (
                    <div>
                      <div style={{display:"flex",justifyContent:"center",marginBottom:6}}>{FC && <FC size={sp.size*0.68} flip={false} color={f.color}/>}</div>
                      <p style={{fontSize:10,color:PARCH,marginBottom:4}}>{sp.name}</p>
                      <Btn onClick={function(){ removeFromBreeder(f.id); }} color="red" style={{fontSize:9,padding:"4px 10px"}}>Remove</Btn>
                    </div>
                  ) : <p style={{color:MUTED,fontSize:10,marginTop:12}}>{"Slot "+(slot+1)}</p>}
                </div>
              );
            })}
          </div>
          {Object.keys(avail).length > 0 && (
            <div>
              <p style={{fontSize:9,color:MUTED,letterSpacing:2,marginBottom:8,fontFamily:"'Cinzel',serif"}}>YOUR STOCK â€” TAP TO ADD</p>
              <div style={{display:"flex",flexWrap:"wrap",gap:8}}>
                {Object.keys(avail).map(function(spId) {
                  var fish = avail[spId]; var sp = SPECIES[spId]; var FC = FISH_COMPS[spId]; if (!sp||!FC) return null;
                  return (
                    <button key={spId} onClick={function(){ addToBreeder(fish[0]); }} style={{display:"flex",alignItems:"center",gap:7,background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.12)",borderRadius:10,padding:"7px 12px",cursor:"pointer"}}>
                      <FC size={sp.size*0.5} flip={false} color={fish[0].color}/>
                      <span style={{fontSize:11,color:PARCH}}>{sp.name+" x"+fish.length}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  /* â”€â”€ SELL POPUP â”€â”€ */
  function SellPopupPanel() {
    if (!sellPopup) return null;
    var fish = sellPopup; var sp = SPECIES[fish.speciesId]; if (!sp) return null;
    var FC = FISH_COMPS[fish.speciesId]; if (!FC) return null;
    var stage = getStage(fish.age || 0);
    var val = stage===2 ? sp.sell : stage===1 ? Math.ceil(sp.sell*0.6) : Math.ceil(sp.sell*0.3);
    return (
      <div style={{position:"fixed",inset:0,zIndex:400,background:"rgba(0,0,0,0.72)",display:"flex",alignItems:"center",justifyContent:"center"}} onClick={function(){ setSellPopup(null); }}>
        <div className="slide-up" style={{background:"linear-gradient(145deg,"+WM+","+WH+")",border:"1px solid rgba(200,135,60,0.4)",borderRadius:18,padding:"20px 24px",textAlign:"center",boxShadow:"0 8px 40px rgba(0,0,0,0.6)",minWidth:220}} onClick={function(e){ e.stopPropagation(); }}>
          <div style={{display:"flex",justifyContent:"center",marginBottom:10}}><FC size={sp.size*STAGE_SCALE[stage]} flip={false} color={fish.color}/></div>
          <p style={{fontFamily:"'Cinzel',serif",color:PARCH,fontSize:13,fontWeight:700,marginBottom:3}}>{sp.name}</p>
          <p style={{color:AMB,fontSize:10,marginBottom:2}}>{STAGE_LABEL[stage]}{stage<2?" Â· grows at tick "+[0,4,9][stage+1]:""}</p>
          <p style={{color:MUTED,fontSize:9,marginBottom:14}}>{"Age "+(fish.age||0)+" ticks"}</p>
          <div style={{display:"flex",gap:10,justifyContent:"center"}}>
            <Btn onClick={function(){ setSellPopup(null); }} color="dim" style={{fontSize:11,padding:"8px 16px"}}>Keep</Btn>
            <Btn onClick={function(){ sellFish(fish.id); setSellPopup(null); }} color="gold" style={{fontSize:11,padding:"8px 16px"}}>{"Sell $"+val}</Btn>
          </div>
        </div>
      </div>
    );
  }

  /* â”€â”€ MAIN RENDER â”€â”€ */
  return (
    <div style={{background:W,minHeight:"100vh",color:PARCH,fontFamily:"'Lato',sans-serif",maxWidth:560,margin:"0 auto",display:"flex",flexDirection:"column",position:"relative"}} onClick={function(){ setPlantPopup(null); }}>
      <style>{CSS}</style>
      {babyPop && (
        <div style={{position:"fixed",top:"30%",left:"50%",transform:"translateX(-50%)",zIndex:600,background:"rgba(255,100,160,0.92)",borderRadius:16,padding:"14px 28px",boxShadow:"0 8px 40px rgba(255,100,160,0.5)",animation:"babyBurst 0.5s ease forwards",whiteSpace:"nowrap"}}>
          <p style={{fontFamily:"'Cinzel',serif",fontSize:16,color:"#fff",letterSpacing:1}}>{babyPop}</p>
        </div>
      )}
      {/* Header */}
      <div style={{padding:"44px 20px 13px",background:"linear-gradient(180deg,"+W+" 0%,"+WL+" 100%)",borderBottom:"1px solid rgba(200,135,60,0.22)"}}>
        <div style={{display:"flex",alignItems:"flex-end",justifyContent:"space-between"}}>
          <div>
            <p style={{fontFamily:"'Cinzel',serif",fontSize:9,letterSpacing:3.5,color:AMB,marginBottom:4}}>YOUR AQUARIUM</p>
            <h1 style={{fontFamily:"'Cinzel',serif",fontSize:21,fontWeight:700,color:PARCH,lineHeight:1.1}}>The Collection</h1>
          </div>
          <div style={{display:"flex",gap:8,alignItems:"flex-end"}}>
            <button onClick={toggleAudio} style={{background:audioOn?"rgba(28,196,168,0.2)":"rgba(255,255,255,0.06)",border:"1px solid "+(audioOn?"rgba(28,196,168,0.5)":"rgba(255,255,255,0.12)"),borderRadius:9,padding:"6px 10px",color:audioOn?ACC:MUTED,fontSize:14,cursor:"pointer"}}>
              {audioOn ? "ðŸ”Š" : "ðŸ”‡"}
            </button>
            <div style={{textAlign:"right",position:"relative"}}>
              <div style={{background:"linear-gradient(135deg,"+WH+","+WM+")",border:"1px solid rgba(200,135,60,0.4)",borderRadius:10,padding:"5px 12px",boxShadow:"0 3px 0 "+W+",0 4px 12px rgba(200,135,60,0.2)"}}>
                <p style={{fontFamily:"'Cinzel',serif",fontSize:21,fontWeight:700,color:GOLDL,lineHeight:1}}>{"$"+money}</p>
                <p style={{fontSize:8,color:MUTED,letterSpacing:1,textAlign:"center"}}>FUNDS</p>
              </div>
              {coinPop && <div style={{position:"absolute",top:-18,right:0,color:coinPop[0]==="+"?"#58C878":"#E07060",fontSize:13,fontWeight:700,fontFamily:"'Cinzel',serif",animation:"coinPop 0.9s ease forwards"}}>{coinPop}</div>}
            </div>
          </div>
        </div>
        <div style={{marginTop:10,height:1,background:"linear-gradient(90deg,transparent,"+AMB+",transparent)",opacity:0.26}}/>
      </div>

      {/* Tank area */}
      <div style={{flex:1,padding:14,display:"flex",flexDirection:"column",gap:12,overflowY:"auto",paddingBottom:110}} onClick={function(e){ e.stopPropagation(); }}>
        {t2Fish !== null ? (
          <div>
            <div style={{display:"flex",gap:12}}>
              {[{id:1,fish:t1Fish,plants:t1Plants,decos:t1Decos},{id:2,fish:t2Fish,plants:t2Plants||[],decos:t2Decos||[]}].map(function(tk) {
                return (
                  <div key={tk.id} style={{flex:1,position:"relative"}} onClick={function(e){ e.stopPropagation(); setActiveTank(tk.id); }}>
                    <TankDisplay fishList={tk.fish} plants={tk.plants} decos={tk.decos} active={activeTank===tk.id} tankId={tk.id} onSelect={function(){ setActiveTank(tk.id); }} compact={true}
                      onPlantClick={function(pid){ setPlantPopup({tankId:tk.id,plantId:pid}); }}
                      popupId={plantPopup && plantPopup.tankId===tk.id ? plantPopup.plantId : null}
                      onFishClick={function(f){ setSellPopup(f); }}/>
                    {plantPopup && plantPopup.tankId===tk.id && popupPlant && (
                      <div style={{position:"absolute",bottom:8,left:"50%",transform:"translateX(-50%)",zIndex:50,width:"90%"}} onClick={function(e){ e.stopPropagation(); }}>
                        <PlantPopup plant={popupPlant}
                          onGrow={function(){ updatePlant(plantPopup.plantId,{growing:!popupPlant.growing}); }}
                          onSpread={function(){ updatePlant(plantPopup.plantId,{spreading:popupPlant.spreading===false?undefined:false}); }}
                          onProp={function(){ propagatePlant(plantPopup.plantId); }}
                          onStore={function(){ movePlantToStorage(plantPopup.plantId); }}
                          onClose={function(){ setPlantPopup(null); }}/>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
            <div style={{textAlign:"center",fontSize:9,color:AMB,letterSpacing:2,fontFamily:"'Cinzel',serif",marginTop:6}}>{"MANAGING TANK "+activeTank+" Â· "+activeFish.length+" fish Â· "+activePlants.length+" plants"}</div>
          </div>
        ) : (
          <div style={{position:"relative"}} onClick={function(e){ e.stopPropagation(); }}>
            <TankDisplay fishList={t1Fish} plants={t1Plants} decos={t1Decos} active={true} tankId={1} compact={false}
              onPlantClick={function(pid){ setPlantPopup({tankId:1,plantId:pid}); }}
              popupId={plantPopup && plantPopup.tankId===1 ? plantPopup.plantId : null}
              onFishClick={function(f){ setSellPopup(f); }}/>
            {plantPopup && plantPopup.tankId===1 && popupPlant && (
              <div style={{position:"absolute",bottom:12,left:"50%",transform:"translateX(-50%)",zIndex:50,width:"80%",maxWidth:220}} onClick={function(e){ e.stopPropagation(); }}>
                <PlantPopup plant={popupPlant}
                  onGrow={function(){ updatePlant(plantPopup.plantId,{growing:!popupPlant.growing}); }}
                  onSpread={function(){ updatePlant(plantPopup.plantId,{spreading:popupPlant.spreading===false?undefined:false}); }}
                  onProp={function(){ propagatePlant(plantPopup.plantId); }}
                  onStore={function(){ movePlantToStorage(plantPopup.plantId); }}
                  onClose={function(){ setPlantPopup(null); }}/>
              </div>
            )}
            <div style={{textAlign:"center",marginTop:6,fontSize:9,color:MUTED,letterSpacing:2,fontFamily:"'Cinzel',serif"}}>{"TANK 1 Â· "+t1Fish.length+" fish Â· "+t1Plants.length+" plants Â· tap a plant to manage"}</div>
          </div>
        )}

        {/* Inhabitant roster */}
        {activeFish.length > 0 && (
          <div style={{background:"linear-gradient(145deg,"+WL+","+WM+")",borderRadius:14,border:"1px solid rgba(200,135,60,0.18)",overflow:"hidden",boxShadow:"0 2px 8px rgba(0,0,0,0.3)"}}>
            <div style={{padding:"10px 14px 8px",borderBottom:"1px solid rgba(200,135,60,0.13)"}}>
              <p style={{fontFamily:"'Cinzel',serif",fontSize:9,letterSpacing:2,color:AMB}}>{"INHABITANTS â€” TANK "+activeTank}</p>
            </div>
            {Object.keys(activeFishBySp).map(function(spId) {
              var fish = activeFishBySp[spId]; var sp = SPECIES[spId]; if (!sp) return null;
              var FC = FISH_COMPS[spId];
              var topStage = 0; fish.forEach(function(f){ var s=getStage(f.age||0); if(s>topStage) topStage=s; });
              return (
                <div key={spId} style={{display:"flex",alignItems:"center",gap:11,padding:"9px 14px",borderBottom:"1px solid rgba(200,135,60,0.08)"}}>
                  <div style={{width:52,height:25,display:"flex",alignItems:"center",flexShrink:0}}>{FC && <FC size={sp.size*0.58} flip={false} color={fish[0].color}/>}</div>
                  <div style={{flex:1}}>
                    <p style={{color:PARCH,fontSize:11,fontWeight:700}}>{sp.name}</p>
                    <p style={{color:MUTED,fontSize:9,marginTop:1}}>{"x"+fish.length+" Â· "+sp.beh+" Â· "}{STAGE_LABEL[topStage]}</p>
                  </div>
                  <Btn onClick={function(){ moveToStorage(fish[fish.length-1].id); }} color="dim" style={{fontSize:8,padding:"4px 9px"}}>Store</Btn>
                </div>
              );
            })}
          </div>
        )}

        {/* Tank 2 teaser */}
        {t2Fish === null && (
          <div onClick={function(){ setShopOpen(true); setShopTab("upgrades"); }} style={{background:"linear-gradient(145deg,"+WL+","+WM+")",border:"1px dashed rgba(200,135,60,0.28)",borderRadius:14,padding:"15px 17px",cursor:"pointer",display:"flex",alignItems:"center",gap:13,boxShadow:"0 2px 8px rgba(0,0,0,0.25)"}}>
            <div style={{fontSize:22,flexShrink:0}}>ðŸ </div>
            <div><p style={{fontFamily:"'Cinzel',serif",fontSize:11,color:AMB,letterSpacing:1}}>ADD A SECOND TANK</p><p style={{fontSize:10,color:MUTED,marginTop:3,lineHeight:1.5}}>Upgrade to a 40-gallon rimmed display â€” $75</p></div>
          </div>
        )}
      </div>

      {/* Bottom bar */}
      <div style={{position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",width:"100%",maxWidth:560,background:W,backdropFilter:"blur(22px)",borderTop:"1px solid rgba(200,135,60,0.26)",padding:"9px 16px 26px",zIndex:100,display:"flex",gap:8,alignItems:"center"}}>
        <Btn onClick={function(){ setBreederOpen(true); }} color="rose" style={{fontSize:10,padding:"9px 11px",letterSpacing:0.8,flexShrink:0}}>{"â™¥ BREED"+(breeder.length>0?" ("+breeder.length+")":"")}</Btn>
        <Btn onClick={function(){ setStoreOpen(true); }} color="gold" style={{fontSize:10,padding:"9px 11px",flexShrink:0}}>{"ðŸ“¦ STORE"+((storage.fish.length+storage.plants.length)>0?" ("+(storage.fish.length+storage.plants.length)+")":"")}</Btn>
        <div style={{flex:1}}/>
        <Btn onClick={function(){ setShopOpen(true); }} color="teal" style={{fontSize:12,padding:"11px 24px",letterSpacing:1.2,flexShrink:0}}>ðŸª SHOP</Btn>
      </div>

      {ShopPanel()}
      {StorePanel()}
      {BreederPanel()}
      {SellPopupPanel()}
    </div>
  );
}

// Shared with ZenScape.jsx (the wallpaper scene).
export { SPECIES, FISH_COMPS, STAGE_SCALE, getStage, useBehaviorPositions, usePowerMode, useAudio, useElementSize, ZEN_FISH };
