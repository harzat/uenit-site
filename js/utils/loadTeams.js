// js/utils/loadTeams.js
(function () {
  const EB_URL = 'data/team/executive-board.json';
  const CE_URL = 'data/team/council-elders.json';
  const CD_URL = 'data/team/council-delegates.json';

  function buildMemberCard(member) {
    const photo = member.photo || 'img/placeholder.png';
    const name = member.name || 'To Be Announced';
    const role = member.role || '';
    const socials = Array.isArray(member.social) ? member.social : [];

    const socialBtns = socials
      .filter(s => s.url)
      .map(s => {
        const icon = s.iconClass || 'fa fa-link';
        return `
          <a class="btn btn-square btn-primary my-2"
             href="${s.url}"
             target="_blank"
             rel="noopener">
            <i class="${icon}"></i>
          </a>
        `;
      })
      .join('');

    let emailBtn = '';
    if (!socialBtns && member.email) {
      emailBtn = `
        <a class="btn btn-square btn-primary my-2"
           href="mailto:${member.email}">
          <i class="fa fa-envelope"></i>
        </a>
      `;
    }

    return `
      <div class="col-md-6 col-lg-4">
        <div class="team-item d-flex h-100 p-4">
          <div class="team-detail pe-4">
            <img class="img-fluid mb-4 rounded" src="${photo}" alt="${role || name}" />
            <h3>${name}</h3>
            <span>${role}</span>
          </div>
          <div class="team-social bg-light d-flex flex-column justify-content-center flex-shrink-0 p-4">
            ${socialBtns || emailBtn || ''}
          </div>
        </div>
      </div>
    `;
  }

  async function loadTeam(url, previewId, fullId) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      const data = await res.json();

      const preview = Array.isArray(data.preview) ? data.preview : [];
      const full = Array.isArray(data.full) ? data.full : [];

      const previewWrap = document.getElementById(previewId);
      const fullWrap = document.getElementById(fullId);

      if (previewWrap) {
        previewWrap.innerHTML = preview.map(buildMemberCard).join('');
      }
      if (fullWrap) {
        fullWrap.innerHTML = full.map(buildMemberCard).join('');
      }
    } catch (e) {
      console.error('Error loading team file:', url, e);
    }
  }

  // Home page: small executive team preview (first 3 EB preview members)
  async function loadExecutivePreviewHome() {
    const wrap = document.getElementById('homeExecutivePreview');
    if (!wrap) return; // not on home page, skip

    try {
      const res = await fetch(EB_URL, { cache: 'no-store' });
      const data = await res.json();
      const preview = Array.isArray(data.preview) ? data.preview.slice(0, 3) : [];

      if (preview.length) {
        wrap.innerHTML = preview.map(buildMemberCard).join('');
      }
    } catch (e) {
      console.error('Error loading executive board for home preview:', e);
    }
  }

  function initToggleButtons() {
    document.querySelectorAll('.toggle-section').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const targetSel = btn.getAttribute('data-target');
        const target = document.querySelector(targetSel);
        if (!target) return;

        const isHidden = target.classList.contains('d-none');
        target.classList.toggle('d-none');

        const baseText = btn.textContent.trim();
        if (isHidden) {
          // now expanded
          btn.textContent = baseText.replace(/See full/i, 'Show less');
          if (/Show less/i.test(baseText)) btn.textContent = 'Show less';
        } else {
          // now collapsed
          if (targetSel === '#eb-full') btn.textContent = 'See full Executive Board';
          if (targetSel === '#ce-full') btn.textContent = 'See full Council of Elders';
          if (targetSel === '#cd-full') btn.textContent = 'See full Council of Delegates';
        }
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    // Team page (safe even if IDs don't exist)
    loadTeam(EB_URL, 'eb-preview', 'eb-full');
    loadTeam(CE_URL, 'ce-preview', 'ce-full');
    loadTeam(CD_URL, 'cd-preview', 'cd-full');
    initToggleButtons();

    // Home page preview (safe if container absent)
    loadExecutivePreviewHome();
  });
})();
