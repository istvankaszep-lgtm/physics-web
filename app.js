/* ============================================================
   ⚛️ EVERYDAY PHYSICS - BROWSER CLIENT SCRIPT
   ============================================================ */

// State
let currentLang = 'en';
let originalTexts = new Map();
let currentLessonData = null;
let currentNasaArticles = [];
let isTranslating = false;
let nasaNewsLoaded = false;

// Locales mapping for multilingual date rendering
const LANG_LOCALES = {
    en: 'en-US',
    hu: 'hu-HU',
    de: 'de-DE',
    fr: 'fr-FR',
    es: 'es-ES',
    it: 'it-IT',
    ro: 'ro-RO',
    pl: 'pl-PL',
    ja: 'ja-JP',
    zh: 'zh-CN',
    ko: 'ko-KR',
    pt: 'pt-BR'
};

// ============================================================
// DATE & READING TIME HELPERS
// ============================================================
function getTodayString() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getDayOfYear() {
    const now = new Date();
    return Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
}

function updateFormattedDate(lang = 'en') {
    const locale = LANG_LOCALES[lang] || 'en-US';
    const options = { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' };
    const dateEl = document.getElementById('currentDate');
    if (dateEl) {
        dateEl.textContent = new Date().toLocaleDateString(locale, options);
    }
}

function updateReadingTime(htmlText) {
    const badge = document.getElementById('readingTimeBadge');
    if (!badge || !htmlText) return;
    const plain = htmlText.replace(/<[^>]+>/g, ' ').trim();
    const words = plain ? plain.split(/\s+/).length : 120;
    const mins = Math.max(1, Math.round(words / 180));
    badge.innerHTML = `<span data-i18n="read_time">⏱️ ${mins} min read</span>`;
}

// ============================================================
// THEME TOGGLE (COSMIC DARK / CLEAN LAB LIGHT)
// ============================================================
function setupThemeToggle() {
    const toggleBtn = document.getElementById('themeToggle');
    const savedTheme = localStorage.getItem('everyday_physics_theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);

    if (!toggleBtn) return;
    toggleBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('everyday_physics_theme', next);
    });
}

// ============================================================
// SCROLL PROGRESS BAR & SCROLL TO TOP
// ============================================================
function setupScrollFeatures() {
    const progressBar = document.getElementById('readingProgress');
    const scrollTopBtn = document.getElementById('scrollTopBtn');

    window.addEventListener('scroll', () => {
        const scrollTop = window.scrollY || document.documentElement.scrollTop;
        const docHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;

        if (progressBar && docHeight > 0) {
            const pct = Math.min(100, Math.max(0, (scrollTop / docHeight) * 100));
            progressBar.style.width = `${pct}%`;
        }

        if (scrollTopBtn) {
            if (scrollTop > 280) {
                scrollTopBtn.classList.add('visible');
            } else {
                scrollTopBtn.classList.remove('visible');
            }
        }
    }, { passive: true });

    if (scrollTopBtn) {
        scrollTopBtn.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
}

// ============================================================
// DATA FETCHING (SERVER-FIRST SO EVERY DEVICE GETS SAME LESSON)
// ============================================================
async function fetchDailyLesson() {
    const today = getTodayString();
    const cacheKey = 'everyday_physics_lesson_' + today;

    // 1. Fetch directly from the server first
    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);

        const res = await fetch('/api/lesson?t=' + Date.now(), { signal: controller.signal });
        clearTimeout(timeout);

        if (res.ok) {
            const json = await res.json();
            if (json && json.data && json.data.title) {
                try {
                    localStorage.setItem(cacheKey, JSON.stringify(json.data));
                } catch (e) {}
                return json.data;
            }
        }
    } catch (err) {
        console.warn('Server fetch error, falling back to local storage:', err.message);
    }

    // 2. Offline fallback from localStorage
    try {
        const cached = localStorage.getItem(cacheKey);
        if (cached) {
            const parsed = JSON.parse(cached);
            if (parsed && parsed.title && parsed.body) {
                return parsed;
            }
        }
    } catch (e) {}

    // 3. Built-in offline fallback
    const day = getDayOfYear();
    return {
        icon: "🍎",
        category: "Classical Mechanics",
        title: "Newton's First Law — The Principle of Inertia",
        lessonNumber: day + 1,
        body: `<p>Sir Isaac Newton's <strong>First Law of Motion</strong>, also known as the <strong>Law of Inertia</strong>, states: every object continues in its state of rest, or of uniform motion in a straight line, unless compelled to change that state by forces impressed upon it.</p>
<p>This means that maintaining motion requires <strong>no force at all</strong>! In our daily lives, sliding objects eventually stop only because invisible resistive forces — namely <strong>friction and air drag</strong> — continuously rob them of kinetic energy.</p>
<p>When a vehicle brakes abruptly, your body lurches forward: your inertia attempts to preserve your forward speed. This is why seatbelts are essential and life-saving!</p>`,
        funFact: "The true measure of inertia is mass: the greater an object's mass, the more resistant it is to acceleration. A 100,000-ton cargo vessel can take up to 8 kilometers to come to a complete halt after its engines stop!",
        project: {
            icon: "🪙",
            title: "The Obedient Coin (Inertia Experiment)",
            difficulty: "Easy (5 mins)",
            materials: ["1 drinking glass", "1 rigid index card or coaster", "1 coin"],
            steps: [
                "Place the rigid card horizontally over the top of the glass.",
                "Position the coin in the middle of the card, directly above the opening.",
                "Flick the card horizontally with a sharp, brisk finger snap.",
                "Watch: the card flies away, while the coin drops straight into the glass!"
            ],
            explanation: "The flick accelerates only the card. The coin's inertia keeps it stationary momentarily, and gravity pulls it straight down into the glass."
        }
    };
}

