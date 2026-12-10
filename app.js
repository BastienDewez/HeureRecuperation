/* =====================================================================
   Solde d'heures — application statique (GitHub Pages)
   - Lit data/heures.json (soldes publiés), mis à jour depuis la page
     d'administration (admin.html)
   - Vérifie le nom + code personnel via data/agents.json (codes hachés)
   - Affiche le solde du mois en cours et l'historique des mois précédents
   ===================================================================== */

const MONTHS_FR = ['Janvier','Février','Mars','Avril','Mai','Juin',
                    'Juillet','Août','Septembre','Octobre','Novembre','Décembre'];

/* Fichier des soldes publiés. Les durées y sont stockées en secondes ;
   le reste de l'application travaille en fraction de jour (comme Excel). */
const HEURES_FILE = 'data/heures.json';
const REPORT_LABEL = '31/08';   // « Solde à prendre avant le 31/08 »

const state = {
  agentsCreds: null,   // { "identifiant": { nom: "Nom Prénom", hash: "sha256hash" } }
  workbookData: null,  // { "2026": { "Nom Prénom": { report: {label, value}, months: {Janvier: value|null, ...} } } }
  years: [],
  currentAgent: null,
  currentYear: null,
};

const el = (id) => document.getElementById(id);

// Bascule la visibilité d'un élément en forçant aussi le style en ligne :
// si le CSS du projet définit un display sur cet élément sans tenir compte
// de [hidden], l'attribut seul ne suffit pas à le masquer réellement.
function setHidden(id, hide) {
  const node = typeof id === 'string' ? el(id) : id;
  node.hidden = hide;
  node.style.display = hide ? 'none' : '';
}

init();

async function init() {
  wireLoginForm();
  wireLogout();

  try {
    const [creds, workbook] = await Promise.all([
      loadAgentCreds(),
      loadWorkbook(),
    ]);
    state.agentsCreds = creds;
    state.workbookData = workbook.data;
    state.years = workbook.years;

    setHidden('load-status', true);
  } catch (err) {
    console.error(err);
    showFatal(err.message || String(err));
  }
}

/* ---------------------------------------------------------------------
   Chargement des données
   ------------------------------------------------------------------- */

async function loadAgentCreds() {
  const res = await fetch('data/agents.json', { cache: 'no-store' });
  if (!res.ok) throw new Error("Impossible de charger data/agents.json (code " + res.status + ").");
  return res.json();
}

async function loadWorkbook() {
  const res = await fetch(HEURES_FILE, { cache: 'no-store' });
  if (!res.ok) throw new Error("Impossible de charger " + HEURES_FILE + " (code " + res.status + ").");
  const json = await res.json();

  const data = {};
  const yearsSet = new Set();

  Object.entries(json.agents || {}).forEach(([agentName, agent]) => {
    Object.entries(agent.annees || {}).forEach(([year, y]) => {
      const months = {};
      MONTHS_FR.forEach((m) => {
        months[m] = secondsToDays(y.mois ? y.mois[m] : null);
      });
      (data[year] ||= {})[agentName.trim()] = {
        report: { label: REPORT_LABEL, value: secondsToDays(y.aPrendre) },
        months,
      };
      yearsSet.add(year);
    });
  });

  const years = Array.from(yearsSet).sort((a, b) => b.localeCompare(a)); // plus récent d'abord
  return { data, years };
}

function secondsToDays(sec) {
  return (typeof sec === 'number' && !Number.isNaN(sec)) ? sec / 86400 : null;
}

// Dernier jour civil du mois (28-31, février bissextile compris).
function lastDayOfMonth(monthName, year) {
  const idx = MONTHS_FR.indexOf(monthName);
  return idx === -1 ? '' : new Date(Number(year), idx + 1, 0).getDate();
}

/* ---------------------------------------------------------------------
   Écran de connexion
   ------------------------------------------------------------------- */

function wireLoginForm() {
  el('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setHidden('login-error', true);

    const id = el('agent-id-input').value.trim();
    const pin = el('pin-input').value.trim();
    if (!id || !pin) return;

    const record = state.agentsCreds[id];
    const enteredHash = await sha256(pin);

    if (!record || enteredHash !== record.hash) {
      setHidden('login-error', false);
      return;
    }

    sessionStorage.setItem('solde-agent', record.nom);
    showDashboard(record.nom);
  });
}

