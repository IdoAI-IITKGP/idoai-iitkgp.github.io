/* ==========================================================================
   IdoAI - Main JavaScript Logic
   Theme Switcher, Search Filters, Accordion, Lightbox & Animations
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initMobileNav();
    initNavLiquid();
    protectPhotos();
    initBottomNav();
    initAccordions();
    initSearchAndFilter();
    initLightbox();
    initCountdown();
    initTalkHeading();
    initCalendarButtons();
    initCounterAnimation();
    initScrollEffects();
    initRevealOnScroll();
    initHeroNetwork();
    initTalkCarousel();
    assignSearchAnchors(document);
    initSiteSearch();
    revealHashTarget(true);
    window.addEventListener('hashchange', () => revealHashTarget());
});

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Low-end devices get a lighter build: no glass blur, no looping or scroll-in animations,
   no page transitions. Detected by the inline script in each page's <head> (before first paint). */
const isLiteMode = document.documentElement.classList.contains('lite');

if (isLiteMode) {
    // Cancel the cross-page animation before it starts (fired on the page being left)
    window.addEventListener('pageswap', (e) => { if (e.viewTransition) e.viewTransition.skipTransition(); });
}

/* How this page was reached: 'navigate', 'reload' or 'back_forward' */
const navigationType = (performance.getEntriesByType && performance.getEntriesByType('navigation')[0] || {}).type || 'navigate';

/* ==========================================================================
   1. Theme Switcher (Dark & Light Mode)
   ========================================================================== */
function initThemeToggle() {
    const themeBtn = document.getElementById('theme-toggle');
    
    // Read the current active theme set by early head script
    const activeTheme = document.documentElement.getAttribute('data-theme') || 'dark';
    updateThemeIcon(activeTheme);

    if (!themeBtn) return;

    let fadeTimer;
    themeBtn.addEventListener('click', () => {
        const root = document.documentElement;
        const currentTheme = root.getAttribute('data-theme') || 'dark';
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';

        // Fade the page colours across (skipped for reduced motion and the lite build)
        if (!prefersReducedMotion && !root.classList.contains('lite')) {
            root.classList.add('theme-switching');
            clearTimeout(fadeTimer);
            fadeTimer = setTimeout(() => root.classList.remove('theme-switching'), 500);
        }

        root.setAttribute('data-theme', newTheme);
        try { localStorage.setItem('idoai-theme', newTheme); } catch { /* storage blocked: theme lasts this page only */ }
        updateThemeIcon(newTheme);
    });
}

/* The sun/moon icons are swapped by CSS from data-theme; this keeps the label and hover popup in step */
function updateThemeIcon(theme) {
    syncThemeColor(theme);
    const themeBtn = document.getElementById('theme-toggle');
    if (!themeBtn) return;
    const label = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    themeBtn.setAttribute('data-tooltip', label);
    themeBtn.setAttribute('aria-label', label);
}

/* Browser bar / installed-app title bar follows the site's theme (even when it differs from the system's) */
function syncThemeColor(theme) {
    const color = theme === 'dark' ? '#100d23' : '#faf2df';
    document.querySelectorAll('meta[name="theme-color"]').forEach(meta => meta.setAttribute('content', color));
}

/* Installable app: the service worker (sw.js) lets the browser offer "Install app" and keeps
   visited pages available offline. Needs https (or localhost), so it is skipped on file:// previews. */
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => { /* site still works without it */ });
    });
}

/* ==========================================================================
   2. Mobile Navigation Drawer
   ========================================================================== */
function initMobileNav() {
    const mobileBtn = document.getElementById('mobile-menu-toggle');
    const navMenu = document.getElementById('nav-menu');

    if (!mobileBtn || !navMenu) return;

    mobileBtn.setAttribute('aria-expanded', 'false');
    mobileBtn.setAttribute('aria-controls', 'nav-menu');

    // Dimmed layer behind the open menu; tapping it closes the menu
    const backdrop = document.createElement('div');
    backdrop.className = 'nav-backdrop';
    document.body.appendChild(backdrop);

    function setMenuOpen(open) {
        navMenu.classList.toggle('open', open);
        backdrop.classList.toggle('visible', open);
        document.body.classList.toggle('menu-open', open);
        mobileBtn.setAttribute('aria-expanded', String(open));
        mobileBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    mobileBtn.addEventListener('click', () => {
        setMenuOpen(!navMenu.classList.contains('open'));
    });

    // Close on link tap, tap outside the header (e.g. the backdrop), or Escape
    navMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', () => setMenuOpen(false));
    });

    document.addEventListener('click', (e) => {
        if (navMenu.classList.contains('open') && !e.target.closest('.site-header')) {
            setMenuOpen(false);
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navMenu.classList.contains('open')) {
            setMenuOpen(false);
            mobileBtn.focus();
        }
    });

    // Don't leave the page scroll-locked if the screen grows to desktop width
    window.matchMedia('(min-width: 769px)').addEventListener('change', (e) => {
        if (e.matches) setMenuOpen(false);
    });
}

/* Resizing across the phone breakpoint swaps the top header for the bottom bar (or back).
   A short-lived class lets CSS fade the new bar in instead of replaying every transition. */
(function smoothLayoutSwap() {
    const root = document.documentElement;
    let timer;
    window.matchMedia('(max-width: 768px)').addEventListener('change', () => {
        root.classList.remove('layout-swap');
        void root.offsetWidth; // restart the fade if the edge is crossed again quickly
        root.classList.add('layout-swap');
        clearTimeout(timer);
        timer = setTimeout(() => root.classList.remove('layout-swap'), 400);
    });
})();

/* Desktop header pill glide fallback: when a browser or navigation skips cross-document
   View Transitions (e.g. non-VT browsers, file://, or slow loads), smoothly glide .nav-indicator
   from the previous tab's exact position to the new active tab. */
(function initDesktopNavPillTransition() {
    const navMenu = document.getElementById('nav-menu');
    if (!navMenu) return;

    function saveFromRect() {
        if (prefersReducedMotion || isLiteMode || window.innerWidth < 769) return;
        const indicator = navMenu.querySelector('.nav-indicator');
        if (!indicator) return;
        const rect = indicator.getBoundingClientRect();
        if (!rect.width) return;
        try {
            sessionStorage.setItem('nav-from-rect', JSON.stringify({
                left: rect.left,
                width: rect.width
            }));
        } catch (err) { /* storage blocked */ }
    }

    window.addEventListener('pagehide', saveFromRect);

    function runFallback() {
        let from = null;
        try {
            const raw = sessionStorage.getItem('nav-from-rect');
            sessionStorage.removeItem('nav-from-rect');
            if (raw) from = JSON.parse(raw);
        } catch (err) { /* storage blocked */ }
        if (!from || prefersReducedMotion || isLiteMode || window.innerWidth < 769) return;

        const indicator = navMenu.querySelector('.nav-indicator');
        if (!indicator || typeof indicator.animate !== 'function') return;
        const to = indicator.getBoundingClientRect();
        if (!to.width) return;

        const dx = from.left - to.left;
        if (Math.abs(dx) < 1 && Math.abs(from.width - to.width) < 1) return;

        indicator.animate([
            { transform: `translateX(${dx}px)`, width: `${from.width}px` },
            { transform: 'translateX(0)', width: `${to.width}px` }
        ], {
            duration: 480,
            easing: 'cubic-bezier(0.22, 1.12, 0.36, 1)'
        });
    }

    if ('onpagereveal' in window) {
        window.addEventListener('pagereveal', (e) => {
            if (e.viewTransition) {
                try { sessionStorage.removeItem('nav-from-rect'); } catch (err) { /* storage blocked */ }
                return;
            }
            runFallback();
        }, { once: true });
    } else {
        runFallback();
    }
})();

/* Liquid pill used by the header tabs and the search results. Each end of the pill is its own spring
   and the end in front is quicker, so the pill stretches as it sets off and gathers itself on arrival.
   A new target mid-way keeps the current speed, so quick mouse moves stay smooth.
   draw(start, end, stretch): stretch is 0 at rest and grows with how far the pill is pulled out. */
function liquidPill(draw) {
    const ends = [{ x: 0, v: 0, to: 0 }, { x: 0, v: 0, to: 0 }];
    let raf = 0;
    let last = 0;

    function paint() {
        const rest = ends[1].to - ends[0].to || 1;
        draw(ends[0].x, ends[1].x, Math.max(0, (ends[1].x - ends[0].x) / rest - 1));
    }

    function step(now) {
        const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
        last = now;
        const forward = ends[0].to + ends[1].to > ends[0].x + ends[1].x;
        let moving = false;
        ends.forEach((end, i) => {
            // Critically damped spring: fast, with no bounce
            const speed = (i === 1) === forward ? 27 : 19;
            const gap = end.x - end.to;
            const push = end.v + speed * gap;
            const decay = Math.exp(-speed * dt);
            end.x = end.to + (gap + push * dt) * decay;
            end.v = (end.v - speed * push * dt) * decay;
            if (Math.abs(end.x - end.to) < 0.1 && Math.abs(end.v) < 4) { end.x = end.to; end.v = 0; }
            else moving = true;
        });
        paint();
        raf = moving ? requestAnimationFrame(step) : 0;
    }

    return {
        jump(start, end) {
            cancelAnimationFrame(raf);
            raf = 0;
            [start, end].forEach((x, i) => Object.assign(ends[i], { x, v: 0, to: x }));
            paint();
        },
        flow(start, end) {
            ends[0].to = start;
            ends[1].to = end;
            if (raf) return;
            last = performance.now();
            raf = requestAnimationFrame(step);
        }
    };
}

/* Header tabs: a droplet leaves the active tab, flows to the tab under the mouse, and returns */
function initNavLiquid() {
    const menu = document.getElementById('nav-menu');
    if (!menu || prefersReducedMotion || isLiteMode) return;
    const drop = document.createElement('li');
    drop.className = 'nav-drop';
    drop.setAttribute('aria-hidden', 'true');
    menu.appendChild(drop);

    const pill = liquidPill((start, end, stretch) => {
        drop.style.width = `${end - start}px`;
        drop.style.transform = `translateX(${start}px) scaleY(${1 - Math.min(0.14, stretch * 0.16)})`;
    });
    const span = (link) => [link.offsetLeft, link.offsetLeft + link.offsetWidth];
    const home = () => menu.querySelector('.nav-link.active');

    menu.addEventListener('pointerover', (e) => {
        const link = e.target.closest('.nav-link');
        if (!link || e.pointerType !== 'mouse' || window.innerWidth < 769) return;
        if (!drop.classList.contains('on')) pill.jump(...span(home() || link));
        drop.classList.add('on');
        pill.flow(...span(link));
    });
    menu.addEventListener('pointerleave', () => {
        if (!drop.classList.contains('on')) return;
        drop.classList.remove('on');
        if (home()) pill.flow(...span(home()));
    });
}

/* Photos can't be dragged out, and the right-click menu (open in new tab, save) is off on them.
   This only deters casual copying. The logo keeps its menu because it is a link to the home page. */
function protectPhotos() {
    document.addEventListener('dragstart', (e) => {
        if (e.target.closest?.('img') || e.target.querySelector?.('img')) e.preventDefault();
    });
    document.addEventListener('contextmenu', (e) => {
        if (e.target.closest('img, .gallery-item, .lightbox-trigger') && !e.target.closest('.brand-logo')) e.preventDefault();
    });
}

/* Phone bottom bar, WhatsApp-style tab switch: the tab being left is remembered on tap, and the
   next page fades its pill out in place while the new tab's pill grows in (style.css).
   Runs as soon as this script loads (the bar sits above it in the page), before the first paint,
   so the old pill never flickers. */
(function markPreviousBottomNavTab() {
    let from = null;
    try {
        from = sessionStorage.getItem('bnav-from');
        sessionStorage.removeItem('bnav-from');
    } catch (e) { /* storage blocked: no fade-out, the new pill still grows in */ }
    if (!from) return;
    const item = Array.from(document.querySelectorAll('.bottom-nav a.bottom-nav-item'))
        .find(a => a.getAttribute('href') === from && !a.classList.contains('is-active'));
    if (!item) return;
    item.classList.add('was-active');
    item.addEventListener('animationend', (e) => {
        if (e.target === item) item.classList.remove('was-active');
    });
})();

/* Phone bottom bar: slides away while scrolling down to read, returns on any scroll up,
   and always shows near the top and bottom of the page */
function initBottomNav() {
    const nav = document.querySelector('.bottom-nav');
    if (!nav) return;

    nav.addEventListener('click', (e) => {
        const target = e.target.closest('a.bottom-nav-item:not(.is-active)');
        const current = nav.querySelector('a.bottom-nav-item.is-active');
        if (!target || !current) return;
        try {
            sessionStorage.setItem('bnav-from', current.getAttribute('href'));
        } catch (err) { /* storage blocked */ }
    });

    let lastY = window.scrollY;
    let ticking = false;

    function update() {
        ticking = false;
        const y = window.scrollY;
        const delta = y - lastY;
        if (Math.abs(delta) < 8) return; // ignore jitter and tiny nudges
        lastY = y;
        const nearBottom = window.innerHeight + y >= document.documentElement.scrollHeight - 80;
        nav.classList.toggle('is-hidden', delta > 0 && y > 120 && !nearBottom);
    }

    window.addEventListener('scroll', () => {
        if (!ticking) {
            ticking = true;
            requestAnimationFrame(update);
        }
    }, { passive: true });
}

/* ==========================================================================
   3. Accordion & Expandable Cards
   ========================================================================== */
function initAccordions() {
    const eventCards = document.querySelectorAll('.event-card');
    
    eventCards.forEach(card => {
        const summary = card.querySelector('.event-summary');
        if (!summary) return;

        // Make the summary row keyboard- and screen-reader-friendly
        summary.setAttribute('role', 'button');
        summary.setAttribute('tabindex', '0');
        summary.setAttribute('aria-expanded', 'false');

        function toggle() {
            const isExpanded = card.classList.toggle('expanded');
            summary.setAttribute('aria-expanded', String(isExpanded));
        }

        summary.addEventListener('click', (e) => {
            // If click originated from a link inside summary (like speaker profile), don't toggle accordion
            if (e.target.closest('a')) {
                return;
            }
            toggle();
        });

        summary.addEventListener('keydown', (e) => {
            if (e.target !== summary) return;
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggle();
            }
        });

        // "Show less" at the bottom of long drawers, so readers needn't scroll back up to the summary to close it
        const drawer = card.querySelector('.drawer-content');
        if (!drawer) return;
        const collapseBar = document.createElement('div');
        collapseBar.className = 'drawer-collapse';
        collapseBar.innerHTML = '<button type="button" class="collapse-btn"><i class="fa-solid fa-chevron-up" aria-hidden="true"></i> Show less</button>';
        drawer.appendChild(collapseBar);

        collapseBar.querySelector('button').addEventListener('click', () => {
            const headerOffset = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
            const topHidden = card.getBoundingClientRect().top < headerOffset;
            toggle();
            summary.focus({ preventScroll: true });
            // Card's top is off-screen: close it in place instead of scrolling back up to it
            if (topHidden) collapseInPlace(card.querySelector('.event-details-drawer'));
        });
    });
}

/* While a drawer shrinks, scroll up by exactly the height it has lost each frame. The "Show less"
   spot stays under the reader's finger, the text slides away beneath it and the card's title comes
   down to meet it, ending as a closed card where they tapped. (A separate smooth scroll racing the
   collapse, plus the browser's scroll anchoring, made the page lurch, worst on phones.) */
function collapseInPlace(drawer) {
    if (!drawer) return;
    const root = document.documentElement;
    const startY = window.scrollY;
    const startH = drawer.getBoundingClientRect().height;
    const started = performance.now();

    // Instant per-frame scrolling, and no browser anchoring adjustments fighting it
    root.style.scrollBehavior = 'auto';
    root.style.overflowAnchor = 'none';

    function frame(now) {
        const lost = startH - drawer.getBoundingClientRect().height;
        window.scrollTo(0, Math.max(0, startY - lost));
        if (now - started < 650) { // a little past the 0.45s collapse transition
            requestAnimationFrame(frame);
        } else {
            root.style.scrollBehavior = '';
            root.style.overflowAnchor = '';
        }
    }
    requestAnimationFrame(frame);
}

/* ==========================================================================
   4. Interactive Search & Category Filtering
   ========================================================================== */
