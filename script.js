/* Core UI controls + state */
const db = {
  pots: JSON.parse(localStorage.getItem('pots') || '[]'),
  editIndex: null
};

const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
const openAdd = document.getElementById('openAdd');
const openAddHero = document.getElementById('openAddHero');
const fab = document.getElementById('fab') || document.getElementById('fab');
const modal = document.getElementById('modal');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancel');
const potForm = document.getElementById('potForm');
const searchInput = document.getElementById('search');
const filterType = document.getElementById('filterType');

const fields = {
  flowerName: document.getElementById('flowerName'),
  potNumber: document.getElementById('potNumber'),
  type: document.getElementById('type'),
  interval: document.getElementById('interval'),
  lastWatered: document.getElementById('lastWatered'),
  sunlight: document.getElementById('sunlight'),
  notes: document.getElementById('notes'),
};

/* helpers */
function save() {
  localStorage.setItem('pots', JSON.stringify(db.pots));
}

function openModal(editIndex = null) {
  db.editIndex = (editIndex === null) ? null : editIndex;
  modal.classList.add('open');
  document.body.style.overflow = 'hidden';
  if (editIndex !== null) {
    const p = db.pots[editIndex];
    fields.flowerName.value = p.flowerName;
    fields.potNumber.value = p.potNumber;
    fields.type.value = p.type;
    fields.interval.value = p.interval;
    fields.lastWatered.value = p.lastWatered;
    fields.sunlight.value = p.sunlight;
    fields.notes.value = p.notes || '';
    document.getElementById('modalTitle').textContent = 'Edit Flower Pot';
  } else {
    potForm.reset();
    fields.lastWatered.value = new Date().toISOString().slice(0,10);
    document.getElementById('modalTitle').textContent = 'Add Flower Pot';
  }
  fields.flowerName.focus();
}

function closeModalPanel() {
  modal.classList.remove('open');
  document.body.style.overflow = '';
  db.editIndex = null;
}

/* compute health color based on interval & lastWatered */
function computeHealth(intervalDays, lastWateredISO) {
  if (!lastWateredISO) return {color:'#cfcfcf', label:'Unknown'};
  const last = new Date(lastWateredISO);
  const now = new Date();
  const diffDays = Math.floor((now - last) / (1000*60*60*24));
  const interval = Number(intervalDays) || 3;

  if (diffDays <= interval) return {color:'#2ecc71', label:'Healthy'};        // green
  if (diffDays <= interval + 1) return {color:'#f1c40f', label:'Needs Water'}; // yellow
  return {color:'#e74c3c', label:'Attention'};                                // red
}

/* render one card */
function renderCard(pot, i) {
  const card = document.createElement('article');
  card.className = 'card';
  const health = computeHealth(pot.interval, pot.lastWatered);
  const last = pot.lastWatered ? new Date(pot.lastWatered).toLocaleDateString() : '—';

  card.innerHTML = `
    <div class="card-head">
      <div>
        <div class="title">${escapeHtml(pot.flowerName)}</div>
        <div class="meta">${escapeHtml(pot.potNumber)} • ${escapeHtml(pot.type)}</div>
      </div>
      <div style="text-align:right">
        <div style="display:flex;align-items:center;gap:8px;justify-content:flex-end">
          <span class="indicator" style="background:${health.color}"></span>
          <div class="badge">${health.label}</div>
        </div>
      </div>
    </div>

    <div class="row">
      <div class="meta">Water every: <strong>${escapeHtml(pot.interval)} days</strong></div>
      <div class="meta">Last watered: <strong>${last}</strong></div>
    </div>

    <div class="row">
      <div class="meta">Sunlight: <strong>${escapeHtml(pot.sunlight)}</strong></div>
    </div>

    <div class="meta">${escapeHtml(pot.notes || '')}</div>

    <div class="card-actions">
      <button class="btn-edit" data-edit="${i}">Edit</button>
      <button class="btn-delete" data-del="${i}">Delete</button>
    </div>
  `;

  // actions
  card.querySelector('[data-edit]')?.addEventListener('click', () => openModal(i));
  card.querySelector('[data-del]')?.addEventListener('click', () => {
    if (!confirm('Delete this pot?')) return;
    db.pots.splice(i,1); save(); render();
  });

  return card;
}

/* render grid with search & filter */
function render() {
  grid.innerHTML = '';
  const q = (searchInput.value || '').trim().toLowerCase();
  const type = filterType.value;

  const filtered = db.pots.filter(p => {
    if (type && p.type !== type) return false;
    if (!q) return true;
    return (p.flowerName + ' ' + p.potNumber + ' ' + (p.notes||'')).toLowerCase().includes(q);
  });

  if (filtered.length === 0) {
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    filtered.forEach((p, i) => grid.appendChild(renderCard(p, db.pots.indexOf(p))));
  }
}

/* form submit */
potForm.addEventListener('submit', e => {
  e.preventDefault();
  const payload = {
    flowerName: fields.flowerName.value.trim(),
    potNumber: fields.potNumber.value.trim(),
    type: fields.type.value,
    interval: Number(fields.interval.value) || 3,
    lastWatered: fields.lastWatered.value,
    sunlight: fields.sunlight.value,
    notes: fields.notes.value.trim()
  };

  if (db.editIndex !== null) {
    db.pots[db.editIndex] = payload;
  } else {
    db.pots.push(payload);
  }
  save();
  closeModalPanel();
  render();
});

/* wire controls */
openAdd?.addEventListener('click', () => openModal());
openAddHero?.addEventListener('click', () => openModal());
fab?.addEventListener('click', () => openModal());
closeModal?.addEventListener('click', closeModalPanel);
cancelBtn?.addEventListener('click', closeModalPanel);
modal.addEventListener('click', (ev) => { if (ev.target === modal) closeModalPanel(); });

searchInput?.addEventListener('input', render);
filterType?.addEventListener('change', render);

/* util: scroll helper */
function scrollTo(id){
  document.getElementById(id).scrollIntoView({behavior:'smooth', block:'start'});
}

/* XSS-safety helper for text nodes */
function escapeHtml(s){ return String(s||'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;') }

/* initial setup */
(function init(){
  if (!fields.lastWatered.value) fields.lastWatered.value = new Date().toISOString().slice(0,10);
  render();
})();