// ============================================================
// RENDER FUNCTIONS
// ============================================================
function renderLesson(data) {
    if (!data) return;
    document.getElementById('lessonIcon').textContent = data.icon || '⚡';
    document.getElementById('lessonCategory').textContent = data.category || 'Physics';
    document.getElementById('lessonTitle').textContent = data.title || 'Daily Lesson';
    document.getElementById('lessonNumber').textContent = `#${data.lessonNumber || (getDayOfYear() + 1)}`;
    document.getElementById('lessonBody').innerHTML = data.body || '';
    document.getElementById('funfactText').innerHTML = data.funFact || '';
    updateReadingTime(data.body || '');
}

function updateProjectProgress() {
    const steps = document.querySelectorAll('#projectSteps li');
    const total = steps.length;
    const done = document.querySelectorAll('#projectSteps li.completed').length;

    const textEl = document.getElementById('projectProgressText');
    const fillEl = document.getElementById('projectProgressFill');

    if (textEl) textEl.textContent = `${done} / ${total}`;
    if (fillEl) {
        const pct = total > 0 ? Math.round((done / total) * 100) : 0;
        fillEl.style.width = `${pct}%`;
    }
}

function renderProject(project) {
    if (!project) return;
    document.getElementById('projectIcon').textContent = project.icon || '🧪';
    document.getElementById('projectTitle').textContent = project.title || 'Daily Project';
    document.getElementById('projectDifficulty').textContent = project.difficulty || 'Easy';

    const materialsList = document.getElementById('projectMaterials');
    if (project.materials && Array.isArray(project.materials)) {
        materialsList.innerHTML = project.materials
            .map(m => `<li title="Click to toggle"><span>✦</span> <span>${escapeHtml(m)}</span></li>`)
            .join('');

        materialsList.querySelectorAll('li').forEach(item => {
            item.addEventListener('click', () => {
                item.classList.toggle('checked');
            });
        });
    }

    const stepsList = document.getElementById('projectSteps');
    if (project.steps && Array.isArray(project.steps)) {
        stepsList.innerHTML = project.steps
            .map(s => `<li>${escapeHtml(s)}</li>`)
            .join('');

        stepsList.querySelectorAll('li').forEach(stepItem => {
            stepItem.addEventListener('click', () => {
                stepItem.classList.toggle('completed');
                updateProjectProgress();
            });
        });
    }

    updateProjectProgress();
    document.getElementById('projectExplanation').innerHTML = project.explanation || '';
}