function initSearchAndFilter() {
    const searchInput = document.getElementById('search-input');
    const categoryBtns = document.querySelectorAll('.pill-btn');
    const filterableItems = document.querySelectorAll('.filterable-item');

    let currentCategory = 'all';
    let currentSearchQuery = '';

    // Category pills aren't useful with only a few items; they reappear automatically once more are added
    const MIN_ITEMS_FOR_FILTERS = 4;
    const pillGroup = document.querySelector('.category-pills');
    if (pillGroup && filterableItems.length < MIN_ITEMS_FOR_FILTERS) {
        pillGroup.style.display = 'none';
        const bar = pillGroup.closest('.controls-bar');
        if (bar && !bar.querySelector('.search-input')) bar.style.display = 'none';
    }

    const MONTHS = {
        jan: 1, january: 1, feb: 2, february: 2, mar: 3, march: 3, apr: 4, april: 4,
        may: 5, jun: 6, june: 6, jul: 7, july: 7, aug: 8, august: 8,
        sep: 9, sept: 9, september: 9, oct: 10, october: 10, nov: 11, november: 11, dec: 12, december: 12
    };
    const FULL_MONTHS = ['', 'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'];
    const daysInMonth = (y, m) => new Date(y, m, 0).getDate();
    const toYmd = (y, m, d) => y * 10000 + m * 100 + d;

    // Parses natural date expressions like "2025 nov", "nov 2025", "17 dec 2026", "2025-11", "2025"
    function parseDateSpec(raw) {
        const s = raw.trim().toLowerCase();
        let m;
        if ((m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/))) {
            const [y, mo, d] = [+m[1], +m[2], +m[3]];
            const ymd = toYmd(y, mo, d);
            return { start: ymd, end: ymd };
        }
        if ((m = s.match(/^(\d{4})[-/](\d{1,2})$/))) {
            const [y, mo] = [+m[1], +m[2]];
            return { start: toYmd(y, mo, 1), end: toYmd(y, mo, daysInMonth(y, mo)) };
        }
        if ((m = s.match(/^(\d{1,2})[-/](\d{4})$/))) {
            const [mo, y] = [+m[1], +m[2]];
            return { start: toYmd(y, mo, 1), end: toYmd(y, mo, daysInMonth(y, mo)) };
        }
        if ((m = s.match(/^(\d{1,2})\s+([a-z]+),?\s+(\d{4})$/)) && MONTHS[m[2]]) {
            const ymd = toYmd(+m[3], MONTHS[m[2]], +m[1]);
            return { start: ymd, end: ymd };
        }
        if ((m = s.match(/^([a-z]+)\s+(\d{1,2}),?\s+(\d{4})$/)) && MONTHS[m[1]]) {
            const ymd = toYmd(+m[3], MONTHS[m[1]], +m[2]);
            return { start: ymd, end: ymd };
        }
        if ((m = s.match(/^([a-z]+)\s+(\d{4})$/)) && MONTHS[m[1]]) {
            const [mo, y] = [MONTHS[m[1]], +m[2]];
            return { start: toYmd(y, mo, 1), end: toYmd(y, mo, daysInMonth(y, mo)) };
        }
        if ((m = s.match(/^(\d{4})\s+([a-z]+)$/)) && MONTHS[m[2]]) {
            const [y, mo] = [+m[1], MONTHS[m[2]]];
            return { start: toYmd(y, mo, 1), end: toYmd(y, mo, daysInMonth(y, mo)) };
        }
        if ((m = s.match(/^(\d{4})$/))) {
            const y = +m[1];
            return { start: toYmd(y, 1, 1), end: toYmd(y, 12, 31) };
        }
        return null;
    }

    // Extracts comparison clauses ("before 2025 nov", "after jul 2025", "between jan 2025 and oct 2026")
    function extractDateFilters(rawQuery) {
        const predicates = [];
        const mon = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t|tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
        const dateExpr = `(?:\\d{4}[-/]\\d{1,2}(?:[-/]\\d{1,2})?|\\d{1,2}[-/]\\d{4}|\\d{1,2}\\s+${mon},?\\s+\\d{4}|${mon}\\s+\\d{1,2},?\\s+\\d{4}|${mon}\\s+\\d{4}|\\d{4}\\s+${mon}|\\d{4})`;
        let remaining = rawQuery;

        const betweenRe = new RegExp(`\\bbetween\\s+(${dateExpr})\\s+(?:and|to|-)\\s+(${dateExpr})\\b`, 'gi');
        remaining = remaining.replace(betweenRe, (full, d1, d2) => {
            const a = parseDateSpec(d1);
            const b = parseDateSpec(d2);
            if (!a || !b) return full;
            const min = Math.min(a.start, b.start);
            const max = Math.max(a.end, b.end);
            predicates.push(ymd => ymd > 0 && ymd >= min && ymd <= max);
            return ' ';
        });

        const cmpRe = new RegExp(`(?:\\b(before|prior\\s+to|earlier\\s+than|until|till|upto|up\\s+to|after|since|from|later\\s+than)\\b|(<=|>=|<|>))\\s*(${dateExpr})\\b`, 'gi');
        remaining = remaining.replace(cmpRe, (full, wordOp, symOp, dStr) => {
            const spec = parseDateSpec(dStr);
            if (!spec) return full;
            const op = (wordOp || symOp).toLowerCase().replace(/\s+/g, ' ');
            if (op === 'before' || op === 'prior to' || op === 'earlier than' || op === '<') {
                predicates.push(ymd => ymd > 0 && ymd < spec.start);
            } else if (op === 'until' || op === 'till' || op === 'upto' || op === 'up to' || op === '<=') {
                predicates.push(ymd => ymd > 0 && ymd <= spec.end);
            } else if (op === 'after' || op === 'later than' || op === '>') {
                predicates.push(ymd => ymd > 0 && ymd > spec.end);
            } else {
                predicates.push(ymd => ymd > 0 && ymd >= spec.start);
            }
            return ' ';
        });

        return { predicates, textQuery: remaining };
    }

    function extractItemYmd(item) {
        const calStart = item.querySelector('.calendar-dropdown')?.dataset.calStart;
        if (calStart) {
            const m = calStart.match(/^(\d{4})-(\d{2})-(\d{2})/);
            if (m) return toYmd(+m[1], +m[2], +m[3]);
        }
        const dateText = `${cleanText(item.querySelector('.event-date-badge') || item.querySelector('.fa-calendar')?.parentElement)} ${item.dataset.date || ''}`;
        const m = dateText.match(/(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})/);
        if (m && MONTHS[m[2].toLowerCase()]) {
            return toYmd(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
        }
        return 0;
    }

    // Add full month names and compact time forms ("3:00 PM" -> "3pm") so natural date/time searches match
    function enrichDateAndTime(text) {
        const extras = [];
        const monRe = /\b(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)\s+(\d{4})\b/gi;
        let m;
        while ((m = monRe.exec(text))) {
            const mo = MONTHS[m[2].toLowerCase()];
            if (mo) extras.push(FULL_MONTHS[mo]);
        }
        const timeRe = /\b(\d{1,2})(?::00)?\s*(am|pm)\b/gi;
        while ((m = timeRe.exec(text))) {
            extras.push(`${m[1]}${m[2].toLowerCase()}`);
        }
        return `${text} ${extras.join(' ')}`.trim();
    }

    // Collect all event items on the Events page (Upcoming Talk + 2026 + 2025 + 2024 archive)
    const eventItems = searchInput
        ? [...document.querySelectorAll('main .featured-card, main .event-card')]
        : [];
    const pageSections = searchInput
        ? [...document.querySelectorAll('main > section')].filter(sec => sec.querySelector('.featured-card, .event-card'))
        : [];

    const toEventRecord = (item) => {
        const isFeatured = item.classList.contains('featured-card');
        const dateMeta = isFeatured
            ? cleanText(item.querySelector('.fa-calendar')?.parentElement)
            : `${cleanText(item.querySelector('.event-date-badge'))} ${item.dataset.date || ''}`.trim();
        const resources = [...item.querySelectorAll('.resource-links > a, .resource-links > span')].map(el => ({ label: cleanText(el) }));
        const rawMeta = `${dateMeta} ${resources.map(r => r.label).join(' ')}`;
        const entry = prepareSearchEntry({
            title: cleanText(item.querySelector(isFeatured ? '.featured-title' : '.event-topic')) || item.dataset.title || '',
            speaker: cleanText(item.querySelector(isFeatured ? '.presenter-name' : '.event-speaker')).replace(/^Speaker:\s*/i, '') || item.dataset.speaker || '',
            meta: enrichDateAndTime(rawMeta),
            tags: `${item.dataset.category || ''} ${item.dataset.keywords || ''} ${isFeatured ? 'upcoming next talk' : ''}`,
            body: cleanText(item.querySelector(isFeatured ? '.abstract-box' : '.drawer-abstract')),
            resources
        });
        return {
            item,
            isFeatured,
            isArchive: item.classList.contains('filterable-item'),
            section: item.closest('section'),
            ymd: extractItemYmd(item),
            entry
        };
    };

    const eventRecords = eventItems.map(toEventRecord);

    let status = null;
    let empty = null;
    let wrapper = null;
    if (searchInput) {
        wrapper = searchInput.closest('.search-input-wrapper');

        // Clear (×) button inside the box, shown once something is typed
        const clearBtn = document.createElement('button');
        clearBtn.type = 'button';
        clearBtn.className = 'archive-clear';
        clearBtn.setAttribute('aria-label', 'Clear search');
        clearBtn.innerHTML = '<i class="fa-solid fa-xmark" aria-hidden="true"></i>';
        clearBtn.addEventListener('click', () => { searchInput.value = ''; onInput(); searchInput.focus(); });
        wrapper.appendChild(clearBtn);
        wrapper.insertAdjacentHTML('beforeend', '<span class="search-progress archive-progress" aria-hidden="true"></span>');

        status = document.createElement('p');
        status.className = 'archive-status';
        status.setAttribute('aria-live', 'polite');
        const host = searchInput.closest('.events-search-bar') || searchInput.closest('.controls-bar');
        host.appendChild(status);

        empty = document.createElement('div');
        empty.className = 'archive-empty';
        empty.hidden = true;
        host.appendChild(empty);
    }

    /* Wraps matched words in <mark> inside a card, leaving its markup intact */
    function highlightIn(item, hits) {
        item.querySelectorAll('mark.find-hit').forEach(m => m.replaceWith(m.textContent));
        item.normalize();
        if (!hits.length) return;
        const pattern = new RegExp(`(${[...hits].sort((a, b) => b.length - a.length)
            .map(h => h.length <= 3 ? `\\b${escapeRegExp(h)}\\b` : escapeRegExp(h)).join('|')})`, 'gi');
        item.querySelectorAll('.featured-title, .presenter-name, .presenter-role, .abstract-box p, .event-date-badge, .event-topic, .event-speaker a, .event-speaker .speaker-name, .drawer-abstract, .resource-links > a, .resource-links > span').forEach(root => {
            const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
            const nodes = [];
            while (walker.nextNode()) nodes.push(walker.currentNode);
            nodes.forEach(node => {
                if (!pattern.test(node.nodeValue)) return;
                pattern.lastIndex = 0;
                const frag = document.createElement('span');
                frag.innerHTML = escapeHtml(node.nodeValue).replace(pattern, '<mark class="find-hit">$1</mark>');
                node.replaceWith(...frag.childNodes);
            });
        });
    }

    function applyCategoryOnly() {
        let shown = 0;
        filterableItems.forEach(item => {
            const categories = (item.dataset.category || 'all').toLowerCase().split(/[\s,]+/).filter(Boolean);
            const show = currentCategory === 'all' || categories.includes(currentCategory.toLowerCase());
            const wasHidden = item.style.display === 'none';
            const hadPendingReveal = item.classList.contains('reveal') && !item.classList.contains('is-visible');
            item.style.display = show ? '' : 'none';
            if (!show) return;
            if ((wasHidden || hadPendingReveal) && !prefersReducedMotion && !isLiteMode) {
                item.classList.remove('reveal', 'is-visible', 'filter-in');
                item.style.removeProperty('--reveal-delay');
                void item.offsetWidth;
                item.style.setProperty('--i', String(shown));
                item.classList.add('filter-in');
            }
            shown++;
        });
    }

    function filterItems() {
        if (!searchInput) {
            applyCategoryOnly();
            return;
        }

        const { predicates, textQuery } = extractDateFilters(currentSearchQuery);
        const tokens = queryTokens(textQuery);
        const hasQuery = tokens.length > 0 || predicates.length > 0;

        const rows = eventRecords.map(rec => {
            const categories = (rec.item.dataset.category || 'all').toLowerCase().split(/[\s,]+/).filter(Boolean);
            const inCategory = !rec.isArchive || currentCategory === 'all' || categories.includes(currentCategory.toLowerCase());
            const dateOk = predicates.every(fn => fn(rec.ymd));
            const found = dateOk ? tokens.map(tok => matchTokenInEntry(rec.entry, tok)).filter(Boolean) : [];
            return {
                ...rec,
                inCategory,
                dateOk,
                matched: found.length,
                hits: [...new Set(found.flatMap(m => m.hits))]
            };
        });

        const eligible = rows.filter(r => r.inCategory && r.dateOk);
        const full = eligible.filter(r => r.matched === tokens.length);
        const partial = tokens.length > 0 && !full.length && eligible.some(r => r.matched > 0);
        const showRow = r => {
            if (!r.inCategory || !r.dateOk) return false;
            return partial ? r.matched > 0 : r.matched === tokens.length;
        };

        let shown = 0;
        rows.forEach(r => {
            const show = showRow(r);
            const wasHidden = r.item.style.display === 'none';
            r.item.style.display = show ? '' : 'none';
            highlightIn(r.item, show && tokens.length ? r.hits : []);
            if (!show) return;
            shown++;
            if (wasHidden && !prefersReducedMotion) {
                // Fade back in, skipping any pending scroll-reveal so it isn't left invisible
                r.item.classList.remove('reveal', 'is-visible', 'filter-in');
                void r.item.offsetWidth;
                r.item.style.setProperty('--i', String(shown - 1));
                r.item.classList.add('filter-in');
            }
        });

        // When searching, hide sections with zero matching events and hide the summary schedule table
        pageSections.forEach(sec => {
            const hasVisible = [...sec.querySelectorAll('.featured-card, .event-card')]
                .some(el => el.style.display !== 'none');
            sec.style.display = (!hasQuery || hasVisible) ? '' : 'none';
            if (hasQuery && hasVisible) {
                sec.classList.remove('reveal', 'is-visible');
                sec.querySelectorAll('.reveal').forEach(el => el.classList.remove('reveal', 'is-visible'));
            }
            const scheduleCard = sec.querySelector('.schedule-card');
            if (scheduleCard) scheduleCard.style.display = hasQuery ? 'none' : '';
            const subHeading = sec.querySelector('.subsection-heading');
            if (subHeading) subHeading.style.display = hasQuery ? 'none' : '';
        });

        if (!status) return;

        const total = eventRecords.length;
        if (!hasQuery) status.textContent = '';
        else if (partial) status.textContent = `No event matches every word. Showing the closest ${shown} of ${total}.`;
        else status.textContent = `Showing ${shown} of ${total} event${total === 1 ? '' : 's'}`;

        empty.hidden = shown > 0;
        if (!shown) {
            empty.innerHTML = `
                <span class="search-empty-icon"><i class="fa-regular fa-face-meh-blank"></i></span>
                <div>No events match “<strong>${escapeHtml(currentSearchQuery.trim())}</strong>”</div>
                <p>Try a speaker name, topic, time, or date filter like “before 2025 nov”.</p>`;
        }
    }

    const suggestBtns = [...document.querySelectorAll('.events-search-suggestions .search-chip')];

    let debounce = null;
    function syncSuggestions() {
        const q = (searchInput?.value || '').trim().toLowerCase();
        suggestBtns.forEach(btn => {
            const val = (btn.dataset.suggest || btn.textContent).trim().toLowerCase();
            const on = !!q && q === val;
            btn.classList.toggle('is-active', on);
            btn.setAttribute('aria-pressed', String(on));
        });
    }

    function onInput(immediate = false) {
        currentSearchQuery = searchInput.value;
        wrapper.classList.toggle('has-value', !!searchInput.value);
        syncSuggestions();
        if (immediate || prefersReducedMotion) {
            clearTimeout(debounce);
            wrapper.classList.remove('is-searching');
            filterItems();
            return;
        }
        wrapper.classList.add('is-searching');
        clearTimeout(debounce);
        debounce = setTimeout(() => {
            wrapper.classList.remove('is-searching');
            filterItems();
        }, 160);
    }

    suggestBtns.forEach(btn => {
        btn.setAttribute('aria-pressed', 'false');
        btn.addEventListener('click', () => {
            const val = (btn.dataset.suggest || btn.textContent).trim();
            searchInput.value = searchInput.value.trim().toLowerCase() === val.toLowerCase() ? '' : val;
            onInput(true);
            searchInput.focus();
        });
    });

    if (searchInput) {
        searchInput.addEventListener('input', () => onInput(false));
        searchInput.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && searchInput.value) {
                e.stopPropagation();
                searchInput.value = '';
                onInput(true);
            }
        });
    }

    (eventItems.length ? eventItems : [...filterableItems]).forEach(item => item.addEventListener('animationend', (e) => {
        if (e.animationName === 'searchItemIn') item.classList.remove('filter-in');
    }));

    // A browser that restores the typed text on reload / back gets a matching filter, not a stale list
    if (searchInput && searchInput.value) onInput();

    categoryBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            categoryBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');

            currentCategory = btn.dataset.filter || 'all';
            filterItems();
        });
    });

    // gallery.html?event=event-esg-2026 opens with that event's pill selected (the "Event Photos" links on talk cards)
    const requested = new URLSearchParams(location.search).get('event');
    const requestedBtn = requested && [...categoryBtns].find(b => b.dataset.filter === requested);
    if (requestedBtn) requestedBtn.click();
}

