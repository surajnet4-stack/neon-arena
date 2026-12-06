/* NEON ARENA — campaign data: 120 story levels, chapter cutscenes, abilities. */
"use strict";

/* ------------------------------------------------------------------ chapters */
const CHAPTERS = [
  {
    id: "c1", num: 1, roman: "I", name: "ASHEN COURTYARD", stage: "dojo",
    sub: "THE FIRST COURT", boss: "raze",
    names: ["PALE INITIATE", "STRAW HAND", "LANTERN BOY", "ASHEN GUARD", "TWIN WARDENS",
      "BELL KEEPER", "HUSK OF OATH", "CINDER DANCER", "THE QUIET MONK", "RED SASH",
      "ELITE · RITE OF ASH", "CHAMPION · IRON RAZE"],
    foes: ["raze", "ember", "frost", "volt", "raze", "ember", "zephyr", "frost", "raze", "nox", "raze", "raze"],
    intro: "s1in", outro: "s1out",
  },
  {
    id: "c2", num: 2, roman: "II", name: "NEON SPIRE", stage: "neon",
    sub: "THE LADDER OF LIGHT", boss: "zephyr",
    names: ["SPIRE RUNNER", "CABLE SAINT", "GLASS VOLT", "LIGHT THIEF", "HIGH WIRE",
      "NEON PILGRIM", "STATIC VEIL", "ROOFTOP WRAITH", "SIGNAL GHOST", "THE ASCENDER",
      "ELITE · STORM WINDOW", "CHAMPION · ZEPHYR"],
    foes: ["volt", "zephyr", "nox", "ember", "zephyr", "volt", "nox", "frost", "zephyr", "nox", "zephyr", "zephyr"],
    intro: "s2in", outro: "s2out",
  },
  {
    id: "c3", num: 3, roman: "III", name: "WHISPERING GROVE", stage: "bamboo",
    sub: "THE GREEN OATH", boss: "frost",
    names: ["MOSS WALKER", "SILENT ARROW", "BAMBOO ADEPT", "GREEN HAND", "ROOT BINDER",
      "SHRINE MAIDEN", "HOLLOW STALK", "DEW BLADE", "THE LISTENER", "PAPER TIGER",
      "ELITE · OATHBREAKER", "CHAMPION · FROST"],
    foes: ["frost", "zephyr", "raze", "nox", "frost", "zephyr", "ember", "frost", "nox", "raze", "frost", "frost"],
    intro: "s3in", outro: "s3out",
  },
  {
    id: "c4", num: 4, roman: "IV", name: "FROZEN TEMPLE", stage: "frost",
    sub: "THE STILL BELL", boss: "nox",
    names: ["ICICLE NOVICE", "WHITE STEP", "COLD READER", "FROST ACCOLYTE", "SNOW VEIL",
      "THE STILL ONE", "GLACIER HAND", "PALE WITNESS", "BELL OF ICE", "WINTER'S EDGE",
      "ELITE · SILENT FROST", "CHAMPION · NOX"],
    foes: ["frost", "nox", "raze", "zephyr", "frost", "nox", "volt", "frost", "nox", "raze", "nox", "nox"],
    intro: "s4in", outro: "s4out",
  },
  {
    id: "c5", num: 5, roman: "V", name: "EMBER CALDERA", stage: "caldera",
    sub: "THE FORGE OF NAMES", boss: "ember",
    names: ["SLAG HAND", "FURNACE BORN", "LAVA RUNNER", "IRON TEAR", "CINDER PRIEST",
      "THE UNBURNT", "MOLTEN OATH", "SMOKE DANCER", "FORGE WARDEN", "MAGMA SAINT",
      "ELITE · WHITE HEAT", "CHAMPION · EMBER"],
    foes: ["ember", "raze", "volt", "nox", "ember", "raze", "zephyr", "ember", "raze", "nox", "ember", "ember"],
    intro: "s5in", outro: "s5out",
  },
  {
    id: "c6", num: 6, roman: "VI", name: "GLASS CITADEL", stage: "neon",
    sub: "THE MIRROR DUEL", boss: "volt",
    names: ["MIRROR GUARD", "SHARD SAINT", "REFLECTED HAND", "GLASS KNIGHT", "PRISM WARDEN",
      "THE OTHER YOU", "SPLINTERED OATH", "SILVER TONGUE", "ECHO BLADE", "CROWNED SHARD",
      "ELITE · BROKEN IMAGE", "CHAMPION · VOLT"],
    foes: ["volt", "nox", "frost", "zephyr", "volt", "nox", "raze", "ember", "volt", "nox", "volt", "volt"],
    intro: "s6in", outro: "s6out",
  },
  {
    id: "c7", num: 7, roman: "VII", name: "VOID GARDEN", stage: "bamboo",
    sub: "WHAT THE ROOTS REMEMBER", boss: "zephyr",
    names: ["ROOTLESS ONE", "NIGHT GARDENER", "EMPTY VESSEL", "THORN SAINT", "THE UNNAMED",
      "SHADOW OF DEW", "BLACK PETAL", "HOLLOW BELL", "GRAVE MOSS", "LAST FLOWER",
      "ELITE · NIGHT BLOOM", "CHAMPION · ZEPHYR"],
    foes: ["nox", "zephyr", "frost", "raze", "nox", "zephyr", "ember", "nox", "zephyr", "raze", "zephyr", "zephyr"],
    intro: "s7in", outro: "s7out",
  },
  {
    id: "c8", num: 8, roman: "VIII", name: "IRON MONASTERY", stage: "dojo",
    sub: "THE SILENT HUNDRED", boss: "raze",
    names: ["IRON POST", "HUNDREDTH HAND", "STONE PRAYER", "THE FASTING", "CHAIN MONK",
      "SILENT COLOSSUS", "ANVIL HEART", "OATH OF IRON", "THE UNMOVED", "RED FIST SAINT",
      "ELITE · HUNDRED STRIKES", "CHAMPION · IRON RAZE"],
    foes: ["raze", "volt", "ember", "nox", "raze", "zephyr", "raze", "frost", "raze", "nox", "raze", "raze"],
    intro: "s8in", outro: "s8out",
  },
  {
    id: "c9", num: 9, roman: "IX", name: "STORM REACH", stage: "frost",
    sub: "THE LAST SKY", boss: "nox",
    names: ["THUNDER STEP", "SKY WOUNDED", "LIGHTNING MONK", "THE HIGH COLD", "STORM VEIL",
      "PALE THUNDER", "CLOUD SAINT", "FROSTWIND", "THE FALLING", "LAST HORIZON",
      "ELITE · EYE OF THE STORM", "CHAMPION · NOX"],
    foes: ["zephyr", "nox", "frost", "volt", "zephyr", "nox", "raze", "zephyr", "nox", "frost", "nox", "nox"],
    intro: "s9in", outro: "s9out",
  },
  {
    id: "c10", num: 10, roman: "X", name: "THE FINAL SEAL", stage: "caldera",
    sub: "THE TENTH COURT", boss: "nox",
    names: ["SEAL WARDEN", "LAST HAND", "THE HOLLOW CROWN", "NINE NAMES", "BURNING OATH",
      "THE UNMAKING", "KEEPER OF ASH", "FIRST AND LAST", "THE SILENT GOD", "THE SEAL ITSELF",
      "ELITE · EVERY NAME AT ONCE", "FINAL · NOX, THE VOID"],
    foes: ["raze", "frost", "zephyr", "ember", "volt", "nox", "raze", "nox", "zephyr", "nox", "nox", "nox"],
    intro: "s10in", outro: "s10out",
  },
];

