const storageKey = 'questlog-birthday-v6';
const perkStorageKey = 'questlog-perks-v1';
const perksEnabled = false;
// ── XP-EINSTELLUNGEN ───────────────────────────────────────────────────────
// Hier kannst du nur die Zahlen rechts vom Doppelpunkt ändern.
const xpSettings = {
  colourBonusPercent: 30,
  areaCompletionXp: 100,
  quests: {
    'Überrede jemanden, etwas zu trinken, das er oder sie nicht mag': 55,
    'Stoße mit jemandem an': 50,
    'Singe einen Song am Mikro': 80,
    'Finde jemanden mit dem gleichen Geburtsmonat': 50,
    'Gehe eine Wette ein': 50,
    'Trinke 3 verschiedene Sachen': 50,
    'Trink einen Pfeffi': 50,
    'Dein Name wird gesagt': 50,
    'Tausche ein Kleidungsstück für 10 Minuten': 50,
    'Spiel Bierpong': 50,
    'Spiel Rage Cage': 50,
    'Spiel Flunkyball': 50,
    'Finde jemanden mit einer Klapphülle': 50,
    'Finde jemanden mit Partner als Sperrbild': 50,
    'Gewinne ein Trinkspiel': 60,
    'Finde jemanden mit der selben Schuhgröße': 50,
    'Wer hat die weiteste Anreise?': 60,
    'Trage dich in das Freundebuch ein': 50,
    'Gewinne Bierpong': 67,
    'Finde jemanden mit Zweitnamen': 50,
  },
};
// Trage hier die Gäste in die passende Farbe ein, z. B. Blau: ['Anna', 'Tom'].
const guestGroups = {
  Blau: ['Martina', 'Thomas', 'Inge', 'Wum', 'Gilla', 'Horst', 'Tanja', 'Kevin Sabath', 'Isabella', 'Kevin', 'Kathi', 'Peter', 'Holger'],
  Rot: ['Philip', 'Luca', 'Janik', 'Scharlotte', 'Simon Mora', 'Markus', 'Christopher', 'Sophie', 'Paul', 'Simon', 'Marcel', 'Vika', 'Leon Sabath'],
  Grün: ['Lea', 'Mariele', 'Jan', 'Patrick', 'Christian', 'Lars', 'Henrik', 'Chris'],
  Gelb: ['Hendrick', 'René', 'Fiona', 'Sarah', 'Klara', 'Leon', 'Yagi', 'Philipp', 'Elias', 'spieler1', 'spieler2', 'spieler3', 'spieler4'],
};
const friendbookNames = ['Philip', 'Luca', 'Janik', 'Scharlotte', 'Simon', 'Simon Mora', 'Markus', 'Christopher', 'Sophie', 'Paul', 'Marcel', 'Vika', 'Lea', 'Mariele', 'Jan', 'Patrick', 'Christian', 'Lars', 'Henrik', 'Chris', 'Hendrick', 'René', 'Elias'];
const questPool = [
  'Überrede jemanden, etwas zu trinken, das er oder sie nicht mag', 'Stoße mit jemandem an', 'Singe einen Song am Mikro', 'Finde jemanden mit dem gleichen Geburtsmonat', 'Gehe eine Wette ein', 'Trinke 3 verschiedene Sachen', 'Trink einen Pfeffi', 'Dein Name wird gesagt', 'Tausche ein Kleidungsstück für 10 Minuten', 'Spiel Bierpong', 'Spiel Rage Cage', 'Spiel Flunkyball', 'Finde jemanden mit einer Klapphülle', 'Finde jemanden mit Partner als Sperrbild', 'Gewinne ein Trinkspiel', 'Finde jemanden mit der selben Schuhgröße',
].map(title => ({ title, xp: 50, requiresCompanion: true })) .concat([
  { title: 'Wer hat die weiteste Anreise?', xp: 60, requiresCompanion: true, placeholder: 'Kevin Sabath oder Isabella' },
  { title: 'Trage dich in das Freundebuch ein', xp: 50, requiresCompanion: false, allowedNames: friendbookNames },
  { title: 'Gewinne Bierpong', xp: 80, requiresCompanion: true },
  { title: 'Finde jemanden mit Zweitnamen', xp: 50, requiresCompanion: true },
]);
const createQuest = (template, index) => ({ id: index + 1, area: Math.floor(index / 4) + 1, description: '', person: '', bonus: false, completed: false, ...template });
const defaultQuests = questPool.slice(0, 16).map(createQuest);
function readStoredJson(key, fallback) {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    localStorage.removeItem(key);
    return fallback;
  }
}
function readStoredArray(key, fallback) {
  const value = readStoredJson(key, fallback);
  if (Array.isArray(value)) return value;
  localStorage.removeItem(key);
  return fallback;
}
let quests = readStoredArray(storageKey, defaultQuests);
let shownLevel = null;
let shownRank = null;
const openAreas = new Set([1]);
let perks = readStoredArray(perkStorageKey, []);
let rewardedRankIndexes = readStoredArray('questlog-rewarded-ranks-v1', []);
let activePerkId = localStorage.getItem('questlog-active-perk-v1') ? Number(localStorage.getItem('questlog-active-perk-v1')) : null;
let playerName = localStorage.getItem('questlog-player-name-v1') || '';
let playerNameConfirmed = localStorage.getItem('questlog-player-name-confirmed-v1') === 'true';
let questsShuffled = localStorage.getItem('questlog-areas-shuffled-v3') === 'true';

