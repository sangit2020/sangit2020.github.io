// Pokemon Team Builder
// fetch() from PokeAPI
// cache API responses in localStorage (minimize calls)
// update DOM w/o frameworks

"use strict";

//base URL for PokeAPI pokemon endpoint
const API_BASE = "https://pokeapi.co/api/v2/pokemon/";
const CACHE_PREFIX = "pokeCache:";     // per-pokemon cache key
const TEAM_KEY = "pokeTeam";           // saved team key
const TEAM_MAX = 6;

// DOM references
const queryInput = document.getElementById("query");
const findBtn = document.getElementById("findBtn");
const addBtn = document.getElementById("addBtn");
const clearBtn = document.getElementById("clearBtn");

const statusEl = document.getElementById("status");
const spriteEl = document.getElementById("sprite");
const cryEl = document.getElementById("cry");

const moveSelects = [
  document.getElementById("move1"),
  document.getElementById("move2"),
  document.getElementById("move3"),
  document.getElementById("move4"),
];

const teamBody = document.getElementById("teamBody");

//to reack opekom currently loaded from API 
//when user clicks "add to team", this is whats getting read 
let currentPokemon = null;

// localStorage cache

//localsotrage key for given pokemon search term 
//self-note: important to not make it non casesensitive
function cacheKeyForPokemon(query) {
  return `${CACHE_PREFIX}${query.toLowerCase().trim()}`;
}

//load cached pokemon JSON from localStorage 
//returns: parsed json object if found / or noting if not cached
function loadCachedPokemon(query) {
  const key = cacheKeyForPokemon(query);
  const raw = localStorage.getItem(key);
  if (!raw) return null;
    //localstroage stores strings. parse into a JS object
  try {
    return JSON.parse(raw);
  } catch {
    // bad cache entry, discard it
    localStorage.removeItem(key);
    return null;
  }
}

//save api response into local stroafge 
function saveCachedPokemon(query, data) {
  const key = cacheKeyForPokemon(query);
  localStorage.setItem(key, JSON.stringify(data));
}

//////////////////////// team /////////////////////////


//load saved team array from local storrage
function loadTeam() {
  const raw = localStorage.getItem(TEAM_KEY);
  if (!raw) return [];

  try {
    const parsed = JSON.parse(raw);
    //ensuring its array
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    localStorage.removeItem(TEAM_KEY);
    return [];
  }
}

//save current team array to local sotrage 
//lets team persis after a referesh 
function saveTeam(team) {
  localStorage.setItem(TEAM_KEY, JSON.stringify(team));
}

/////////////////// DOM update & UI /////////////

//building nodes using createElement and attatching w/ appendchild 

function setStatus(msg) {
  statusEl.innerText = msg;
}

//remove all options from <select>
function clearSelect(selectEl) {
  while (selectEl.firstChild) selectEl.removeChild(selectEl.firstChild);
}

//add single option to <select> 
//seperating this to keep dropdown readable
function addOption(selectEl, text, value) {
  const opt = document.createElement("option");
  opt.innerText = text;
  opt.value = value;
  selectEl.appendChild(opt);
}

//resets UI when user is ready to input 
//needs audio unlaoded, no img, dropdowns daibled, and add button disabled 

function setDefaultPlaceholders() {
  // image placeholder 
  spriteEl.src = "";
  spriteEl.alt = "Pokemon Img";

  //audio placeholder
  cryEl.removeAttribute("src");
  cryEl.load();

  //moves placeholders
  for (const sel of moveSelects) {
    clearSelect(sel);
    addOption(sel, "(moves will appear here)", "");
    sel.disabled = true;
  }

  addBtn.disabled = true;
}

////////////////////////////// PokeAPI parsing ///////////////////////////// 

function extractSpriteUrl(pokeJson) {
  //good default from this endpoint
  return pokeJson?.sprites?.front_default || "";
}

function extractCryUrl(pokeJson) {
  //pokeAPI "cries" for many Pokemon:
  // cries.latest or cries.legacy (use latest first)
  const cries = pokeJson?.cries;
  if (cries?.latest) return cries.latest;
  if (cries?.legacy) return cries.legacy;
  return "";
}

function extractMoveNames(pokeJson) {
  const moves = pokeJson?.moves || [];
  //each entry: { move: { name, url }, ... }
  return moves
    .map((m) => m?.move?.name)
    .filter((name) => typeof name === "string" && name.length > 0);
}

/////////////////////////// Fetch + update UI /////////////////////


function normalizeQuery(q) {
  return q.trim().toLowerCase();
}

async function fetchPokemon(query) {
  const q = normalizeQuery(query);
  if (q.length === 0) throw new Error("Enter a Pokemon name or ID.");

  //try cache first
  const cached = loadCachedPokemon(q);
  if (cached) return cached;

  //otherwise fetch
  const url = `${API_BASE}${encodeURIComponent(q)}`;
  const response = await fetch(url);

  if (!response.ok) {
    //if pokemon doesn't exist, etc.
    throw new Error(`Pokemon not found: "${q}"`);
  }

  const data = await response.json();

  //cache the successful response
  saveCachedPokemon(q, data);

  return data;
}

