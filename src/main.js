import './styles.css';
import { initNexoScene } from './sculpture/scene.js';
import { PROJECTS } from './data/projects.js';

const canvas = document.getElementById('nexo-canvas');
const fallback = document.getElementById('canvas-fallback');
const motionToggle = document.getElementById('motion-toggle');
const motionLabel = document.getElementById('motion-label');
const header = document.getElementById('site-header');
const progressBar = document.getElementById('scroll-progress-bar');

const pageLoader = document.getElementById('page-loader');
let loaderDone = false;
const dismissLoader = () => {
  if (loaderDone) return;
  loaderDone = true;
  pageLoader?.classList.add('is-done');
};
window.setTimeout(dismissLoader, 1800);

// Initialize 3D NEXO X signature sculpture scene
const controller = initNexoScene({
  canvas,
  onReady() {
    window.setTimeout(dismissLoader, 160);
  },
  onWebGLFail() {
    fallback?.classList.add('is-visible');
    dismissLoader();
  },
});

if (!controller) {
  dismissLoader();
}

// Active section indicator for primary navigation
const navLinks = document.querySelectorAll('[data-nav-link]');
const trackedNavSections = ['about', 'services', 'works', 'contact']
  .map((id) => document.getElementById(id))
  .filter(Boolean);

if (navLinks.length && trackedNavSections.length) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const id = entry.target.id;
        navLinks.forEach((link) => {
          const isMatch = link.dataset.navLink === id;
          link.classList.toggle('is-current', isMatch);
          if (isMatch) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        });
      });
    },
    { rootMargin: '-38% 0px -52% 0px', threshold: 0.01 }
  );
  trackedNavSections.forEach((section) => navObserver.observe(section));
}

// Animated mobile navigation drawer
const menuToggle = document.getElementById('menu-toggle');
const mobileNav = document.getElementById('mobile-nav');
let menuOpen = false;

const setMobileMenu = (open) => {
  if (!menuToggle || !mobileNav) return;
  menuOpen = Boolean(open);
  menuToggle.setAttribute('aria-expanded', String(menuOpen));
  menuToggle.setAttribute('aria-label', menuOpen ? 'Close navigation menu' : 'Open navigation menu');

  if (menuOpen) {
    mobileNav.hidden = false;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => mobileNav.classList.add('is-open'));
  } else {
    mobileNav.classList.remove('is-open');
    document.body.style.overflow = '';
    window.setTimeout(() => {
      if (!menuOpen) mobileNav.hidden = true;
    }, 340);
  }
};

menuToggle?.addEventListener('click', () => setMobileMenu(!menuOpen));
document.querySelectorAll('[data-close-menu], [data-mobile-link]').forEach((el) => {
  el.addEventListener('click', () => setMobileMenu(false));
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && menuOpen) {
    setMobileMenu(false);
    menuToggle?.focus();
  }
});

// Accessible ambient motion Pause / Play control (WCAG 2.2.2)
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let isPaused = reducedMotion.matches;

const syncMotionButton = () => {
  if (!motionToggle || !motionLabel) return;
  motionToggle.classList.toggle('is-paused', isPaused);
  document.documentElement.classList.toggle('is-motion-paused', isPaused);
  motionLabel.textContent = isPaused ? 'Play' : 'Pause';
  motionToggle.setAttribute(
    'aria-label',
    isPaused ? 'Play ambient sculpture motion' : 'Pause ambient sculpture motion'
  );
};

if (controller) {
  controller.setPaused(isPaused);
}
syncMotionButton();

motionToggle?.addEventListener('click', () => {
  isPaused = !isPaused;
  controller?.setPaused(isPaused);
  syncMotionButton();
});

reducedMotion.addEventListener('change', (e) => {
  if (e.matches) {
    isPaused = true;
    controller?.setPaused(true);
    syncMotionButton();
  }
});

// Material finish switcher (Craft section)
const finishButtons = document.querySelectorAll('.finish-btn');
const inquiryFinishSelect = document.getElementById('inquiry-finish');

finishButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const finish = btn.dataset.finish;
    if (!finish) return;

    finishButtons.forEach((other) => {
      const active = other === btn;
      other.classList.toggle('is-active', active);
      other.setAttribute('aria-selected', String(active));
    });

    controller?.setFinish(finish);
    if (inquiryFinishSelect) {
      inquiryFinishSelect.value = finish;
    }
  });
});

