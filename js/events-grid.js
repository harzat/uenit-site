// js/events-grid.js

(function () {
  const EVENTS_URL = 'data/events/events.json';

  const gridEl = document.getElementById('eventsGrid');
  if (!gridEl) return; // safety

  const emptyEl = document.getElementById('eventsEmpty');
  const filterButtons = document.querySelectorAll('.event-filter [data-filter]');

  const state = {
    all: []
  };

  function parseDate(dateStr) {
    if (!dateStr) return null;
    const d = new Date(dateStr + 'T00:00:00');
    return isNaN(d.getTime()) ? null : d;
  }

  function computeStatus(dateStr) {
    const d = parseDate(dateStr);
    if (!d) return 'upcoming'; // evergreen / no date

    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return d < todayMidnight ? 'past' : 'upcoming';
  }

  function sortEvents(list) {
    return list.slice().sort((a, b) => {
      const da = parseDate(a.date);
      const db = parseDate(b.date);

      const sa = a._status === 'past' ? 1 : 0;
      const sb = b._status === 'past' ? 1 : 0;

      if (sa !== sb) return sa - sb; // upcoming (0) before past (1)

      const ta = da ? da.getTime() : Number.MAX_SAFE_INTEGER;
      const tb = db ? db.getTime() : Number.MAX_SAFE_INTEGER;

      return ta - tb; // earlier date first within each group
    });
  }

  function renderCard(ev) {
    const statusLabel = ev._status === 'past' ? 'Past' : 'Upcoming';
    const statusClass = ev._status === 'past' ? 'bg-secondary' : 'bg-success';

    return `
      <div class="col-md-6 col-lg-4">
        <div class="event-item h-100 p-4">
          <span class="badge ${statusClass} status-badge">${statusLabel}</span>
          <img class="img-fluid w-100 mb-4 rounded" src="${ev.image}" alt="${ev.title}" />
          <a href="event.html?id=${encodeURIComponent(ev.id)}" class="h3 d-inline-block">
            ${ev.title}
          </a>
          <p>${ev.summary || ''}</p>
          <div class="bg-light p-4">
            <p class="mb-1"><i class="fa fa-clock text-primary me-2"></i>${ev.timeLabel || ''}</p>
            <p class="mb-1"><i class="fa fa-calendar-alt text-primary me-2"></i>${ev.dateLabel || ev.date || ''}</p>
            <p class="mb-0"><i class="fa fa-map-marker-alt text-primary me-2"></i>${ev.location || ''}</p>
          </div>
        </div>
      </div>
    `;
  }

  function renderGrid(list) {
    if (!list.length) {
      gridEl.innerHTML = '';
      if (emptyEl) emptyEl.classList.remove('d-none');
      return;
    }

    if (emptyEl) emptyEl.classList.add('d-none');
    gridEl.innerHTML = list.map(renderCard).join('');
  }

  function applyFilter(kind) {
    let filtered = state.all;

    if (kind === 'upcoming') {
      filtered = state.all.filter(e => e._status === 'upcoming');
    } else if (kind === 'past') {
      filtered = state.all.filter(e => e._status === 'past');
    }

    filtered = sortEvents(filtered);
    renderGrid(filtered);
  }

  async function loadEvents() {
    try {
      const res = await fetch(EVENTS_URL, { cache: 'no-store' });
      const data = await res.json();
      const list = Array.isArray(data) ? data : [];

      list.forEach(ev => {
        ev._status = computeStatus(ev.date);
      });

      state.all = list;
      applyFilter('all'); // default

      // hook up filter buttons
      filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
          filterButtons.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          applyFilter(btn.dataset.filter || 'all');
        });
      });
    } catch (err) {
      console.error('Error loading events:', err);
      gridEl.innerHTML = `
        <div class="col-12">
          <div class="alert alert-danger">
            Could not load events. Check <code>${EVENTS_URL}</code>.
          </div>
        </div>
      `;
    } finally {
      const spinner = document.getElementById('spinner');
      spinner && spinner.classList.remove('show');
    }
  }

  loadEvents();
})();
