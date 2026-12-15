// js/utils/loadHomeEvents.js
(function () {
  const EVENTS_URL = 'data/events/events.json';
  const MAX_HOME_EVENTS = 3;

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

  function buildHomeCard(ev) {
    const image =
      ev.coverImage && ev.coverImage.trim()
        ? ev.coverImage
        : 'img/events/default-event.jpg';

    const dateText = ev.startDate ? formatDate(ev.startDate) : '';
    const timeText = ev.timeText || '';
    const locText = ev.locationName || ev.locationDetail || '';

    return `
      <div class="col-md-6 col-lg-4 wow fadeIn" data-wow-delay="0.1s">
        <div class="event-item h-100 p-4">
          <img class="img-fluid w-100 mb-4 rounded"
               src="${image}"
               alt="${ev.title}"
               loading="lazy" />
          <a href="event.html" class="h3 d-inline-block">${ev.title}</a>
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
          </div>
        </div>
      </div>
    `;
  }

  async function loadHomeEvents() {
    const grid = document.getElementById('homeEventsGrid');
    if (!grid) return;

    try {
      const res = await fetch(EVENTS_URL, { cache: 'no-store' });
      const raw = await res.json();
      const items = raw.items || [];

      const data = items.map(ev => ({
        ...ev,
        tags: (ev.tags || []).map(t => (typeof t === 'string' ? t : t.tag))
      }));

      // Prefer highlighted upcoming events, then other upcoming, then recent past
      const upcoming = data.filter(ev => getStatus(ev) === 'upcoming');
      const past = data.filter(ev => getStatus(ev) === 'past');

      const sortByStartAsc = (a, b) => {
        const da = a.startDate ? new Date(a.startDate).getTime() : Infinity;
        const db = b.startDate ? new Date(b.startDate).getTime() : Infinity;
        return da - db;
      };

      const sortPastDesc = (a, b) => {
        const da = a.startDate ? new Date(a.startDate).getTime() : 0;
        const db = b.startDate ? new Date(b.startDate).getTime() : 0;
        return db - da;
      };

      const highlighted = upcoming
        .filter(ev => ev.highlightOnHome)
        .sort(sortByStartAsc);
      const nonHighlighted = upcoming
        .filter(ev => !ev.highlightOnHome)
        .sort(sortByStartAsc);
      const pastSorted = past.sort(sortPastDesc);

      const ordered = [...highlighted, ...nonHighlighted, ...pastSorted];
      const selected = ordered.slice(0, MAX_HOME_EVENTS);

      if (selected.length === 0) {
        grid.innerHTML = `
          <div class="col-12">
            <p class="text-muted text-center">
              No events to show right now. Please check back soon.
            </p>
          </div>`;
        return;
      }

      grid.innerHTML = selected.map(buildHomeCard).join('');

      if (window.WOW) {
        new WOW().init();
      }
    } catch (e) {
      console.error('Failed to load home events', e);
      grid.innerHTML = `
        <div class="col-12">
          <p class="text-muted text-center">Events could not be loaded.</p>
        </div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', loadHomeEvents);
})();