/* --------------------------------------------------------------- level build */
const LEVEL_MODS = [
  { id: "", label: "" },
  { id: "timer", label: "SHORT ROUNDS · 40s" },
  { id: "rage", label: "ENEMY HITS +35%" },
  { id: "glass", label: "BOTH SIDES +50% DAMAGE" },
  { id: "fast", label: "ENEMY MOVES FASTER" },
  { id: "armor", label: "ENEMY SHAKES OFF STUN" },
  { id: "charge", label: "YOU START AT 60 METER" },
  { id: "sudden", label: "SUDDEN DEATH · 55 HP" },
  { id: "noheal", label: "NO HEALING" },
];

const LEVELS = [];
(function buildLevels() {
  CHAPTERS.forEach((ch, ci) => {
    for (let li = 0; li < 12; li++) {
      const idx = ci * 12 + li;
      const boss = li === 11;
      const elite = li === 10;
      const tier = Math.min(2, Math.floor(ci / 3));
      const mod = LEVEL_MODS[(ci * 5 + li * 3) % LEVEL_MODS.length];
      const coins = 45 + ci * 18 + li * 3 + tier * 25 + (elite ? 40 : 0) + (boss ? 90 : 0);
      const shards = 1 + tier + (elite ? 2 : 0) + (boss ? 4 : 0);
      LEVELS.push({
        idx, chapter: ci, li, chapterId: ch.id, chapterName: ch.name,
        name: ch.names[li], stage: ch.stage, foe: ch.foes[li],
        tier, boss, elite, mod, coins, shards,
        weapon: ["fist", "knuckle", "blade", "staff", "claw", "scythe", "twin", "hammer", "glaive", "blade"][ci % 10],
      });
    }
  });
})();