// Subtle magnetic hover interaction on CTAs (pointer-fine, reduced-motion safe)
const supportsHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
if (supportsHover && !reducedMotion.matches) {
  const magnetics = document.querySelectorAll('.magnetic');
  magnetics.forEach((el) => {
    let raf = 0;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;

    const animate = () => {
      cx += (tx - cx) * 0.22;
      cy += (ty - cy) * 0.22;
      el.style.setProperty('--mag-x', `${cx.toFixed(2)}px`);
      el.style.setProperty('--mag-y', `${cy.toFixed(2)}px`);
      if (Math.abs(tx - cx) > 0.08 || Math.abs(ty - cy) > 0.08) {
        raf = requestAnimationFrame(animate);
      } else {
        raf = 0;
        if (tx === 0 && ty === 0) {
          el.style.setProperty('--mag-x', '0px');
          el.style.setProperty('--mag-y', '0px');
        }
      }
    };

    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(animate);
    };

    el.addEventListener('pointermove', (e) => {
      const rect = el.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width / 2);
      const dy = e.clientY - (rect.top + rect.height / 2);
      tx = Math.max(-10, Math.min(10, dx * 0.24));
      ty = Math.max(-8, Math.min(8, dy * 0.28));
      schedule();
    });

    el.addEventListener('pointerleave', () => {
      tx = 0;
      ty = 0;
      schedule();
    });
  });
}

// Fallbacks for browsers without CSS Scroll-Driven Animations
const supportsScrollTimeline = CSS.supports(
  '(animation-timeline: scroll()) and (animation-range: 0% 100%)'
);

if (!supportsScrollTimeline) {
  const onScrollFallback = () => {
    const scrollY = window.scrollY;
    header?.classList.toggle('is-scrolled', scrollY > 40);
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progressBar) {
      progressBar.style.transform = `scaleX(${Math.min(1, scrollY / maxScroll).toFixed(4)})`;
    }
  };
  window.addEventListener('scroll', onScrollFallback, { passive: true });
  onScrollFallback();

  const revealBlocks = document.querySelectorAll('.reveal-block');
  revealBlocks.forEach((el) => el.classList.add('scroll-fallback'));
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        }
      });
    },
    { threshold: 0.16 }
  );
  revealBlocks.forEach((el) => observer.observe(el));
}

// Interactive metallic editorial artifact tilt in About NEXO X
const chromeArtifact = document.getElementById('chrome-artifact');
if (chromeArtifact && supportsHover && !reducedMotion.matches) {
  chromeArtifact.closest('.about-section')?.addEventListener(
    'pointermove',
    (e) => {
      if (isPaused) return;
      const rect = chromeArtifact.getBoundingClientRect();
      const nx = Math.max(-1, Math.min(1, (e.clientX - (rect.left + rect.width / 2)) / (rect.width * 1.1)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - (rect.top + rect.height / 2)) / (rect.height * 1.1)));
      chromeArtifact.style.setProperty('--art-rx', `${(10 - ny * 14).toFixed(2)}deg`);
      chromeArtifact.style.setProperty('--art-ry', `${(-14 + nx * 18).toFixed(2)}deg`);
    },
    { passive: true }
  );
}

// Interactive Services Ledger — updates sticky metallic preview & opens inquiry on click/Enter
const serviceRows = document.querySelectorAll('.service-row');
const servicePreviewNum = document.getElementById('service-preview-num');
const servicePreviewName = document.getElementById('service-preview-name');
const servicePreviewGlyph = document.getElementById('service-preview-glyph');

const setActiveService = (row) => {
  const index = row.dataset.serviceIndex;
  const name = row.dataset.serviceName;
  if (!index || !name) return;

  serviceRows.forEach((r) => r.classList.toggle('is-active', r === row));
  if (servicePreviewNum) servicePreviewNum.textContent = index;
  if (servicePreviewName) servicePreviewName.textContent = name;
  if (servicePreviewGlyph) {
    const angle = (Number(index) - 1) * 52;
    servicePreviewGlyph.style.transform = `rotate(${angle}deg)`;
    if (servicePreviewNum) {
      servicePreviewNum.style.transform = `rotate(${-angle}deg)`;
    }
  }
};

const SERVICE_DROPDOWN_MAP = {
  '01': 'Website Design & Development',
  '02': '3D Website Experience',
  '03': 'E-commerce Development',
  '04': 'Digital Marketing',
  '05': 'SEO & Branding',
  '06': 'AI Solutions',
  '07': 'Custom Software',
};