const list = document.querySelector('#quest-list');
const completedList = document.querySelector('#completed-list');
const completedSection = document.querySelector('#completed-section');
const empty = document.querySelector('#empty-state');
const xpForQuest = q => Math.round(q.xp * (q.bonus ? 1.3 : 1) * (perksEnabled ? (q.completionMultiplier || 1) : 1));
const save = () => localStorage.setItem(storageKey, JSON.stringify(quests));
const savePerks = () => {
  localStorage.setItem(perkStorageKey, JSON.stringify(perks));
  localStorage.setItem('questlog-rewarded-ranks-v1', JSON.stringify(rewardedRankIndexes));
  if (activePerkId) localStorage.setItem('questlog-active-perk-v1', activePerkId);
  else localStorage.removeItem('questlog-active-perk-v1');
};
const levelForXp = xp => Math.floor(xp / 100) + 1;
const rankNames = ['NPC', 'Gooner', 'Säufer', 'Hustler', 'Peak', 'Legende'];
const rankIndexForLevel = level => Math.min(Math.floor((level - 1) / 3), 5);
const levelName = level => rankNames[rankIndexForLevel(level)];

function render() {
  recalculateColourBonuses();
  list.querySelectorAll('details[open]').forEach(details => openAreas.add(Number(details.dataset.area)));
  const completedAreaCount = [...new Set(quests.map(q => q.area))].filter(area => {
    const areaQuests = quests.filter(q => q.area === area);
    return areaQuests.length > 0 && areaQuests.every(q => q.completed);
  }).length;
  const earned = quests.filter(q => q.completed).reduce((sum, q) => sum + xpForQuest(q), 0) + completedAreaCount * 100;
  const level = levelForXp(earned), current = earned % 100;
  const rarity = ['common', 'uncommon', 'rare', 'epic', 'legendary'][Math.min(Math.floor((level - 1) / 3), 4)];
  document.querySelector('.level-bar').dataset.rarity = rarity;
  const levelBadge = document.querySelector('#level-badge');
  levelBadge.textContent = level;
  if (shownLevel !== null && level > shownLevel) {
    levelBadge.classList.remove('level-up');
    requestAnimationFrame(() => levelBadge.classList.add('level-up'));
  }
  shownLevel = level;
  const rank = levelName(level);
  document.querySelector('#level-title').textContent = rank;
  const rankIndex = rankIndexForLevel(level);
  reconcilePerks(rankIndex);
  if (shownRank !== null && rank !== shownRank) {
    awardRankPerk(rankIndex);
    showRankUp(rank, rarity);
  }
  shownRank = rank;
  document.querySelector('#xp-label').textContent = `${current} / 100 XP`;
  document.querySelector('#total-xp').textContent = `${earned} XP gesamt`;
  document.querySelector('#progress-fill').style.width = `${current}%`;
  const active = quests.filter(q => !q.completed).length;
  document.querySelector('#quest-count').textContent = `${active} aktiv`;
  renderPerks();
  list.innerHTML = '';
  empty.hidden = quests.length !== 0;
  const areaNames = ['Warm-up', 'Party-Modus', 'Mutprobe', 'Finale'];
  const requiredForArea = [0, 2, 2, 2];
  const unlockedAreas = new Set([1]);
  for (let area = 2; area <= 4; area++) {
    const previousCompleted = quests.filter(q => q.area === area - 1 && q.completed).length;
    if (unlockedAreas.has(area - 1) && previousCompleted >= requiredForArea[area - 1]) unlockedAreas.add(area);
  }
  for (const area of openAreas) if (!unlockedAreas.has(area)) openAreas.delete(area);
  const areaUnlocked = area => unlockedAreas.has(area);
  for (let area = 1; area <= 4; area++) {
    const areaQuests = quests.filter(q => q.area === area);
    if (!areaQuests.length) continue;
    const areaComplete = areaQuests.every(q => q.completed);
    const unlocked = areaUnlocked(area);
    const previousCompleted = area === 1 ? 0 : quests.filter(q => q.area === area - 1 && q.completed).length;
    const requirement = requiredForArea[area - 1];
    const details = document.createElement(unlocked ? 'details' : 'section');
    details.className = `quest-area-card ${unlocked ? '' : 'locked'} ${areaComplete ? 'area-complete' : ''}`;
    details.dataset.area = area;
    if (unlocked && openAreas.has(area)) details.open = true;
    const summary = document.createElement(unlocked ? 'summary' : 'div');
    summary.className = 'area-summary';
    summary.innerHTML = `${unlocked ? '' : '<div class="lock-panel" aria-label="Gesperrt">🔒</div>'}<div class="area-heading"><p class="eyebrow">BEREICH ${area}</p><h3>${areaNames[area - 1]}</h3><span class="area-bonus-hint">◆ Bereich abschließen: +100 XP</span></div><div class="area-status">${unlocked ? `${areaQuests.filter(q => q.completed).length} / ${areaQuests.length} erledigt${areaComplete ? ' <span class="area-reward">+100 XP</span>' : ''} <span class="chevron">⌄</span>` : `Noch ${Math.max(0, requirement - previousCompleted)} Quest${requirement - previousCompleted === 1 ? '' : 's'} in Bereich ${area - 1}`}</div>`;
    details.append(summary);
    if (unlocked) {
      const group = document.createElement('div');
      group.className = 'area-quests';
      areaQuests.filter(q => !q.completed).forEach(q => group.append(createQuestCard(q)));
      if (areaQuests.every(q => q.completed)) group.innerHTML = '<p class="area-complete-message">Bereich abschließen: +100 XP</p>';
      details.append(group);
    }
    list.append(details);
  }
  const completedQuests = quests.filter(q => q.completed);
  completedSection.hidden = completedQuests.length === 0;
  document.querySelector('#completed-count').textContent = `${completedQuests.length} erledigt`;
  completedList.innerHTML = '';
  completedQuests.forEach(q => completedList.append(createQuestCard(q)));
}