// ============================================================
// TRANSLATION SYSTEM
// ============================================================
function collectTranslatableElements() {
    const selectors = [
        '#lessonCategory', '#lessonTitle', '#lessonBody',
        '#funfactText', '#projectTitle', '#projectDifficulty',
        '#projectMaterials', '#projectSteps', '#projectExplanation',
        '.nasa-news-title', '.nasa-news-summary', '.nasa-news-link', '.nasa-featured-tag',
        '[data-i18n]'
    ];
    const elements = [];
    selectors.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
            if (!originalTexts.has(el)) {
                originalTexts.set(el, el.innerHTML);
            }
            elements.push(el);
        });
    });
    return elements;
}

async function translateSpecificElements(elements, targetLang) {
    if (!elements || elements.length === 0 || targetLang === 'en') return;

    elements.forEach(el => {
        if (!originalTexts.has(el)) {
            originalTexts.set(el, el.innerHTML);
        }
    });

    const textsToTranslate = elements.map(el => originalTexts.get(el) || el.innerHTML);

    const res = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            texts: textsToTranslate,
            targetLang: targetLang
        })
    });

    if (res.ok) {
        const data = await res.json();
        if (data.translated && Array.isArray(data.translated)) {
            elements.forEach((el, index) => {
                if (data.translated[index]) {
                    el.innerHTML = data.translated[index];
                }
            });
        }
    } else {
        throw new Error('Translation HTTP error');
    }
}

async function translatePage(targetLang) {
    // 1. Update date format & NASA dates immediately
    updateFormattedDate(targetLang);
    updateNasaDates(targetLang);

    // 2. Restore English originals immediately
    if (targetLang === 'en') {
        originalTexts.forEach((html, el) => {
            el.innerHTML = html;
        });
        currentLang = 'en';
        return;
    }

    if (isTranslating) return;
    isTranslating = true;

    const overlay = document.getElementById('translateOverlay');
    overlay.classList.add('visible');

    try {
        const elements = collectTranslatableElements();
        await translateSpecificElements(elements, targetLang);
        currentLang = targetLang;
    } catch (err) {
        console.error('Translation error:', err);
        showToast('Translation service unavailable. Please try again later.');
    } finally {
        isTranslating = false;
        overlay.classList.remove('visible');
    }
}

// ============================================================
// UI NAVIGATION & INTERACTIVITY
// ============================================================
function switchToTab(targetTab) {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(b => {
        const isActive = b.dataset.tab === targetTab;
        b.classList.toggle('active', isActive);
        b.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });

    document.querySelectorAll('.tab-content').forEach(tc => tc.classList.remove('active'));

    if (targetTab === 'lesson') {
        document.getElementById('lessonContent').classList.add('active');
    } else if (targetTab === 'project') {
        document.getElementById('projectContent').classList.add('active');
    } else if (targetTab === 'nasa') {
        document.getElementById('nasaContent').classList.add('active');
        loadNasaNewsOnce();
    }
}

function setupTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            switchToTab(btn.dataset.tab);
        });
    });

    const jumpBtn = document.getElementById('jumpToProjectBtn');
    if (jumpBtn) {
        jumpBtn.addEventListener('click', () => {
            switchToTab('project');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
}

function setupLanguageSelector() {
    const btn = document.getElementById('langBtn');
    const dropdown = document.getElementById('langDropdown');

    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = dropdown.classList.toggle('open');
        btn.classList.toggle('open', isOpen);
        btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    });

    document.addEventListener('click', () => {
        btn.classList.remove('open');
        dropdown.classList.remove('open');
        btn.setAttribute('aria-expanded', 'false');
    });

    dropdown.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    document.querySelectorAll('.lang-option').forEach(option => {
        option.addEventListener('click', async () => {
            const lang = option.dataset.lang;

            document.querySelectorAll('.lang-option').forEach(o => o.classList.remove('active'));
            option.classList.add('active');

            const label = option.querySelector('span:nth-child(2)')?.textContent || option.textContent.trim();
            document.getElementById('currentLang').textContent = label;
            btn.classList.remove('open');
            dropdown.classList.remove('open');
            btn.setAttribute('aria-expanded', 'false');

            await translatePage(lang);
        });
    });
}

function showToast(message) {
    const toast = document.getElementById('errorToast');
    const toastText = document.getElementById('toastText');
    if (!toast || !toastText) return;
    toastText.textContent = message;
    toast.classList.add('visible');
    setTimeout(() => {
        toast.classList.remove('visible');
    }, 4000);
}