function wireLogout() {
  el('logout-btn').addEventListener('click', () => {
    sessionStorage.removeItem('solde-agent');

    // Réinitialise l'état et le formulaire pour qu'aucune info du
    // précédent agent ne reste affichée ou pré-remplie.
    state.currentAgent = null;
    state.currentYear = null;
    el('pin-input').value = '';
    el('agent-id-input').value = '';
    el('dash-name').textContent = '—';
    el('hero-label').textContent = 'Solde au —';
    el('hero-value').textContent = '—';
    el('hero-value').className = 'hero-value';
    el('hero-sub').textContent = '';
    setHidden('report-chip', true);
    if (document.getElementById('neg-alert')) setHidden('neg-alert', true);
    el('punch-row').innerHTML = '';
    el('ledger-body').innerHTML = '';

    setScreen('screen-login');
  });
}

async function sha256(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('');
}

/* ---------------------------------------------------------------------
   Tableau de bord
   ------------------------------------------------------------------- */

function showDashboard(agentName) {
  state.currentAgent = agentName;

  const availableYears = state.years.filter((y) => state.workbookData[y][agentName]);
  if (!availableYears.length) {
    el('dash-name').textContent = agentName;
    setHidden('hero-card', true);
    setHidden('report-chip', true);
    if (document.getElementById('neg-alert')) setHidden('neg-alert', true);
    el('punch-row').innerHTML = '';
    el('ledger-body').innerHTML = '';
    setHidden('dash-empty', false);
    setScreen('screen-dashboard');
    return;
  }

  state.currentYear = availableYears[0];
  setHidden('dash-empty', true);
  setHidden('hero-card', false);

  const yearPicker = el('year-picker');
  const yearSelect = el('year-select');
  yearSelect.innerHTML = '';
  availableYears.forEach((y) => {
    const opt = document.createElement('option');
    opt.value = y;
    opt.textContent = y;
    yearSelect.appendChild(opt);
  });
  setHidden(yearPicker, availableYears.length <= 1);
  yearSelect.onchange = () => {
    state.currentYear = yearSelect.value;
    renderYear(agentName, state.currentYear);
  };

  el('dash-name').textContent = agentName;
  renderYear(agentName, state.currentYear);
  setScreen('screen-dashboard');
}

// Message d'alerte quand le dernier solde de l'année la plus récente est négatif.
function updateNegativeAlert(agentName, year, lastMonth, hours) {
  const box = document.getElementById('neg-alert');   // absent d'une ancienne index.html : on ignore
  if (!box) return;
  const latestYear = state.years.find((y) => state.workbookData[y][agentName]);
  if (lastMonth && hours < 0 && year === latestYear) {
    box.textContent = `⚠ Votre solde d'heures est négatif au ${lastDayOfMonth(lastMonth, year)} ${lastMonth.toLowerCase()} ${year} (${formatSignedDuration(hours)}). Veuillez vous rapprocher du service administratif.`;
    setHidden(box, false);
  } else {
    box.textContent = '';
    setHidden(box, true);
  }
}