function levelAt(i) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, i))];
}
function chapterOf(i) {
  return CHAPTERS[Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(i / 12)))];
}

/* -------------------------------------------------------------- difficulty */
const STORY_MODES = [
  { id: "normal", name: "NORMAL", ai: 0, dmg: 1, hp: 1, reward: 1, note: "Base rewards." },
  { id: "hard", name: "HARD", ai: 1, dmg: 1.35, hp: 1.2, reward: 1.6, note: "+60% coins, tougher AI." },
  { id: "nightmare", name: "NIGHTMARE", ai: 2, dmg: 1.75, hp: 1.45, reward: 2.4, note: "+140% coins. One mistake ends it." },
];

/* ---------------------------------------------------------------- abilities */
const ABILITIES = [
  { id: "surge", name: "SURGE", desc: "Snap 50 meter into the tank.", cd: 20, coins: 0, shards: 0, glyph: "ϟ" },
  { id: "quake", name: "QUAKE", desc: "Slam the floor, launch anything within reach.", cd: 9, coins: 350, shards: 4, glyph: "◇" },
  { id: "mend", name: "MEND", desc: "Knit 24 health back into your body.", cd: 20, coins: 550, shards: 6, glyph: "✚" },
  { id: "warp", name: "WARP", desc: "Blink behind the enemy with a free strike.", cd: 12, coins: 750, shards: 8, glyph: "⟲" },
  { id: "frostbind", name: "FROST BIND", desc: "Freeze the enemy for 1.5 seconds.", cd: 16, coins: 950, shards: 10, glyph: "❄" },
  { id: "ward", name: "AEGIS", desc: "A shield soaks the next 30 damage.", cd: 15, coins: 1200, shards: 13, glyph: "⛨" },
  { id: "meteor", name: "METEOR", desc: "Three burning strikes fall on the enemy.", cd: 18, coins: 1500, shards: 16, glyph: "☄" },
  { id: "overclock", name: "OVERCLOCK", desc: "Drag the enemy into half-time for 2s.", cd: 24, coins: 1900, shards: 20, glyph: "◷" },
];

function abilityById(id) {
  return ABILITIES.find((a) => a.id === id) || ABILITIES[0];
}

