// js/announcements-list.js

const ANN_URL = 'data/publications/publications.json';
// an announcement is shown until its "show until" day, else 30 days after publication; a "both" until its event day
function annActive(a) { var d = a.showUntil || (a.type === 'both' ? (a.endDate || a.startDate) : ''); var t = d ? new Date(d) : new Date(new Date(a.publishedAt).getTime() + 30 * 864e5); if (d) t.setHours(23, 59, 59, 999); return !isNaN(t) && t >= new Date(); }


const state = { all: [], filtered: [], tags: new Set() };

const fmtDateTime = iso => {
  try {
    return new Date(iso).toLocaleString(undefined, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso || '';
  }
};

// Normalize images: support ["a.jpg"] and [{ image: "a.jpg" }]
function getImages(a) {
  const list = a.images || [];
  if (!Array.isArray(list) || !list.length) return [];
  if (typeof list[0] === 'string') return list;
  return list
    .map(it => (typeof it === 'string' ? it : it.image || it.src))
    .filter(Boolean);
}

// Normalize tags: support ["tag"] and [{ tag: "tag" }]
function getTags(a) {
  const list = a.tags || [];
  if (!Array.isArray(list) || !list.length) return [];
  if (typeof list[0] === 'string') return list;
  return list
    .map(it => (typeof it === 'string' ? it : it.tag || it.label))
    .filter(Boolean);
}

function isNew(iso) {
  if (!iso) return false;
  const now = Date.now();
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  const diff = now - t;
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  return diff <= sevenDays && diff >= 0;
}

const card = a => {
  const img = (a.images && a.images[0]) ? a.images[0] : 'img/announcements/default.jpg';
  const tags = (a.tags || []).map(t => `<span class="tag">${t}</span>`).join('');
  const newBadge = isNew(a.publishedAt)
    ? `<span class="badge bg-secondary ms-2">NEW</span>`
    : '';

  return `
    <div class="col-md-6 col-lg-4" data-id="${a.id}">
      <article class="ann-card h-100">

        <img src="${img}" alt="${a.title}" class="cover" loading="lazy" />

        <div class="body">
          <div class="meta mb-1">
            <i class="fa fa-calendar-alt me-1"></i>${fmtDateTime(a.publishedAt)}
            ${newBadge}
          </div>

          <h3 class="h4 mb-2">
            <a href="announcement.html?id=${a.id}" class="text-decoration-none">
              ${a.title}
            </a>
          </h3>

          <div class="tags">${tags}</div>
          <p class="mb-2">${a.summary || ''}</p>
        </div>

        <div class="footer">
          <a class="btn btn-primary btn-sm" href="announcement.html?id=${a.id}">
            Read more
          </a>
          ${a.ctaUrl ? `<a class="btn btn-outline-secondary btn-sm" href="${a.ctaUrl}" target="_blank" rel="noopener">${a.ctaText || 'Open link'}</a>` : ''}
        </div>

      </article>
    </div>`;
};


function renderGrid(list) {
  const el = document.getElementById('annGrid');
  el.innerHTML = list.map(card).join('');
  document
    .getElementById('noResults')
    .classList.toggle('d-none', list.length !== 0);
}

function populateFilters() {
  const sel = document.getElementById('tagSelect');
  sel.innerHTML =
    `<option value="">All tags</option>` +
    Array.from(state.tags)
      .sort()
      .map(t => `<option>${t}</option>`)
      .join('');
}

function applyFilters() {
  const q = document.getElementById('searchInput').value.trim().toLowerCase();
  const tag = document.getElementById('tagSelect').value;
  const order = document.getElementById('sortSelect').value;

  state.filtered = state.all.filter(a => {
    const hay = [a.title, a.summary, a.body].join(' ').toLowerCase();
    const okQ = !q || hay.includes(q);
    const tagsArr = getTags(a);
    const okTag = !tag || tagsArr.includes(tag);
    return okQ && okTag;
  });

  state.filtered.sort((x, y) => {
    const dx = new Date(x.publishedAt);
    const dy = new Date(y.publishedAt);
    return order === 'oldest' ? dx - dy : dy - dx;
  });

  renderGrid(state.filtered);
}

async function loadAnnouncements() {
  const spinner = document.getElementById('spinner');
  try {
    const res = await fetch(ANN_URL, { cache: 'no-store' });
    const raw = await res.json();

    // Support both { items: [...] } and old [...] shape
    const data = (Array.isArray(raw) ? raw : raw.items || []).filter(a => a.type !== 'event' && annActive(a));

    data.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    state.all = data;
    state.filtered = data;

    data.forEach(a => {
      getTags(a).forEach(t => state.tags.add(t));
    });

    populateFilters();
    renderGrid(state.filtered);
  } catch (e) {
    console.error(e);
    document.getElementById('annGrid').innerHTML = `
      <div class="col-12">
        <div class="alert alert-danger">
          Could not load announcements. Check <code>${ANN_URL}</code>.
        </div>
      </div>`;
  } finally {
    spinner?.classList.remove('show');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadAnnouncements();
  document
    .getElementById('searchInput')
    .addEventListener('input', applyFilters);
  document
    .getElementById('tagSelect')
    .addEventListener('change', applyFilters);
  document
    .getElementById('sortSelect')
    .addEventListener('change', applyFilters);
  document.getElementById('clearFilters').addEventListener('click', () => {
    document.getElementById('searchInput').value = '';
    document.getElementById('tagSelect').value = '';
    document.getElementById('sortSelect').value = 'newest';
    applyFilters();
  });
});