function renderYear(agentName, year) {
  const record = state.workbookData[year][agentName];
  const months = record.months;

  const filledMonths = MONTHS_FR.filter((m) => Object.prototype.hasOwnProperty.call(months, m));
  const withData = filledMonths.filter((m) => months[m] !== null);
  const lastMonth = withData[withData.length - 1] || null;

  // --- Carte principale : dernier solde connu ---
  if (lastMonth) {
    const hours = months[lastMonth] * 24;
    el('hero-label').textContent = `Solde au ${lastDayOfMonth(lastMonth, year)} ${lastMonth.toLowerCase()} ${year}`;
    el('hero-value').textContent = formatSignedDuration(hours);
    el('hero-value').className = 'hero-value' + (hours < 0 ? ' negative' : '');
    updateNegativeAlert(agentName, year, lastMonth, hours);
    const idx = withData.length - 2 >= 0 ? withData[withData.length - 2] : null;
    if (idx) {
      const diff = hours - months[idx] * 24;
      el('hero-sub').textContent = `${diff >= 0 ? '+' : ''}${formatSignedDuration(diff)} par rapport à ${idx}`;
    } else {
      el('hero-sub').textContent = '';
    }
  } else {
    el('hero-label').textContent = `Année ${year}`;
    el('hero-value').textContent = '—';
    el('hero-value').className = 'hero-value';
    el('hero-sub').textContent = 'Aucune donnée mensuelle pour cette année.';
    updateNegativeAlert(agentName, year, null, 0);
  }

  // --- Solde reporté ---
  const reportChip = el('report-chip');
  if (record.report && record.report.value !== null) {
    setHidden(reportChip, false);
    el('report-date').textContent = record.report.label;
    el('report-value').textContent = formatSignedDuration(record.report.value * 24);
  } else {
    setHidden(reportChip, true);
  }

  // --- Bande de pointage (tuiles par mois) ---
  const punchRow = el('punch-row');
  punchRow.innerHTML = '';
  filledMonths.forEach((m) => {
    const v = months[m];
    const tile = document.createElement('div');
    tile.className = 'punch-tile' + (m === lastMonth ? ' is-current' : '');
    const valueClass = v === null ? 'empty' : (v < 0 ? 'negative' : 'positive');
    tile.innerHTML = `<p class="m">${m.slice(0, 3)}</p><p class="v ${valueClass}">${v === null ? '—' : formatSignedDuration(v * 24)}</p>`;
    punchRow.appendChild(tile);
  });

  // --- Registre détaillé ---
  const body = el('ledger-body');
  body.innerHTML = '';
  let prevHours = null;

  filledMonths.forEach((m) => {
    const v = months[m];
    const tr = document.createElement('tr');
    if (m === lastMonth) tr.className = 'current-row';

    const hours = v === null ? null : v * 24;
    const diff = (hours !== null && prevHours !== null) ? hours - prevHours : null;

    const tdMonth = document.createElement('td');
    tdMonth.textContent = `${m} ${year}`;

    const tdValue = document.createElement('td');
    tdValue.textContent = hours === null ? '—' : formatSignedDuration(hours);
    if (hours !== null) tdValue.className = hours < 0 ? 'negative' : 'positive';

    const tdDiff = document.createElement('td');
    tdDiff.textContent = diff === null ? '—' : `${diff >= 0 ? '+' : ''}${formatSignedDuration(diff)}`;
    if (diff !== null) tdDiff.className = diff < 0 ? 'negative' : 'positive';

    tr.append(tdMonth, tdValue, tdDiff);
    body.appendChild(tr);

    if (hours !== null) prevHours = hours;
  });
}

/* ---------------------------------------------------------------------
   Utilitaires
   ------------------------------------------------------------------- */

function formatSignedDuration(hoursDecimal) {
  const sign = hoursDecimal < 0 ? '-' : '';
  const abs = Math.abs(hoursDecimal);
  // On tronque (pas d'arrondi) pour rester fidèle à la valeur du fichier Excel.
  // Le Math.round intermédiaire en millisecondes corrige uniquement les
  // imprécisions de calcul flottant (ex: 52.65 stocké comme 52.64999999...).
  const totalMinutes = Math.floor(Math.round(abs * 60 * 60 * 1000) / 60000);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${sign}${h}:${String(m).padStart(2, '0')}`;
}

function setScreen(id) {
  ['screen-login', 'screen-dashboard', 'screen-fatal'].forEach((s) => {
    setHidden(s, s !== id);
  });
}

function showFatal(message) {
  el('fatal-message').textContent = message;
  setScreen('screen-fatal');
}

/* Reprise de session dans l'onglet en cours */
window.addEventListener('load', () => {
  const saved = sessionStorage.getItem('solde-agent');
  if (saved) {
    const check = setInterval(() => {
      if (state.workbookData) {
        clearInterval(check);
        if (state.workbookData && Object.values(state.workbookData).some((y) => y[saved])) {
          showDashboard(saved);
        }
      }
    }, 50);
  }
});