/* ==========================================================================
   5. Gallery Lightbox Modal
   ========================================================================== */
function initLightbox() {
    const galleryItems = document.querySelectorAll('.gallery-item');
    const posterTriggers = document.querySelectorAll('.lightbox-trigger, #talk-poster-trigger');
    const lightboxModal = document.getElementById('lightbox-modal');
    
    if (!lightboxModal) return;

    const lightboxImg = lightboxModal.querySelector('.lightbox-img');
    const lightboxCaption = lightboxModal.querySelector('.lightbox-caption');
    const closeBtn = lightboxModal.querySelector('.lightbox-close');

    // Previous / next arrows and a counter for stepping through the gallery (hidden for posters and single photos)
    const lightboxContent = lightboxModal.querySelector('.lightbox-content');
    lightboxContent.insertAdjacentHTML('beforeend', `
        <span class="lightbox-counter" aria-live="polite"></span>
        <button type="button" class="lightbox-nav lightbox-prev" aria-label="Previous photo"><i class="fa-solid fa-chevron-left" aria-hidden="true"></i></button>
        <button type="button" class="lightbox-nav lightbox-next" aria-label="Next photo"><i class="fa-solid fa-chevron-right" aria-hidden="true"></i></button>`);
    const counter = lightboxContent.querySelector('.lightbox-counter');
    const prevBtn = lightboxContent.querySelector('.lightbox-prev');
    const nextBtn = lightboxContent.querySelector('.lightbox-next');

    // Toolbar (top-right): zoom, slideshow, thumbnail sidebar, browser full screen (gallery photos only), close
    lightboxContent.insertAdjacentHTML('beforeend', `
        <div class="lightbox-toolbar">
            <button type="button" class="lightbox-tool lightbox-zoom-out"><i class="fa-solid fa-magnifying-glass-minus" aria-hidden="true"></i></button>
            <button type="button" class="lightbox-tool lightbox-zoom-in"><i class="fa-solid fa-magnifying-glass-plus" aria-hidden="true"></i></button>
            <button type="button" class="lightbox-tool lightbox-play"><i class="fa-solid fa-play" aria-hidden="true"></i></button>
            <button type="button" class="lightbox-tool lightbox-thumbs-toggle"><i class="fa-solid fa-table-cells-large" aria-hidden="true"></i></button>
            <button type="button" class="lightbox-tool lightbox-fullscreen"><i class="fa-solid fa-expand" aria-hidden="true"></i></button>
        </div>`);
    const toolbar = lightboxContent.querySelector('.lightbox-toolbar');
    const playBtn = toolbar.querySelector('.lightbox-play');
    const thumbsBtn = toolbar.querySelector('.lightbox-thumbs-toggle');
    const fsBtn = toolbar.querySelector('.lightbox-fullscreen');
    const zoomInBtn = toolbar.querySelector('.lightbox-zoom-in');
    const zoomOutBtn = toolbar.querySelector('.lightbox-zoom-out');
    if (closeBtn) toolbar.appendChild(closeBtn);

    // Wide screens: every photo of the current set as thumbnails in a right-hand sidebar; slideshow progress bar on top
    lightboxModal.insertAdjacentHTML('beforeend', `
        <aside class="lightbox-sidebar" aria-label="All photos">
            <div class="lightbox-sidebar-head"><span>All photos</span><span class="lightbox-sidebar-count"></span></div>
            <div class="lightbox-thumbs"></div>
        </aside>
        <div class="lightbox-progress" aria-hidden="true"></div>`);
    const sidebar = lightboxModal.querySelector('.lightbox-sidebar');
    const sidebarCount = sidebar.querySelector('.lightbox-sidebar-count');
    const thumbsList = sidebar.querySelector('.lightbox-thumbs');
    const progress = lightboxModal.querySelector('.lightbox-progress');

    function setLabel(btn, label) {
        btn.setAttribute('aria-label', label);
        btn.title = label;
    }

    let series = [];   // gallery photos currently shown (respects the category filter)
    let current = -1;
    let switchTimer = null;

    function setImage(src, alt, captionHtml) {
        if (lightboxImg) {
            lightboxImg.src = src;
            lightboxImg.alt = alt || '';
        }
        if (lightboxCaption) {
            lightboxCaption.innerHTML = captionHtml || '';
        }
    }

    function openLightbox(src, alt, captionHtml) {
        resetZoom();
        setImage(src, alt, captionHtml);
        lastFocused = document.activeElement;
        lightboxModal.classList.add('active');
        document.body.style.overflow = 'hidden';
        if (closeBtn) closeBtn.focus();
    }

    function closeLightbox() {
        setPlaying(false);
        if (fullscreenElement() === lightboxModal) exitFullscreen();
        // Only 'active' goes here: the viewer fades out, and dropping 'is-poster' / 'has-series' now would flash
        // the full screen / slideshow buttons during the fade. Each open sets them afresh instead.
        lightboxModal.classList.remove('active');
        document.body.style.overflow = '';
        series = [];
        current = -1;
        if (lastFocused) lastFocused.focus();
    }

    let lastFocused = null;

    function photoCaption(item) {
        const { speaker, title, date, venue } = item.dataset;
        if (speaker || title || date || venue) {
            return `
                <div class="lightbox-info">
                    ${title ? `<div class="lightbox-title">${title}</div>` : ''}
                    <div class="lightbox-meta">
                        ${speaker ? `<span class="lightbox-speaker"><i class="fa-solid fa-circle-user"></i> ${speaker}</span>` : ''}
                        ${date ? `<span class="lightbox-date"><i class="fa-regular fa-calendar"></i> ${date}</span>` : ''}
                        ${venue ? `<span class="lightbox-venue"><i class="fa-solid fa-location-dot"></i> ${venue}</span>` : ''}
                    </div>
                </div>
            `;
        }
        const caption = item.querySelector('.gallery-caption')?.textContent || '';
        const sub = item.querySelector('.gallery-sub')?.textContent || '';
        return `<strong>${caption}</strong><br><span style="font-size:0.85rem; color: #94a3b8;">${sub}</span>`;
    }

    function photoArgs(item) {
        const img = item.querySelector('img');
        return [img.currentSrc || img.src, img.alt || item.dataset.title || item.dataset.speaker || 'Photo View', photoCaption(item)];
    }

    /* Warm up the neighbouring photos so stepping feels instant */
    function preloadAround(i) {
        [i - 1, i + 1].forEach(n => {
            const img = series[(n + series.length) % series.length]?.querySelector('img');
            if (img) new Image().src = img.currentSrc || img.src;
        });
    }

    function buildThumbs() {
        thumbsList.innerHTML = '';
        series.forEach((item, i) => {
            const img = item.querySelector('img');
            const thumb = document.createElement('button');
            thumb.type = 'button';
            thumb.className = 'lightbox-thumb';
            thumb.setAttribute('aria-label', `Photo ${i + 1}: ${item.dataset.title || img.alt}`);
            const pic = document.createElement('img');
            pic.src = img.currentSrc || img.src;
            pic.alt = '';
            pic.decoding = 'async'; // loaded straight away: the set is small and lazy-loading inside the sidebar can lag
            thumb.appendChild(pic);
            thumb.addEventListener('click', () => {
                showPhoto(i);
                restartSlideshow();
            });
            thumbsList.appendChild(thumb);
        });
        sidebarCount.textContent = `${series.length} photo${series.length === 1 ? '' : 's'}`;
    }

    function markThumb() {
        [...thumbsList.children].forEach((thumb, i) => {
            const on = i === current;
            thumb.classList.toggle('is-active', on);
            if (on) {
                thumb.setAttribute('aria-current', 'true');
                // nearest on both axes: the sidebar scrolls vertically, the bottom strip (small screens) horizontally
                thumb.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: prefersReducedMotion ? 'auto' : 'smooth' });
            } else {
                thumb.removeAttribute('aria-current');
            }
        });
    }

    // Sidebar shown / hidden: remembered for this viewer (browser storage may be unavailable, so it's optional)
    const THUMBS_KEY = 'idoai-lightbox-thumbs';
    let thumbsHidden = false;
    try { thumbsHidden = localStorage.getItem(THUMBS_KEY) === 'hidden'; } catch (e) { /* storage blocked */ }

    function applyThumbs() {
        lightboxModal.classList.toggle('thumbs-hidden', thumbsHidden);
        thumbsBtn.setAttribute('aria-pressed', String(!thumbsHidden));
        setLabel(thumbsBtn, `${thumbsHidden ? 'Show' : 'Hide'} thumbnails (T)`);
        sidebar.toggleAttribute('inert', thumbsHidden);
    }

    function toggleThumbs() {
        thumbsHidden = !thumbsHidden;
        applyThumbs();
        try { localStorage.setItem(THUMBS_KEY, thumbsHidden ? 'hidden' : 'shown'); } catch (e) { /* storage blocked */ }
    }

    // Slideshow: next photo every few seconds, with a thin progress bar along the top
    const SLIDE_MS = 4000;
    let playing = false;
    let slideTimer = null;
    progress.style.animationDuration = `${SLIDE_MS}ms`;

    function scheduleNext() {
        clearTimeout(slideTimer);
        progress.classList.remove('run');
        void progress.offsetWidth; // restart the bar's animation
        progress.classList.add('run');
        slideTimer = setTimeout(() => {
            showPhoto(current + 1);
            scheduleNext();
        }, SLIDE_MS);
    }

    function setPlaying(on) {
        playing = on && series.length > 1;
        clearTimeout(slideTimer);
        progress.classList.remove('run');
        lightboxModal.classList.toggle('is-playing', playing);
        playBtn.setAttribute('aria-pressed', String(playing));
        // Swap the icon in place: replacing it would detach the clicked <i>, and the viewer would read that as a click outside
        playBtn.querySelector('i').className = `fa-solid fa-${playing ? 'pause' : 'play'}`;
        setLabel(playBtn, `${playing ? 'Pause' : 'Play'} slideshow (P)`);
        if (playing) scheduleNext();
    }

    function restartSlideshow() {
        if (playing) scheduleNext();
    }

    // Browser full screen for the viewer (with the older WebKit prefix for Safari)
    const fullscreenElement = () => document.fullscreenElement || document.webkitFullscreenElement;
    function exitFullscreen() {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) Promise.resolve(exit.call(document)).catch(() => {});
    }
    function toggleFullscreen() {
        if (fullscreenElement()) return exitFullscreen();
        const request = lightboxModal.requestFullscreen || lightboxModal.webkitRequestFullscreen;
        if (request) Promise.resolve(request.call(lightboxModal)).catch(() => {});
    }
    function syncFullscreen() {
        const on = fullscreenElement() === lightboxModal;
        lightboxModal.classList.toggle('is-fullscreen', on);
        fsBtn.querySelector('i').className = `fa-solid fa-${on ? 'compress' : 'expand'}`;
        setLabel(fsBtn, on ? 'Exit full screen (F)' : 'Full screen (F)');
    }
    if (!(document.fullscreenEnabled || document.webkitFullscreenEnabled)) fsBtn.hidden = true;
    document.addEventListener('fullscreenchange', syncFullscreen);
    document.addEventListener('webkitfullscreenchange', syncFullscreen);

    // Zoom: buttons, + / - / 0 keys, mouse wheel, double-click / double-tap, pinch; drag or arrow keys pan a zoomed photo
    const MAX_ZOOM = 4;
    const ZOOM_STEP = 1.5;
    let zoom = 1;
    let panX = 0;
    let panY = 0;

    function applyZoom() {
        if (zoom < 1.01) zoom = 1;
        // Pan no further than the zoomed photo's edges reaching its normal frame
        const maxX = lightboxImg.offsetWidth * (zoom - 1) / 2;
        const maxY = lightboxImg.offsetHeight * (zoom - 1) / 2;
        panX = Math.min(maxX, Math.max(-maxX, panX));
        panY = Math.min(maxY, Math.max(-maxY, panY));
        const zoomed = zoom > 1;
        lightboxImg.style.transform = zoomed ? `translate(${panX}px, ${panY}px) scale(${zoom})` : '';
        lightboxModal.classList.toggle('is-zoomed', zoomed);
        zoomOutBtn.setAttribute('aria-disabled', String(!zoomed));
        zoomInBtn.setAttribute('aria-disabled', String(zoom >= MAX_ZOOM));
        if (zoomed && playing) setPlaying(false); // the next slide would throw the zoom away
    }

    // Centre of the unzoomed photo on screen. Read from layout, not getBoundingClientRect(),
    // which mid-animation would give the transform's in-between position.
    function photoCentre() {
        const box = lightboxContent.getBoundingClientRect();
        return [
            box.left + lightboxImg.offsetLeft + lightboxImg.offsetWidth / 2,
            box.top + lightboxImg.offsetTop + lightboxImg.offsetHeight / 2,
        ];
    }

    // Zoom to `level`, keeping the photo point under (x, y) on screen in place (default: the photo's centre)
    function zoomTo(level, x, y) {
        const next = Math.min(MAX_ZOOM, Math.max(1, level));
        const [cx, cy] = photoCentre();
        const qx = x === undefined ? 0 : x - cx;
        const qy = y === undefined ? 0 : y - cy;
        const k = next / zoom;
        panX = qx - k * (qx - panX);
        panY = qy - k * (qy - panY);
        zoom = next;
        applyZoom();
    }

    // Instantly: a new photo shouldn't animate out of the previous one's zoom
    function resetZoom() {
        lightboxImg.classList.add('is-gesturing');
        zoom = 1;
        panX = panY = 0;
        applyZoom();
        void lightboxImg.offsetWidth;
        lightboxImg.classList.remove('is-gesturing');
    }

    // Drag and pinch with pointer events (mouse, pen, fingers); a quick double tap / click toggles zoom
    const pointers = new Map(); // pointerId -> { x, y }
    let gesture = null;         // zoom, pan and pointer positions when the current drag / pinch (re)started
    let tap = null;
    let lastTap = null;

    function startGesture() {
        const [a, b] = [...pointers.values()];
        const [cx, cy] = photoCentre();
        gesture = { a, zoom, panX, panY };
        if (b) {
            gesture.dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
            gesture.midX = (a.x + b.x) / 2 - cx;
            gesture.midY = (a.y + b.y) / 2 - cy;
        }
    }

    lightboxImg.draggable = false;
    lightboxImg.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'mouse') {
            if (e.button !== 0) return;
            e.preventDefault(); // no native image drag or text selection
        }
        try { lightboxImg.setPointerCapture(e.pointerId); } catch (err) { /* pointer already gone */ }
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        tap = pointers.size === 1 ? { x: e.clientX, y: e.clientY, time: e.timeStamp } : null;
        startGesture();
    });

    lightboxImg.addEventListener('pointermove', (e) => {
        if (!pointers.has(e.pointerId)) return;
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap = null;
        const [a, b] = [...pointers.values()];
        if (b) {
            // Pinch: the photo point first under the fingers' midpoint follows the midpoint
            const [cx, cy] = photoCentre();
            const next = Math.min(MAX_ZOOM, Math.max(1, gesture.zoom * Math.hypot(a.x - b.x, a.y - b.y) / gesture.dist));
            const px = (gesture.midX - gesture.panX) / gesture.zoom;
            const py = (gesture.midY - gesture.panY) / gesture.zoom;
            panX = (a.x + b.x) / 2 - cx - next * px;
            panY = (a.y + b.y) / 2 - cy - next * py;
            zoom = next;
        } else if (zoom > 1) {
            panX = gesture.panX + a.x - gesture.a.x;
            panY = gesture.panY + a.y - gesture.a.y;
        } else {
            return; // nothing to pan: a one-finger swipe steps photos instead
        }
        lightboxImg.classList.add('is-gesturing');
        applyZoom();
    });

    function endPointer(e) {
        if (!pointers.delete(e.pointerId)) return;
        if (pointers.size) return startGesture(); // pinch -> drag with the finger left on the photo
        gesture = null;
        lightboxImg.classList.remove('is-gesturing');
        if (e.type === 'pointerup' && tap && e.timeStamp - tap.time < 300) {
            if (lastTap && tap.time - lastTap.time < 450 && Math.hypot(tap.x - lastTap.x, tap.y - lastTap.y) < 30) {
                zoomTo(zoom > 1 ? 1 : 2.5, tap.x, tap.y);
                lastTap = null;
            } else {
                lastTap = tap;
            }
        }
        tap = null;
    }
    lightboxImg.addEventListener('pointerup', endPointer);
    lightboxImg.addEventListener('pointercancel', endPointer);

    lightboxImg.addEventListener('wheel', (e) => {
        e.preventDefault(); // also stops trackpad pinch (ctrl + wheel) zooming the whole page
        const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
        zoomTo(zoom * Math.exp(-delta * 0.0025), e.clientX, e.clientY);
    }, { passive: false });

    // The photo's frame changes with full screen, the sidebar and window size: keep the pan in bounds
    if ('ResizeObserver' in window) {
        new ResizeObserver(() => { if (zoom > 1) applyZoom(); }).observe(lightboxImg);
    }

    playBtn.addEventListener('click', () => setPlaying(!playing));
    thumbsBtn.addEventListener('click', toggleThumbs);
    fsBtn.addEventListener('click', toggleFullscreen);
    zoomInBtn.addEventListener('click', () => zoomTo(zoom * ZOOM_STEP));
    zoomOutBtn.addEventListener('click', () => zoomTo(zoom / ZOOM_STEP));
    setLabel(zoomInBtn, 'Zoom in (+)');
    setLabel(zoomOutBtn, 'Zoom out (-)');
    applyThumbs();
    setPlaying(false);
    syncFullscreen();
    applyZoom();

    function showPhoto(i) {
        current = (i + series.length) % series.length;
        const item = series[current];
        counter.textContent = `${current + 1} / ${series.length}`;
        markThumb();
        // Quick fade between photos
        clearTimeout(switchTimer);
        lightboxImg.classList.add('is-switching');
        switchTimer = setTimeout(() => {
            const reveal = () => lightboxImg.classList.remove('is-switching');
            lightboxImg.addEventListener('load', reveal, { once: true });
            lightboxImg.addEventListener('error', reveal, { once: true });
            resetZoom();
            setImage(...photoArgs(item));
            if (lightboxImg.complete) reveal();
        }, prefersReducedMotion ? 0 : 150);
        preloadAround(current);
    }

    function step(delta) {
        if (series.length < 2) return;
        showPhoto(current + delta);
        restartSlideshow();
    }

    prevBtn.addEventListener('click', () => step(-1));
    nextBtn.addEventListener('click', () => step(1));

    // Swipe left / right on touch screens (not while zoomed or pinching: the fingers pan / zoom then,
    // nor on the thumbnail strip, which scrolls sideways)
    let touchX = null;
    let touchY = null;
    lightboxModal.addEventListener('touchstart', (e) => {
        if (e.touches.length !== 1 || e.target.closest('.lightbox-sidebar')) {
            touchX = touchY = null;
            return;
        }
        touchX = e.touches[0].clientX;
        touchY = e.touches[0].clientY;
    }, { passive: true });
    lightboxModal.addEventListener('touchend', (e) => {
        if (touchX === null || zoom > 1) return;
        const dx = e.changedTouches[0].clientX - touchX;
        const dy = e.changedTouches[0].clientY - touchY;
        touchX = touchY = null;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    });

    // Let keyboard users open clickable photos/posters with Enter or Space
    document.querySelectorAll('.gallery-item, .lightbox-trigger, #talk-poster-trigger').forEach(el => {
        el.setAttribute('role', 'button');
        el.setAttribute('tabindex', '0');
        el.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                el.click();
            }
        });
    });

    galleryItems.forEach(item => {
        // While a photo loads (or if it fails), its alt text is shown in its place; the photo fades in once ready
        const photo = item.querySelector('img');
        if (photo && photo.alt) {
            const placeholder = document.createElement('span');
            placeholder.className = 'gallery-placeholder';
            placeholder.setAttribute('aria-hidden', 'true'); // screen readers already read the img alt
            placeholder.textContent = photo.alt;
            item.prepend(placeholder);
            if (!(photo.complete && photo.naturalWidth)) {
                item.classList.add('is-loading');
                photo.addEventListener('load', () => item.classList.remove('is-loading'), { once: true });
                photo.addEventListener('error', () => item.classList.add('is-broken'), { once: true });
            }
        }

        item.addEventListener('click', () => {
            if (!item.querySelector('img')) return;
            // Step through the photos currently shown (hidden by a category filter = skipped)
            series = [...galleryItems].filter(el => el.querySelector('img') && el.style.display !== 'none');
            if (!series.includes(item)) series = [item];
            current = series.indexOf(item);
            lightboxModal.classList.remove('is-poster');
            lightboxModal.classList.toggle('has-series', series.length > 1);
            counter.textContent = `${current + 1} / ${series.length}`;
            buildThumbs();
            openLightbox(...photoArgs(item));
            markThumb();
            preloadAround(current);
        });
    });

    posterTriggers.forEach(trigger => {
        trigger.addEventListener('click', (e) => {
            const img = trigger.querySelector('img');
            const href = trigger.getAttribute('href');
            const isImgHref = href && /\.(png|jpe?g|webp|gif|svg)$/i.test(href);
            // currentSrc is the file a <picture> actually chose (e.g. WebP over GIF)
            const src = img?.currentSrc || img?.src || (isImgHref ? href : null);
            const caption = trigger.dataset.caption || img?.alt || 'Event Poster Preview';
            
            if (src) {
                if (trigger.tagName === 'A') {
                    e.preventDefault();
                }
                lightboxModal.classList.remove('has-series');
                lightboxModal.classList.add('is-poster'); // posters: no browser full screen
                openLightbox(
                    src,
                    img?.alt || caption,
                    `<strong>${caption}</strong>`
                );
            }
        });
    });

    if (closeBtn) {
        closeBtn.addEventListener('click', closeLightbox);
    }

    // Tapping anywhere outside the photo and its caption closes the viewer.
    // composedPath() is fixed when the click starts, so it still holds the toolbar etc. even if a handler changed the DOM.
    const keepOpen = '.lightbox-img, .lightbox-caption > *, .lightbox-toolbar, .lightbox-nav, .lightbox-counter, .lightbox-sidebar';
    lightboxModal.addEventListener('click', (e) => {
        const insideControls = e.composedPath().some(el => el instanceof Element && el.matches(keepOpen));
        if (!insideControls) closeLightbox();
    });

    document.addEventListener('keydown', (e) => {
        if (!lightboxModal.classList.contains('active')) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        const key = e.key.toLowerCase();
        const pan = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
        if (e.key === 'Escape') closeLightbox();
        else if (pan && zoom > 1) {
            e.preventDefault();
            panX += pan[0] * 80;
            panY += pan[1] * 80;
            applyZoom();
        }
        else if (key === '+' || key === '=') zoomTo(zoom * ZOOM_STEP);
        else if (key === '-' || key === '_') zoomTo(zoom / ZOOM_STEP);
        else if (key === '0') zoomTo(1);
        else if (e.key === 'ArrowLeft') step(-1);
        else if (e.key === 'ArrowRight') step(1);
        else if (key === 'f' && !lightboxModal.classList.contains('is-poster')) toggleFullscreen();
        else if (key === 't' && series.length > 1) toggleThumbs();
        else if (key === 'p' && series.length > 1) setPlaying(!playing);
    });
}

