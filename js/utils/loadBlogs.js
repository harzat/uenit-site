// js/utils/loadBlogs.js

(function () {
  const BLOGS_URL = 'data/blogs/blogs.json';

  const state = {
    all: [],
    filtered: [],
    tags: new Set(),
    authors: new Set()
  };

  function formatDate(iso) {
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

  function isNewPost(publishedAt) {
    if (!publishedAt) return false;
    const now = new Date();
    const d = new Date(publishedAt);
    if (isNaN(d.getTime())) return false;
    const diffDays = (now - d) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 7; // ≤ 7 days old
  }

  function buildCard(post) {
    const tagsHtml = (post.tags || [])
      .map(t => `<span class="tag">${t}</span>`)
      .join('');
    const authorAvatar = post.authorAvatar
      ? `<img src="${post.authorAvatar}" alt="${post.author || 'Author'}">`
      : '';
    const minutes = post.readingMinutes
      ? `<span class="chip"><i class="fa fa-clock me-1"></i>${post.readingMinutes} min read</span>`
      : '';
    const image = post.image && post.image.trim()
      ? post.image
      : 'img/blog/default.jpg';

    const newBadge = post._isNew
      ? `<span class="badge bg-danger ms-2">NEW</span>`
      : '';

    return `
      <div class="col-md-6 col-lg-4" data-id="${post.id}">
        <article class="blog-card h-100">
          <img src="${image}" alt="${post.title}" class="cover" loading="lazy" />
          <div class="body">
            <div class="meta">
              ${authorAvatar}
              <div>
                <strong>${post.author || 'UENIT'}</strong><br>
                <small>${formatDate(post.publishedAt)}</small>
              </div>
            </div>
            <h3 class="h4 mb-2">
              <a href="blog.html?id=${post.id}" class="text-decoration-none">
                ${post.title}
              </a>
              ${newBadge}
            </h3>
            <div class="tags">${tagsHtml}</div>
            <p class="excerpt">${post.excerpt || ''}</p>
          </div>
          <div class="footer">
            <div class="d-flex align-items-center gap-3 flex-wrap">
              ${minutes}
            </div>
            <a class="btn btn-primary btn-sm" href="blog.html?id=${post.id}">Read post</a>
          </div>
        </article>
      </div>
    `;
  }

  function renderGrid(posts) {
    const grid = document.getElementById('blogsGrid');
    if (!grid) return;

    grid.innerHTML = posts.map(buildCard).join('');

    const noRes = document.getElementById('noResults');
    if (noRes) {
      noRes.classList.toggle('d-none', posts.length !== 0);
    }
  }

  function populateFilters() {
    const tagSelect = document.getElementById('tagSelect');
    const authorSelect = document.getElementById('authorSelect');

    if (tagSelect) {
      const sortedTags = Array.from(state.tags).sort((a, b) => a.localeCompare(b));
      tagSelect.innerHTML =
        `<option value="">All tags</option>` +
        sortedTags.map(t => `<option value="${t}">${t}</option>`).join('');
    }

    if (authorSelect) {
      const sortedAuthors = Array.from(state.authors).sort((a, b) => a.localeCompare(b));
      authorSelect.innerHTML =
        `<option value="">All authors</option>` +
        sortedAuthors.map(a => `<option value="${a}">${a}</option>`).join('');
    }
  }

  function applyFilters() {
    const q = (document.getElementById('searchInput')?.value || '')
      .trim()
      .toLowerCase();
    const tag = document.getElementById('tagSelect')?.value || '';
    const author = document.getElementById('authorSelect')?.value || '';

    state.filtered = state.all.filter(p => {
      const haystack = [p.title, p.excerpt, p.body]
        .join(' ')
        .toLowerCase();

      const matchesQuery = !q || haystack.includes(q);
      const matchesTag = !tag || (p.tags || []).includes(tag);
      const matchesAuthor =
        !author || (p.author || '').toLowerCase() === author.toLowerCase();

      return matchesQuery && matchesTag && matchesAuthor;
    });

    renderGrid(state.filtered);
  }

  async function loadBlogs() {
    try {
      const res = await fetch(BLOGS_URL, { cache: 'no-store' });
      const raw = await res.json();

      // 🔁 Decap shape → UI shape
      const data = (raw.posts || []).map(p => ({
        ...p,
        tags: (p.tags || []).map(t =>
          typeof t === 'string' ? t : t.tag
        ),
        _isNew: isNewPost(p.publishedAt)
      }));

      // newest first
      data.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

      state.all = data;
      state.filtered = data;

      data.forEach(p => {
        (p.tags || []).forEach(t => state.tags.add(t));
        if (p.author) state.authors.add(p.author);
      });

      populateFilters();
      renderGrid(state.filtered);
    } catch (e) {
      console.error('Failed to load blogs.json', e);
      const grid = document.getElementById('blogsGrid');
      if (grid) {
        grid.innerHTML = `
          <div class="col-12">
            <div class="alert alert-danger">
              Could not load blog posts. Please check <code>data/blogs/blogs.json</code>.
            </div>
          </div>`;
      }
    } finally {
      const spinner = document.getElementById('spinner');
      if (spinner) spinner.classList.remove('show');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    // Only run on blogs.html
    if (!document.getElementById('blogsGrid')) return;

    loadBlogs();

    const searchInput = document.getElementById('searchInput');
    const tagSelect = document.getElementById('tagSelect');
    const authorSelect = document.getElementById('authorSelect');
    const clearBtn = document.getElementById('clearFilters');

    searchInput?.addEventListener('input', applyFilters);
    tagSelect?.addEventListener('change', applyFilters);
    authorSelect?.addEventListener('change', applyFilters);
    clearBtn?.addEventListener('click', () => {
      if (searchInput) searchInput.value = '';
      if (tagSelect) tagSelect.value = '';
      if (authorSelect) authorSelect.value = '';
      applyFilters();
    });
  });
})();