const navigateToContactWithService = (serviceValue) => {
  const serviceSelect = document.getElementById('enq-service');
  if (serviceSelect && serviceValue) {
    serviceSelect.value = serviceValue;
  }
  const contactSection = document.getElementById('contact');
  contactSection?.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  window.setTimeout(() => {
    document.getElementById('enq-name')?.focus({ preventScroll: true });
  }, 450);
};

serviceRows.forEach((row) => {
  row.addEventListener('pointerenter', () => setActiveService(row));
  row.addEventListener('focus', () => setActiveService(row));
  row.addEventListener('click', () => {
    setActiveService(row);
    navigateToContactWithService(SERVICE_DROPDOWN_MAP[row.dataset.serviceIndex]);
  });
  row.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      row.click();
    }
  });
});

// Dedicated Case-Study Reader Dialog & Selected Works interactions
const caseDialog = document.getElementById('case-dialog');
const closeCaseDialog = document.getElementById('close-case-dialog');
const caseInquireBtn = document.getElementById('case-inquire-btn');
const caseLiveLink = document.getElementById('case-live-link');

const openCaseStudy = (projectId) => {
  const project = PROJECTS.find((p) => p.id === projectId);
  if (!project || !caseDialog) return;

  document.getElementById('case-index').textContent = project.index;
  document.getElementById('case-category').textContent = project.category;
  document.getElementById('case-dialog-title').textContent = project.title;
  document.getElementById('case-lead').textContent = project.shortDescription;

  const firstSlide = project.gallery[0];
  const heroImg = document.getElementById('case-hero-img');
  if (heroImg && firstSlide) {
    heroImg.src = firstSlide.src;
    heroImg.alt = firstSlide.alt;
  }
  const captionEl = document.getElementById('case-img-caption');
  if (captionEl && firstSlide) {
    captionEl.textContent = firstSlide.caption;
  }

  document.getElementById('case-overview').textContent = project.caseStudy.overview;
  document.getElementById('case-challenge').textContent = project.caseStudy.challenge;
  document.getElementById('case-approach').textContent = project.caseStudy.approach;
  document.getElementById('case-solution').textContent = project.caseStudy.solution;
  document.getElementById('case-outcome').textContent = project.caseStudy.outcome;

  const archGrid = document.getElementById('case-arch-grid');
  if (archGrid) {
    archGrid.innerHTML = '';
    (project.architecture || []).forEach(({ layer, value }) => {
      const wrap = document.createElement('div');
      wrap.className = 'case-arch-item';
      const dt = document.createElement('dt');
      dt.textContent = layer;
      const dd = document.createElement('dd');
      dd.textContent = value;
      wrap.append(dt, dd);
      archGrid.appendChild(wrap);
    });
  }

  const techList = document.getElementById('case-tech-list');
  if (techList) {
    techList.innerHTML = '';
    project.technologies.forEach((tech) => {
      const li = document.createElement('li');
      li.textContent = tech;
      techList.appendChild(li);
    });
  }

  if (caseLiveLink) {
    if (project.liveUrl) {
      caseLiveLink.href = project.liveUrl;
      caseLiveLink.hidden = false;
    } else {
      caseLiveLink.hidden = true;
    }
  }

  caseDialog.showModal();
};

document.querySelectorAll('[data-open-case-study]').forEach((btn) => {
  btn.addEventListener('click', () => {
    openCaseStudy(btn.dataset.openCaseStudy);
  });
});

document.querySelectorAll('[data-open-project]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const project = PROJECTS.find((p) => p.id === btn.dataset.openProject);
    if (project?.liveUrl) {
      window.open(project.liveUrl, '_blank', 'noopener,noreferrer');
    } else {
      openCaseStudy(btn.dataset.openProject);
    }
  });
});

closeCaseDialog?.addEventListener('click', () => caseDialog?.close());
caseDialog?.addEventListener('click', (e) => {
  if (e.target === caseDialog) caseDialog.close();
});

caseInquireBtn?.addEventListener('click', () => {
  caseDialog?.close();
  navigateToContactWithService('Website Design & Development');
});