function createQuestCard(q) {
    const companionColour = colourForName(q.person);
    const article = document.createElement('article');
    article.className = `quest-card ${q.completed ? 'completed' : ''}`;
    article.innerHTML = `<button class="complete-button" data-action="complete" data-id="${q.id}" aria-label="Quest ${q.completed ? 'wieder öffnen' : 'abschließen'}">${q.completed ? '✓' : ''}</button><div class="quest-content"><div class="quest-copy"><p class="quest-name">${escapeHtml(q.title)}</p>${q.description ? `<p class="quest-description">${escapeHtml(q.description)}</p>` : ''}</div><div class="quest-meta"><label class="companion-field"><span>Gemeistert mit</span><span class="companion-input-row suggestion-host"><input data-action="companion" data-id="${q.id}" value="${escapeHtml(q.person || '')}" maxlength="40" placeholder="Name eintragen" />${companionColour ? `<small class="companion-colour" data-colour="${companionColour}">${companionColour}</small>` : ''}<div class="name-suggestions" hidden></div></span></label><div class="tag-stack">${q.bonus ? '<span class="tag colour-bonus">◆ Andere Farbe +30 %</span>' : ''}<span class="tag xp">+${xpForQuest(q)} XP</span></div></div></div>`;
    return article;
}
function escapeHtml(value) { const div = document.createElement('div'); div.textContent = value; return div.innerHTML; }

function showRankUp(rank, rarity) {
  const overlay = document.querySelector('#rank-up-overlay');
  overlay.dataset.rarity = rarity;
  document.querySelector('#rank-up-title').textContent = rank;
  overlay.classList.remove('show');
  requestAnimationFrame(() => overlay.classList.add('show'));
  setTimeout(() => overlay.classList.remove('show'), 2800);
}