/* ==========================================================================
   6. Countdown Timer for Next Upcoming Talk
   ========================================================================== */
function initCountdown() {
    const daysEl = document.getElementById('timer-days');
    const hoursEl = document.getElementById('timer-hours');
    const minsEl = document.getElementById('timer-mins');
    const secsEl = document.getElementById('timer-secs');

    if (!daysEl || !hoursEl || !minsEl || !secsEl) return;

    // The talk's start time comes from data-countdown on the container, e.g. "2026-11-18T17:30:00+05:30"
    const container = daysEl.closest('.countdown-container');
    const target = new Date(container?.dataset.countdown || '');
    if (!container || isNaN(target.getTime())) {
        if (container) container.hidden = true;
        return;
    }

    let timerId;
    function updateTimer() {
        const diff = target.getTime() - Date.now();

        // Talk has started: hide the countdown instead of showing zeros
        if (diff <= 0) {
            container.hidden = true;
            clearInterval(timerId);
            return;
        }

        const days = Math.floor(diff / (1000 * 60 * 60 * 24));
        const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        const secs = Math.floor((diff % (1000 * 60)) / 1000);

        daysEl.textContent = String(days).padStart(2, '0');
        hoursEl.textContent = String(hours).padStart(2, '0');
        minsEl.textContent = String(mins).padStart(2, '0');
        secsEl.textContent = String(secs).padStart(2, '0');
    }

    timerId = setInterval(updateTimer, 1000);
    updateTimer();
}

/* Spotlight heading follows the talk's start time: "Upcoming Talk" before it, "Latest Talk" after,
   and the Add-to-Calendar menu is hidden once the talk has started */
function initTalkHeading() {
    document.querySelectorAll('.featured-card .calendar-dropdown[data-cal-start]').forEach(dd => {
        const start = new Date(dd.dataset.calStart);
        if (isNaN(start.getTime())) return;
        const past = start.getTime() <= Date.now();
        const label = dd.closest('section')?.querySelector('.talk-heading-label');
        if (label) label.textContent = past ? 'Latest Talk' : 'Upcoming Talk';
        dd.hidden = past;
    });
}

/* ==========================================================================
   6b. Add-to-Calendar Menu for Upcoming Talk (Google Calendar + .ics)
   ========================================================================== */
function initCalendarButtons() {
    const dropdowns = [...document.querySelectorAll('.calendar-dropdown')];
    if (!dropdowns.length) return;

    const toCalUtc = (iso) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const escapeIcs = (text) => (text || '')
        .replace(/\\/g, '\\\\')
        .replace(/\r?\n/g, '\\n')
        .replace(/;/g, '\\;')
        .replace(/,/g, '\\,');

    // RFC 5545 folds long lines with CRLF + single space
    const foldIcsLine = (line) => {
        const chars = [...line];
        const out = [];
        for (let i = 0; i < chars.length; i += 64) {
            out.push((i ? ' ' : '') + chars.slice(i, i + 64).join(''));
        }
        return out.join('\r\n');
    };

    const closeAll = (except = null) => {
        dropdowns.forEach(dd => {
            if (dd === except) return;
            dd.classList.remove('is-open');
            dd.querySelector('.calendar-trigger')?.setAttribute('aria-expanded', 'false');
            const menu = dd.querySelector('.calendar-menu');
            if (menu) menu.hidden = true;
        });
    };

    dropdowns.forEach(dd => {
        const trigger = dd.querySelector('.calendar-trigger');
        const menu = dd.querySelector('.calendar-menu');
        const googleLink = dd.querySelector('[data-cal-provider="google"]');
        const icsBtn = dd.querySelector('[data-cal-provider="ics"]');
        if (!trigger || !menu) return;

        const title = dd.dataset.calTitle || 'IdoAI Talk';
        const startIso = dd.dataset.calStart;
        const endIso = dd.dataset.calEnd || startIso;
        const location = dd.dataset.calLocation || '';
        const speaker = dd.dataset.calSpeaker || '';
        const url = dd.dataset.calUrl || 'https://idoai-iitkgp.github.io/events.html#next-talk';

        const card = dd.closest('.featured-card');
        const abstractParas = card
            ? [...card.querySelectorAll('.abstract-box p')].map(p => cleanText(p)).filter(Boolean)
            : [];
        const detailsParts = [];
        if (speaker) detailsParts.push(`Speaker: ${speaker}`);
        if (abstractParas.length) detailsParts.push(abstractParas.join('\n\n'));
        detailsParts.push(`More details: ${url}`);
        const details = detailsParts.join('\n\n');

        const startDate = new Date(startIso);
        const endDate = new Date(endIso);
        if (isNaN(startDate.getTime()) || isNaN(endDate.getTime())) return;

        const startUtc = toCalUtc(startIso);
        const endUtc = toCalUtc(endIso);

        if (googleLink) {
            const gcal = new URL('https://calendar.google.com/calendar/render');
            gcal.searchParams.set('action', 'TEMPLATE');
            gcal.searchParams.set('text', title);
            gcal.searchParams.set('dates', `${startUtc}/${endUtc}`);
            gcal.searchParams.set('ctz', 'Asia/Kolkata');
            if (location) gcal.searchParams.set('location', location);
            gcal.searchParams.set('details', details);
            googleLink.href = gcal.toString();
            googleLink.addEventListener('click', () => closeAll());
        }

        if (icsBtn) {
            icsBtn.addEventListener('click', () => {
                const stampUtc = toCalUtc(new Date().toISOString());
                const dateSlug = startIso.slice(0, 10);
                const lines = [
                    'BEGIN:VCALENDAR',
                    'VERSION:2.0',
                    'PRODID:-//IdoAI IIT Kharagpur//Talk Series//EN',
                    'CALSCALE:GREGORIAN',
                    'METHOD:PUBLISH',
                    'BEGIN:VEVENT',
                    `UID:idoai-${dateSlug}-${slugify(title).slice(0, 24)}@idoai-iitkgp.github.io`,
                    `DTSTAMP:${stampUtc}`,
                    `DTSTART:${startUtc}`,
                    `DTEND:${endUtc}`,
                    `SUMMARY:${escapeIcs(title)}`,
                    `LOCATION:${escapeIcs(location)}`,
                    `DESCRIPTION:${escapeIcs(details)}`,
                    `URL:${escapeIcs(url)}`,
                    'BEGIN:VALARM',
                    'ACTION:DISPLAY',
                    `DESCRIPTION:${escapeIcs(`Reminder: ${title}`)}`,
                    'TRIGGER:-PT15M',
                    'END:VALARM',
                    'END:VEVENT',
                    'END:VCALENDAR'
                ].map(foldIcsLine);

                const blob = new Blob([lines.join('\r\n') + '\r\n'], { type: 'text/calendar;charset=utf-8' });
                const blobUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = blobUrl;
                a.download = `idoai-talk-${dateSlug}.ics`;
                document.body.appendChild(a);
                a.click();
                a.remove();
                setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
                closeAll();
            });
        }

        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            const opening = menu.hidden;
            closeAll(opening ? dd : null);
            menu.hidden = !opening;
            dd.classList.toggle('is-open', opening);
            trigger.setAttribute('aria-expanded', String(opening));
        });
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.calendar-dropdown')) closeAll();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape') return;
        const open = dropdowns.find(dd => dd.classList.contains('is-open'));
        if (!open) return;
        closeAll();
        open.querySelector('.calendar-trigger')?.focus();
    });
}

/* ==========================================================================
   7. Animated Counter for Stat Numbers
   ========================================================================== */
function initCounterAnimation() {
    const statNumbers = document.querySelectorAll('.stat-number');
    if (!statNumbers.length) return;

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const target = entry.target;
                const countTo = parseInt(target.dataset.count, 10);
                if (!isNaN(countTo) && !target.classList.contains('counted')) {
                    target.classList.add('counted');
                    animateValue(target, 0, countTo, 1500);
                }
            }
        });
    }, { threshold: 0.5 });

    statNumbers.forEach(num => observer.observe(num));
}

function animateValue(obj, start, end, duration) {
    let startTimestamp = null;
    const step = (timestamp) => {
        if (!startTimestamp) startTimestamp = timestamp;
        const progress = Math.min((timestamp - startTimestamp) / duration, 1);
        const suffix = obj.dataset.suffix || '';
        obj.textContent = Math.floor(progress * (end - start) + start) + suffix;
        if (progress < 1) {
            window.requestAnimationFrame(step);
        }
    };
    window.requestAnimationFrame(step);
}

/* ==========================================================================
   8. Scroll Effects: Header Shadow, Progress Bar & Back-to-Top
   ========================================================================== */
function initScrollEffects() {
    const header = document.querySelector('.site-header');

    const progressBar = document.createElement('div');
    progressBar.className = 'scroll-progress';
    if (header) header.appendChild(progressBar);

    const topBtn = document.createElement('button');
    topBtn.className = 'back-to-top';
    topBtn.setAttribute('aria-label', 'Back to top');
    topBtn.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
    topBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
    document.body.appendChild(topBtn);

    let ticking = false;

    function update() {
        const scrollY = window.scrollY;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const progress = maxScroll > 0 ? Math.min(scrollY / maxScroll, 1) : 0;

        if (header) header.classList.toggle('scrolled', scrollY > 10);
        progressBar.style.transform = `scaleX(${progress})`;
        topBtn.classList.toggle('visible', scrollY > window.innerHeight * 0.6);
        ticking = false;
    }

    window.addEventListener('scroll', () => {
        if (!ticking) {
            window.requestAnimationFrame(update);
            ticking = true;
        }
    }, { passive: true });
    window.addEventListener('resize', update);

    update();
}

/* ==========================================================================
   9. Reveal-on-Scroll Animations
   ========================================================================== */