// Minimal floating cursor pill for portfolio previews
const cursorPill = document.getElementById('cursor-pill');
if (cursorPill && supportsHover && !reducedMotion.matches) {
  let px = -100;
  let py = -100;
  let tx = -100;
  let ty = -100;
  let active = false;
  let pillRaf = 0;

  const tickPill = () => {
    px += (tx - px) * 0.24;
    py += (ty - py) * 0.24;
    const scale = active ? 1 : 0.8;
    cursorPill.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${scale})`;
    if (active || Math.abs(tx - px) > 0.4 || Math.abs(ty - py) > 0.4) {
      pillRaf = requestAnimationFrame(tickPill);
    } else {
      pillRaf = 0;
    }
  };

  document.querySelectorAll('.cursor-track').forEach((el) => {
    el.addEventListener('pointerenter', () => {
      cursorPill.textContent = el.dataset.cursorLabel || 'VIEW';
      active = true;
      cursorPill.classList.add('is-visible');
      if (!pillRaf) pillRaf = requestAnimationFrame(tickPill);
    });
    el.addEventListener('pointermove', (e) => {
      tx = e.clientX + 16;
      ty = e.clientY - 14;
      if (!pillRaf) pillRaf = requestAnimationFrame(tickPill);
    });
    el.addEventListener('pointerleave', () => {
      active = false;
      cursorPill.classList.remove('is-visible');
    });
  });
}

// Subtle metallic spotlight tracking inside Technology matrix cells
if (supportsHover && !reducedMotion.matches) {
  document.querySelectorAll('.tech-spotlight').forEach((cell) => {
    cell.addEventListener(
      'pointermove',
      (e) => {
        const rect = cell.getBoundingClientRect();
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        cell.style.setProperty('--mx', `${x.toFixed(1)}%`);
        cell.style.setProperty('--my', `${y.toFixed(1)}%`);
      },
      { passive: true }
    );
  });
}

// ============================================================================
// Project Enquiry Form — Validation, Duplicate-Submit Guard & Honest Backend
// ============================================================================
const RAW_API_BASE = (import.meta.env.VITE_API_BASE || '')
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');
const ENQUIRY_ENDPOINT = (
  (import.meta.env.VITE_ENQUIRY_ENDPOINT || '').trim() ||
  `${RAW_API_BASE}/api/enquiries`
);
const BUSINESS_EMAIL = 'senveerraj702@gmail.com';
const BUSINESS_WHATSAPP = '917378269367';

const enquiryForm = document.getElementById('enquiry-form');
const enqSubmitBtn = document.getElementById('enq-submit');
const enqSubmitLabel = document.getElementById('enq-submit-label');
const enqSpinner = document.getElementById('enq-spinner');
const feedbackBox = document.getElementById('enquiry-feedback');
const feedbackTitle = document.getElementById('feedback-title');
const feedbackBody = document.getElementById('feedback-body');
const feedbackActions = document.getElementById('feedback-actions');
const fallbackWhatsApp = document.getElementById('fallback-whatsapp-link');
const fallbackEmail = document.getElementById('fallback-email-link');

let isSubmitting = false;
let currentIdempotencyKey = null;

const getIdempotencyKey = () => {
  if (!currentIdempotencyKey) {
    currentIdempotencyKey =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `enq-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }
  return currentIdempotencyKey;
};

const setFieldError = (inputId, errId, message) => {
  const input = document.getElementById(inputId);
  const errEl = document.getElementById(errId);
  if (input) input.setAttribute('aria-invalid', message ? 'true' : 'false');
  if (errEl) errEl.textContent = message || '';
};

const validateEmail = (val) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val);
const validatePhone = (val) => {
  const digits = val.replace(/\D/g, '');
  return /^[+\d\s\-()]{7,20}$/.test(val) && digits.length >= 7 && digits.length <= 15;
};

const buildDirectMessageText = (payload) => {
  const lines = [
    `Hi NEXO X, I'd like to start a project.`,
    ``,
    `Name: ${payload.fullName}`,
    `Business / Company: ${payload.company}`,
    `Email: ${payload.email}`,
    `WhatsApp: ${payload.whatsapp}`,
    `Service: ${payload.service}`,
    payload.budget ? `Estimated Budget: ${payload.budget}` : null,
    `Timeline: ${payload.timeline}`,
    ``,
    `Project Description:`,
    payload.description,
  ].filter((line) => line !== null);
  return lines.join('\n');
};

