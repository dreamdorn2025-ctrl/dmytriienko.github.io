(() => {
  const DATA = window.PORTFOLIO_DATA;
  if (!DATA) return;

  const state = {
    lang: localStorage.getItem("portfolio_lang") || "ru",
    activeProjectIndex: -1,
    activePhotoIndex: 0,
    activePass: "final",
    comparePos: 38
  };

  const el = {
    langBtns: document.querySelectorAll(".lang-btn"),
    brandNames: document.querySelectorAll('[data-field="brandName"]'),
    emailLink: document.getElementById("emailAddress"),
    copyEmailBtn: document.getElementById("copyEmailBtn"),
    socialLinks: document.getElementById("socialLinks"),
    heroTitle: document.getElementById("heroTitle"),
    worksGrid: document.getElementById("worksGrid"),
    stackList: document.getElementById("stackList"),
    skillsList: document.getElementById("skillsList"),
    toast: document.getElementById("toast"),

    menuToggle: document.getElementById("menuToggle"),
    mobileDrawer: document.getElementById("mobileDrawer"),
    mobileNavLinks: document.querySelectorAll(".mobile-nav-link"),

    compareStage: document.getElementById("heroCompare"),
    compareClayLayer: document.getElementById("compareClayLayer"),
    compareDivider: document.getElementById("compareDivider"),
    comparePresets: document.querySelectorAll("[data-compare-preset]"),

    modal: document.getElementById("projectModal"),
    modalBackdrop: document.getElementById("modalBackdrop"),
    modalClose: document.getElementById("modalClose"),
    modalPrev: document.getElementById("modalPrev"),
    modalNext: document.getElementById("modalNext"),
    modalIndex: document.getElementById("modalIndex"),
    modalImage: document.getElementById("modalImage"),
    modalPassToggle: document.getElementById("modalPassToggle"),
    modalCategory: document.getElementById("modalCategory"),
    modalTitle: document.getElementById("modalTitle"),
    modalDesc: document.getElementById("modalDesc"),
    modalSpecs: document.getElementById("modalSpecs"),

    modalGallery: null,
    modalGalleryLabel: null,
    modalGalleryCount: null,
    modalGalleryThumbs: null
  };

  let toastTimer = null;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove("is-visible");
    }, 2600);
  }

  function t(key) {
    return DATA.i18n[state.lang][key];
  }

  function localize(val) {
    if (val && typeof val === "object" && (val.ru || val.en)) {
      return val[state.lang] || val.ru || val.en;
    }
    return val;
  }

  function escapeAttr(str) {
    return String(str ?? "").replace(/"/g, "&quot;");
  }

  // Поддерживает и массив строк, и объекты { image, clayImage }
  function getProjectGallery(project) {
    if (Array.isArray(project.gallery) && project.gallery.length) {
      return project.gallery
        .map((item) => {
          if (typeof item === "string") {
            return {
              image: item,
              clayImage: item === project.image ? project.clayImage || null : null
            };
          }
          if (item && typeof item === "object" && item.image) {
            return {
              image: item.image,
              clayImage: item.clayImage || (item.image === project.image ? project.clayImage || null : null)
            };
          }
          return null;
        })
        .filter(Boolean);
    }
    return [{ image: project.image, clayImage: project.clayImage || null }];
  }

  function ensureModalGallery() {
    let container = document.getElementById("modalGallery");
    if (!container) {
      container = document.createElement("div");
      container.id = "modalGallery";
      container.className = "modal-gallery";
      container.hidden = true;
      container.innerHTML = `
        <div class="modal-gallery-head">
          <span class="modal-gallery-label" id="modalGalleryLabel"></span>
          <div class="modal-gallery-controls">
            <button type="button" class="modal-gallery-btn" data-photo-step="-1" aria-label="Previous photo">‹</button>
            <span class="modal-gallery-count" id="modalGalleryCount"></span>
            <button type="button" class="modal-gallery-btn" data-photo-step="1" aria-label="Next photo">›</button>
          </div>
        </div>
        <div class="modal-gallery-thumbs" id="modalGalleryThumbs"></div>
      `;

      // Вставляем под блоком характеристик (так миниатюры точно не обрежутся контейнером фото)
      if (el.modalSpecs && el.modalSpecs.parentElement) {
        el.modalSpecs.insertAdjacentElement("afterend", container);
      } else if (el.modalDesc && el.modalDesc.parentElement) {
        el.modalDesc.insertAdjacentElement("afterend", container);
      } else if (el.modalImage && el.modalImage.parentElement) {
        el.modalImage.parentElement.appendChild(container);
      }
    }

    el.modalGallery = container;
    el.modalGalleryLabel = container.querySelector("#modalGalleryLabel");
    el.modalGalleryCount = container.querySelector("#modalGalleryCount");
    el.modalGalleryThumbs = container.querySelector("#modalGalleryThumbs");
  }

  function renderProfileFields() {
    el.brandNames.forEach((node) => {
      node.textContent = DATA.profile.brandName;
    });
    if (el.emailLink) {
      el.emailLink.textContent = DATA.profile.email;
      el.emailLink.href = `mailto:${DATA.profile.email}`;
    }
    if (el.socialLinks) {
      el.socialLinks.innerHTML = DATA.profile.socials
        .map(
          (s) =>
            `<a href="${s.url}" class="social-pill" target="_blank" rel="noopener noreferrer">${s.label} ↗</a>`
        )
        .join("");
    }
    if (el.stackList) {
      el.stackList.innerHTML = DATA.profile.stack
        .map((item) => `<span class="stack-tag">${item}</span>`)
        .join("");
    }
  }

  function applyTranslations() {
    const dict = DATA.i18n[state.lang];
    document.documentElement.lang = state.lang;
    document.title = dict.pageTitle;

    el.langBtns.forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.lang === state.lang);
    });

    if (el.heroTitle) {
      el.heroTitle.innerHTML = dict.heroTitleHtml;
    }

    document.querySelectorAll("[data-i18n]").forEach((node) => {
      const key = node.dataset.i18n;
      if (dict[key] !== undefined) {
        node.textContent = dict[key];
      }
    });
  }

  function renderWorks() {
    const pillText = t("openProjectPill");

    el.worksGrid.innerHTML = DATA.projects
      .map((project, idx) => {
        const isFeatured = Boolean(project.featured);
        return `
          <article class="work-card ${isFeatured ? "is-featured" : ""}" data-project-id="${project.id}" tabindex="0" role="button" aria-label="${escapeAttr(localize(project.title))}">
            <div class="work-thumb">
              <img src="${escapeAttr(project.image)}" alt="${escapeAttr(localize(project.title))}" loading="${idx < 2 ? "eager" : "lazy"}" />
              <div class="work-overlay-meta">
                <span class="work-pill">${pillText}</span>
              </div>
            </div>
            <div class="work-info">
              <div>
                <h3 class="work-title">${localize(project.title)}</h3>
                <p class="work-sub">${localize(project.subtitle)}</p>
              </div>
              <span class="work-year">${project.year}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  function renderSkills() {
    if (!el.skillsList) return;
    el.skillsList.innerHTML = t("skills")
      .map((item) => `<li>${item}</li>`)
      .join("");
  }

  function setComparePosition(pct) {
    const clamped = Math.max(0, Math.min(100, pct));
    state.comparePos = clamped;
    el.compareClayLayer.style.setProperty("--pos", `${clamped}%`);
    el.compareDivider.style.setProperty("--pos", `${clamped}%`);
    el.compareDivider.setAttribute("aria-valuenow", String(Math.round(clamped)));
  }

  function initCompareSlider() {
    if (!el.compareStage) return;
    setComparePosition(state.comparePos);

    let dragging = false;

    const updateFromClientX = (clientX) => {
      const rect = el.compareStage.getBoundingClientRect();
      if (!rect.width) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      setComparePosition(pct);
    };

    el.compareStage.addEventListener("pointerdown", (e) => {
      dragging = true;
      el.compareStage.setPointerCapture(e.pointerId);
      updateFromClientX(e.clientX);
    });

    el.compareStage.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      updateFromClientX(e.clientX);
    });

    const stopDrag = () => {
      dragging = false;
    };
    el.compareStage.addEventListener("pointerup", stopDrag);
    el.compareStage.addEventListener("pointercancel", stopDrag);

    el.compareDivider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setComparePosition(state.comparePos - 5);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setComparePosition(state.comparePos + 5);
      }
    });

    el.comparePresets.forEach((btn) => {
      btn.addEventListener("click", () => {
        setComparePosition(Number(btn.dataset.comparePreset));
      });
    });
  }

  function openModalById(projectId) {
    const idx = DATA.projects.findIndex((p) => p.id === projectId);
    if (idx === -1) return;
    state.activeProjectIndex = idx;
    state.activePhotoIndex = 0;
    state.activePass = "final";
    renderModalContent();
    el.modal.hidden = false;
    document.body.classList.add("modal-open");
    el.modalClose.focus();
  }

  function closeModal() {
    el.modal.hidden = true;
    document.body.classList.remove("modal-open");
    state.activeProjectIndex = -1;
    state.activePhotoIndex = 0;
    state.activePass = "final";
  }

  function stepModal(delta) {
    if (state.activeProjectIndex === -1) return;
    const total = DATA.projects.length;
    state.activeProjectIndex = (state.activeProjectIndex + delta + total) % total;
    state.activePhotoIndex = 0;
    state.activePass = "final";
    renderModalContent();
  }

  function renderActiveModalPhoto(project, gallery) {
    if (!gallery.length) return;
    const clampedIdx = Math.max(0, Math.min(gallery.length - 1, state.activePhotoIndex));
    state.activePhotoIndex = clampedIdx;

    const currentPhoto = gallery[clampedIdx];
    const hasClay = Boolean(currentPhoto.clayImage);

    if (!hasClay && state.activePass === "clay") {
      state.activePass = "final";
    }

    const title = localize(project.title);
    el.modalImage.src =
      state.activePass === "clay" && hasClay ? currentPhoto.clayImage : currentPhoto.image;
    el.modalImage.alt = gallery.length > 1 ? `${title} — ${clampedIdx + 1}/${gallery.length}` : title;

    if (el.modalPassToggle) {
      el.modalPassToggle.hidden = !hasClay;
      el.modalPassToggle.querySelectorAll(".chip-btn").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.pass === state.activePass);
      });
    }

    if (el.modalGallery && gallery.length > 1) {
      if (el.modalGalleryCount) {
        el.modalGalleryCount.textContent = `${clampedIdx + 1} / ${gallery.length}`;
      }
      if (el.modalGalleryThumbs) {
        el.modalGalleryThumbs.querySelectorAll("[data-photo-index]").forEach((btn) => {
          const isActive = Number(btn.dataset.photoIndex) === clampedIdx;
          btn.classList.toggle("is-active", isActive);
          btn.setAttribute("aria-pressed", String(isActive));
        });
      }
    }
  }

  function renderModalContent() {
    const project = DATA.projects[state.activeProjectIndex];
    if (!project) return;

    const total = String(DATA.projects.length).padStart(2, "0");
    const current = String(state.activeProjectIndex + 1).padStart(2, "0");
    el.modalIndex.textContent = `${current} / ${total}`;

    el.modalCategory.textContent = `${localize(project.tag)} · ${project.year}`;
    el.modalTitle.textContent = localize(project.title);
    el.modalDesc.textContent = localize(project.description);

    const specLabels = t("specLabels");
    el.modalSpecs.innerHTML = Object.entries(project.specs || {})
      .map(
        ([k, v]) => `
          <div class="spec-item">
            <dt>${specLabels[k] || k}</dt>
            <dd>${localize(v)}</dd>
          </div>
        `
      )
      .join("");

    const gallery = getProjectGallery(project);

    if (el.modalGallery && el.modalGalleryThumbs) {
      if (gallery.length > 1) {
        el.modalGallery.hidden = false;
        if (el.modalGalleryLabel) {
          el.modalGalleryLabel.textContent =
            state.lang === "ru" ? "Ракурсы проекта" : "Project gallery";
        }
        const safeTitle = escapeAttr(localize(project.title));
        el.modalGalleryThumbs.innerHTML = gallery
          .map(
            (item, idx) => `
              <button
                type="button"
                class="modal-thumb-btn ${idx === state.activePhotoIndex ? "is-active" : ""}"
                data-photo-index="${idx}"
                aria-label="${safeTitle} — ${idx + 1}"
                aria-pressed="${idx === state.activePhotoIndex}"
              >
                <img src="${escapeAttr(item.image)}" alt="${safeTitle} — ${idx + 1}" loading="lazy" />
              </button>
            `
          )
          .join("");
      } else {
        el.modalGallery.hidden = true;
        el.modalGalleryThumbs.innerHTML = "";
      }
    }

    renderActiveModalPhoto(project, gallery);
  }

  function initEvents() {
    el.langBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextLang = btn.dataset.lang;
        if (nextLang === state.lang) return;
        state.lang = nextLang;
        localStorage.setItem("portfolio_lang", nextLang);
        applyTranslations();
        renderWorks();
        renderSkills();
        if (state.activeProjectIndex > -1) {
          renderModalContent();
        }
      });
    });

    el.worksGrid.addEventListener("click", (e) => {
      const card = e.target.closest("[data-project-id]");
      if (!card) return;
      openModalById(card.dataset.projectId);
    });

    el.worksGrid.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const card = e.target.closest("[data-project-id]");
        if (!card) return;
        e.preventDefault();
        openModalById(card.dataset.projectId);
      }
    });

    el.modalClose.addEventListener("click", closeModal);
    el.modalBackdrop.addEventListener("click", closeModal);
    el.modalPrev.addEventListener("click", () => stepModal(-1));
    el.modalNext.addEventListener("click", () => stepModal(1));

    if (el.modalPassToggle) {
      el.modalPassToggle.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-pass]");
        if (!btn || state.activeProjectIndex === -1) return;
        const project = DATA.projects[state.activeProjectIndex];
        const gallery = getProjectGallery(project);
        state.activePass = btn.dataset.pass;
        renderActiveModalPhoto(project, gallery);
      });
    }

    if (el.modalGallery) {
      el.modalGallery.addEventListener("click", (e) => {
        if (state.activeProjectIndex === -1) return;
        const project = DATA.projects[state.activeProjectIndex];
        const gallery = getProjectGallery(project);
        if (gallery.length <= 1) return;

        const thumbBtn = e.target.closest("[data-photo-index]");
        if (thumbBtn) {
          state.activePhotoIndex = Number(thumbBtn.dataset.photoIndex);
          state.activePass = "final";
          renderActiveModalPhoto(project, gallery);
          return;
        }

        const stepBtn = e.target.closest("[data-photo-step]");
        if (stepBtn) {
          const delta = Number(stepBtn.dataset.photoStep);
          state.activePhotoIndex =
            (state.activePhotoIndex + delta + gallery.length) % gallery.length;
          state.activePass = "final";
          renderActiveModalPhoto(project, gallery);
        }
      });
    }

    document.addEventListener("keydown", (e) => {
      if (el.modal.hidden) return;
      if (e.key === "Escape") closeModal();
      if (e.key === "ArrowLeft") stepModal(-1);
      if (e.key === "ArrowRight") stepModal(1);
    });

    if (el.menuToggle && el.mobileDrawer) {
      el.menuToggle.addEventListener("click", () => {
        const expanded = el.menuToggle.getAttribute("aria-expanded") === "true";
        el.menuToggle.setAttribute("aria-expanded", String(!expanded));
        el.mobileDrawer.classList.toggle("is-open", !expanded);
        el.mobileDrawer.setAttribute("aria-hidden", String(expanded));
      });

      el.mobileNavLinks.forEach((link) => {
        link.addEventListener("click", () => {
          el.menuToggle.setAttribute("aria-expanded", "false");
          el.mobileDrawer.classList.remove("is-open");
          el.mobileDrawer.setAttribute("aria-hidden", "true");
        });
      });
    }

    if (el.copyEmailBtn) {
      el.copyEmailBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(DATA.profile.email);
          showToast(t("copiedToast"));
        } catch {
          showToast(DATA.profile.email);
        }
      });
    }
  }

  function initRevealObserver() {
    const nodes = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    nodes.forEach((n) => observer.observe(n));
  }

  const yearNode = document.getElementById("currentYear");
  if (yearNode) yearNode.textContent = String(new Date().getFullYear());

  ensureModalGallery();
  renderProfileFields();
  applyTranslations();
  renderWorks();
  renderSkills();
  initCompareSlider();
  initEvents();
  initRevealObserver();
})();