// ============================================================
// INTERACTIVE COSMIC PARTICLE BACKGROUND
// ============================================================
function initParticles() {
    const canvas = document.getElementById('particleCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let particles = [];
    const mouse = { x: null, y: null };

    window.addEventListener('mousemove', (e) => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    }, { passive: true });

    window.addEventListener('mouseleave', () => {
        mouse.x = null;
        mouse.y = null;
    });

    function resize() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    function createParticles() {
        particles = [];
        const count = Math.min(75, Math.floor((canvas.width * canvas.height) / 16000));
        const colors = ['#5294ff', '#9b6bff', '#14e3b2', '#ff6b9d'];
        for (let i = 0; i < count; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                size: Math.random() * 2 + 0.8,
                speedX: (Math.random() - 0.5) * 0.35,
                speedY: (Math.random() - 0.5) * 0.35,
                opacity: Math.random() * 0.48 + 0.16,
                color: colors[Math.floor(Math.random() * colors.length)]
            });
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const isLight = document.documentElement.getAttribute('data-theme') === 'light';
        const lineColor = isLight ? '#2563eb' : '#5294ff';

        particles.forEach(p => {
            p.x += p.speedX;
            p.y += p.speedY;

            if (p.x < 0) p.x = canvas.width;
            if (p.x > canvas.width) p.x = 0;
            if (p.y < 0) p.y = canvas.height;
            if (p.y > canvas.height) p.y = 0;

            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = p.color;
            ctx.globalAlpha = isLight ? p.opacity * 0.65 : p.opacity;
            ctx.fill();

            // Subtle interactive connection to cursor
            if (mouse.x !== null && mouse.y !== null) {
                const mdx = p.x - mouse.x;
                const mdy = p.y - mouse.y;
                const mdist = Math.sqrt(mdx * mdx + mdy * mdy);
                if (mdist < 140) {
                    ctx.globalAlpha = (isLight ? 0.12 : 0.16) * (1 - mdist / 140);
                    ctx.strokeStyle = lineColor;
                    ctx.lineWidth = 0.8;
                    ctx.beginPath();
                    ctx.moveTo(p.x, p.y);
                    ctx.lineTo(mouse.x, mouse.y);
                    ctx.stroke();
                }
            }
        });

        ctx.lineWidth = 0.5;
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 110) {
                    ctx.globalAlpha = (isLight ? 0.045 : 0.06) * (1 - dist / 110);
                    ctx.strokeStyle = lineColor;
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                }
            }
        }

        ctx.globalAlpha = 1;
        requestAnimationFrame(animate);
    }

    resize();
    createParticles();
    animate();

    window.addEventListener('resize', () => {
        resize();
        createParticles();
    });
}

// ============================================================
// NASA NEWS LOADING & RENDERING
// ============================================================
function formatNasaDate(pubDate, lang = 'en') {
    if (!pubDate) return '';
    try {
        const d = new Date(pubDate);
        if (!isNaN(d.getTime())) {
            return d.toLocaleDateString(LANG_LOCALES[lang] || 'en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
        }
        return pubDate;
    } catch (e) {
        return pubDate;
    }
}

function updateNasaDates(lang) {
    document.querySelectorAll('.nasa-news-date[data-raw-date]').forEach(el => {
        const raw = el.getAttribute('data-raw-date');
        const formatted = formatNasaDate(raw, lang);
        if (formatted) {
            el.textContent = `📅 ${formatted}`;
        }
    });
}

async function fetchNasaNews(forceRefresh = false) {
    const loadingEl = document.getElementById('nasaLoading');
    const listEl = document.getElementById('nasaNewsList');
    const refreshBtn = document.getElementById('refreshNasaBtn');

    if (loadingEl && !forceRefresh) loadingEl.classList.remove('hidden');
    if (refreshBtn) refreshBtn.classList.add('spinning');

    try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 14000);

        const url = forceRefresh ? `/api/nasa-news?refresh=1&t=${Date.now()}` : '/api/nasa-news';
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timeout);

        if (res.ok) {
            const data = await res.json();
            if (data.success && data.articles && data.articles.length > 0) {
                currentNasaArticles = data.articles;
                renderNasaNews(data.articles);

                const countBadge = document.getElementById('nasaCountBadge');
                if (countBadge) countBadge.textContent = `${data.articles.length} stories`;

                // If user already chose another language, translate newly fetched NASA articles
                if (currentLang !== 'en') {
                    const nasaEls = Array.from(document.querySelectorAll('#nasaNewsList .nasa-news-title, #nasaNewsList .nasa-news-summary, #nasaNewsList .nasa-news-link, #nasaNewsList .nasa-featured-tag'));
                    await translateSpecificElements(nasaEls, currentLang).catch(() => {});
                }
            } else {
                listEl.innerHTML = '<div class="nasa-error">🛸 NASA news currently unavailable. Please try again later!</div>';
            }
        } else {
            listEl.innerHTML = '<div class="nasa-error">🛸 NASA news currently unavailable. Please try again later!</div>';
        }
    } catch (err) {
        console.error('NASA news fetch error:', err);
        if (!currentNasaArticles.length) {
            listEl.innerHTML = '<div class="nasa-error">🛸 Network error fetching NASA news. Check your connection!</div>';
        } else {
            showToast('Could not refresh NASA feed right now.');
        }
    } finally {
        if (loadingEl) loadingEl.classList.add('hidden');
        if (refreshBtn) refreshBtn.classList.remove('spinning');
    }
}