const showFeedback = ({ variant, title, body, directPayload = null }) => {
  if (!feedbackBox || !feedbackTitle || !feedbackBody) return;
  feedbackBox.hidden = false;
  feedbackBox.classList.remove('is-success', 'is-error');
  if (variant) feedbackBox.classList.add(variant);
  feedbackBox.setAttribute('role', variant === 'is-error' ? 'alert' : 'status');
  feedbackTitle.textContent = title;
  feedbackBody.textContent = body;

  if (feedbackActions && fallbackWhatsApp && fallbackEmail) {
    if (directPayload) {
      const msg = buildDirectMessageText(directPayload);
      fallbackWhatsApp.href = `https://wa.me/${BUSINESS_WHATSAPP}?text=${encodeURIComponent(msg)}`;
      fallbackEmail.href = `mailto:${BUSINESS_EMAIL}?subject=${encodeURIComponent(
        `Project Enquiry — ${directPayload.company} (${directPayload.service})`
      )}&body=${encodeURIComponent(msg)}`;
      feedbackActions.hidden = false;
    } else {
      feedbackActions.hidden = true;
    }
  }
};

const setLoading = (loading) => {
  isSubmitting = loading;
  if (enqSubmitBtn) {
    enqSubmitBtn.disabled = loading;
    enqSubmitBtn.setAttribute('aria-busy', String(loading));
    enqSubmitBtn.classList.toggle('is-sending', loading);
  }
  if (enqSubmitLabel) enqSubmitLabel.textContent = loading ? 'SENDING...' : 'START MY PROJECT ↗';
  if (enqSpinner) enqSpinner.hidden = !loading;
};

document.getElementById('retry-enquiry-btn')?.addEventListener('click', () => {
  if (!isSubmitting) {
    enquiryForm?.requestSubmit();
  }
});

enquiryForm?.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (isSubmitting) return;

  const data = new FormData(enquiryForm);
  const payload = {
    fullName: String(data.get('fullName') || '').trim(),
    company: String(data.get('company') || '').trim(),
    email: String(data.get('email') || '').trim(),
    whatsapp: String(data.get('whatsapp') || '').trim(),
    service: String(data.get('service') || '').trim(),
    budget: String(data.get('budget') || '').trim(),
    timeline: String(data.get('timeline') || '').trim(),
    description: String(data.get('description') || '').trim(),
  };

  // Validate required fields, email, and phone
  let firstInvalid = null;
  const check = (id, errId, condition, msg) => {
    setFieldError(id, errId, condition ? msg : '');
    if (condition && !firstInvalid) firstInvalid = document.getElementById(id);
  };

  check('enq-name', 'err-name', payload.fullName.length < 2, 'Please enter your full name.');
  check('enq-company', 'err-company', payload.company.length < 2, 'Please enter your business or company name.');
  check('enq-email', 'err-email', !validateEmail(payload.email), 'Please enter a valid email address.');
  check('enq-whatsapp', 'err-whatsapp', !validatePhone(payload.whatsapp), 'Please enter a valid phone / WhatsApp number.');
  check('enq-service', 'err-service', !payload.service, 'Please select a service.');
  check('enq-timeline', 'err-timeline', !payload.timeline, 'Please select a project timeline.');
  check('enq-description', 'err-description', payload.description.length < 12, 'Please share a brief description (at least 12 characters).');

  if (firstInvalid) {
    firstInvalid.focus();
    showFeedback({
      variant: 'is-error',
      title: 'Please check the highlighted fields.',
      body: 'A few required details need attention before we can send your enquiry.',
    });
    return;
  }

  setLoading(true);
  if (feedbackBox) feedbackBox.hidden = true;

  try {
    const response = await fetch(ENQUIRY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({
        ...payload,
        idempotencyKey: getIdempotencyKey(),
      }),
    });

    let bodyJson = null;
    try {
      bodyJson = await response.json();
    } catch {
      bodyJson = null;
    }

    if (!response.ok || !bodyJson?.ok || !bodyJson?.id) {
      const isMissingProdEnv =
        response.status === 404 &&
        !RAW_API_BASE &&
        !(import.meta.env.VITE_ENQUIRY_ENDPOINT || '').trim() &&
        !['localhost', '127.0.0.1'].includes(window.location.hostname);

      const detail = isMissingProdEnv
        ? 'Frontend VITE_API_BASE is not set for this deployment, so the form called /api/enquiries on the frontend host (404). Set VITE_API_BASE to your Render backend URL and redeploy.'
        : bodyJson?.message ||
          `Enquiry server returned status ${response.status} from ${ENQUIRY_ENDPOINT}.`;
      throw new Error(detail);
    }

    const emailNote = bodyJson.notificationQueued
      ? ' Our team is being notified by email.'
      : ' Your brief is saved safely in our database (email notifications are not configured on the server yet).';

    showFeedback({
      variant: 'is-success',
      title: 'Enquiry saved.',
      body: `Thank you for reaching out to NEXO X.${emailNote}`,
    });
    enquiryForm.reset();
    currentIdempotencyKey = null;
  } catch (err) {
    showFeedback({
      variant: 'is-error',
      title: 'Could not save your enquiry.',
      body: `${err?.message || 'Backend API unreachable.'} No fake confirmation has been shown — you can retry once connected or send this brief directly via WhatsApp or Email below.`,
      directPayload: payload,
    });
  } finally {
    setLoading(false);
  }
});

