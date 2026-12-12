// When the Mountain Calls — version 2, revised entry build.
"use strict";
/*
 * When the Mountain Calls — an original ASCII roguelike.
 *
 * You are "@", a climber crossing nine seeded regions of one mountain.
 * Every seed hides exactly one quest: recover the Star Relic, break the
 * Curse Heart, or drive out the Echo Beast. Signs marked "?" always tell
 * the truth about where the quest waits. Four pieces of gear open the
 * dangerous ground that guards the high passes:
 *
 *   Bog Boots   let you cross bog        (~)
 *   Sun Cloak   lets you cross sun glare (+)
 *   Ember Charm lets you cross embers    (*)
 *   Ash Mantle  lets you cross ash slope (^)
 *
 * Beasts force ordinary encounters where the choice matters: read the
 * beast's intent, then Attack, Feint, Guard, or Flee. Feint ruins a
 * lunging beast, Guard blunts a mauling one, and a beast that braces
 * can be cut down by a plain Attack. Finish the quest, then walk the
 * changed road home — the mountain sends hunters after whoever
 * carries its secret down. Death ends the run and reports the outcome.
 *
 * Fully static and offline: no network, no assets, keyboard only.
 */

// ---------------------------------------------------------------- seeds

function hashSeed(text) {
  let h = 2166136261 >>> 0;
  const s = String(text);
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rngFor(seedText, salt) {
  return mulberry32(hashSeed(seedText + "::" + salt));
}

function pick(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

function randInt(rng, lo, hi) {
  return lo + Math.floor(rng() * (hi - lo + 1));
}

// ------------------------------------------------------------ world data

const REGION_NAMES = [
  "Trailhead Pines",
  "Bog of Bells",
  "Sunspill Terrace",
  "Ember Hollow",
  "The Listening Stones",
  "Ashen Stair",
  "Mistral Shelf",
  "Howling Col",
  "Summit of Echoes",
];

const REGION_BLURBS = [
  "Where every climb begins, and the lucky ones end.",
  "Black water, pale bells, footing that lies.",
  "Stone so bright it hurts to look at noon.",
  "Warm ground. Warmer tempers.",
  "The stones repeat whatever the wind confesses.",
  "Grey steps, older than any map.",
  "Wind with opinions. Hold your hat and your nerve.",
  "The pass howls so you do not have to.",
  "Thin air, thick silence, the mountain's own doorstep.",
];

// Regions sit on a 3x3 grid; index = row * 3 + col. Passes link neighbours.
const REGION_LINKS = [
  [1, 3],
  [0, 2, 4],
  [1, 5],
  [0, 4, 6],
  [1, 3, 5, 7],
  [2, 4, 8],
  [3, 7],
  [4, 6, 8],
  [5, 7],
];

const GEAR = [
  { id: "boots", name: "Bog Boots", tile: "~", ground: "bog", home: 1 },
  { id: "cloak", name: "Sun Cloak", tile: "+", ground: "sun glare", home: 2 },
  { id: "charm", name: "Ember Charm", tile: "*", ground: "ember field", home: 3 },
  { id: "mantle", name: "Ash Mantle", tile: "^", ground: "ash slope", home: 5 },
];

// Which dangerous ground each region is laced with (null = safe trails).
const REGION_HAZARD = [null, "~", "+", "*", null, "^", "+", "*", "^"];

const QUESTS = [
  {
    id: "relic",
    title: "Recover the Star Relic",
    verb: "recover",
    mark: "the Star Relic",
    done: "The Star Relic hums against your ribs. Carry it home.",
    win: "You set the Star Relic in the trailhead cairn. The pines approve.",
  },
  {
    id: "curse",
    title: "Break the Curse Heart",
    verb: "break",
    mark: "the Curse Heart",
    done: "The Curse Heart cracks like pond ice. The mountain exhales.",
    win: "You return with empty hands and a lighter mountain behind you.",
  },
  {
    id: "beast",
    title: "Drive Out the Echo Beast",
    verb: "drive out",
    mark: "the Echo Beast",
    done: "The Echo Beast flees over the col, still repeating your name.",
    win: "No echo answers from the summit. The trail is yours again.",
  },
];

const BEAST_NAMES = [
  "ridge wolf",
  "bell toad",
  "cinder fox",
  "glare hawk",
  "ash badger",
  "echo lynx",
  "moss bear",
  "col raven",
];

const INTENTS = [
  {
    id: "lunge",
    text: "It crouches, ready to lunge.",
    hint: "A Feint will send it sprawling.",
  },
  {
    id: "maul",
    text: "It rears up to maul you.",
    hint: "Guard, or be mauled.",
  },
  {
    id: "brace",
    text: "It braces behind rock and root.",
    hint: "Only a committed Attack reaches it.",
  },
];

const MAP_W = 38;
const MAP_H = 19;

// ------------------------------------------------------------- game state

const state = {
  seed: "mountain-1",
  quest: null,
  questRegion: 8,
  region: 0,
  visited: new Set(),
  tiles: [],
  player: { x: 2, y: 2, hp: 24, maxHp: 24, potions: 3, gold: 0 },
  gear: new Set(),
  gearTaken: new Set(),
  questDone: false,
  returning: false,
  turns: 0,
  kills: 0,
  encounter: null,
  over: false,
  outcome: "",
  log: [],
  signText: "",
};

function logLine(text) {
  state.log.unshift(text);
  if (state.log.length > 7) state.log.length = 7;
}

// ------------------------------------------------------- region building

function blankTiles() {
  const tiles = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      row.push(x === 0 || y === 0 || x === MAP_W - 1 || y === MAP_H - 1 ? "#" : ".");
    }
    tiles.push(row);
  }
  return tiles;
}

