// js/utils/loadBlogPost.js

(function () {
  const BLOGS_URL = 'data/blogs/blogs.json';
  const qs = new URLSearchParams(location.search);
  const postId = qs.get('id');

  function fmtDate(iso) {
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

  function setSEO(p) {
    document.title = p.title + ' | UENIT Blog';
    const set = (sel, val) => {
      const el = document.querySelector(sel);
      if (el) el.setAttribute('content', val);
    };
    set('meta[name="description"]', p.excerpt || 'UENIT blog article');
    set('meta[property="og:title"]', p.title);
    set('meta[property="og:description"]', p.excerpt || 'UENIT blog article');
    set('meta[property="og:image"]', p.image || 'img/blog/default.jpg');
    set('meta[property="og:url"]', location.href);

    const ld = {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      "headline": p.title,
      "datePublished": p.publishedAt,
      "author": { "@type": "Person", "name": p.author || "UENIT" },
      "image": p.image || "img/blog/default.jpg",
      "description": p.excerpt || ""
    };
    const tag = document.createElement('script');
    tag.type = 'application/ld+json';
    tag.textContent = JSON.stringify(ld);
    document.head.appendChild(tag);
  }

  function buildRelated(posts, current) {
    const pool = posts
      .filter(
        x =>
          x.id !== current.id &&
          (x.tags || []).some(t => (current.tags || []).includes(t))
      )
      .slice(0, 3);

    if (pool.length === 0) {
      return `
        <div class="col-12">
          <p class="text-muted">No related posts yet.</p>
        </div>`;
    }

    return pool
      .map(p => {
        const img = p.image && p.image.trim()
          ? p.image
          : 'img/blog/default.jpg';
        return `
          <div class="col-12">
            <div class="rel-card">
              <img src="${img}" alt="${p.title}">
              <div class="p-3">
                <div class="small text-muted mb-1">${fmtDate(p.publishedAt)}</div>
                <h5 class="mb-2">
                  <a class="text-decoration-none" href="blog.html?id=${p.id}">${p.title}</a>
                </h5>
                <p class="mb-2">${p.excerpt || ''}</p>
                <a class="btn btn-sm btn-outline-primary" href="blog.html?id=${p.id}">Read</a>
              </div>
            </div>
          </div>`;
      })
      .join('');
  }

  function setShareLinks(p) {
    const url = encodeURIComponent(location.href);
    const text = encodeURIComponent(p.title);
    const waText = encodeURIComponent(`${p.title} ${location.href}`);

    const x = document.getElementById('shareX');
    const wa = document.getElementById('shareWA');
    const fb = document.getElementById('shareFB');
    if (x) x.href = `https://twitter.com/intent/tweet?url=${url}&text=${text}`;
    if (wa) wa.href = `https://wa.me/?text=${waText}`;
    if (fb) fb.href = `https://www.facebook.com/sharer/sharer.php?u=${url}`;

    const cp = document.getElementById('copyLink');
    if (cp) {
      cp.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(location.href);
          cp.textContent = 'Copied!';
          setTimeout(() => (cp.textContent = 'Copy link'), 1600);
        } catch {
          // ignore
        }
      });
    }
  }

  async function loadPost() {
    const spinner = document.getElementById('spinner');
    const notFound = document.getElementById('notFound');
    const wrap = document.getElementById('postWrap');

    if (!postId) {
      if (notFound) notFound.classList.remove('d-none');
      if (spinner) spinner.classList.remove('show');
      return;
    }

    try {
      const res = await fetch(BLOGS_URL, { cache: 'no-store' });
      const raw = await res.json();

      const posts = (raw.posts || []).map(p => ({
        ...p,
        tags: (p.tags || []).map(t => (typeof t === 'string' ? t : t.tag))
      }));

      // newest first
      posts.sort(
        (a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)
      );

      const idx = posts.findIndex(p => p.id === postId);
      if (idx === -1) {
        if (notFound) notFound.classList.remove('d-none');
        return;
      }

      const p = posts[idx];

      // Header crumbs
      const headerTitle = document.getElementById('postTitleHeader');
      const crumbTitle = document.getElementById('crumbTitle');
      if (headerTitle) headerTitle.textContent = p.title;
      if (crumbTitle) crumbTitle.textContent = p.title;

      // Main fields
      const cover = document.getElementById('postCover');
      const authorEl = document.getElementById('postAuthor');
      const avatarEl = document.getElementById('postAuthorAvatar');
      const dateEl = document.getElementById('postDate');
      const readEl = document.getElementById('postRead');
      const titleEl = document.getElementById('postTitle');
      const bodyEl = document.getElementById('postBody');
      const tagsEl = document.getElementById('postTags');

      if (cover) cover.src = p.image || 'img/blog/default.jpg';
      if (authorEl) authorEl.textContent = p.author || 'UENIT';
      if (avatarEl && p.authorAvatar) avatarEl.src = p.authorAvatar;
      if (dateEl) dateEl.textContent = fmtDate(p.publishedAt);
      if (readEl) readEl.textContent = p.readingMinutes
        ? `${p.readingMinutes} min read`
        : '';
      if (titleEl) titleEl.textContent = p.title;

      // Markdown → HTML
      const md = p.body || '';
      const html = (window.marked && typeof window.marked.parse === 'function')
        ? window.marked.parse(md)
        : md;
      if (bodyEl) bodyEl.innerHTML = html;

      if (tagsEl) {
        tagsEl.innerHTML = (p.tags || [])
          .map(t => `<span class="tag">${t}</span>`)
          .join('');
      }

      // Prev/Next (because sorted desc)
      const prev = posts[idx + 1];
      const next = posts[idx - 1];
      const prevEl = document.getElementById('prevPost');
      const nextEl = document.getElementById('nextPost');
      if (prev && prevEl) {
        prevEl.href = `blog.html?id=${prev.id}`;
        prevEl.classList.remove('d-none');
        prevEl.textContent = `← ${prev.title}`;
      }
      if (next && nextEl) {
        nextEl.href = `blog.html?id=${next.id}`;
        nextEl.classList.remove('d-none');
        nextEl.textContent = `${next.title} →`;
      }

      // Related
      const relatedGrid = document.getElementById('relatedGrid');
      if (relatedGrid) {
        relatedGrid.innerHTML = buildRelated(posts, p);
      }

      // SEO + share
      setSEO(p);
      setShareLinks(p);

      if (wrap) wrap.classList.remove('d-none');
    } catch (e) {
      console.error('Error loading blog post', e);
      if (notFound) notFound.classList.remove('d-none');
    } finally {
      if (spinner) spinner.classList.remove('show');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Only run on blog.html
    if (!document.getElementById('postWrap')) return;
    loadPost();
  });
})();
