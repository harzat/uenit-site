// js/announcement-detail.js

const ANN_URL = 'data/publications/publications.json';
// an announcement is shown until its "show until" day, else 30 days after publication; a "both" until its event day
function annActive(a) { var d = a.showUntil || (a.type === 'both' ? (a.endDate || a.startDate) : ''); var t = d ? new Date(d) : new Date(new Date(a.publishedAt).getTime() + 30 * 864e5); if (d) t.setHours(23, 59, 59, 999); return !isNaN(t) && t >= new Date(); }

const qs = new URLSearchParams(location.search);
const annId = qs.get('id');

const fmtDT = iso => {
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

function getImages(a) {
  const list = a.images || [];
  if (!Array.isArray(list) || !list.length) return [];
  if (typeof list[0] === 'string') return list;
  return list
    .map(it => (typeof it === 'string' ? it : it.image || it.src))
    .filter(Boolean);
}

function getTags(a) {
  const list = a.tags || [];
  if (!Array.isArray(list) || !list.length) return [];
  if (typeof list[0] === 'string') return list;
  return list
    .map(it => (typeof it === 'string' ? it : it.tag || it.label))
    .filter(Boolean);
}

function setSEO(a) {
  document.title = `${a.title} | UENIT`;
  const set = (sel, val) => {
    const el = document.querySelector(sel);
    if (el && val) el.setAttribute('content', val);
  };
  const imgs = getImages(a);
  const mainImg = imgs[0] || 'img/announcements/default.jpg';

  set('meta[name="description"]', a.summary || 'UENIT announcement');
  set('meta[property="og:title"]', a.title);
  set('meta[property="og:description"]', a.summary || 'UENIT announcement');
  set('meta[property="og:image"]', mainImg);
  set('meta[property="og:url"]', location.href);

  const ld = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: a.title,
    datePublished: a.publishedAt,
    image: mainImg,
    description: a.summary || '',
  };
  const tag = document.createElement('script');
  tag.type = 'application/ld+json';
  tag.textContent = JSON.stringify(ld);
  document.head.appendChild(tag);
}

function related(list, current) {
  const recent = list.filter(x => x.id !== current.id && annActive(x)).slice(0, 3);
  if (!recent.length) {
    return '<div class="col-12"><p class="text-muted">No recent announcements.</p></div>';
  }
  return recent
    .map(p => {
      const imgs = getImages(p);
      const img = imgs[0] || 'img/announcements/default.jpg';
      return `
        <div class="col-12">
          <div class="rel-card" style="border-radius:.75rem;overflow:hidden;background:#fff;box-shadow:0 10px 24px rgba(0,0,0,.06);">
            <img src="${img}" style="width:100%;height:160px;object-fit:cover;">
            <div class="p-3">
              <div class="small text-muted mb-1">${fmtDT(p.publishedAt)}</div>
              <h5 class="mb-2">
                <a class="text-decoration-none" href="announcement.html?id=${encodeURIComponent(
        p.id
      )}">${p.title}</a>
              </h5>
              <p class="mb-2">${p.summary || ''}</p>
              <a class="btn btn-sm btn-outline-primary" href="announcement.html?id=${encodeURIComponent(
        p.id
      )}">Open</a>
            </div>
          </div>
        </div>`;
    })
    .join('');
}

function setShare() {
  const url = encodeURIComponent(location.href);
  const title = encodeURIComponent(
    document.getElementById('title').textContent || 'UENIT'
  );
  document.getElementById(
    'shareX'
  ).href = `https://twitter.com/intent/tweet?url=${url}&text=${title}`;
  document.getElementById(
    'shareWA'
  ).href = `https://wa.me/?text=${title}%20${url}`;
  document.getElementById(
    'shareFB'
  ).href = `https://www.facebook.com/sharer/sharer.php?u=${url}`;
  document.getElementById('copyLink').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      const b = document.getElementById('copyLink');
      b.textContent = 'Copied!';
      setTimeout(() => (b.textContent = 'Copy link'), 1600);
    } catch { }
  });
}

async function loadAnnouncement() {
  const spinner = document.getElementById('spinner');
  try {
    const res = await fetch(ANN_URL, { cache: 'no-store' });
    const raw = await res.json();
    const arr = (Array.isArray(raw) ? raw : raw.items || []).filter(a => a.type !== 'event');
    arr.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    const a = arr.find(x => x.id === annId && annActive(x)); // owner: an ended announcement is closed, even by direct link
    if (!a) {
      document.getElementById('notFound').classList.remove('d-none');
      return;
    }

    const imgs = getImages(a);
    const tags = getTags(a);

    document.getElementById('titleHeader').textContent = a.title;
    document.getElementById('crumbTitle').textContent = a.title;

    document.getElementById('title').textContent = a.title;
    document.getElementById('date').textContent = fmtDT(a.publishedAt);
    document.getElementById('loc').textContent = a.location || '';


    const bodyEl = document.getElementById('body');
    if (window.marked && typeof marked.parse === 'function') {
      bodyEl.innerHTML = marked.parse(a.body || '');
    } else {
      bodyEl.textContent = a.body || '';
    }



    document.getElementById('tags').innerHTML = tags
      .map(t => `<span class="tag">${t}</span>`)
      .join('');

    if (a.ctaUrl) {
      const w = document.getElementById('ctaWrap');
      const l = document.getElementById('ctaLink');
      l.href = a.ctaUrl;
      l.textContent = a.ctaText || 'Open link';
      w.classList.remove('d-none');
    }

    const car = document.getElementById('imgCarousel');
    if (imgs.length) {
      car.innerHTML = imgs
        .map(src => `<div class="item"><img src="${src}" alt=""></div>`)
        .join('');
      $('#imgCarousel')
        .removeClass('d-none')
        .owlCarousel({
          items: 1,
          loop: true,
          nav: true,
          dots: true,
          autoplay: true,
          autoplayTimeout: 4000,
          autoplayHoverPause: true,
        });
    }

    document.getElementById('recentGrid').innerHTML = related(arr, a);

    setSEO(a);
    setShare();

    document.getElementById('postWrap').classList.remove('d-none');
  } catch (e) {
    console.error(e);
    document.getElementById('notFound').classList.remove('d-none');
  } finally {
    spinner?.classList.remove('show');
  }
}

document.addEventListener('DOMContentLoaded', loadAnnouncement);