function carveRocks(rng, tiles, count) {
  for (let i = 0; i < count; i++) {
    const x = randInt(rng, 2, MAP_W - 3);
    const y = randInt(rng, 2, MAP_H - 3);
    tiles[y][x] = "#";
    if (rng() < 0.45) tiles[y][Math.min(MAP_W - 2, x + 1)] = "#";
    if (rng() < 0.3) tiles[Math.min(MAP_H - 2, y + 1)][x] = "#";
  }
}

function scatterHazard(rng, tiles, hazard, count) {
  if (!hazard) return;
  let placed = 0;
  let guard = 0;
  while (placed < count && guard++ < 400) {
    const x = randInt(rng, 2, MAP_W - 3);
    const y = randInt(rng, 2, MAP_H - 3);
    if (tiles[y][x] !== ".") continue;
    // Hazards form patches, so a gate is a real wall of bad ground.
    for (let dy = 0; dy < 2; dy++) {
      for (let dx = 0; dx < 3; dx++) {
        if (tiles[y + dy] && tiles[y + dy][x + dx] === ".") {
          tiles[y + dy][x + dx] = hazard;
        }
      }
    }
    placed++;
  }
}

function openFloor(rng, tiles) {
  for (let tries = 0; tries < 500; tries++) {
    const x = randInt(rng, 2, MAP_W - 3);
    const y = randInt(rng, 2, MAP_H - 3);
    if (tiles[y][x] === ".") return { x, y };
  }
  return { x: 2, y: 2 };
}