async function loadNasaNewsOnce() {
    if (nasaNewsLoaded) return;
    nasaNewsLoaded = true;
    await fetchNasaNews(false);
}

function setupNasaRefresh() {
    const refreshBtn = document.getElementById('refreshNasaBtn');
    if (!refreshBtn) return;
    refreshBtn.addEventListener('click', () => {
        nasaNewsLoaded = true;
        fetchNasaNews(true);
    });
}

function renderNasaNews(articles) {
    const listEl = document.getElementById('nasaNewsList');
    if (!listEl) return;

    // Clear old NASA original text entries so fresh ones re-register cleanly
    Array.from(originalTexts.keys()).forEach(el => {
        if (listEl.contains(el)) originalTexts.delete(el);
    });

    listEl.innerHTML = articles.map((article, idx) => {
        const isFeatured = idx === 0;
        const dateStr = formatNasaDate(article.pubDate, currentLang);
        const safeUrl = escapeHtml(article.link);

        const mediaHtml = article.image
            ? `<div class="nasa-image-wrap">
                   <div class="nasa-news-image" style="background-image: url('${escapeHtml(article.image)}')"></div>
                   ${isFeatured ? '<span class="nasa-featured-tag">Latest Highlight</span>' : ''}
               </div>`
            : `<div class="nasa-image-wrap">
                   <div class="nasa-fallback-cover">🛸</div>
                   ${isFeatured ? '<span class="nasa-featured-tag">Latest Highlight</span>' : ''}
               </div>`;

        return `
        <article class="nasa-news-card ${isFeatured ? 'featured' : ''}">
            ${mediaHtml}
            <div class="nasa-news-body">
                <div>
                    ${dateStr ? `<div class="nasa-news-date" data-raw-date="${escapeHtml(article.pubDate || '')}">📅 ${dateStr}</div>` : ''}
                    <h3 class="nasa-news-title">${escapeHtml(article.title)}</h3>
                    ${article.description ? `<p class="nasa-news-summary">${escapeHtml(article.description)}</p>` : ''}
                </div>
                <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" class="nasa-news-link">
                    Read on NASA.gov ↗
                </a>
            </div>
        </article>`;
    }).join('');
}

function escapeHtml(text) {
    if (!text) return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ============================================================
// APP INITIALIZATION
// ============================================================
async function initApp() {
    setupThemeToggle();
    setupScrollFeatures();
    updateFormattedDate('en');

    setupTabs();
    setupLanguageSelector();
    setupNasaRefresh();
    initParticles();

    const loadingOverlay = document.getElementById('loadingOverlay');

    try {
        currentLessonData = await fetchDailyLesson();
        renderLesson(currentLessonData);
        if (currentLessonData && currentLessonData.project) {
            renderProject(currentLessonData.project);
        }
        collectTranslatableElements();
    } catch (e) {
        console.error('Initialization error:', e);
    } finally {
        if (loadingOverlay) {
            loadingOverlay.classList.add('hidden');
            setTimeout(() => {
                loadingOverlay.style.display = 'none';
            }, 500);
        }
    }
}

document.addEventListener('DOMContentLoaded', initApp);