function initRevealOnScroll() {
    if (prefersReducedMotion || isLiteMode || !('IntersectionObserver' in window)) return;
    // On reload / back-forward the browser restores the scroll position; fading content in there would flicker
    if (navigationType !== 'navigate' || location.hash) return;

    const selectors = [
        '.section-title',
        '.section-subtitle',
        '.subsection-heading',
        '.team-subheading',
        '.featured-card',
        '.talk-carousel',
        '.inaugural-callout',
        '.inaugural-banner',
        '.schedule-card',
        '.event-card',
        '.about-card',
        '.gallery-item',
        '.member-card',
        '.form-card',
        '.site-footer .footer-grid > *'
    ];
    const targets = document.querySelectorAll(selectors.join(','));

    const revealItem = (el, delaySec) => {
        el.style.setProperty('--reveal-delay', `${delaySec}s`);
        el.classList.add('is-visible');
        const cleanup = (e) => {
            if (e.target !== el) return; // ignore bubbled child animations
            el.classList.remove('reveal', 'is-visible');
            el.style.removeProperty('--reveal-delay');
            el.removeEventListener('animationend', cleanup);
        };
        el.addEventListener('animationend', cleanup);
    };

    // Anything already on screen stays as painted except gallery cards, which enter with a fast subtle stagger.
    const fold = window.innerHeight;
    const initialGallery = [];
    targets.forEach(el => {
        if (el.style.display === 'none') return;
        const isGallery = el.classList.contains('gallery-item');
        if (el.getBoundingClientRect().top < fold) {
            if (isGallery) {
                el.classList.add('reveal');
                initialGallery.push(el);
            }
            return;
        }
        el.classList.add('reveal');
    });

    if (initialGallery.length) {
        requestAnimationFrame(() => {
            initialGallery.forEach((el, idx) => revealItem(el, Math.min(idx, 5) * 0.03));
        });
    }

    const observer = new IntersectionObserver((entries) => {
        // Stagger only items entering together in the same scroll frame so lower list items never stall
        let batchIdx = 0;
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const el = entry.target;
            if (!el.classList.contains('reveal')) {
                observer.unobserve(el);
                return;
            }
            const step = el.classList.contains('gallery-item') ? 0.03 : 0.05;
            revealItem(el, Math.min(batchIdx++, 4) * step);
            observer.unobserve(el);
        });
    }, { threshold: 0.06, rootMargin: '0px 0px -15px 0px' });

    targets.forEach(el => {
        if (el.classList.contains('reveal') && !initialGallery.includes(el)) observer.observe(el);
    });
}

/* ==========================================================================
   10. Site-wide Search (Ctrl/⌘+K or "/")
   The index is built from the site's own pages, so new talks are searchable
   automatically. Pages are fetched over HTTP; when opened as local files the
   browser blocks that, and only the current page is searched.
   ========================================================================== */
const SEARCH_PAGES = ['index.html', 'events.html', 'gallery.html', 'contact.html'];
const SEARCH_TYPES = {
    upcoming: { label: 'Latest Talk', icon: 'fa-bolt', order: 0 },
    talk: { label: 'Talks', icon: 'fa-microphone-lines', order: 1 },
    person: { label: 'People', icon: 'fa-user', order: 2 },
    photo: { label: 'Gallery', icon: 'fa-image', order: 3 },
    page: { label: 'Pages', icon: 'fa-file-lines', order: 4 }
};
const SEARCH_SUGGESTIONS = ['Medical imaging', 'Graph ML', 'Robotics', 'Privacy', 'Ensemble'];

function slugify(text) {
    return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
}

function cleanText(el) {
    return el ? el.textContent.replace(/\s+/g, ' ').trim() : '';
}

function normalizeText(s) {
    return (s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}

function currentPageName() {
    return location.pathname.split('/').pop() || 'index.html';
}

/* Gives searchable blocks stable ids. Runs on fetched pages and the live page alike, so links match. */
function assignSearchAnchors(doc) {
    doc.querySelectorAll('.event-card').forEach(card => {
        const date = card.dataset.date || cleanText(card.querySelector('.event-date-badge'));
        const topic = cleanText(card.querySelector('.event-topic'));
        if (topic && !card.id) card.id = 'talk-' + slugify(`${date} ${topic}`);
    });
    doc.querySelectorAll('.member-card').forEach(card => {
        const name = cleanText(card.querySelector('.member-name'));
        if (name && !card.id) card.id = 'member-' + slugify(name);
    });
    doc.querySelectorAll('.gallery-item').forEach(item => {
        const title = item.dataset.title || item.querySelector('img')?.alt || '';
        if (title && !item.id) item.id = 'photo-' + slugify(title);
    });
    const about = doc.querySelector('.about-section');
    if (about && !about.id) about.id = 'about';
    const upcoming = doc.querySelector('main .featured-card')?.closest('section');
    if (upcoming && !upcoming.id) upcoming.id = 'next-talk';
    const form = doc.querySelector('iframe[src*="docs.google.com/forms"]')?.closest('section');
    if (form && !form.id) form.id = 'propose';
}

/* Scrolls to #anchor targets (from search results), expanding talk cards and flashing a highlight */
/* `onLoad`: the page was opened with this #hash, so jump straight there (no visible scroll from the top) */
function revealHashTarget(onLoad = false) {
    const id = decodeURIComponent(location.hash.slice(1));
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;

    // Skip the scroll-reveal fade so the target is visible while it's highlighted
    target.classList.remove('reveal', 'is-visible');

    if (target.classList.contains('event-card') && !target.classList.contains('expanded')) {
        target.classList.add('expanded');
        target.querySelector('.event-summary')?.setAttribute('aria-expanded', 'true');
    }
    // Glow a card, not a whole section (sections glow their main card, if they have one)
    const glow = target.matches('.event-card, .member-card, .gallery-item')
        ? target : target.querySelector('.featured-card, .about-card');

    // Reload / back-forward: the browser restores the scroll position itself, so don't jump or glow
    if (onLoad && navigationType !== 'navigate') return;

    if (onLoad) {
        // Jump now, and again once web fonts have settled the layout (only if the visitor hasn't scrolled since)
        target.scrollIntoView({ behavior: 'instant', block: 'start' });
        const landedAt = window.scrollY;
        if (document.fonts) {
            document.fonts.ready.then(() => {
                if (Math.abs(window.scrollY - landedAt) < 4) target.scrollIntoView({ behavior: 'instant', block: 'start' });
            });
        }
    }

    // Let layout (fonts, the expanding drawer) settle before scrolling
    setTimeout(() => {
        if (!onLoad) target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
        if (!glow) return;
        glow.classList.remove('search-hit');
        void glow.offsetWidth; // restart the highlight if it already ran
        glow.classList.add('search-hit');
        glow.addEventListener('animationend', (e) => {
            if (e.animationName === 'searchHit') glow.classList.remove('search-hit');
        });
    }, 120);
}

/* The links and labels under a talk (slides, references, papers, profile, venue) so they're searchable */
function resourcesOf(card, page) {
    return [...card.querySelectorAll('.resource-links > a, .resource-links > span')].map(el => {
        const href = el.tagName === 'A' ? el.getAttribute('href') : null;
        return {
            label: cleanText(el),
            // resolve relative file paths against the page they came from
            href: href && !/^[a-z]+:/i.test(href) ? new URL(href, new URL(page, location.href)).href : href,
            download: el.hasAttribute('download'),
            newTab: el.getAttribute('target') === '_blank'
        };
    });
}

function buildEntriesFromDoc(doc, page) {
    const entries = [];
    const add = (e) => entries.push({ ...e, url: e.url || page });

    const pageTitle = cleanText(doc.querySelector('title')).replace(/\s*•.*$/, '');
    add({
        type: 'page',
        title: page === 'index.html' ? 'Home' : pageTitle,
        meta: page,
        body: doc.querySelector('meta[name="description"]')?.content || ''
    });

    if (page === 'events.html') {
        const upcoming = doc.querySelector('#next-talk .featured-card');
        if (upcoming) {
            add({
                type: 'upcoming',
                title: cleanText(upcoming.querySelector('.featured-title')),
                speaker: cleanText(upcoming.querySelector('.presenter-name')).replace(/^Speaker:\s*/i, '').replace(/\s*Profile$/, ''),
                meta: cleanText(upcoming.querySelector('.fa-calendar')?.parentElement),
                body: cleanText(upcoming.querySelector('.abstract-box')).replace(/^Abstract\s*/i, ''),
                resources: resourcesOf(upcoming, page),
                url: `${page}#next-talk`,
                boost: 3
            });
        }
        doc.querySelectorAll('.event-card').forEach(card => {
            const archived = !!card.closest('#archive-2024');
            const dateParts = [card.dataset.date, cleanText(card.querySelector('.event-date-badge'))].filter(Boolean);
            add({
                type: 'talk',
                title: cleanText(card.querySelector('.event-topic')),
                speaker: cleanText(card.querySelector('.event-speaker')),
                meta: [...new Set(dateParts)].join(' • ') + (archived ? ' • PANDA archive' : ''),
                body: cleanText(card.querySelector('.drawer-abstract')).replace(/^(Abstract|Background & Details):\s*/i, ''),
                tags: `${card.dataset.category || ''} ${card.dataset.keywords || ''}`, // keywords: extra search terms
                resources: resourcesOf(card, page),
                url: `${page}#${card.id}`
            });
        });
    }

    if (page === 'gallery.html') {
        doc.querySelectorAll('.gallery-item').forEach(item => add({
            type: 'photo',
            title: item.dataset.title || item.querySelector('img')?.alt || 'Photo',
            speaker: item.dataset.speaker || '',
            meta: item.dataset.date || '',
            body: item.dataset.venue || '',
            tags: item.dataset.keywords || '',
            url: `${page}#${item.id}`
        }));
    }

    if (page === 'contact.html') {
        doc.querySelectorAll('.member-card').forEach(card => add({
            type: 'person',
            title: cleanText(card.querySelector('.member-name')),
            meta: cleanText(card.querySelector('.member-responsibility')),
            body: cleanText(card.querySelector('.member-affiliation')),
            tags: 'coordinator organizer contact email',
            url: `${page}#${card.id}`
        }));
        if (doc.getElementById('propose')) {
            add({
                type: 'page',
                title: 'Propose a Talk / Paper Idea',
                meta: 'Speaker proposal form',
                body: 'Submit your talk proposal or paper idea via the Google Form.',
                tags: 'speaker present research submit',
                url: `${page}#propose`,
                boost: 2
            });
        }
    }

    if (page === 'index.html' && doc.getElementById('about')) {
        add({
            type: 'page',
            title: 'About IdoAI & Venue',
            meta: 'Tuesdays • 5:00 PM IST',
            body: cleanText(doc.querySelector('#about .about-main')).replace(/^About IdoAI\s*/, ''),
            tags: cleanText(doc.querySelector('#about .venue-box')),
            url: `${page}#about`
        });
    }

    return entries;
}

async function buildSearchIndex() {
    const here = currentPageName();
    const docs = await Promise.all(SEARCH_PAGES.map(async (page) => {
        if (page === here) return [page, document];
        try {
            const res = await fetch(page);
            if (!res.ok) return null;
            const doc = new DOMParser().parseFromString(await res.text(), 'text/html');
            assignSearchAnchors(doc);
            return [page, doc];
        } catch {
            return null; // e.g. file:// previews block fetch
        }
    }));

    return docs.filter(Boolean).flatMap(([page, doc]) => buildEntriesFromDoc(doc, page))
        .map(e => markCurrentPage(e, here)).map(prepareSearchEntry);
}

/* Results on the page being viewed are listed first. A talk also shown here (e.g. on Home) links to this copy. */
function markCurrentPage(e, here) {
    const [page, anchor] = e.url.split('#');
    if (page === here) return { ...e, here: true };
    if (anchor && document.getElementById(anchor)) return { ...e, here: true, url: `${here}#${anchor}` };
    return e;
}

/* Adds the normalized text, words and word stems the matcher works on */
function prepareSearchEntry(e) {
    const n = {
        title: normalizeText(e.title),
        speaker: normalizeText(e.speaker),
        meta: normalizeText(`${e.meta || ''} ${e.tags || ''}`),
        body: normalizeText(e.body),
        resources: normalizeText((e.resources || []).map(r => r.label).join(' · '))
    };
    const w = {}, s = {};
    for (const field of Object.keys(n)) {
        w[field] = searchWords(n[field]);
        s[field] = w[field].map(stemWord);
    }
    return { ...e, n, w, s };
}

/* --------------------------------------------------------------------------
   Matching. Each query word is tried, strongest first, as:
   exact text → same word family (imaging ≈ image ≈ imagery) → related term
   (medical ≈ clinical) → small typo (robtics ≈ robotics).
   Every word must match; if no result has them all, the closest are shown.
   -------------------------------------------------------------------------- */
const SEARCH_FIELDS = { title: 12, speaker: 10, resources: 9, meta: 5, body: 3 };
const SEARCH_STOPWORDS = new Set(['a', 'an', 'the', 'of', 'and', 'or', 'for', 'with', 'in', 'on', 'to', 'by', 'at', 'from', 'about']);
const SEARCH_RELATED = [
    ['medical', 'clinical', 'clinic', 'healthcare', 'health', 'diagnosis', 'diagnostic', 'radiology', 'radiologist', 'cancer'],
    ['imaging', 'image', 'imagery', 'ultrasound', 'radiology', 'computer vision', 'visual'],
    ['vision', 'computer vision', 'image', 'visual', 'detection', 'yolo'],
    ['ml', 'machine learning', 'deep learning', 'learning'],
    ['dl', 'deep learning', 'neural network', 'neural networks'],
    ['ai', 'artificial intelligence'],
    ['cv', 'computer vision'],
    ['gnn', 'graph neural network', 'graph machine learning', 'graph learning'],
    ['llm', 'language model', 'language models'],
    ['nlp', 'language model', 'natural language'],
    ['robot', 'robotic', 'robotics', 'manipulator', 'ros'],
    ['privacy', 'eavesdropping', 'adversaries', 'security', 'encryption'],
    ['finance', 'financial', 'fintech', 'esg', 'investing', 'investment', 'portfolio', 'asset', 'stock', 'stocks', 'market', 'markets', 'trading'],
    ['fairness', 'bias', 'biasness'],
    ['pruning', 'sparse', 'sparsity', 'lottery ticket', 'subnetworks'],
    ['behaviour', 'behavior', 'gesture', 'gaze', 'social'],
    ['talk', 'seminar', 'session', 'lecture'],
    ['slides', 'slide', 'presentation', 'pptx', 'ppt', 'deck'],
    ['references', 'reference', 'bibliography', 'reading list'],
    ['paper', 'papers', 'arxiv', 'publication', 'source material'],
    ['download', 'downloads', 'file', 'files']
];

function searchWords(text) {
    return text.split(/[^a-z0-9]+/).filter(Boolean);
}

/* Light suffix stripping so word families share a stem */
function stemWord(word) {
    if (word.length <= 3) return word;
    const rules = [['ational', 'ate'], ['ization', 'ize'], ['ations', 'ate'], ['ation', 'ate'], ['ings', ''], ['ing', ''],
        ['ies', 'y'], ['ied', 'y'], ['ery', ''], ['ity', ''], ['ment', ''], ['ers', ''], ['er', ''], ['ed', ''],
        ['es', ''], ['ly', ''], ['s', '']];
    for (const [suffix, replacement] of rules) {
        if (word.endsWith(suffix) && word.length - suffix.length >= 3) {
            word = word.slice(0, -suffix.length) + replacement;
            break;
        }
    }
    return word.length > 4 && word.endsWith('e') ? word.slice(0, -1) : word;
}

function stemsMatch(a, b) {
    return a === b || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));
}

/* Edit distance allowing insert / delete / substitute / swapped neighbours; stops early past `max` */
function editDistance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev2 = null;
    let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        const cur = [i];
        let rowMin = i;
        for (let j = 1; j <= b.length; j++) {
            let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1);
            cur[j] = v;
            rowMin = Math.min(rowMin, v);
        }
        if (rowMin > max) return max + 1;
        prev2 = prev;
        prev = cur;
    }
    return prev[b.length];
}