function buildRegion(index) {
  const rng = rngFor(state.seed, "region-" + index);
  const tiles = blankTiles();
  carveRocks(rng, tiles, 26);
  scatterHazard(rng, tiles, REGION_HAZARD[index], 7);

  // Keep the entry corner and the middle trail clear so every region is
  // walkable even before its gear is found.
  for (let x = 1; x < MAP_W - 1; x++) {
    if (tiles[MAP_H >> 1][x] === "#") tiles[MAP_H >> 1][x] = ".";
  }
  tiles[2][2] = ".";
  tiles[2][3] = ".";
  tiles[3][2] = ".";

  // Passes to linked regions along the middle trail.
  const links = REGION_LINKS[index];
  links.forEach((target, i) => {
    const x = 6 + i * 9;
    tiles[MAP_H >> 1][x] = ">";
    tiles[MAP_H >> 1 - 1][x] = String(target + 1);
  });

  // One true sign in every region.
  const sign = openFloor(rng, tiles);
  tiles[sign.y][sign.x] = "?";

  // Gear lives in its home region until taken.
  for (const gear of GEAR) {
    if (gear.home === index && !state.gearTaken.has(gear.id)) {
      const spot = openFloor(rng, tiles);
      tiles[spot.y][spot.x] = "!";
      gear.x = spot.x;
      gear.y = spot.y;
    }
  }

  // The quest mark waits in the quest region.
  if (index === state.questRegion && !state.questDone) {
    const spot = openFloor(rng, tiles);
    tiles[spot.y][spot.x] = "$";
  }

  // A potion cache somewhere kind.
  if (rng() < 0.8) {
    const spot = openFloor(rng, tiles);
    tiles[spot.y][spot.x] = "p";
  }

  // Beasts: more of them higher up, and hunters on the road home.
  const beastCount = index === 0 ? 0 : 1 + Math.floor(index / 3);
  const beasts = [];
  for (let i = 0; i < beastCount; i++) {
    const spot = openFloor(rng, tiles);
    beasts.push(makeBeast(rng, spot.x, spot.y, index));
  }
  if (state.returning && index !== 0) {
    const spot = openFloor(rng, tiles);
    const hunter = makeBeast(rng, spot.x, spot.y, index + 2);
    hunter.name = "mountain hunter";
    beasts.push(hunter);
  }

  return { tiles, beasts };
}

function makeBeast(rng, x, y, depth) {
  return {
    x,
    y,
    name: pick(rng, BEAST_NAMES),
    hp: 7 + depth * 2 + randInt(rng, 0, 3),
    power: 2 + Math.floor(depth / 2),
    intent: pick(rng, INTENTS),
    alive: true,
  };
}

let current = null;

function enterRegion(index, announce) {
  state.region = index;
  state.visited.add(index);
  current = buildRegion(index);
  state.player.x = 2;
  state.player.y = 2;
  if (announce) {
    logLine(REGION_NAMES[index] + " — " + REGION_BLURBS[index]);
  }
}

// ------------------------------------------------------------------- run

function newRun(seedText) {
  state.seed = seedText || "mountain-1";
  const rng = rngFor(state.seed, "quest");
  state.quest = pick(rng, QUESTS);
  // The quest always waits in the high country: regions 6, 7, or 8.
  state.questRegion = pick(rng, [6, 7, 8]);
  state.visited = new Set();
  state.player = { x: 2, y: 2, hp: 24, maxHp: 24, potions: 3, gold: 0 };
  state.gear = new Set();
  state.gearTaken = new Set();
  state.questDone = false;
  state.returning = false;
  state.turns = 0;
  state.kills = 0;
  state.encounter = null;
  state.over = false;
  state.outcome = "";
  state.log = [];
  state.signText = "";
  enterRegion(0, false);
  logLine("The mountain calls. Seed “" + state.seed + "”.");
  logLine("Quest: " + state.quest.title + ".");
  render();
}

function endRun(won, text) {
  state.over = true;
  state.encounter = null;
  state.outcome =
    (won ? "SUMMIT SONG — " : "THE MOUNTAIN KEEPS YOU — ") +
    text +
    " Turns: " +
    state.turns +
    ". Beasts bested: " +
    state.kills +
    ". Regions seen: " +
    state.visited.size +
    "/9. Press R for a new run.";
  logLine(state.outcome);
  render();
}

// -------------------------------------------------------------- movement

function gearForTile(tile) {
  return GEAR.find((g) => g.tile === tile) || null;
}

function passTargetAt(x, y) {
  // The digit above a ">" names the region that pass leads to.
  const digit = current.tiles[y - 1] && current.tiles[y - 1][x];
  const n = Number(digit);
  return Number.isInteger(n) && n >= 1 && n <= 9 ? n - 1 : null;
}

function beastAt(x, y) {
  return current.beasts.find((b) => b.alive && b.x === x && b.y === y) || null;
}