function normaliseName(name) { return name.trim().toLocaleLowerCase('de-DE'); }
function colourForName(name) {
  const target = normaliseName(name);
  if (!target) return null;
  return Object.entries(guestGroups).find(([, names]) => names.some(item => normaliseName(item) === target))?.[0] || null;
}
function recalculateColourBonuses() {
  const playerColour = colourForName(playerName);
  quests.forEach(quest => { quest.bonus = Boolean(playerColour && colourForName(quest.person) && playerColour !== colourForName(quest.person)); });
}
function updatePlayerIdentity() {
  const input = document.querySelector('#player-name');
  input.value = playerName;
  input.disabled = playerNameConfirmed;
  const confirmButton = document.querySelector('#confirm-player');
  confirmButton.disabled = playerNameConfirmed;
  confirmButton.textContent = playerNameConfirmed ? 'Bestätigt ✓' : 'Bestätigen';
  const colour = colourForName(playerName);
  const playerDisplay = document.querySelector('#player-display');
  playerDisplay.textContent = playerNameConfirmed ? `von ${playerName}${colour ? ` · ${colour}` : ''}` : 'von …';
  playerDisplay.dataset.colour = colour || '';
  document.querySelector('#player-modal').hidden = playerNameConfirmed;
  const status = document.querySelector('#player-colour-status');
  status.textContent = playerName ? (colour ? `Deine Farbe: ${colour}` : 'Name noch nicht in der Gästeliste') : 'Name in der Gästeliste suchen';
  status.dataset.colour = colour || '';
}
function shuffleQuestsOnce() {
  if (questsShuffled) return;
  for (let index = quests.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [quests[index], quests[randomIndex]] = [quests[randomIndex], quests[index]];
  }
  quests.forEach((quest, index) => { quest.area = Math.floor(index / 4) + 1; });
  questsShuffled = true;
  localStorage.setItem('questlog-areas-shuffled-v3', 'true');
  save();
}
function showNameSuggestions(input) {
  const panel = input.closest('.suggestion-host')?.querySelector('.name-suggestions');
  if (!panel) return;
  const search = normaliseName(input.value);
  if (!search) { panel.hidden = true; panel.innerHTML = ''; return; }
  const matches = Object.values(guestGroups).flat().filter(name => normaliseName(name).includes(search)).slice(0, 6);
  panel.hidden = matches.length === 0;
  panel.innerHTML = matches.map(name => `<button type="button" data-suggestion="${escapeHtml(name)}">${escapeHtml(name)}</button>`).join('');
}

function showDiceRoll(roll) {
  const overlay = document.querySelector('#dice-overlay');
  document.querySelector('#d20-face').textContent = '?';
  document.querySelector('#dice-result').textContent = 'Der Würfel entscheidet …';
  overlay.classList.remove('show');
  requestAnimationFrame(() => overlay.classList.add('show'));
  setTimeout(() => {
    document.querySelector('#d20-face').textContent = roll;
    document.querySelector('#dice-result').textContent = `+${roll} % XP für deine nächste Quest`;
  }, 1850);
  setTimeout(() => overlay.classList.remove('show'), 7000);
}

function showCoinFlip(isBonus) {
  const overlay = document.querySelector('#coin-overlay');
  document.querySelector('#coin-result').textContent = 'Die Münze fliegt …';
  overlay.classList.remove('show');
  requestAnimationFrame(() => overlay.classList.add('show'));
  setTimeout(() => { document.querySelector('#coin-result').textContent = isBonus ? '+20 % XP' : '−20 % XP'; }, 1350);
  setTimeout(() => overlay.classList.remove('show'), 3300);
}

function awardRankPerk(rankIndex) {
  if (!perksEnabled) return;
  if (rewardedRankIndexes.includes(rankIndex)) return;
  const perkByRank = {
    1: { type: 'coinflip', label: 'Münzwurf: ±20 % XP' },
    2: { type: 'dice20', label: 'W20: +1 % bis +20 % XP' },
    3: { multiplier: 1.7, label: '+70 % XP' },
    4: { multiplier: 2, label: 'Doppelte XP' },
  };
  const perk = perkByRank[rankIndex];
  if (!perk) return;
  perks.push({ id: Date.now(), rankIndex, ...perk });
  rewardedRankIndexes.push(rankIndex);
  savePerks();
}

function reconcilePerks(rankIndex) {
  const validPerks = perks.filter(perk => Number.isInteger(perk.rankIndex));
  const changed = validPerks.length !== perks.length;
  perks = validPerks;
  if (!perks.some(perk => perk.id === activePerkId)) activePerkId = null;
  if (changed) savePerks();
}

