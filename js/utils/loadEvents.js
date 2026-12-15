// js/utils/loadEvents.js
(function () {
  const EVENTS_URL = 'data/events/events.json';

  const state = {
    all: [],
    filtered: []
  };

  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return iso;
    }
  }

  function isNewEvent(publishedAt) {
    if (!publishedAt) return false;
    const now = new Date();
    const d = new Date(publishedAt);
    if (isNaN(d.getTime())) return false;
    const diffDays = (now - d) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 7;
  }

  function getStatus(ev) {
    const now = new Date();
    const start = ev.startDate ? new Date(ev.startDate) : null;
    const end = ev.endDate ? new Date(ev.endDate) : null;

    const ref = end || start;
    if (!ref || isNaN(ref.getTime())) return 'upcoming';

    const endOfDay = new Date(ref);
    endOfDay.setHours(23, 59, 59, 999);
    return endOfDay < now ? 'past' : 'upcoming';
  }

  function buildCard(ev) {
    const status = getStatus(ev);
    const statusLabel = status === 'past' ? 'Past' : 'Upcoming';
    const statusClass = status === 'past' ? 'bg-secondary' : 'bg-success';

    const image =
      ev.coverImage && ev.coverImage.trim()
        ? ev.coverImage
        : 'img/events/default-event.jpg';

    const dateText = ev.startDate ? formatDate(ev.startDate) : '';
    const timeText = ev.timeText || '';
    const locText = ev.locationName || ev.locationDetail || '';
    const recurrence =
      ev.isRecurring && ev.recurrenceText
        ? `<p class="mb-0">
             <i class="fa fa-repeat text-primary me-2"></i>${ev.recurrenceText}
           </p>`
        : '';

    const tagsHtml = (ev.tags || [])
      .map(t => (typeof t === 'string' ? t : t.tag))
      .filter(Boolean)
      .map(
        t =>
          `<span class="badge rounded-pill bg-light text-dark me-1 mb-1">${t}</span>`
      )
      .join('');

    const registrationBtn = ev.registrationUrl
      ? `<a class="btn btn-secondary btn-sm mt-2"
             href="${ev.registrationUrl}"
             target="_blank" rel="noopener">
           ${ev.registrationLabel || 'Register'}
         </a>`
      : '';

    const newBadge = ev._isNew
      ? `<span class="badge bg-danger ms-2">NEW</span>`
      : '';

    return `
      <div class="col-md-6 col-lg-4 wow fadeIn" data-wow-delay="0.1s">
        <div class="event-item h-100 p-4"
             data-status="${status}"
             data-start="${ev.startDate || ''}">
          <span class="badge ${statusClass} status-badge">${statusLabel}</span>
          <img class="img-fluid w-100 mb-4 rounded"
               src="${image}"
               alt="${ev.title}"
               loading="lazy" />
          <h3 class="h4 d-inline-block">
            <a href="#!" class="text-decoration-none">${ev.title}</a>
            ${newBadge}
          </h3>
          <p>${ev.shortDescription || ''}</p>
          <div class="bg-light p-4">
            ${
              timeText
                ? `<p class="mb-1">
                     <i class="fa fa-clock text-primary me-2"></i>${timeText}
                   </p>`
                : ''
            }
            ${
              dateText
                ? `<p class="mb-1">
                     <i class="fa fa-calendar-alt text-primary me-2"></i>${dateText}
                   </p>`
                : ''
            }
            ${
              locText
                ? `<p class="mb-0">
                     <i class="fa fa-map-marker-alt text-primary me-2"></i>${locText}
                   </p>`
                : ''
            }
            ${recurrence}
            ${registrationBtn}
          </div>
          ${
            tagsHtml
              ? `<div class="mt-3 small text-muted">${tagsHtml}</div>`
              : ''
          }
        </div>
      </div>
    `;
  }

  function renderGrid(events) {
    const grid = document.getElementById('events-grid');
    if (!grid) return;

    grid.innerHTML = events.map(buildCard).join('');

    // Re-run WOW if present
    if (window.WOW) {
      new WOW().init();
    }
  }

  function applyFilter(kind) {
    const cards = document.querySelectorAll('#events-grid .event-item');
    cards.forEach(card => {
      const status = card.dataset.status || 'upcoming';
      const col = card.closest('.col-md-6, .col-lg-4') || card.parentElement;
      const show = kind === 'all' || status === kind;
      if (col) {
        col.style.display = show ? '' : 'none';
      }
    });
  }

  async function loadEvents() {
    const spinner = document.getElementById('spinner');
    try {
      const res = await fetch(EVENTS_URL, { cache: 'no-store' });
      const raw = await res.json();
      const items = raw.items || [];

      // Decap shape → flat shape
      const data = items.map(ev => ({
        ...ev,
        tags: (ev.tags || []).map(t => (typeof t === 'string' ? t : t.tag)),
        _isNew: isNewEvent(ev.publishedAt)
      }));

      // Sort: upcoming first, then by startDate (nearest first),
      // then by sortOrder for ties.
      data.sort((a, b) => {
        const sa = getStatus(a);
        const sb = getStatus(b);
        if (sa !== sb) return sa === 'upcoming' ? -1 : 1;

        const da = a.startDate ? new Date(a.startDate).getTime() : 0;
        const db = b.startDate ? new Date(b.startDate).getTime() : 0;
        if (da !== db) return da - db;

        const oa = typeof a.sortOrder === 'number' ? a.sortOrder : 9999;
        const ob = typeof b.sortOrder === 'number' ? b.sortOrder : 9999;
        return oa - ob;
      });

      state.all = data;
      state.filtered = data;

      renderGrid(state.filtered);

      // Attach filter buttons
      const buttons = document.querySelectorAll('.event-filter [data-filter]');
      buttons.forEach(btn => {
        btn.addEventListener('click', () => {
          buttons.forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          applyFilter(btn.dataset.filter);
        });
      });

      // Default filter = all
      applyFilter('all');
    } catch (e) {
      console.error('Failed to load events.json', e);
      const grid = document.getElementById('events-grid');
      if (grid) {
        grid.innerHTML = `
          <div class="col-12">
            <div class="alert alert-danger">
              Could not load events. Please check <code>data/events/events.json</code>.
            </div>
          </div>`;
      }
    } finally {
      if (spinner) spinner.classList.remove('show');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    if (!document.getElementById('events-grid')) return;
    loadEvents();
  });
})();