function escapeRegExp(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/* Whole words for short terms (so "ai" doesn't match "domain"), word starts for longer ones */
function containsTerm(text, term) {
    const t = escapeRegExp(term);
    return term.length <= 3
        ? new RegExp(`(^|[^a-z0-9])${t}([^a-z0-9]|$)`).test(text)
        : new RegExp(`(^|[^a-z0-9])${t}`).test(text);
}

function relatedTerms(token) {
    const stem = stemWord(token);
    const out = new Set();
    SEARCH_RELATED.forEach(group => {
        const inGroup = group.some(term => term === token || (!term.includes(' ') && stemsMatch(stemWord(term), stem)));
        if (inGroup) group.forEach(term => out.add(term));
    });
    out.delete(token);
    return [...out];
}

function prepareToken(t) {
    return { t, stem: stemWord(t), related: relatedTerms(t), maxTypos: t.length >= 8 ? 2 : t.length >= 4 ? 1 : 0 };
}

/* Typos are rarely in the first letters: whole words must share the first letter,
   word beginnings (still being typed) the first two */
function isTypoOf(t, word, k) {
    if (word.length < 3 || word[0] !== t[0]) return false;
    if (editDistance(t, word, k) <= k) return true;
    return word.length > t.length && word[1] === t[1]
        && (editDistance(t, word.slice(0, t.length), k) <= k || editDistance(t, word.slice(0, t.length + 1), k) <= k);
}

/* Kind of match, strongest first: exact text > word family > related term > typo */
const MATCH_TIER = { 1: 3, 0.7: 3, 0.85: 2, 0.5: 1, 0.45: 0 };

function matchTokenInEntry(entry, tok) {
    let best = null;
    let topTier = -1;
    let allHits = new Set(); // matched words for highlighting, from the strongest kind of match only
    for (const [field, weight] of Object.entries(SEARCH_FIELDS)) {
        const text = entry.n[field];
        if (!text) continue;
        const words = entry.w[field];
        let level = 0;
        let hits = [];

        if (tok.t.length <= 2 ? containsTerm(text, tok.t) : text.includes(tok.t)) {
            level = containsTerm(text, tok.t) ? 1 : 0.7;
            hits = [tok.t];
        } else {
            const family = tok.stem.length >= 3 ? words.filter((w, i) => stemsMatch(entry.s[field][i], tok.stem)) : [];
            const related = family.length ? [] : tok.related.filter(r => containsTerm(text, r));
            if (family.length) {
                level = 0.85;
                hits = family;
            } else if (related.length) {
                level = 0.5;
                hits = related;
            } else if (tok.maxTypos) {
                const typos = words.filter(w => isTypoOf(tok.t, w, tok.maxTypos));
                if (typos.length) {
                    level = 0.45;
                    hits = typos;
                }
            }
        }
        if (!level) continue;
        // Weaker kinds of match (e.g. a near-typo) aren't highlighted when a stronger one was found
        const tier = MATCH_TIER[level];
        if (tier > topTier) { topTier = tier; allHits = new Set(); }
        if (tier === topTier) hits.forEach(h => allHits.add(h));
        if (!best || weight * level > best.score) best = { score: weight * level };
    }
    return best && { score: best.score, hits: [...allHits] };
}

/* Query → prepared words (stopwords like "the" / "of" dropped unless that's all there is) */
function queryTokens(query) {
    let words = searchWords(normalizeText(query));
    const meaningful = words.filter(w => !SEARCH_STOPWORDS.has(w));
    if (meaningful.length) words = meaningful;
    return [...new Set(words)].map(prepareToken);
}

function searchEntries(index, query) {
    const tokens = queryTokens(query);
    if (!tokens.length) return { items: [], partial: false };

    const scored = index.map(entry => {
        const found = tokens.map(tok => matchTokenInEntry(entry, tok)).filter(Boolean);
        if (!found.length) return null;
        return {
            entry,
            matched: found.length,
            score: found.reduce((sum, m) => sum + m.score, 0) + (entry.boost || 0),
            hits: [...new Set(found.flatMap(m => m.hits))]
        };
    }).filter(Boolean);

    // Prefer results containing every word; otherwise fall back to the closest partial matches
    let pool = scored.filter(r => r.matched === tokens.length);
    const partial = !pool.length && scored.length > 0;
    if (partial) pool = scored.map(r => ({ ...r, score: r.score * (r.matched / tokens.length) }));

    // Matches on the current page come first; the rest stay grouped by type, strongest group first
    const groupBest = {};
    pool.forEach(r => { groupBest[r.entry.type] = Math.max(groupBest[r.entry.type] || 0, r.score); });
    const items = pool
        .sort((a, b) => (!!b.entry.here - !!a.entry.here)
            || (groupBest[b.entry.type] - groupBest[a.entry.type])
            || (SEARCH_TYPES[a.entry.type].order - SEARCH_TYPES[b.entry.type].order)
            || (b.score - a.score))
        .slice(0, 24)
        .map(r => ({ ...r.entry, hits: r.hits }));
    return { items, partial };
}

function fileIcon(res) {
    const s = `${res.label} ${res.href}`.toLowerCase();
    if (/\.pptx?\b|presentation|slides/.test(s) && !/\.pdf\b/.test(res.href.toLowerCase())) return 'fa-solid fa-file-powerpoint';
    if (/\.pdf\b|\(pdf\)/.test(s)) return 'fa-solid fa-file-pdf';
    if (/profile/.test(s)) return 'fa-solid fa-circle-user';
    return 'fa-solid fa-arrow-up-right-from-square';
}

function escapeHtml(s) {
    return s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function highlightMatches(text, terms) {
    const html = escapeHtml(text);
    if (!terms.length) return html;
    const pattern = [...terms].sort((a, b) => b.length - a.length)
        .map(t => t.length <= 3 ? `\\b${escapeRegExp(escapeHtml(t))}\\b` : escapeRegExp(escapeHtml(t))).join('|');
    return html.replace(new RegExp(`(${pattern})`, 'gi'), '<mark>$1</mark>');
}

/* A short excerpt of the body centred on the first matching word */
function matchSnippet(text, terms) {
    if (!text) return '';
    const lower = normalizeText(text);
    const hit = terms.map(t => lower.indexOf(t)).filter(i => i >= 0).sort((a, b) => a - b)[0];
    if (hit === undefined) return text.length > 140 ? text.slice(0, 140).trim() + '…' : text;
    // Window around the hit, snapped to whole words
    let start = Math.max(0, hit - 50);
    let end = Math.min(text.length, hit + 90);
    if (start > 0) { const sp = text.indexOf(' ', start); if (sp > -1 && sp < hit) start = sp + 1; }
    if (end < text.length) { const sp = text.lastIndexOf(' ', end); if (sp > hit) end = sp; }
    return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
}

/* Recent searches, kept only in this browser */
const SEARCH_HISTORY_KEY = 'idoai-search-history';
const SEARCH_HISTORY_MAX = 6;

function loadSearchHistory() {
    try {
        const saved = JSON.parse(localStorage.getItem(SEARCH_HISTORY_KEY));
        return Array.isArray(saved) ? saved.filter(q => typeof q === 'string').slice(0, SEARCH_HISTORY_MAX) : [];
    } catch {
        return [];
    }
}

function saveSearchHistory(list) {
    try {
        if (list.length) localStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(list));
        else localStorage.removeItem(SEARCH_HISTORY_KEY);
    } catch { /* storage blocked (private mode etc.): history just isn't kept */ }
}

function rememberSearch(query) {
    const q = query.trim().replace(/\s+/g, ' ');
    if (q.length < 2) return;
    const list = loadSearchHistory().filter(item => item.toLowerCase() !== q.toLowerCase());
    list.unshift(q);
    saveSearchHistory(list.slice(0, SEARCH_HISTORY_MAX));
}

function forgetSearch(query) {
    saveSearchHistory(loadSearchHistory().filter(item => item !== query));
}

function initSiteSearch() {
    const actions = document.querySelector('.nav-actions');
    if (!actions) return;

    const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

    // Header trigger is in each page's HTML (so the header never shifts on load); create it if missing
    let trigger = actions.querySelector('.search-trigger');
    if (!trigger) {
        trigger = document.createElement('button');
        trigger.type = 'button';
        trigger.className = 'search-trigger';
        trigger.setAttribute('aria-haspopup', 'dialog');
        trigger.innerHTML = `<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
            <span class="search-trigger-label">Search</span><kbd class="search-trigger-kbd"></kbd>`;
        actions.insertBefore(trigger, actions.firstChild);
    }
    trigger.setAttribute('aria-label', `Search the site (${isMac ? '⌘' : 'Ctrl'}+K)`);
    trigger.querySelector('.search-trigger-kbd').textContent = isMac ? '⌘K' : 'Ctrl K';

    const modal = document.createElement('div');
    modal.className = 'search-modal';
    modal.innerHTML = `
        <div class="search-panel" role="dialog" aria-modal="true" aria-label="Search IdoAI">
            <div class="search-field">
                <span class="search-field-icon" aria-hidden="true">
                    <i class="fa-solid fa-magnifying-glass"></i><span class="search-spinner"></span>
                </span>
                <input type="search" class="search-input-global" placeholder="Search talks, speakers, topics…"
                    autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false"
                    aria-controls="search-results" aria-autocomplete="list" aria-label="Search">
                <button type="button" class="search-close" aria-label="Close search"><kbd>Esc</kbd><i
                    class="fa-solid fa-xmark" aria-hidden="true"></i></button>
                <span class="search-progress" aria-hidden="true"></span>
            </div>
            <div class="search-sheet">
                <div class="search-body">
                    <span class="search-glow" aria-hidden="true"></span>
                    <div class="search-status" aria-live="polite"></div>
                    <ul id="search-results" class="search-results" role="listbox" aria-label="Search results"></ul>
                </div>
                <div class="search-footer" aria-hidden="true">
                    <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
                    <span><kbd>Enter</kbd> open</span>
                    <span><kbd>Esc</kbd> close</span>
                </div>
            </div>
        </div>`;
    document.body.appendChild(modal);

    const panel = modal.querySelector('.search-panel');
    const input = modal.querySelector('.search-input-global');
    const field = modal.querySelector('.search-field');
    const sheet = modal.querySelector('.search-sheet');
    const body = modal.querySelector('.search-body');
    const glow = modal.querySelector('.search-glow');
    const status = modal.querySelector('.search-status');
    const list = modal.querySelector('.search-results');
    const closeBtn = modal.querySelector('.search-close');

    let indexPromise = null;
    let indexReady = false;
    let results = [];
    let active = -1;
    let debounce = null;
    let lastFocused = null;
    let sheetAnim = null;
    let pointer = null; // last mouse position, measured inside the scrolling list

    // Phone bottom bar: the middle Search tab opens and closes the same panel
    const bottomNav = document.querySelector('.bottom-nav');
    const searchTab = bottomNav?.querySelector('.bottom-nav-search');
    function setTabOpen(open) {
        if (!searchTab) return;
        searchTab.classList.toggle('is-open', open);
        searchTab.setAttribute('aria-expanded', String(open));
    }

    const loadIndex = () => {
        if (!indexPromise) indexPromise = buildSearchIndex().then(index => { indexReady = true; return index; });
        return indexPromise;
    };

    function openSearch() {
        // Close the mobile menu first if it's open
        if (document.getElementById('nav-menu')?.classList.contains('open')) {
            document.getElementById('mobile-menu-toggle')?.click();
        }
        lastFocused = document.activeElement;
        input.value = '';
        renderIdle();
        modal.classList.add('open');
        document.body.classList.add('search-open');
        setTabOpen(true);
        setTimeout(() => input.focus(), 30);
        loadIndex();
    }

    function closeSearch() {
        modal.classList.remove('open');
        document.body.classList.remove('search-open');
        setTabOpen(false);
        input.setAttribute('aria-expanded', 'false');
        if (lastFocused) lastFocused.focus();
    }

    /* Swaps the sheet's content fluidly: rows that stay glide to their new place, new rows fade in,
       and the sheet eases to its new height */
    function morph(update) {
        if (prefersReducedMotion || isLiteMode || !modal.classList.contains('open')) {
            update();
            body.scrollTop = 0;
            placeGlow();
            return;
        }
        const keyed = () => list.querySelectorAll('[data-key]');
        const before = new Map([...keyed()].map(el =>
            [el.dataset.key, { top: el.getBoundingClientRect().top, opacity: getComputedStyle(el).opacity }]));
        const from = sheet.offsetHeight;
        sheetAnim?.cancel();
        update();
        body.scrollTop = 0;
        placeGlow();

        const timing = { duration: 380, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' };
        const kept = [...keyed()].filter(el => before.has(el.dataset.key));
        kept.forEach(el => el.classList.add('kept'));
        const tops = kept.map(el => el.getBoundingClientRect().top);
        const to = sheet.offsetHeight;
        kept.forEach((el, i) => {
            const old = before.get(el.dataset.key);
            if (old.top === tops[i] && old.opacity === '1') return;
            el.animate([{ transform: `translateY(${old.top - tops[i]}px)`, opacity: old.opacity }, { transform: 'none', opacity: 1 }], timing);
        });
        sheet.classList.toggle('resizing', from !== to);
        if (from === to) return;
        const anim = sheetAnim = sheet.animate([{ height: `${from}px` }, { height: `${to}px` }], timing);
        anim.onfinish = () => { if (sheetAnim === anim) sheet.classList.remove('resizing'); };
    }

    // Arrow keys move through results, or through recent searches when the box is empty
    const navigable = () => list.querySelectorAll('.search-result, .search-history-item:not(.removing)');

    /* One shared highlight flows between rows (liquidPill). It appears on the spot when none is showing. */
    let glowTop = 0;
    const glowPill = liquidPill((start, end, stretch) => {
        glowTop = start;
        glow.style.height = `${end - start}px`;
        glow.style.transform = `translateY(${start}px) scaleX(${1 - Math.min(0.015, stretch * 0.03)})`;
        lightGlow();
    });

    function placeGlow() {
        const item = navigable()[active];
        if (!item) { glow.classList.remove('on'); return; }
        let top = 0;
        for (let el = item; el && el !== body; el = el.offsetParent) top += el.offsetTop;
        const showing = getComputedStyle(glow).opacity > 0.1; // also true while it is still fading out
        const move = showing && !prefersReducedMotion && !isLiteMode ? glowPill.flow : glowPill.jump;
        move(top, top + item.offsetHeight);
        glow.classList.add('on');
    }

    /* Soft light inside the highlight, under the mouse */
    function lightGlow() {
        if (!pointer) return;
        glow.style.setProperty('--mx', `${pointer.x}px`);
        glow.style.setProperty('--my', `${pointer.y - glowTop}px`);
    }

    function setActive(i, scroll = true) {
        const items = navigable();
        items.forEach(el => el.classList.remove('active'));
        active = items.length ? (i + items.length) % items.length : -1;
        if (active >= 0) {
            items[active].classList.add('active');
            input.setAttribute('aria-activedescendant', items[active].id);
            if (scroll) items[active].scrollIntoView({ block: 'nearest' });
        } else {
            input.removeAttribute('aria-activedescendant');
        }
        placeGlow();
    }

    function clearActive() {
        navigable().forEach(el => el.classList.remove('active'));
        active = -1;
        input.removeAttribute('aria-activedescendant');
        placeGlow();
    }

    function historyHtml() {
        const history = loadSearchHistory();
        if (!history.length) return '';
        return `
            <li class="search-history">
                <div class="search-idle-head">
                    <span class="search-idle-title">Recent searches</span>
                    <button type="button" class="search-history-clear">Clear all</button>
                </div>
                <ul class="search-history-list">
                    ${history.map((q, i) => `
                        <li class="search-history-item" id="search-hist-${i}" role="option" data-query="${escapeHtml(q)}" style="--i:${i}">
                            <button type="button" class="search-history-run" tabindex="-1">
                                <i class="fa-solid fa-clock-rotate-left" aria-hidden="true"></i><span>${escapeHtml(q)}</span>
                            </button>
                            <button type="button" class="search-history-remove" aria-label="Remove “${escapeHtml(q)}” from recent searches">
                                <i class="fa-solid fa-xmark" aria-hidden="true"></i>
                            </button>
                        </li>`).join('')}
                </ul>
            </li>`;
    }

    function runQuery(q) {
        input.value = q;
        runSearch();
        input.focus();
    }

    /* Slide one recent search out, then drop it (and the section, once empty) */
    function removeHistoryItem(item) {
        forgetSearch(item.dataset.query);
        item.classList.add('removing');
        setTimeout(() => {
            const section = item.closest('.search-history');
            item.remove();
            if (section && !section.querySelector('.search-history-item')) section.remove();
            const left = navigable().length;
            if (active >= 0 || !left) setActive(Math.min(active, left - 1));
        }, prefersReducedMotion ? 0 : 250);
    }

    function clearHistory(section) {
        saveSearchHistory([]);
        section.classList.add('clearing');
        setTimeout(() => { section.remove(); setActive(-1); }, prefersReducedMotion ? 0 : 200);
    }

    function renderIdle() {
        results = [];
        active = -1;
        field.classList.remove('is-searching');
        input.setAttribute('aria-expanded', 'false');
        input.removeAttribute('aria-activedescendant');
        morph(() => {
            status.textContent = '';
            list.innerHTML = `
            ${historyHtml()}
            <li class="search-idle">
                <div class="search-idle-title">Try searching for</div>
                <div class="search-chips">
                    ${SEARCH_SUGGESTIONS.map((s, i) => `<button type="button" class="search-chip" style="--i:${i}">${s}</button>`).join('')}
                </div>
                <div class="search-idle-title">Jump to</div>
                <div class="search-chips">
                    <a class="search-chip" style="--i:5" href="events.html#next-talk"><i class="fa-solid fa-bolt"></i> Latest talk</a>
                    <a class="search-chip" style="--i:6" href="events.html#inaugural-2025"><i class="fa-solid fa-flag-checkered"></i> Inaugural event</a>
                    <a class="search-chip" style="--i:7" href="events.html#archive-2024"><i class="fa-solid fa-box-archive"></i> 2024 archive</a>
                    <a class="search-chip" style="--i:8" href="contact.html#propose"><i class="fa-solid fa-paper-plane"></i> Propose a talk</a>
                </div>
            </li>`;
        });
        list.querySelectorAll('button.search-chip').forEach(chip => chip.addEventListener('click', () => runQuery(chip.textContent)));
    }

    function renderSkeleton() {
        if (list.querySelector('.search-skeleton')) return;
        morph(() => {
            status.textContent = '';
            list.innerHTML = Array.from({ length: 3 }, () => `
            <li class="search-skeleton" aria-hidden="true">
                <span class="sk sk-icon"></span>
                <span class="sk-lines"><span class="sk sk-line"></span><span class="sk sk-line short"></span></span>
            </li>`).join('');
        });
    }

    function render(query, partial) {
        input.setAttribute('aria-expanded', String(results.length > 0));

        if (!results.length) {
            status.textContent = 'No results';
            list.innerHTML = `
                <li class="search-empty" data-key="empty">
                    <span class="search-empty-icon"><i class="fa-regular fa-face-meh-blank"></i></span>
                    <div>No results for “<strong>${escapeHtml(query)}</strong>”</div>
                    <p>Try a speaker name, a topic like “vision”, or a year.</p>
                </li>`;
            return;
        }

        const count = `${results.length} result${results.length === 1 ? '' : 's'}`;
        status.textContent = partial ? `No result has every word. Showing the closest ${count}` : count;
        let html = '';
        let lastType = null;
        results.forEach((r, i) => {
            const tokens = r.hits;
            const group = r.here ? 'here' : r.type;
            if (group !== lastType) {
                html += `<li class="search-group" role="presentation" data-key="group-${group}" style="--i:${i}">${r.here ? 'On this page' : SEARCH_TYPES[r.type].label}</li>`;
                lastType = group;
            }
            const meta = [r.speaker, r.meta].filter(Boolean)
                .map(m => highlightMatches(m, tokens)).join(' <span class="dot">•</span> ');
            // Files and links under the talk that match the search (e.g. "slides") become direct download chips
            const files = (r.resources || [])
                .filter(res => res.href && tokens.some(t => containsTerm(normalizeText(res.label), t)))
                .slice(0, 3);
            const filesHtml = files.length ? `
                <div class="search-result-files">
                    ${files.map(res => `
                        <a class="search-file" href="${escapeHtml(res.href)}"${res.download ? ' download' : ''}${res.newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>
                            <i class="${fileIcon(res)}" aria-hidden="true"></i><span>${highlightMatches(res.label, tokens)}</span>
                        </a>`).join('')}
                </div>` : '';
            html += `
                <li class="search-result type-${r.type}" id="search-opt-${i}" role="option" data-key="${escapeHtml(r.url)}" style="--i:${i}">
                    <a href="${r.url}" tabindex="-1">
                        <span class="search-result-icon"><i class="fa-solid ${SEARCH_TYPES[r.type].icon}"></i></span>
                        <span class="search-result-text">
                            <span class="search-result-title">${highlightMatches(r.title, tokens)}</span>
                            ${meta ? `<span class="search-result-meta">${meta}</span>` : ''}
                            ${r.body ? `<span class="search-result-snippet">${highlightMatches(matchSnippet(r.body, tokens), tokens)}</span>` : ''}
                        </span>
                        <i class="fa-solid fa-arrow-right search-result-go" aria-hidden="true"></i>
                    </a>${filesHtml}
                </li>`;
        });
        list.innerHTML = html;
        setActive(0);
    }

    function runSearch() {
        const query = input.value.trim();
        clearTimeout(debounce);
        if (!query) { renderIdle(); return; }

        // Spinner, sweeping bar and skeleton rows only while the index loads; after that results are immediate
        if (!indexReady) {
            field.classList.add('is-searching');
            renderSkeleton();
        }

        debounce = setTimeout(async () => {
            const index = await loadIndex();
            if (input.value.trim() !== query) return; // a newer keystroke took over
            const { items, partial } = searchEntries(index, query);
            results = items;
            field.classList.remove('is-searching');
            morph(() => render(query, partial));
        }, 60);
    }

    function go(link) {
        const url = new URL(link.href, location.href);
        const samePage = url.pathname === location.pathname
            || (url.pathname.split('/').pop() === currentPageName());
        if (input.value.trim()) rememberSearch(input.value);
        closeSearch();
        if (samePage && url.hash) {
            if (location.hash === url.hash) revealHashTarget();
            else location.hash = url.hash;
        } else {
            location.href = link.href;
        }
    }

    trigger.addEventListener('click', openSearch);
    trigger.addEventListener('mouseenter', loadIndex, { once: true }); // warm the index before the click
    if (searchTab) {
        searchTab.addEventListener('click', () => (modal.classList.contains('open') ? closeSearch() : openSearch()));
        searchTab.addEventListener('touchstart', loadIndex, { once: true, passive: true });
        // With search open, tapping the current page's tab just closes search (no reload)
        bottomNav.addEventListener('click', (e) => {
            if (modal.classList.contains('open') && e.target.closest('.bottom-nav-item.is-active')) {
                e.preventDefault();
                closeSearch();
            }
        });
    }
    closeBtn.addEventListener('click', closeSearch);
    modal.addEventListener('mousedown', (e) => { if (e.target === modal) closeSearch(); });
    input.addEventListener('input', runSearch);
    window.addEventListener('resize', placeGlow);

    // The highlight follows the mouse and goes out once it is off the rows. The short wait lets it
    // glide across the gap between two rows. Touch is ignored, so a tap leaves no highlight behind.
    let clearTimer = null;
    const clearSoon = () => { clearTimeout(clearTimer); clearTimer = setTimeout(clearActive, 90); };
    sheet.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const i = [...navigable()].indexOf(e.target.closest('.search-result, .search-history-item'));
        if (i < 0) { if (active >= 0) clearSoon(); return; }
        clearTimeout(clearTimer);
        if (active !== i) setActive(i, false);
    });
    sheet.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') clearSoon(); });

    // Liquid light: the rim of the bar and sheet catches light near the mouse. The position is set on
    // the rim itself, so moving the mouse never restyles the results.
    if (!prefersReducedMotion && !isLiteMode) {
        [field, sheet].forEach(glass => {
            const rim = document.createElement('span');
            rim.className = 'search-rim';
            glass.appendChild(rim);
            glass.addEventListener('pointermove', (e) => {
                if (e.pointerType !== 'mouse') return;
                const box = glass.getBoundingClientRect();
                const x = e.clientX - box.left;
                const y = e.clientY - box.top;
                if (glass === sheet) {
                    pointer = { x: x - glow.offsetLeft, y: y + body.scrollTop };
                    lightGlow();
                }
                rim.style.setProperty('--mx', `${x}px`);
                rim.style.setProperty('--my', `${y}px`);
            });
        });
        sheet.addEventListener('pointerleave', () => { pointer = null; });
    }

    list.addEventListener('click', (e) => {
        const removeBtn = e.target.closest('.search-history-remove');
        if (removeBtn) {
            removeHistoryItem(removeBtn.closest('.search-history-item'));
            input.focus();
            return;
        }
        const clearBtn = e.target.closest('.search-history-clear');
        if (clearBtn) {
            clearHistory(clearBtn.closest('.search-history'));
            input.focus();
            return;
        }
        const historyItem = e.target.closest('.search-history-item');
        if (historyItem) {
            runQuery(historyItem.dataset.query);
            return;
        }
        // File chips download / open directly (default link behaviour); just remember the search
        if (e.target.closest('.search-file')) {
            if (input.value.trim()) rememberSearch(input.value);
            return;
        }
        const link = e.target.closest('a');
        if (!link) return;
        e.preventDefault();
        go(link);
    });

    input.addEventListener('keydown', (e) => {
        clearTimeout(clearTimer);
        const current = navigable()[active];
        if (e.key === 'ArrowDown') { e.preventDefault(); setActive(active + 1); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(active < 0 ? -1 : active - 1); }
        else if (e.key === 'Enter') {
            if (current?.classList.contains('search-history-item')) {
                e.preventDefault();
                runQuery(current.dataset.query);
                return;
            }
            // Nothing highlighted (the mouse moved away): Enter still opens the top result
            const link = (current || list.querySelector('.search-result'))?.querySelector('a');
            if (link) { e.preventDefault(); go(link); }
        } else if (e.key === 'Delete' && current?.classList.contains('search-history-item')) {
            e.preventDefault();
            removeHistoryItem(current); // Delete key removes the highlighted recent search
        }
    });

    // Keep Tab inside the dialog
    panel.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab') return;
        const focusables = [input, ...panel.querySelectorAll('.search-history-clear, .search-history-remove, .search-chip, .search-file'), closeBtn];
        const i = focusables.indexOf(document.activeElement);
        e.preventDefault();
        focusables[(i + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length].focus();
    });

    document.addEventListener('keydown', (e) => {
        const el = document.activeElement;
        const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName) || el?.isContentEditable;
        const isOpen = modal.classList.contains('open');
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            isOpen ? closeSearch() : openSearch();
        } else if (e.key === '/' && !typing && !isOpen) {
            e.preventDefault();
            openSearch();
        } else if (e.key === 'Escape' && isOpen) {
            closeSearch();
        }
    });
}

