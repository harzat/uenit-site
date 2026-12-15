// js/utils/loadGallery.js
(function () {
  const GALLERY_JSON = 'data/gallery/gallery.json';

  // Utility: format date nicely
  const fmt = (iso) => {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      return d.toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      });
    } catch {
      return iso;
    }
  };

  // Build one event block with a Bootstrap carousel
  function buildEventHTML(evt, index) {
    const carouselId = `galleryCarousel-${evt.id || index}`;
    const images = Array.isArray(evt.images)
      ? evt.images.filter(img => img && img.src)
      : [];

    const indicators = images
      .map(
        (_, i) => `
      <button
        type="button"
        data-bs-target="#${carouselId}"
        data-bs-slide-to="${i}"
        ${i === 0 ? 'class="active" aria-current="true"' : ''}
        aria-label="Slide ${i + 1}"></button>`
      )
      .join('');

    const slides = images
      .map(
        (img, i) => `
      <div class="carousel-item ${i === 0 ? 'active' : ''}">
        <img
          src="${img.src}"
          class="d-block w-100"
          alt="${img.alt || evt.title || 'Gallery image'}"
          loading="lazy"
        />
        ${
          img.caption
            ? `<div class="carousel-caption d-none d-md-block">
                 <small>${img.caption}</small>
               </div>`
            : ''
        }
      </div>`
      )
      .join('');

    const dateLabel = evt.date ? fmt(evt.date) : 'Date not set';

    return `
      <section id="${evt.id || ''}" class="position-relative mb-5 pb-2">
        <span class="timeline-dot" style="top:12px"></span>
        <div class="event-card p-3 p-md-4 ms-4 ms-md-5">
          <div class="d-flex flex-wrap justify-content-between align-items-start mb-2">
            <div>
              <h3 class="mb-1">${evt.title || 'Untitled Event'}</h3>
              <div class="event-meta">
                <i class="fa fa-calendar me-1"></i>${dateLabel}
                ${
                  evt.location
                    ? ` &middot; <i class="fa fa-map-marker-alt ms-2 me-1"></i>${evt.location}`
                    : ''
                }
              </div>
            </div>
            ${
              evt.albumLink
                ? `<a class="btn btn-sm btn-outline-primary mt-2 mt-md-0"
                      href="${evt.albumLink}"
                      target="_blank"
                      rel="noopener">
                     <i class="fa fa-external-link-alt me-1"></i>Open Album
                   </a>`
                : ''
            }
          </div>

          ${
            images.length
              ? `
                <div id="${carouselId}" class="carousel slide" data-bs-ride="carousel" data-bs-interval="5000">
                  <div class="carousel-indicators">
                    ${indicators}
                  </div>
                  <div class="carousel-inner rounded">
                    ${slides}
                  </div>
                  <button class="carousel-control-prev" type="button"
                          data-bs-target="#${carouselId}" data-bs-slide="prev">
                    <span class="carousel-control-prev-icon" aria-hidden="true"></span>
                    <span class="visually-hidden">Previous</span>
                  </button>
                  <button class="carousel-control-next" type="button"
                          data-bs-target="#${carouselId}" data-bs-slide="next">
                    <span class="carousel-control-next-icon" aria-hidden="true"></span>
                    <span class="visually-hidden">Next</span>
                  </button>
                </div>
              `
              : `<div class="alert alert-light mb-0">
                   No images yet for this event.
                 </div>`
          }

          ${evt.description ? `<p class="mt-3 mb-0">${evt.description}</p>` : ''}
        </div>
      </section>
    `;
  }

  async function initGallery() {
    const spinner = document.getElementById('spinner');
    const root = document.getElementById('galleryRoot');
    const empty = document.getElementById('galleryEmpty');

    if (!root) return; // safety: only run on gallery page

    try {
      const res = await fetch(GALLERY_JSON, { cache: 'no-store' });
      const data = await res.json();

      // Decap shape: { "events": [ ... ] }
      const events = Array.isArray(data.events) ? data.events.slice() : [];

      // newest first
      events.sort((a, b) => new Date(b.date) - new Date(a.date));

      if (!events.length) {
        if (empty) empty.classList.remove('d-none');
        return;
      }

      root.innerHTML = events.map((evt, i) => buildEventHTML(evt, i)).join('');

      // Deep link support: /gallery.html#africa-day-2025
      if (location.hash) {
        const el = document.querySelector(location.hash);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } catch (e) {
      console.error(e);
      if (empty) {
        empty.classList.remove('d-none');
        empty.innerHTML = `
          <i class="fa fa-exclamation-triangle mb-3" style="font-size:1.5rem;"></i>
          <p class="mb-0">
            Couldn't load gallery data. Please check
            <code>${GALLERY_JSON}</code>.
          </p>`;
      }
    } finally {
      if (spinner) spinner.classList.remove('show');
    }
  }

  document.addEventListener('DOMContentLoaded', initGallery);
})();