function renderPerks() {
  const panel = document.querySelector('#perk-panel');
  if (!perksEnabled) { panel.hidden = true; return; }
  panel.hidden = perks.length === 0;
  panel.innerHTML = perks.map(perk => {
    const active = perk.id === activePerkId;
    const isUnresolvedCoinflip = perk.type === 'coinflip' && !perk.resolved;
    const label = active ? `◆ ${perk.label} aktiv – nächste Quest` : isUnresolvedCoinflip ? '<span class="coinflip-value">+20 % / −20 %</span><span>Münzwurf aktivieren</span>' : `◆ ${perk.label} aktivieren`;
    return `<button class="perk-button ${isUnresolvedCoinflip ? 'coinflip' : ''} ${active ? 'active' : ''}" data-perk-id="${perk.id}">${label}</button>`;
  }).join('');
}

document.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]'); if (!button) return;
  const id = Number(button.dataset.id), quest = quests.find(q => q.id === id);
  if (button.dataset.action === 'complete') {
    if (perksEnabled && !quest.completed && activePerkId) {
      const perk = perks.find(item => item.id === activePerkId);
      if (perk) {
        quest.completionMultiplier = perk.multiplier;
        quest.perkLabel = perk.label;
        perks = perks.filter(item => item.id !== activePerkId);
        activePerkId = null;
        savePerks();
      }
    }
    if (quest.completed) { quest.completionMultiplier = 1; quest.perkLabel = ''; }
    quest.completed = !quest.completed;
  }
  save(); render();
});
document.addEventListener('change', event => {
  const input = event.target.closest('input[data-action="companion"]');
  if (!input) return;
  const quest = quests.find(q => q.id === Number(input.dataset.id));
  if (!quest) return;
  quest.person = input.value.trim();
  recalculateColourBonuses();
  save();
  render();
});
list.addEventListener('toggle', event => {
  const details = event.target;
  if (details.tagName !== 'DETAILS') return;
  const area = Number(details.dataset.area);
  if (details.open) openAreas.add(area);
  else openAreas.delete(area);
}, true);
document.querySelector('#perk-panel').addEventListener('click', event => {
  if (!perksEnabled) return;
  const button = event.target.closest('[data-perk-id]');
  if (!button) return;
  const perk = perks.find(item => item.id === Number(button.dataset.perkId));
  if (!perk) return;
  if (perk.type === 'coinflip' && !perk.resolved) {
    const isBonus = Math.random() >= .5;
    perk.multiplier = isBonus ? 1.2 : .8;
    perk.label = isBonus ? 'Münzwurf: +20 % XP' : 'Münzwurf: −20 % XP';
    perk.resolved = true;
    showCoinFlip(isBonus);
  }
  if (perk.type === 'dice20' && !perk.resolved) {
    const roll = Math.floor(Math.random() * 20) + 1;
    perk.multiplier = 1 + roll / 100;
    perk.label = `W20: +${roll} % XP`;
    perk.resolved = true;
    showDiceRoll(roll);
  }
  activePerkId = perk.id;
  savePerks();
  renderPerks();
});
document.querySelector('#player-name').addEventListener('input', event => {
  if (playerNameConfirmed) return;
  playerName = event.target.value;
  localStorage.setItem('questlog-player-name-v1', playerName);
  updatePlayerIdentity();
  recalculateColourBonuses();
  save();
});
document.querySelector('#confirm-player').addEventListener('click', () => {
  if (playerNameConfirmed || !playerName.trim()) return;
  playerName = playerName.trim();
  playerNameConfirmed = true;
  localStorage.setItem('questlog-player-name-v1', playerName);
  localStorage.setItem('questlog-player-name-confirmed-v1', 'true');
  shuffleQuestsOnce();
  updatePlayerIdentity();
  recalculateColourBonuses();
  save();
  render();
});
document.addEventListener('input', event => {
  if (event.target.matches('#player-name, input[data-action="companion"]')) showNameSuggestions(event.target);
});
document.addEventListener('pointerdown', event => {
  const suggestion = event.target.closest('[data-suggestion]');
  if (!suggestion) return;
  event.preventDefault();
  const input = suggestion.closest('.suggestion-host').querySelector('input');
  input.value = suggestion.dataset.suggestion;
  input.dispatchEvent(new Event(input.id === 'player-name' ? 'input' : 'change', { bubbles: true }));
  const panel = suggestion.closest('.name-suggestions');
  if (panel) panel.hidden = true;
});
if (playerNameConfirmed) shuffleQuestsOnce();
updatePlayerIdentity();
render();
document.querySelector('#level-badge').addEventListener('animationend', event => {
  if (event.animationName === 'level-number') event.currentTarget.classList.remove('level-up');
});