/* ==========================================================================
   10b. Home Hero Top-Right Neural Graph Illustration
   Calm, theme-aware network anchored in the top-right corner of the Home hero.
   Pauses off-screen and draws a crisp static frame in lite / reduced-motion mode.
   ========================================================================== */
function initHeroNetwork() {
    const canvas = document.querySelector('.hero-network');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const host = canvas.parentElement;
    if (!ctx || !host) return;

    // Curated node positions (x, y in 0..1), including off-edge anchors (>1 or <0)
    // so edges extend continuously beyond the top and right edges of the viewport
    const anchors = [
        { x: 0.86, y: 0.16, hub: true, accent: 0 },
        { x: 0.72, y: 0.26, hub: true, accent: 1 },
        { x: 0.90, y: 0.36, hub: false, accent: 2 },
        { x: 0.58, y: 0.16, hub: false, accent: 1 },
        { x: 0.52, y: 0.32, hub: true, accent: 0 },
        { x: 0.78, y: 0.44, hub: true, accent: 2 },
        { x: 0.92, y: 0.54, hub: false, accent: 0 },
        { x: 0.64, y: 0.50, hub: false, accent: 1 },
        { x: 0.40, y: 0.22, hub: false, accent: 2 },
        { x: 0.36, y: 0.40, hub: false, accent: 1 },
        { x: 0.48, y: 0.58, hub: true, accent: 1 },
        { x: 0.70, y: 0.68, hub: false, accent: 0 },
        { x: 0.86, y: 0.70, hub: false, accent: 1 },
        { x: 0.58, y: 0.77, hub: false, accent: 2 },
        { x: 0.28, y: 0.18, hub: false, accent: 0 },
        { x: 0.22, y: 0.35, hub: false, accent: 1 },
        { x: 0.33, y: 0.56, hub: false, accent: 0 },
        { x: 0.95, y: 0.20, hub: false, accent: 1 },
        { x: 0.76, y: 0.08, hub: false, accent: 2 },
        { x: 0.45, y: 0.09, hub: false, accent: 0 },
        { x: 0.82, y: 0.84, hub: false, accent: 2 },
        { x: 0.63, y: 0.36, hub: false, accent: 2 },
        // Off-edge boundary nodes (indices 22..28) extending past top & right edges
        { x: 1.07, y: 0.08, hub: false, accent: 0 },
        { x: 1.11, y: 0.28, hub: false, accent: 2 },
        { x: 1.08, y: 0.48, hub: false, accent: 1 },
        { x: 1.06, y: 0.66, hub: false, accent: 0 },
        { x: 0.90, y: -0.06, hub: false, accent: 1 },
        { x: 0.68, y: -0.07, hub: false, accent: 2 },
        { x: 0.46, y: -0.05, hub: false, accent: 0 },
        // Open inward endpoints (indices 29..40): edges fade out into the page without ending at a dot
        { x: 0.11, y: 0.11, hub: false, accent: 0, fade: true },
        { x: 0.09, y: 0.25, hub: false, accent: 1, fade: true },
        { x: 0.04, y: 0.37, hub: false, accent: 1, fade: true },
        { x: 0.09, y: 0.50, hub: false, accent: 0, fade: true },
        { x: 0.16, y: 0.66, hub: false, accent: 0, fade: true },
        { x: 0.27, y: 0.78, hub: false, accent: 1, fade: true },
        { x: 0.39, y: 0.80, hub: false, accent: 1, fade: true },
        { x: 0.48, y: 0.95, hub: false, accent: 2, fade: true },
        { x: 0.62, y: 0.97, hub: false, accent: 2, fade: true },
        { x: 0.79, y: 1.02, hub: false, accent: 2, fade: true },
        { x: 0.94, y: 0.99, hub: false, accent: 1, fade: true },
        { x: 0.25, y: 0.04, hub: false, accent: 0, fade: true }
    ];

    // Sparse, structured graph edges (first 58 are closed/off-edge; trailing edges fade into open space)
    const edges = [
        [0, 1], [0, 2], [0, 17], [0, 18], [0, 22], [0, 26],
        [1, 3], [1, 4], [1, 5], [1, 21],
        [2, 5], [2, 6], [2, 17], [2, 23],
        [3, 4], [3, 8], [3, 18], [3, 19], [3, 27],
        [4, 7], [4, 8], [4, 9], [4, 21],
        [5, 6], [5, 7], [5, 11], [5, 12], [5, 21], [5, 24],
        [6, 12], [6, 24], [6, 25],
        [7, 10], [7, 11], [7, 21],
        [8, 9], [8, 14], [8, 19],
        [9, 10], [9, 15], [9, 16],
        [10, 11], [10, 13], [10, 16],
        [11, 12], [11, 13],
        [12, 20], [12, 25],
        [13, 20],
        [14, 15], [14, 19],
        [15, 16],
        [17, 22], [17, 23], [17, 26],
        [18, 26], [18, 27],
        [19, 27], [19, 28],
        // Open fading edges trailing inward toward page content
        [14, 29], [14, 30], [15, 31], [15, 32],
        [16, 33], [16, 34], [10, 35], [13, 36],
        [13, 37], [20, 38], [20, 39], [19, 40]
    ];
    const pulseEdgeCount = edges.findIndex(([i, j]) => anchors[i].fade || anchors[j].fade);

    const nodes = anchors.map((a, i) => ({
        ...a,
        phaseX: i * 1.37,
        phaseY: i * 2.11,
        speedX: 0.22 + (i % 5) * 0.045,
        speedY: 0.18 + (i % 4) * 0.05,
        ampX: a.hub ? 7 : 11,
        ampY: a.hub ? 6 : 10,
        ox: 0,
        oy: 0
    }));

    // 4 calm signal pulses gliding along internal edges
    const pulses = [0, 1, 2, 3].map((k) => ({
        edgeIdx: (k * 9 + 3) % pulseEdgeCount,
        t: k * 0.27,
        speed: 0.19 + k * 0.025,
        reverse: k % 2 === 1
    }));

    const hero = canvas.closest('.hero-section');
    const pointer = { x: 0, y: 0, tx: 0, ty: 0, active: false, strength: 0 };
    const scrollState = { target: 0, smooth: 0, lastY: window.scrollY, impulse: 0 };

    let width = 0;
    let height = 0;
    let dpr = 1;
    let rafId = null;
    let running = false;
    let visible = true;
    let simTime = 0;
    let lastTs = 0;

    function getPalette() {
        const light = document.documentElement.getAttribute('data-theme') === 'light';
        if (light) {
            return {
                edge: 'rgba(59, 50, 196, 0.16)',
                edgeActive: 'rgba(192, 83, 26, 0.36)',
                hoverLine: 'rgba(192, 83, 26, 0.28)',
                ring: 'rgba(36, 27, 58, 0.08)',
                accents: ['rgba(192, 83, 26, 0.85)', 'rgba(59, 50, 196, 0.82)', 'rgba(138, 74, 140, 0.78)']
            };
        }
        return {
            edge: 'rgba(168, 162, 255, 0.16)',
            edgeActive: 'rgba(245, 166, 91, 0.38)',
            hoverLine: 'rgba(245, 166, 91, 0.3)',
            ring: 'rgba(251, 243, 225, 0.07)',
            accents: ['rgba(245, 166, 91, 0.88)', 'rgba(168, 162, 255, 0.85)', 'rgba(176, 90, 138, 0.82)']
        };
    }

    function resize() {
        const rect = host.getBoundingClientRect();
        width = Math.max(1, rect.width);
        height = Math.max(1, rect.height);
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!running) drawFrame(0);
    }

    function drawFrame(dt) {
        // Smooth scroll parallax + subtle speed boost while scrolling
        scrollState.target = Math.min(1.5, Math.max(0, window.scrollY / 320));
        const scrollEase = dt ? 1 - Math.exp(-dt * 5.5) : 1;
        scrollState.smooth += (scrollState.target - scrollState.smooth) * scrollEase;
        scrollState.impulse *= dt ? Math.exp(-dt * 3.5) : 0;

        const effectiveDt = dt * (1 + scrollState.impulse * 1.6);
        simTime += effectiveDt;
        const pal = getPalette();
        ctx.clearRect(0, 0, width, height);

        // Fixed 1:1 scale anchored to top-right so widening the window never stretches spacing
        const vw = window.innerWidth;
        const unit = vw <= 640 ? 360 : vw <= 768 ? 420 : 540;

        // Smooth pointer state for fluid hover reaction
        const targetStrength = pointer.active ? 1 : 0;
        const lerp = 1 - Math.exp(-dt * 8);
        pointer.strength += (targetStrength - pointer.strength) * (dt ? Math.min(1, dt * 4.5) : 0);
        pointer.x += (pointer.tx - pointer.x) * (dt ? lerp : 1);
        pointer.y += (pointer.ty - pointer.y) * (dt ? lerp : 1);

        // Faint orbital coordinate arcs sweeping past the top-right corner
        const cx = width - 0.09 * unit;
        const cy = 0.14 * unit;
        const baseR = unit * 0.44;
        ctx.save();
        ctx.strokeStyle = pal.ring;
        ctx.lineWidth = 1;
        [0.65, 1.05, 1.48].forEach((mult, idx) => {
            const rot = simTime * (idx % 2 === 0 ? 0.035 : -0.024)
                + scrollState.smooth * (idx % 2 === 0 ? 0.32 : -0.24)
                + idx * 1.1;
            ctx.beginPath();
            ctx.setLineDash(idx === 1 ? [5, 7] : [2, 6]);
            ctx.arc(cx, cy, baseR * mult, rot, rot + Math.PI * 1.35);
            ctx.stroke();
        });
        ctx.restore();

        // Update node coordinates with symmetric 1:1 layout, scroll depth sway, and hover parting
        const influenceR = 145;
        const pts = nodes.map((n) => {
            const rx = -(1 - n.x) * unit;
            const ry = n.y * unit;
            const angle = scrollState.smooth * (n.hub ? 0.045 : 0.085);
            const cosA = Math.cos(angle);
            const sinA = Math.sin(angle);
            const sx = width + (rx * cosA - ry * sinA);
            const sy = (rx * sinA + ry * cosA) - scrollState.smooth * (n.hub ? 12 : 24);

            const bx = sx + Math.sin(simTime * n.speedX + n.phaseX) * n.ampX;
            const by = sy + Math.cos(simTime * n.speedY + n.phaseY) * n.ampY;

            let targetOx = 0;
            let targetOy = 0;
            let boost = 0;
            if (pointer.strength > 0.01) {
                const dx = bx - pointer.x;
                const dy = by - pointer.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 0.5 && dist < influenceR) {
                    const falloff = Math.pow(1 - dist / influenceR, 2);
                    const push = falloff * 12 * pointer.strength;
                    targetOx = (dx / dist) * push;
                    targetOy = (dy / dist) * push;
                    boost = falloff * pointer.strength;
                }
            }
            const ease = dt ? 1 - Math.exp(-dt * 7) : 1;
            n.ox += (targetOx - n.ox) * ease;
            n.oy += (targetOy - n.oy) * ease;

            return { x: bx + n.ox, y: by + n.oy, node: n, boost };
        });

        // Draw edges (inward open edges fade cleanly to transparent without terminating at a node)
        edges.forEach(([i, j]) => {
            const a = pts[i];
            const b = pts[j];
            const edgeBoost = Math.max(a.boost, b.boost);
            const strokeColor = edgeBoost > 0.15 ? pal.edgeActive : pal.edge;
            ctx.lineWidth = edgeBoost > 0.15 ? 1.25 : 1;
            if (a.node.fade || b.node.fade) {
                const start = a.node.fade ? b : a;
                const tip = a.node.fade ? a : b;
                const grad = ctx.createLinearGradient(start.x, start.y, tip.x, tip.y);
                grad.addColorStop(0, strokeColor);
                grad.addColorStop(1, 'transparent');
                ctx.strokeStyle = grad;
            } else {
                ctx.strokeStyle = strokeColor;
            }
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
        });

        // Subtle filaments from hovered cursor to closest visible nodes
        if (pointer.strength > 0.02) {
            pts.forEach(({ x, y, node, boost }) => {
                if (node.fade || boost <= 0.03) return;
                ctx.save();
                ctx.globalAlpha = boost * 0.85;
                ctx.strokeStyle = pal.hoverLine;
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(pointer.x, pointer.y);
                ctx.lineTo(x, y);
                ctx.stroke();
                ctx.restore();
            });
        }

        // Draw calm traveling signal pulses
        pulses.forEach((p, idx) => {
            p.t += dt * p.speed;
            if (p.t >= 1) {
                p.t = 0;
                p.edgeIdx = (p.edgeIdx + 5 + idx * 3) % pulseEdgeCount;
                p.reverse = !p.reverse;
            }
            const [aIdx, bIdx] = edges[p.edgeIdx];
            const from = p.reverse ? pts[bIdx] : pts[aIdx];
            const to = p.reverse ? pts[aIdx] : pts[bIdx];
            const px = from.x + (to.x - from.x) * p.t;
            const py = from.y + (to.y - from.y) * p.t;
            const colorIdx = idx % 3;

            // Subtle trailing tail along the edge
            const tailT = Math.max(0, p.t - 0.22);
            const tx = from.x + (to.x - from.x) * tailT;
            const ty = from.y + (to.y - from.y) * tailT;
            const grad = ctx.createLinearGradient(tx, ty, px, py);
            grad.addColorStop(0, 'transparent');
            grad.addColorStop(1, pal.accents[colorIdx]);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(px, py);
            ctx.stroke();

            ctx.fillStyle = pal.accents[colorIdx];
            ctx.beginPath();
            ctx.arc(px, py, 2.1, 0, Math.PI * 2);
            ctx.fill();
        });

        // Draw simple, crisp nodes (skip open-tail endpoints)
        pts.forEach(({ x, y, node, boost }) => {
            if (node.fade) return;
            ctx.fillStyle = pal.accents[node.accent];
            ctx.beginPath();
            ctx.arc(x, y, (node.hub ? 2.9 : 2) + boost * 1.1, 0, Math.PI * 2);
            ctx.fill();
        });
    }

    if (hero) {
        hero.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse' || prefersReducedMotion || isLiteMode) return;
            const rect = host.getBoundingClientRect();
            pointer.tx = e.clientX - rect.left;
            pointer.ty = e.clientY - rect.top;
            if (!pointer.active) {
                pointer.x = pointer.tx;
                pointer.y = pointer.ty;
                pointer.active = true;
            }
        });
        hero.addEventListener('pointerleave', () => {
            pointer.active = false;
        });
    }

    function loop(ts) {
        if (!running) return;
        const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
        lastTs = ts;
        // Rests while search is open: redrawing under the blurred glass would make search stutter
        if (!document.body.classList.contains('search-open')) drawFrame(dt);
        rafId = requestAnimationFrame(loop);
    }

    function updatePlayback() {
        const shouldRun = !prefersReducedMotion && !isLiteMode && visible && !document.hidden;
        if (shouldRun === running) return;
        running = shouldRun;
        if (running) {
            lastTs = 0;
            rafId = requestAnimationFrame(loop);
        } else {
            cancelAnimationFrame(rafId);
            rafId = null;
            drawFrame(0);
        }
    }

    resize();
    if ('ResizeObserver' in window) {
        new ResizeObserver(resize).observe(host);
    } else {
        window.addEventListener('resize', resize);
    }

    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            updatePlayback();
        }, { threshold: 0.05 }).observe(host);
    }

    window.addEventListener('scroll', () => {
        if (!running) return;
        const y = window.scrollY;
        const dy = Math.abs(y - scrollState.lastY);
        scrollState.lastY = y;
        scrollState.impulse = Math.min(0.85, scrollState.impulse + dy * 0.0035);
    }, { passive: true });

    document.addEventListener('visibilitychange', updatePlayback);
    new MutationObserver(() => { if (!running) drawFrame(0); })
        .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

    updatePlayback();
}

