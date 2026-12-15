// js/utils/loadAnnouncements.js

const HOME_ANN_URL = "data/announcements/announcements.json";

const fmtHomeDate = iso => {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  } catch {
    return iso || "";
  }
};

// Is this announcement newer than 7 days?
function isNew(iso) {
  if (!iso) return false;
  const now = Date.now();
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return false;
  const diff = now - t;
  const sevenDays = 7 * 24 * 60 * 60 * 1000;
  return diff <= sevenDays && diff >= 0;
}

function getImages(a) {
  if (!a.images || !a.images.length) return [];
  if (typeof a.images[0] === "string") return a.images;
  return a.images.map(img => img.image || img.src).filter(Boolean);
}

async function loadHomeAnnouncements() {
  const wrap = document.getElementById("homeAnnouncements");
  if (!wrap) return;

  try {
    const res = await fetch(HOME_ANN_URL, { cache: "no-store" });
    const raw = await res.json();
    const list = Array.isArray(raw) ? raw : raw.items || [];

    // newest first
    list.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));

    const latest = list.slice(0, 3);

    wrap.innerHTML = latest
      .map(a => {
        const img = getImages(a)[0] || "img/announcements/default.jpg";
        const newBadge = isNew(a.publishedAt)
          ? `<span class="badge bg-secondary ms-2">NEW</span>`
          : "";

        return `
          <div class="ann-row mb-4 p-3 shadow-sm rounded bg-white">
            <div class="row g-4 align-items-center">

              <!-- Image -->
              <div class="col-md-4">
                <img 
                  src="${img}" 
                  alt="${a.title}"
                  class="img-fluid rounded"
                  style="object-fit:cover; height:200px; width:100%"
                />
              </div>

              <!-- Text -->
              <div class="col-md-8">
                <h3 class="mb-2">
                  <a href="announcement.html?id=${encodeURIComponent(a.id)}"
                     class="text-dark text-decoration-none">
                    ${a.title}
                  </a>
                  ${newBadge}
                </h3>

                <div class="text-muted small mb-2">
                  <i class="fa fa-calendar-alt me-1"></i> ${fmtHomeDate(a.publishedAt)}
                </div>

                <p class="mb-3">${a.summary || ""}</p>

                <a href="announcement.html?id=${encodeURIComponent(a.id)}"
                   class="btn btn-primary btn-sm">
                  Read more
                </a>
              </div>

            </div>
          </div>
        `;
      })
      .join("");
  } catch (err) {
    console.error("Home announcements error:", err);
    wrap.innerHTML = `
      <div class="alert alert-danger">
        Unable to load announcements.
      </div>
    `;
  }
}

document.addEventListener("DOMContentLoaded", loadHomeAnnouncements);