function tryMove(dx, dy) {
  if (state.over || state.encounter) return;
  const nx = state.player.x + dx;
  const ny = state.player.y + dy;
  const tile = current.tiles[ny] && current.tiles[ny][nx];
  if (!tile || tile === "#") {
    logLine("Rock. The mountain says no.");
    render();
    return;
  }

  const beast = beastAt(nx, ny);
  if (beast) {
    startEncounter(beast);
    return;
  }

  const gateGear = gearForTile(tile);
  if (gateGear && !state.gear.has(gateGear.id)) {
    state.player.hp -= 2;
    logLine(
      "The " + gateGear.ground + " drives you back (-2 HP). " +
        gateGear.name + " would see you through."
    );
    state.turns++;
    if (state.player.hp <= 0) {
      endRun(false, "The " + gateGear.ground + " of " + REGION_NAMES[state.region] + " claimed another climber.");
      return;
    }
    render();
    return;
  }

  state.player.x = nx;
  state.player.y = ny;
  state.turns++;
  stepOn(tile, nx, ny);
  wanderBeasts();
  render();
}

function stepOn(tile, x, y) {
  if (tile === ">") {
    const target = passTargetAt(x, y);
    if (target !== null) {
      if (state.returning && target === 0) {
        endRun(true, state.quest.win);
        return;
      }
      logLine("You take the pass to " + REGION_NAMES[target] + ".");
      enterRegion(target, true);
    }
    return;
  }

  if (tile === "!") {
    const gear = GEAR.find((g) => g.home === state.region && !state.gearTaken.has(g.id));
    if (gear) {
      state.gear.add(gear.id);
      state.gearTaken.add(gear.id);
      current.tiles[y][x] = ".";
      logLine("You take the " + gear.name + ". " + gear.ground + " holds no fear now.");
    }
    return;
  }

  if (tile === "p") {
    state.player.potions++;
    current.tiles[y][x] = ".";
    logLine("A cached potion. Someone climbed before you, kindly.");
    return;
  }

  if (tile === "$") {
    state.questDone = true;
    state.returning = true;
    current.tiles[y][x] = ".";
    logLine(state.quest.done);
    logLine("Now the hard part: the road home has changed. Reach the Trailhead.");
    return;
  }

  if (tile === "?") {
    readSign();
  }
}

function readSign() {
  const where = REGION_NAMES[state.questRegion];
  state.signText = state.questDone
    ? "“Down, climber, down. The pines remember your name.”"
    : "“True sign: " + state.quest.mark + " waits in " + where +
      ". Gear opens the bad ground. Trust no other carving.”";
  logLine("Sign: " + state.signText);
}

function wanderBeasts() {
  const rng = rngFor(state.seed, "wander-" + state.turns);
  for (const beast of current.beasts) {
    if (!beast.alive) continue;
    const dx = Math.sign(state.player.x - beast.x);
    const dy = Math.sign(state.player.y - beast.y);
    const near = Math.abs(state.player.x - beast.x) + Math.abs(state.player.y - beast.y) <= 5;
    const step = near && rng() < 0.55
      ? { x: beast.x + dx, y: beast.y + (rng() < 0.5 ? dy : 0) }
      : { x: beast.x + randInt(rng, -1, 1), y: beast.y + randInt(rng, -1, 1) };
    const tile = current.tiles[step.y] && current.tiles[step.y][step.x];
    if (!tile || tile === "#" || tile === ">" || tile === "$") continue;
    if (step.x === state.player.x && step.y === state.player.y) {
      startEncounter(beast);
      return;
    }
    if (!beastAt(step.x, step.y)) {
      beast.x = step.x;
      beast.y = step.y;
    }
  }
}

// ------------------------------------------------------------- encounter

function startEncounter(beast) {
  state.encounter = { beast, round: 1 };
  logLine("A " + beast.name + " blocks the trail!");
  render();
}