/* ==========================================================================
   11. Home: Recent Talks Carousel
   Centred slides with the neighbours peeking in, looping and auto-advancing every
   CAROUSEL_DELAY ms. It pauses while someone is reading (mouse over a slide's text, text
   selected, keyboard focus on a slide), while dragging, while the tab is hidden and while the
   carousel is scrolled out of view. The pause button stops it; visitors who prefer reduced
   motion start with it stopped. Slides change by arrows, dots, arrow keys, dragging / swiping,
   and trackpad two-finger swipes.
   ========================================================================== */
const CAROUSEL_DELAY = 7000;

function initTalkCarousel() {
    const root = document.querySelector('.talk-carousel');
    if (!root) return;
    const viewport = root.querySelector('.talk-carousel-viewport');
    const track = root.querySelector('.talk-carousel-track');
    const slides = [...root.querySelectorAll('.talk-slide')];
    const dotsWrap = root.querySelector('.talk-carousel-dots');
    const toggleBtn = root.querySelector('[data-carousel="toggle"]');
    const n = slides.length;
    if (!n) return;

    root.style.setProperty('--carousel-delay', `${CAROUSEL_DELAY}ms`);

    let current = 0;
    let stopped = false;          // by the pause button
    const holds = new Set();      // short pauses: 'reading', 'select', 'focus', 'drag', 'hidden', 'offscreen'
    let timer = null;
    let startedAt = 0;
    let remaining = CAROUSEL_DELAY;

    const dots = slides.map((slide, i) => {
        const title = cleanText(slide.querySelector('.talk-slide-title'));
        slide.setAttribute('aria-label', `${i + 1} of ${n}: ${title}`);
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'talk-carousel-dot';
        dot.setAttribute('aria-label', `Show talk ${i + 1}: ${title}`);
        dot.innerHTML = '<span class="talk-carousel-dot-fill"></span>';
        dot.addEventListener('click', () => goTo(i));
        dotsWrap.appendChild(dot);
        return dot;
    });

    // Position of slide i relative to the current one, on whichever side is nearer.
    // The slide straight opposite (even counts) stays on the side it was already on.
    function offsetOf(i, prev) {
        let d = ((i - current) % n + n) % n;
        if (d > n / 2 || (d === n / 2 && prev < 0)) d -= n;
        return d;
    }

    function render(instant = false) {
        slides.forEach((slide, i) => {
            const prev = Number(slide.dataset.offset || 0);
            const off = offsetOf(i, prev);
            // A slide wrapping round to the far side jumps there rather than sweeping across
            slide.classList.toggle('no-move', instant || Math.abs(off - prev) > 1);
            slide.dataset.offset = off;
            slide.style.setProperty('--offset', off);
            slide.classList.toggle('is-active', off === 0);
            slide.classList.toggle('is-away', Math.abs(off) > 1);
            slide.setAttribute('aria-hidden', String(off !== 0));
            slide.querySelector('.talk-slide-content').inert = off !== 0;
        });
        dots.forEach((dot, i) => {
            dot.classList.toggle('is-active', i === current);
            dot.setAttribute('aria-current', String(i === current));
        });
    }

    function schedule() {
        clearTimeout(timer);
        timer = null;
        root.classList.toggle('is-stopped', stopped);
        root.classList.toggle('is-held', !stopped && holds.size > 0);
        // Screen readers hear slide changes the visitor makes, not the automatic ones
        track.setAttribute('aria-live', stopped || holds.size ? 'polite' : 'off');
        if (stopped || holds.size) return;
        startedAt = performance.now();
        timer = setTimeout(() => goTo(current + 1), remaining);
    }

    function goTo(i) {
        current = ((i % n) + n) % n;
        render();
        remaining = CAROUSEL_DELAY;
        schedule();
    }

    // Pause / resume for one reason, keeping the time left on the current slide
    function hold(reason, on) {
        if (on === holds.has(reason)) return;
        if (on) {
            if (timer) remaining = Math.max(0, remaining - (performance.now() - startedAt));
            holds.add(reason);
        } else {
            holds.delete(reason);
        }
        schedule();
    }

    function setStopped(value) {
        stopped = value;
        const label = value ? 'Resume auto-play' : 'Pause auto-play';
        toggleBtn.setAttribute('aria-label', label);
        toggleBtn.setAttribute('data-tooltip', label);
        toggleBtn.innerHTML = `<i class="fa-solid ${value ? 'fa-play' : 'fa-pause'}" aria-hidden="true"></i>`;
        remaining = CAROUSEL_DELAY; // the progress bar restarts from empty
        schedule();
    }

    root.querySelector('[data-carousel="prev"]').addEventListener('click', () => goTo(current - 1));
    root.querySelector('[data-carousel="next"]').addEventListener('click', () => goTo(current + 1));
    toggleBtn.addEventListener('click', () => setStopped(!stopped));

    // A click on a peeking neighbour brings it to the centre
    slides.forEach((slide, i) => slide.addEventListener('click', (e) => {
        if (slide.classList.contains('is-active')) return;
        e.preventDefault();
        goTo(i);
    }));

    root.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowLeft') goTo(current - 1);
        else if (e.key === 'ArrowRight') goTo(current + 1);
    });

    // Drag / swipe: the slides follow the finger (or mouse) and settle on the nearest talk.
    // Touch works anywhere on the card; the mouse drags from the photo or a neighbour, so the
    // text stays selectable. Mostly-vertical moves are left to the browser, so the page still
    // scrolls (touch-action: pan-y).
    let drag = null;
    let suppressClick = false;

    viewport.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        if (e.pointerType === 'mouse') {
            if (e.target.closest('.talk-slide.is-active .talk-slide-content')) return;
            e.preventDefault(); // no ghost image drag or text selection while dragging
        }
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, moving: false };
    });

    viewport.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.moving) {
            if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
            if (Math.abs(dy) > Math.abs(dx)) { drag = null; return; } // a scroll, not a swipe
            drag.moving = true;
            viewport.setPointerCapture(e.pointerId);
            root.classList.add('is-dragging');
            hold('drag', true);
        }
        drag.dx = dx;
        track.style.transform = `translateX(${dx}px)`;
    });

    function endDrag(e) {
        if (!drag || e.pointerId !== drag.id) return;
        const { dx, t, moving } = drag;
        drag = null;
        if (!moving) return;
        root.classList.remove('is-dragging');
        track.style.transform = ''; // eases back in step with the slides
        // A short, quick flick counts as well as a long drag
        const flick = Math.abs(dx) > 30 && performance.now() - t < 300;
        if (e.type === 'pointerup' && (Math.abs(dx) > track.offsetWidth * 0.15 || flick)) {
            goTo(current + (dx < 0 ? 1 : -1));
        }
        hold('drag', false);
        // The click that ends a mouse drag shouldn't open a link or pick a neighbour
        suppressClick = true;
        setTimeout(() => { suppressClick = false; }, 0);
    }
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('click', (e) => {
        if (!suppressClick) return;
        e.preventDefault();
        e.stopPropagation();
    }, true);

    // Trackpad two-finger swipes left / right: one gesture moves one talk. Mostly-vertical
    // wheel movement is ignored, so the page scrolls as usual.
    let wheelSum = 0;
    let wheelLocked = false;
    let wheelIdle;
    viewport.addEventListener('wheel', (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault(); // also stops the browser's swipe-to-go-back
        // The gesture (and its momentum) is over once the events stop for a moment
        clearTimeout(wheelIdle);
        wheelIdle = setTimeout(() => { wheelSum = 0; wheelLocked = false; }, 200);
        if (wheelLocked) return;
        wheelSum += e.deltaX * (e.deltaMode === 1 ? 16 : 1);
        if (Math.abs(wheelSum) > 50) {
            wheelLocked = true;
            goTo(current + (wheelSum > 0 ? 1 : -1));
        }
    }, { passive: false });

    // Reading pauses it: the mouse over the current slide's text, or text selected in a slide
    slides.forEach(slide => {
        const content = slide.querySelector('.talk-slide-content');
        content.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hold('reading', true); });
        content.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') hold('reading', false); });
    });
    document.addEventListener('selectionchange', () => {
        const sel = document.getSelection();
        hold('select', !!sel && !sel.isCollapsed && viewport.contains(sel.anchorNode));
    });

    viewport.addEventListener('focusin', () => hold('focus', true));
    viewport.addEventListener('focusout', (e) => {
        if (!viewport.contains(e.relatedTarget)) hold('focus', false);
    });
    document.addEventListener('visibilitychange', () => hold('hidden', document.hidden));
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => hold('offscreen', !entry.isIntersecting), { threshold: 0.25 })
            .observe(viewport);
    }

    render(true);
    if (prefersReducedMotion) setStopped(true);
    else schedule();
}