/* ---------------------------------------------------------------- charms */
/* one charm slot: bought in the armory, each one rewrites a fighter stat */
const ACCESSORIES = [
  { id: "ironband",  name: "IRON BAND",   desc: "+20 max health",              price: 450,  buff: { hp: 20 } },
  { id: "emberring", name: "EMBER RING",  desc: "+9% damage dealt",            price: 700,  buff: { dmg: 0.09 } },
  { id: "swiftcord", name: "SWIFT CORD",  desc: "+12% movement speed",        price: 900,  buff: { speed: 0.12 } },
  { id: "metercharm",name: "METER CHARM", desc: "+25% meter from hits",       price: 1100, buff: { meter: 0.25 } },
  { id: "leechpin",  name: "LEECH PIN",   desc: "Heal 12% of damage dealt",   price: 1400, buff: { leech: 0.12 } },
  { id: "wardstone", name: "WARD STONE",  desc: "-12% damage taken",          price: 1600, buff: { armor: 0.12 } },
  { id: "focusbead", name: "FOCUS BEAD",  desc: "-20% ability cooldown",      price: 1900, buff: { cd: 0.2 } },
  { id: "coincharm", name: "COIN CHARM",  desc: "+15% coins from fights",     price: 2200, buff: { luck: 0.15 } },
];

function accById(id) {
  return ACCESSORIES.find((a) => a.id === id) || null;
}

/* ------------------------------------------------------------------ cutscenes
   A scene is a list of shots. Each shot frames the two fighters for `dur`
   seconds, then the next line is spoken. Everything renders live in 3D. */
