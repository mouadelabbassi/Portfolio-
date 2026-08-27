function navKeyForSection(section) {
  if (['waveform', 'grid', 'ledger', 'alpha'].includes(section)) return 'work';
  if (section === 'threads') return 'experience';
  if (section === 'console') return 'skills';
  return section;
}

export function createNavigation() {
  const header = document.querySelector('[data-header]');
  const nav = document.querySelector('.site-nav');
  const navToggle = document.querySelector('.nav-toggle');
  const navTrack = document.querySelector('.nav-track');
  const links = [...document.querySelectorAll('.nav-link')];
  const mobileNavQuery = window.matchMedia('(max-width: 800px), (pointer: coarse)');
  let activeKey = 'hero';

  const setMenuState = (open) => {
    const isMobile = mobileNavQuery.matches;
    const expanded = isMobile && open;
    navToggle?.setAttribute('aria-expanded', String(expanded));
    nav.classList.toggle('is-open', expanded);
    nav.inert = isMobile && !expanded;
    if (isMobile && !expanded) nav.setAttribute('aria-hidden', 'true');
    else nav.removeAttribute('aria-hidden');
  };

  const positionTrack = (link, immediate = false) => {
    if (!link || !navTrack || getComputedStyle(navTrack).display === 'none') return;
    const navRect = nav.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();
    if (immediate) navTrack.style.transition = 'none';
    navTrack.style.width = `${linkRect.width}px`;
    navTrack.style.transform = `translateX(${linkRect.left - navRect.left}px)`;
    if (immediate) {
      requestAnimationFrame(() => { navTrack.style.transition = ''; });
    }
  };

  const setActive = (section, immediate = false) => {
    const key = navKeyForSection(section);
    if (!key) return;
    activeKey = key;
    links.forEach((link) => {
      const active = link.dataset.section === key;
      link.classList.toggle('is-active', active);
      if (active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    positionTrack(links.find((link) => link.dataset.section === key), immediate);
  };

  navToggle?.addEventListener('click', () => {
    const open = navToggle.getAttribute('aria-expanded') !== 'true';
    setMenuState(open);
  });

  links.forEach((link) => {
    link.addEventListener('click', () => {
      setMenuState(false);
    });
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      setMenuState(false);
      navToggle?.focus();
    }
  });

  const sectionObserver = new IntersectionObserver((entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
    if (visible[0]) setActive(visible[0].target.dataset.scene);
  }, {
    rootMargin: '-32% 0px -52% 0px',
    threshold: [0, 0.1, 0.25, 0.5],
  });

  document.querySelectorAll('[data-scene]').forEach((section) => sectionObserver.observe(section));

  const onScroll = () => header?.classList.toggle('is-scrolled', window.scrollY > 24);
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => positionTrack(links.find((link) => link.dataset.section === activeKey), true), { passive: true });

  const darija = document.querySelector('.darija-switch');
  const darijaSection = document.querySelector('.project-darija');
  if (darija && darijaSection) {
    const showArabic = () => {
      darija.style.opacity = '0';
      darija.style.transform = 'translateY(0.08em)';
      window.setTimeout(() => {
        darija.textContent = darija.dataset.arabic;
        darija.style.opacity = '1';
        darija.style.transform = 'translateY(0)';
      }, 150);
    };
    const showLatin = () => {
      darija.style.opacity = '0';
      window.setTimeout(() => {
        darija.textContent = darija.dataset.latin;
        darija.style.opacity = '1';
        darija.style.transform = 'translateY(0)';
      }, 150);
    };
    darijaSection.addEventListener('pointerenter', showArabic);
    darijaSection.addEventListener('pointerleave', showLatin);
    darijaSection.addEventListener('focusin', showArabic);
    darijaSection.addEventListener('focusout', showLatin);
  }

  document.querySelector('[data-year]').textContent = new Date().getFullYear();
  mobileNavQuery.addEventListener('change', () => setMenuState(false));
  setMenuState(false);
  requestAnimationFrame(() => setActive('hero', true));
  onScroll();

  return {
    setActive,
    destroy() {
      sectionObserver.disconnect();
      window.removeEventListener('scroll', onScroll);
    },
  };
}