function encounterChoice(action) {
  const enc = state.encounter;
  if (!enc || state.over) return;
  const beast = enc.beast;
  const rng = rngFor(state.seed, "fight-" + state.turns + "-" + enc.round);
  state.turns++;
  enc.round++;

  const intent = beast.intent.id;
  let dealt = 0;
  let taken = 0;
  let note = "";

  if (action === "attack") {
    dealt = randInt(rng, 3, 6);
    if (intent === "brace") {
      dealt += 3;
      note = "Your committed Attack cracks its brace wide open.";
    } else if (intent === "lunge") {
      taken = beast.power + 2;
      note = "You trade blows with its lunge. It hurts more.";
    } else {
      taken = beast.power + 3;
      note = "It mauls you mid-swing.";
    }
  } else if (action === "feint") {
    if (intent === "lunge") {
      dealt = randInt(rng, 4, 7);
      note = "It lunges at empty air and sprawls. You strike freely.";
    } else if (intent === "brace") {
      dealt = 1;
      taken = beast.power;
      note = "It does not fall for the feint, and clips you.";
    } else {
      dealt = 2;
      taken = beast.power + 1;
      note = "The feint half-works; the mauling still lands.";
    }
  } else if (action === "guard") {
    if (intent === "maul") {
      dealt = 2;
      taken = 1;
      note = "You guard the maul and answer with a short cut.";
    } else if (intent === "lunge") {
      taken = 2;
      note = "Its lunge thuds into your guard.";
    } else {
      note = "You guard. It braces. The mountain yawns.";
    }
  } else if (action === "flee") {
    if (intent === "brace" || rng() < 0.6) {
      state.encounter = null;
      state.player.x = Math.max(1, state.player.x - 1);
      logLine("You slip away from the " + beast.name + ".");
      render();
      return;
    }
    taken = beast.power + 1;
    note = "It cuts off your retreat!";
  }

  beast.hp -= dealt;
  state.player.hp -= taken;
  logLine(note + (dealt ? " (-" + dealt + " beast)" : "") + (taken ? " (-" + taken + " HP)" : ""));

  if (beast.hp <= 0) {
    beast.alive = false;
    state.kills++;
    state.player.gold += randInt(rng, 2, 6);
    state.encounter = null;
    logLine("The " + beast.name + " yields the trail.");
    render();
    return;
  }

  if (state.player.hp <= 0) {
    endRun(false, "A " + beast.name + " in " + REGION_NAMES[state.region] + " ended the climb.");
    return;
  }

  beast.intent = pick(rng, INTENTS);
  render();
}

function drinkPotion() {
  if (state.over) return;
  if (state.player.potions <= 0) {
    logLine("No potions left. The mountain is not a shop.");
  } else if (state.player.hp >= state.player.maxHp) {
    logLine("You are unhurt. Save the potion.");
  } else {
    state.player.potions--;
    state.player.hp = Math.min(state.player.maxHp, state.player.hp + 9);
    state.turns++;
    logLine("Warmth spreads. +9 HP.");
  }
  render();
}

// --------------------------------------------------------------- render

const el = (id) => document.getElementById(id);

function renderMap() {
  const lines = [];
  for (let y = 0; y < MAP_H; y++) {
    let line = "";
    for (let x = 0; x < MAP_W; x++) {
      if (x === state.player.x && y === state.player.y) {
        line += "@";
      } else if (beastAt(x, y)) {
        line += "m";
      } else {
        line += current.tiles[y][x];
      }
    }
    lines.push(line);
  }
  el("map").textContent = lines.join("\n");
}

function renderPanel() {
  el("quest-text").textContent =
    state.quest.title +
    (state.questDone ? " — done. Get home to the Trailhead Pines." : ".");
  el("clue-text").textContent = state.signText || "Find a ? sign. Signs here never lie.";

  const p = state.player;
  el("status-list").innerHTML = [
    "<li>HP " + Math.max(0, p.hp) + " / " + p.maxHp + "</li>",
    "<li>Potions " + p.potions + " · Gold " + p.gold + "</li>",
    "<li>Turns " + state.turns + " · Beasts bested " + state.kills + "</li>",
    "<li>Seed “" + state.seed + "”</li>",
  ].join("");

  el("gear-list").innerHTML = GEAR.map((g) => {
    const owned = state.gear.has(g.id);
    return (
      '<li class="' + (owned ? "owned" : "missing") + '">' +
      (owned ? "✓ " : "· ") + g.name + " — crosses " + g.ground + " (" + g.tile + ")" +
      (owned ? "" : ", waits in " + REGION_NAMES[g.home]) +
      "</li>"
    );
  }).join("");

  let grid = "";
  for (let r = 0; r < 3; r++) {
    let row = "";
    for (let c = 0; c < 3; c++) {
      const i = r * 3 + c;
      if (i === state.region) row += "[@]";
      else if (i === state.questRegion && !state.questDone) row += "[$]";
      else if (state.visited.has(i)) row += "[·]";
      else row += "[ ]";
      row += c < 2 ? "—" : "";
    }
    grid += row + (r < 2 ? "\n |   |   |\n" : "");
  }
  el("region-map").textContent = grid;
  el("region-name").textContent =
    (state.region + 1) + ". " + REGION_NAMES[state.region];

  const card = el("encounter-card");
  if (state.encounter) {
    const beast = state.encounter.beast;
    card.hidden = false;
    el("encounter-title").textContent = "Encounter — " + beast.name;
    el("encounter-text").textContent =
      "Beast HP " + Math.max(0, beast.hp) + ". Your HP " + Math.max(0, p.hp) +
      ". Choose: the right answer changes everything.";
    el("encounter-intent").textContent = beast.intent.text + " " + beast.intent.hint;
  } else {
    card.hidden = true;
  }

  el("log").innerHTML = state.log.map((line) => "<li>" + line + "</li>").join("");

  const banner = el("banner");
  if (state.over) {
    banner.hidden = false;
    banner.innerHTML =
      "<strong>" + (state.outcome.startsWith("SUMMIT") ? "You made it home" : "Run over") +
      "</strong>" + state.outcome;
  } else {
    banner.hidden = true;
  }
}