// Clear individual field errors as user types/changes
['enq-name', 'enq-company', 'enq-email', 'enq-whatsapp', 'enq-service', 'enq-timeline', 'enq-description'].forEach(
  (id) => {
    const el = document.getElementById(id);
    const errId = id.replace('enq-', 'err-');
    el?.addEventListener('input', () => {
      setFieldError(id, errId, '');
      currentIdempotencyKey = null;
    });
    el?.addEventListener('change', () => {
      setFieldError(id, errId, '');
      currentIdempotencyKey = null;
    });
  }
);

// Functional Legal Dialog (Privacy Policy & Terms & Conditions)
const LEGAL_CONTENT = {
  privacy: {
    eyebrow: 'Legal · Updated 2026',
    title: 'Privacy Policy',
    sections: [
      {
        heading: 'Information You Share',
        text: 'When you contact NEXO X by email, WhatsApp, LinkedIn, or the project enquiry form, the details you provide are used solely to review your request and respond to your enquiry.',
      },
      {
        heading: 'Form Handling',
        text: 'This website does not store personal information in browser storage or display false confirmations. When a server endpoint is connected, enquiries are transmitted over HTTPS to the studio backend.',
      },
      {
        heading: 'External Links',
        text: 'Links to external services such as WhatsApp, LinkedIn, and live client sites are governed by their respective privacy policies.',
      },
      {
        heading: 'Contact',
        text: 'For any privacy-related question, reach out directly at senveerraj702@gmail.com.',
      },
    ],
  },
  terms: {
    eyebrow: 'Legal · Updated 2026',
    title: 'Terms & Conditions',
    sections: [
      {
        heading: 'Website Content',
        text: 'All copy, design elements, visual compositions, and 3D assets on this website belong to NEXO X unless otherwise credited.',
      },
      {
        heading: 'Project Enquiries',
        text: 'Submitting an enquiry or initiating a message does not create a binding contract or project reservation until scope, pricing, and timelines are formally agreed in writing.',
      },
      {
        heading: 'Third-Party Links',
        text: 'Featured live links are provided for portfolio showcase purposes. NEXO X is not responsible for ongoing content changes on external domains.',
      },
      {
        heading: 'Contact',
        text: 'Questions regarding these terms may be sent to senveerraj702@gmail.com.',
      },
    ],
  },
};

const legalDialog = document.getElementById('legal-dialog');
const closeLegalDialog = document.getElementById('close-legal-dialog');
const legalEyebrow = document.getElementById('legal-eyebrow');
const legalTitle = document.getElementById('legal-dialog-title');
const legalBody = document.getElementById('legal-body');

document.querySelectorAll('[data-open-legal]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const doc = LEGAL_CONTENT[btn.dataset.openLegal];
    if (!doc || !legalDialog || !legalBody) return;
    if (legalEyebrow) legalEyebrow.textContent = doc.eyebrow;
    if (legalTitle) legalTitle.textContent = doc.title;
    legalBody.innerHTML = '';
    doc.sections.forEach(({ heading, text }) => {
      const h3 = document.createElement('h3');
      h3.textContent = heading;
      const p = document.createElement('p');
      p.textContent = text;
      legalBody.append(h3, p);
    });
    legalDialog.showModal();
  });
});

closeLegalDialog?.addEventListener('click', () => legalDialog?.close());
legalDialog?.addEventListener('click', (e) => {
  if (e.target === legalDialog) legalDialog.close();
});