function populateMovesDropdowns(moveNames) {
  //build all selects with same options
  for (const sel of moveSelects) {
    clearSelect(sel);
    addOption(sel, "(select a move)", "");
    for (const name of moveNames) addOption(sel, name, name);
    sel.disabled = false;
  }
}

//main display area upade after successful fetch 
//shows img, cry adui, dropdowns, and enables add to team 
function updatePokemonDisplay(pokeJson) {
  currentPokemon = pokeJson;

  // sprite
  const spriteUrl = extractSpriteUrl(pokeJson);
  spriteEl.src = spriteUrl;
  spriteEl.alt = pokeJson?.name ? `Sprite of ${pokeJson.name}` : "Pokemon sprite";

  //cry audio
  const cryUrl = extractCryUrl(pokeJson);
  if (cryUrl) {
    cryEl.src = cryUrl;
  } else {
    cryEl.removeAttribute("src");
  }
  cryEl.load();

  // moves
  const moveNames = extractMoveNames(pokeJson);
  populateMovesDropdowns(moveNames);

  //enable add button only when we actually have a loaded pokemon
  addBtn.disabled = false;
}

//for find button. shows loading feedback and performs fetch 
async function handleFind() {
  setStatus("");
  const query = queryInput.value;

  //show feedback ensuring user knwos hes being updated
  setStatus("Loading...");
  addBtn.disabled = true;

  try {
    const data = await fetchPokemon(query);
    updatePokemonDisplay(data);
    setStatus(`Loaded: ${data.name} (#${data.id})`);
  } catch (err) {
    currentPokemon = null;
    setDefaultPlaceholders();
    setStatus(err instanceof Error ? err.message : "Something went wrong.");
  }
}

/////////////////////// add/render team ///////////////////////

//store each team member as obkect 
// has id, name, moves, img

//read selected moves from all four dropdow menus 
function getSelectedMoves() {
  // exactly 4 dropdown choices (can allow blanks, but better to require all)
  const selected = moveSelects.map((sel) => sel.value).filter((v) => v !== "");
  return selected;
}

//read entire team table from saved array 
function renderTeam(team) {
  // Clear tbody
  while (teamBody.firstChild) teamBody.removeChild(teamBody.firstChild);

  //row per team member
  for (const member of team) {
    const tr = document.createElement("tr");

    //left cell: img
    const tdImg = document.createElement("td");
    const img = document.createElement("img");
    img.className = "teamSprite";
    img.src = member.spriteUrl;
    img.alt = `Sprite of ${member.name}`;
    tdImg.appendChild(img);

    //right cell: bullet list of 4 moves
    const tdMoves = document.createElement("td");
    const ul = document.createElement("ul");

    for (const mv of member.moves) {
      const li = document.createElement("li");
      li.innerText = mv;
      ul.appendChild(li);
    }

    tdMoves.appendChild(ul);

    //add cells to row, row to table body
    tr.appendChild(tdImg);
    tr.appendChild(tdMoves);

    teamBody.appendChild(tr);
  }
}

//validates add to team 
//a pokemon has been loaded, exactly 4 moves slected, team isnt full already 
//saves to localstorage and re-renders tge team 
function handleAddToTeam() {
  setStatus("");

  if (!currentPokemon) {
    setStatus("Find a Pokemon first.");
    return;
  }

  const moves = getSelectedMoves();
  if (moves.length !== 4) {
    setStatus("Please select 4 moves before adding to the team.");
    return;
  }

  const team = loadTeam();
  if (team.length >= TEAM_MAX) {
    setStatus(`Team is full (max ${TEAM_MAX}). Clear team to start over.`);
    return;
  }

  //saves only fields we need for display 
  const member = {
    id: currentPokemon.id,
    name: currentPokemon.name,
    spriteUrl: extractSpriteUrl(currentPokemon),
    moves: moves,
  };

  team.push(member);
  saveTeam(team);
  renderTeam(team);
  setStatus(`Added ${member.name} to team.`);
}

//cleares team from localstorage and removes all rows from the table 
function handleClearTeam() {
  saveTeam([]);
  renderTeam([]);
  setStatus("Team cleared.");
}


// we run init once scrip loadds 
//initalize page state 
    //shows inpuut booxes, render any team in localsotorage, and attatch event listens to buttons and input 
function init() {
  //initial ready for input state
  setDefaultPlaceholders();

  //load saved team from previous session
  renderTeam(loadTeam());

  //events. buttons to their handlers
  findBtn.addEventListener("click", handleFind);
  addBtn.addEventListener("click", handleAddToTeam);
  clearBtn.addEventListener("click", handleClearTeam);

  //enter key triggers Find
  queryInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") handleFind();
  });
}

//start
init();