const SCENES = {
  s1in: {
    chapter: "I · ASHEN COURTYARD",
    title: "THE FIRST COURT",
    lines: [
      { who: "THE SEAL", text: "Ten courts. Ten names. One seal that keeps the world from folding in on itself." },
      { who: "VOLT", text: "And the seal is cracking." },
      { who: "THE SEAL", text: "Then you will fight your way up the courts, striker. Start with the ash." },
    ],
    shots: [
      { cam: [0, 3.2, 10.5], look: [0, 1.4, 0], fov: 42 },
      { cam: [-3.2, 2.1, 6.2], look: [-1.4, 1.5, 0], fov: 34 },
      { cam: [3.6, 2.4, 7.0], look: [0.4, 1.5, 0], fov: 38 },
    ],
  },
  s1out: {
    chapter: "I · ASHEN COURTYARD",
    title: "THE COURT FALLS",
    lines: [
      { who: "RAZE", text: "You hit like the ash that made you. Go on — the ladder only gets colder." },
    ],
    shots: [{ cam: [2.8, 2.0, 6.0], look: [0, 1.3, 0], fov: 36 }],
  },
  s2in: {
    chapter: "II · NEON SPIRE",
    title: "THE LADDER OF LIGHT",
    lines: [
      { who: "ZEPHYR", text: "Everybody climbs the Spire. Nobody asks what it is holding up." },
      { who: "VOLT", text: "Then tell me." },
      { who: "ZEPHYR", text: "Beat me and I'll show you the sky it pierces." },
    ],
    shots: [
      { cam: [0, 4.6, 12], look: [0, 2.0, 0], fov: 46 },
      { cam: [-4.2, 2.6, 6.6], look: [-1.2, 1.6, 0], fov: 32 },
      { cam: [4.0, 2.2, 6.4], look: [1.3, 1.5, 0], fov: 34 },
    ],
  },
  s2out: {
    chapter: "II · NEON SPIRE",
    title: "THE SKY IT PIERCES",
    lines: [{ who: "ZEPHYR", text: "The Spire is a nail. The seal is the wound. Keep climbing." }],
    shots: [{ cam: [-2.6, 2.6, 7.4], look: [0, 1.7, 0], fov: 38 }],
  },
  s3in: {
    chapter: "III · WHISPERING GROVE",
    title: "THE GREEN OATH",
    lines: [
      { who: "FROST", text: "The grove remembers every promise broken in it. Including yours." },
      { who: "VOLT", text: "I haven't made one yet." },
      { who: "FROST", text: "You will. Stand still." },
    ],
    shots: [
      { cam: [0, 2.4, 9.4], look: [0, 1.3, 0], fov: 40 },
      { cam: [-3.4, 1.9, 5.6], look: [-1.0, 1.4, 0], fov: 30 },
      { cam: [3.0, 2.6, 6.0], look: [0.6, 1.5, 0], fov: 36 },
    ],
  },
  s3out: {
    chapter: "III · WHISPERING GROVE",
    title: "OATH KEPT",
    lines: [{ who: "FROST", text: "One promise kept. The grove will lend you its silence." }],
    shots: [{ cam: [0, 2.2, 7.8], look: [0, 1.4, 0], fov: 34 }],
  },
  s4in: {
    chapter: "IV · FROZEN TEMPLE",
    title: "THE STILL BELL",
    lines: [
      { who: "NOX", text: "You are loud. Everything alive is loud. It is why the seal is failing." },
      { who: "VOLT", text: "And you're the cure? Standing perfectly still?" },
      { who: "NOX", text: "I am the proof that stillness works." },
    ],
    shots: [
      { cam: [-2.2, 3.0, 9.8], look: [0.4, 1.5, 0], fov: 44 },
      { cam: [2.9, 1.9, 5.2], look: [0.2, 1.4, 0], fov: 30 },
      { cam: [-3.0, 2.2, 6.0], look: [0, 1.5, 0], fov: 34 },
    ],
  },
  s4out: {
    chapter: "IV · FROZEN TEMPLE",
    title: "THE BELL RINGS",
    lines: [{ who: "NOX", text: "The bell has not rung in a hundred years. You have made it worse by winning." }],
    shots: [{ cam: [2.4, 2.4, 7.0], look: [0, 1.6, 0], fov: 36 }],
  },
  s5in: {
    chapter: "V · EMBER CALDERA",
    title: "THE FORGE OF NAMES",
    lines: [
      { who: "EMBER", text: "Names are forged here. Yours is still soft metal." },
      { who: "VOLT", text: "Then heat it up." },
      { who: "EMBER", text: "Gladly." },
    ],
    shots: [
      { cam: [0, 3.6, 11], look: [0, 1.6, 0], fov: 46 },
      { cam: [-3.6, 2.0, 5.4], look: [-1.0, 1.4, 0], fov: 30 },
      { cam: [3.2, 2.8, 6.4], look: [0.8, 1.6, 0], fov: 34 },
    ],
  },
  s5out: {
    chapter: "V · EMBER CALDERA",
    title: "A NAME SET",
    lines: [{ who: "EMBER", text: "There. The metal took. Five courts down, five to break." }],
    shots: [{ cam: [-2.0, 2.6, 7.2], look: [0, 1.5, 0], fov: 34 }],
  },
  s6in: {
    chapter: "VI · GLASS CITADEL",
    title: "THE MIRROR DUEL",
    lines: [
      { who: "VOLT", text: "That's… me." },
      { who: "THE MIRROR", text: "The seal wants a champion. It will take whichever of us wins." },
      { who: "VOLT", text: "Then I'll be the one who's real." },
    ],
    shots: [
      { cam: [0, 2.6, 8.4], look: [0, 1.4, 0], fov: 40 },
      { cam: [3.4, 1.7, 4.6], look: [1.4, 1.5, 0], fov: 28 },
      { cam: [-3.2, 2.0, 5.0], look: [-1.2, 1.5, 0], fov: 28 },
    ],
  },
  s6out: {
    chapter: "VI · GLASS CITADEL",
    title: "THE REAL ONE",
    lines: [{ who: "THE MIRROR", text: "You are. For now. The citadel keeps the copy it likes better." }],
    shots: [{ cam: [0, 2.4, 7.6], look: [0, 1.5, 0], fov: 32 }],
  },
  s7in: {
    chapter: "VII · VOID GARDEN",
    title: "WHAT THE ROOTS REMEMBER",
    lines: [
      { who: "ZEPHYR", text: "This garden grows in the space the seal left behind." },
      { who: "VOLT", text: "So it's already broken." },
      { who: "ZEPHYR", text: "It's already hungry." },
    ],
    shots: [
      { cam: [0, 3.0, 10.2], look: [0, 1.5, 0], fov: 44 },
      { cam: [-3.8, 1.8, 5.2], look: [-1.2, 1.4, 0], fov: 30 },
      { cam: [3.6, 2.2, 5.8], look: [0.8, 1.5, 0], fov: 32 },
    ],
  },
  s7out: {
    chapter: "VII · VOID GARDEN",
    title: "THE GARDEN CLOSES",
    lines: [{ who: "ZEPHYR", text: "Three courts left. The roots say you don't come back." }],
    shots: [{ cam: [-2.2, 2.2, 6.8], look: [0, 1.4, 0], fov: 32 }],
  },
  s8in: {
    chapter: "VIII · IRON MONASTERY",
    title: "THE SILENT HUNDRED",
    lines: [
      { who: "RAZE", text: "A hundred monks trained here. None of them talked this much." },
      { who: "VOLT", text: "None of them had to." },
      { who: "RAZE", text: "You'll be quiet by the end." },
    ],
    shots: [
      { cam: [0, 2.8, 9.6], look: [0, 1.5, 0], fov: 42 },
      { cam: [3.2, 1.9, 5.0], look: [1.0, 1.4, 0], fov: 28 },
      { cam: [-3.2, 2.3, 5.6], look: [-0.8, 1.5, 0], fov: 30 },
    ],
  },
  s8out: {
    chapter: "VIII · IRON MONASTERY",
    title: "THE HUNDREDTH HAND",
    lines: [{ who: "RAZE", text: "The monastery is quiet now. Take the quiet with you." }],
    shots: [{ cam: [0, 2.2, 7.2], look: [0, 1.4, 0], fov: 32 }],
  },
  s9in: {
    chapter: "IX · STORM REACH",
    title: "THE LAST SKY",
    lines: [
      { who: "NOX", text: "Above the clouds there is nothing to hold on to. That is the point." },
      { who: "VOLT", text: "I didn't come to hold on." },
      { who: "NOX", text: "No. You came to fall well." },
    ],
    shots: [
      { cam: [0, 4.2, 12], look: [0, 1.8, 0], fov: 48 },
      { cam: [-4.0, 2.2, 5.4], look: [-1.2, 1.5, 0], fov: 28 },
      { cam: [3.4, 2.0, 5.2], look: [1.2, 1.6, 0], fov: 28 },
    ],
  },
  s9out: {
    chapter: "IX · STORM REACH",
    title: "STILL STANDING",
    lines: [{ who: "NOX", text: "Interesting. The sky did not want you. One court left." }],
    shots: [{ cam: [2.0, 2.6, 7.4], look: [0, 1.5, 0], fov: 32 }],
  },
  s10in: {
    chapter: "X · THE FINAL SEAL",
    title: "THE TENTH COURT",
    lines: [
      { who: "NOX", text: "Nine courts of noise, and here you are. The seal is cracking because it was made from a promise." },
      { who: "VOLT", text: "Then I'll make a better one." },
      { who: "NOX", text: "Words are not seals, striker. Only the last hand is." },
      { who: "THE SEAL", text: "One of them will hold the world together. Begin." },
    ],
    shots: [
      { cam: [0, 4.0, 12.5], look: [0, 1.8, 0], fov: 50 },
      { cam: [-4.2, 2.0, 5.6], look: [-1.2, 1.5, 0], fov: 28 },
      { cam: [4.2, 2.4, 6.0], look: [1.2, 1.6, 0], fov: 30 },
      { cam: [0, 2.8, 8.0], look: [0, 1.5, 0], fov: 40 },
    ],
  },
  s10out: {
    chapter: "X · THE FINAL SEAL",
    title: "THE SEAL REFORGED",
    lines: [
      { who: "NOX", text: "You held it. Ten courts, and the world has a spine again." },
      { who: "THE SEAL", text: "The arena will remember the name VOLT. And it will ask for more." },
    ],
    shots: [
      { cam: [0, 3.2, 10.5], look: [0, 1.6, 0], fov: 44 },
      { cam: [-2.4, 2.0, 6.2], look: [0, 1.5, 0], fov: 32 },
    ],
  },
};