function render() {
  renderMap();
  renderPanel();
}

// ---------------------------------------------------------------- input

const MOVES = {
  arrowup: [0, -1],
  w: [0, -1],
  arrowdown: [0, 1],
  s: [0, 1],
  arrowleft: [-1, 0],
  a: [-1, 0],
  arrowright: [1, 0],
  d: [1, 0],
};

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (event.target && event.target.id === "seed-input") return;

  if (key === "r") {
    newRun(state.seed);
    return;
  }
  if (state.encounter && ["1", "2", "3", "4"].includes(key)) {
    encounterChoice(["attack", "feint", "guard", "flee"][Number(key) - 1]);
    return;
  }
  if (MOVES[key]) {
    event.preventDefault();
    tryMove(MOVES[key][0], MOVES[key][1]);
  } else if (key === " ") {
    event.preventDefault();
    if (!state.over && !state.encounter) {
      state.turns++;
      logLine("You wait, listening to the mountain.");
      wanderBeasts();
      render();
    }
  } else if (key === "e") {
    readSign();
    render();
  } else if (key === "q") {
    drinkPotion();
  }
});

document.querySelectorAll("#encounter-actions button").forEach((button) => {
  button.addEventListener("click", () => encounterChoice(button.dataset.action));
});

el("seed-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const value = el("seed-input").value.trim();
  if (value) newRun(value);
});

// ------------------------------------------------- screenshot scene hooks
// ?seed=NAME&scene=cover|encounter|return|end stages a deterministic
// moment of the real game so screenshots show true renders, not mockups.

function stageScene(scene) {
  if (scene === "encounter") {
    enterRegion(4, true);
    state.gear.add("boots");
    state.gearTaken.add("boots");
    const beast = current.beasts[0] || makeBeast(rngFor(state.seed, "stage"), 5, 2, 4);
    beast.x = state.player.x + 1;
    beast.y = state.player.y;
    if (!current.beasts.includes(beast)) current.beasts.push(beast);
    startEncounter(beast);
  } else if (scene === "return") {
    state.questDone = true;
    state.returning = true;
    for (const g of GEAR) {
      state.gear.add(g.id);
      state.gearTaken.add(g.id);
    }
    enterRegion(7, true);
    logLine(state.quest.done);
    logLine("Hunters move on the changed road home. Reach the Trailhead.");
    render();
  } else if (scene === "end") {
    state.questDone = true;
    state.returning = true;
    state.turns = 148;
    state.kills = 5;
    state.visited = new Set([0, 1, 3, 4, 6, 7, 8]);
    enterRegion(0, false);
    endRun(true, state.quest.win);
  } else {
    render();
  }
}

const params = new URLSearchParams(location.search);
const startSeed = params.get("seed") || "mountain-1";
el("seed-input").value = startSeed;
newRun(startSeed);
stageScene(params.get("scene") || "cover");

// A tiny handle for automated checks; the game itself needs no console.
window.__mountainCalls = { state, newRun, tryMove, encounterChoice };

// End of When the Mountain Calls — may the summit answer kindly.
