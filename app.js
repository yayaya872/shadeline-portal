'use strict';

// When the site is embedded in an iframe (the in-game pause menu / F7 portal),
// hide the page scrollbar. Scrolling itself stays available (wheel / touch).
if (window.self !== window.top) {
    document.documentElement.classList.add('embedded');
}

// Relay Esc to the host page: once this iframe has keyboard focus, the
// host's own Esc handling (closing the in-game pause menu) no longer
// receives the key.
if (window.self !== window.top) {
    window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            window.parent.postMessage({ type: 'slr-esc' }, '*');
        }
    });
}

const $ = (s) => document.querySelector(s);

function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
}

function renderBlocks(blocks) {
    return (blocks || []).map((b) => {
        if (b.type === 'p') return `<p>${esc(b.text)}</p>`;
        if (b.type === 'h3') return `<h3 class="block-h3">${esc(b.text)}</h3>`;
        if (b.type === 'list') {
            return `<ul>${(b.items || []).map((i) => `<li>${esc(i)}</li>`).join('')}</ul>`;
        }
        if (b.type === 'note') return `<p class="note">${esc(b.text)}</p>`;
        if (b.type === 'img') return `<img class="block-img" src="${esc(b.src)}" alt="${esc(b.alt || '')}" loading="lazy">`;
        if (b.type === 'table') {
            const head = (b.headers || []).map((h) => `<th>${esc(h)}</th>`).join('');
            const rows = (b.rows || []).map((r) =>
                `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
            return `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>`;
        }
        return '';
    }).join('');
}

function initTheme() {
    const btn = $('#theme-toggle');
    const sync = () => {
        btn.textContent = document.documentElement.dataset.theme === 'dark' ? '☀️' : '🌙';
    };
    sync();
    btn.addEventListener('click', () => {
        const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
        document.documentElement.dataset.theme = next;
        try { localStorage.setItem('slr-theme', next); } catch (e) { /* ignore */ }
        sync();
    });
}

function renderSection(s) {
    if (!s.accordion) return renderBlocks(s.blocks);
    let html = '';
    let group = null;
    const flush = () => {
        if (!group) return;
        html += `<details class="acc"><summary>${esc(group.title)}</summary>` +
            `<div class="acc-body">${renderBlocks(group.blocks)}</div></details>`;
        group = null;
    };
    for (const b of s.blocks || []) {
        if (b.type === 'h3') {
            flush();
            group = { title: b.text, blocks: [] };
        } else if (group) {
            group.blocks.push(b);
        } else {
            html += renderBlocks([b]);
        }
    }
    flush();
    return html;
}

function initSearch() {
    const input = $('#search');
    const status = $('#search-status');
    const sections = [...document.querySelectorAll('main section')];
    const noRes = document.createElement('div');
    noRes.id = 'no-results';
    noRes.textContent = '一致する内容が見つかりませんでした。別の言葉で試してみてください。';
    noRes.hidden = true;
    $('#main').appendChild(noRes);

    input.addEventListener('input', () => {
        if (pagerIds.length) { applyVisibility(); return; }
        const q = input.value.trim().toLowerCase();
        if (!q) {
            for (const s of sections) s.hidden = false;
            noRes.hidden = true;
            status.textContent = '';
            return;
        }
        let hits = 0;
        for (const s of sections) {
            const hit = s.textContent.toLowerCase().includes(q);
            s.hidden = !hit;
            if (hit) {
                hits++;
                for (const det of s.querySelectorAll('details')) det.open = true;
            }
        }
        noRes.hidden = hits > 0;
        status.textContent = hits ? `${hits}件` : '';
    });
}

function initScrollspy() {
    const links = new Map();
    for (const a of document.querySelectorAll('nav a')) {
        links.set(a.getAttribute('href').slice(1), a);
    }
    if (!links.size) return;
    const obs = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (!e.isIntersecting) continue;
            for (const a of links.values()) a.classList.remove('active');
            const link = links.get(e.target.id);
            if (link) {
                link.classList.add('active');
                // Center the pill inside the nav strip only. scrollIntoView
                // would drag the window itself back up to the nav, making
                // the page impossible to scroll down.
                const nav = link.closest('nav');
                if (nav) {
                    const nr = nav.getBoundingClientRect();
                    const lr = link.getBoundingClientRect();
                    nav.scrollTo({
                        left: nav.scrollLeft + (lr.left - nr.left) - (nav.clientWidth - lr.width) / 2,
                        behavior: 'smooth',
                    });
                }
            }
        }
    }, { rootMargin: '-30% 0px -60% 0px' });
    for (const s of document.querySelectorAll('main section')) obs.observe(s);
}

function initToTop() {
    const btn = $('#to-top');
    window.addEventListener('scroll', () => {
        btn.hidden = window.scrollY < 600;
    }, { passive: true });
    btn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
}

function newsSection(news) {
    return `
        <section id="news">
            <h2>ニュース</h2>
            ${news.map((n) => `
                <div class="news-item">
                    <span class="news-date">${esc(n.date)}</span>
                    <div class="news-title">${esc(n.title)}</div>
                    <p>${esc(n.text)}</p>
                </div>`).join('')}
        </section>`;
}

function changelogSection(changelog) {
    return `
        <section id="changelog">
            <h2>更新履歴</h2>
            ${changelog.map((c) => `
                <div class="change">
                    <span class="change-date">${esc(c.date)}</span>
                    <span>${esc(c.text)}</span>
                </div>`).join('')}
        </section>`;
}

function renderSlideshow(events) {
    const box = $('#slideshow');
    if (!box) return;
    const list = events || [];
    if (!list.length) { box.hidden = true; return; }
    box.innerHTML = list.map((ev, i) => `
        <div class="slide${i === 0 ? ' active' : ''}" style="background-image:url('${esc(ev.image || 'hero.webp')}');background-position:${esc(ev.pos || 'center')}">
            <div class="slide-body">
                <div class="slide-panel">
                    <span class="slide-kicker">${esc(ev.kicker || 'イベント')}</span>
                    <div class="slide-title">${esc(ev.title || '')}</div>
                    <p class="slide-text">${esc(ev.text || '')}</p>
                    ${ev.link ? `<a class="slide-link" href="${esc(ev.link)}">${esc(ev.linkText || '詳しく見る')}</a>` : ''}
                </div>
            </div>
        </div>`).join('') + `
        <button class="ss-arrow ss-prev" aria-label="前のスライド">\u2039</button>
        <button class="ss-arrow ss-next" aria-label="次のスライド">\u203a</button>
        <div class="ss-dots">${list.map((_, i) => `<button data-i="${i}" aria-label="スライド${i + 1}"${i === 0 ? ' class="active"' : ''}></button>`).join('')}</div>`;
    box.hidden = false;
    box.classList.toggle('single', list.length < 2);
    initSlideshow(box, list.length);
}

function initSlideshow(box, count) {
    if (count < 2) return;
    const slides = [...box.querySelectorAll('.slide')];
    const dots = [...box.querySelectorAll('.ss-dots button')];
    let cur = 0;
    let timer = null;
    const show = (i) => {
        cur = (i + count) % count;
        slides.forEach((s, j) => s.classList.toggle('active', j === cur));
        dots.forEach((d, j) => d.classList.toggle('active', j === cur));
    };
    const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
    const start = () => { stop(); timer = setInterval(() => show(cur + 1), 5500); };
    box.querySelector('.ss-prev').addEventListener('click', () => { show(cur - 1); start(); });
    box.querySelector('.ss-next').addEventListener('click', () => { show(cur + 1); start(); });
    dots.forEach((d) => d.addEventListener('click', () => { show(Number(d.dataset.i)); start(); }));
    box.addEventListener('pointerenter', stop);
    box.addEventListener('pointerleave', start);
    let tx = null;
    box.addEventListener('touchstart', (e) => { tx = e.touches[0].clientX; }, { passive: true });
    box.addEventListener('touchend', (e) => {
        if (tx === null) return;
        const dx = e.changedTouches[0].clientX - tx;
        if (Math.abs(dx) > 42) { show(cur + (dx < 0 ? 1 : -1)); start(); }
        tx = null;
    }, { passive: true });
    start();
}

function renderHome(data) {
    const navItems = [];
    let html = '';
    if ((data.news || []).length) {
        navItems.push('<a href="#news">ニュース</a>');
        html += newsSection(data.news);
    }
    if (data.concept) {
        navItems.push('<a href="#concept">コンセプト</a>');
        html += `
        <section id="concept">
            <h2>${esc(data.concept.title || 'サーバーコンセプト')}</h2>
            ${renderBlocks(data.concept.blocks)}
        </section>`;
    }
    html += `
        <section id="guide">
            <h2>ガイド</h2>
            <div class="link-cards">
                <a class="link-card" href="guide.html">
                    <span class="link-card-title">初心者ガイド</span>
                    <span class="link-card-desc">初めての方へ・RPとは・用語集・初心者について</span>
                </a>
                <a class="link-card" href="rules.html">
                    <span class="link-card-title">ルール</span>
                    <span class="link-card-desc">参加前に必ず読んでください</span>
                </a>
                <a class="link-card" href="spec.html">
                    <span class="link-card-title">仕様</span>
                    <span class="link-card-desc">キー操作・コマンド・ジョブ・犯罪・法律</span>
                </a>
            </div>
        </section>`;
    navItems.push('<a href="#guide">ガイド</a>');
    if ((data.changelog || []).length) {
        navItems.push('<a href="#changelog">更新履歴</a>');
        html += changelogSection(data.changelog);
    }
    $('#nav').innerHTML = navItems.join('');
    $('#main').innerHTML = html;
}

function renderSectionsPage(data, page) {
    const sections = (data.pages && data.pages[page]) || [];
    if (!sections.length) {
        $('#nav').innerHTML = '';
        $('#main').innerHTML = `
        <section>
            <h2>市民マニュアル</h2>
            <p>市民マニュアルは近日公開予定です。</p>
        </section>`;
        return;
    }
    let navHtml = '';
    let lastGroup = null;
    for (const s of sections) {
        if (s.group !== lastGroup) {
            if (lastGroup) navHtml += '</div></div>';
            if (s.group) navHtml += `<div class="nav-acc"><button class="nav-acc-head" type="button">${esc(s.group)}<span class="nav-acc-arrow">▾</span></button><div class="nav-acc-items">`;
            lastGroup = s.group;
        }
        navHtml += `<a href="#${esc(s.id)}">${esc(s.nav || s.title)}</a>`;
    }
    if (lastGroup) navHtml += '</div></div>';
    $('#nav').innerHTML = navHtml;
    for (const head of document.querySelectorAll('.nav-acc-head')) {
        head.addEventListener('click', () => {
            const acc = head.closest('.nav-acc');
            const willOpen = !acc.classList.contains('open');
            for (const a of document.querySelectorAll('.nav-acc')) a.classList.remove('open');
            if (willOpen) acc.classList.add('open');
        });
    }
    $('#main').innerHTML = sections.map((s, i) => {
        const prev = sections[i - 1];
        const next = sections[i + 1];
        const pager = `
        <div class="pager">
            ${prev ? `<a class="pager-prev" href="#${esc(prev.id)}">前の項目<span>← ${esc(prev.nav || prev.title)}</span></a>` : '<span></span>'}
            ${next ? `<a class="pager-next" href="#${esc(next.id)}">次の項目<span>${esc(next.nav || next.title)} →</span></a>` : ''}
        </div>`;
        const points = (s.points && s.points.length) ? `
            <div class="points">
                <div class="points-title">要点・重要事項</div>
                <ul>${s.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>
            </div>` : '';
        return `
        <section id="${esc(s.id)}">
            <h2>${esc(s.title)}</h2>
            ${points}
            ${renderSection(s)}
            ${pager}
        </section>`;
    }).join('');
}

// ─── One-section pager mode ───
let pagerIds = [];
let currentId = null;

function applyVisibility() {
    const q = ($('#search').value || '').trim().toLowerCase();
    const secs = [...document.querySelectorAll('main section')];
    if (q) {
        let hits = 0;
        for (const s of secs) {
            const hit = s.textContent.toLowerCase().includes(q);
            s.hidden = !hit;
            if (hit) hits++;
        }
        $('#no-results').hidden = hits > 0;
        $('#search-status').textContent = hits ? `${hits}件` : '';
        return;
    }
    $('#no-results').hidden = true;
    $('#search-status').textContent = '';
    for (const s of secs) s.hidden = s.id !== currentId;
}

function showSection(id, scroll) {
    if (!pagerIds.includes(id)) id = pagerIds[0];
    currentId = id;
    for (const a of document.querySelectorAll('nav#nav a')) {
        const on = a.getAttribute('href') === '#' + id;
        a.classList.toggle('active', on);
        if (on) {
            const acc = a.closest('.nav-acc');
            if (acc) {
                for (const x of document.querySelectorAll('.nav-acc')) x.classList.toggle('open', x === acc);
            }
            const nav = a.closest('nav');
            const nr = nav.getBoundingClientRect();
            const lr = a.getBoundingClientRect();
            nav.scrollTo({
                left: nav.scrollLeft + (lr.left - nr.left) - (nav.clientWidth - lr.width) / 2,
                behavior: 'auto',
            });
        }
    }
    applyVisibility();
    if (scroll) window.scrollTo(0, 0);
}

function initPager() {
    pagerIds = [...document.querySelectorAll('main section')].map((s) => s.id);
    if (!pagerIds.length) return;
    showSection(location.hash.slice(1), false);
    addEventListener('hashchange', () => showSection(location.hash.slice(1), true));
}

function initTocFab() {
    const fab = $('#toc-fab');
    if (!fab) return;
    const sync = () => {
        const open = document.body.classList.contains('toc-open');
        fab.textContent = open ? '閉じる' : '目次';
        fab.setAttribute('aria-label', open ? '目次を閉じる' : '目次を開く');
    };
    fab.addEventListener('click', () => {
        const opening = !document.body.classList.contains('toc-open');
        document.body.classList.toggle('toc-open', opening);
        if (opening) document.body.classList.add('compact');
        sync();
    });
    $('#nav').addEventListener('click', (e) => {
        if (e.target.closest('a')) {
            document.body.classList.remove('toc-open');
            sync();
        }
    });
    sync();
}

async function main() {
    initTheme();
    initTocFab();
    const page = document.body.dataset.page || 'home';
    for (const a of document.querySelectorAll('#page-tabs a')) {
        if (a.dataset.tab === page) a.classList.add('active');
    }
    // On narrow screens the tab strip scrolls horizontally: bring
    // the active tab into view (scroll the strip only, never the
    // window — same approach as the section-nav pill fix).
    const tabsEl = document.querySelector('#page-tabs');
    const activeTab = tabsEl && tabsEl.querySelector('a.active');
    if (tabsEl && activeTab && tabsEl.scrollWidth > tabsEl.clientWidth) {
        const tr = tabsEl.getBoundingClientRect();
        const ar = activeTab.getBoundingClientRect();
        tabsEl.scrollTo({
            left: tabsEl.scrollLeft + (ar.left - tr.left) - (tabsEl.clientWidth - ar.width) / 2,
            behavior: 'auto',
        });
    }
    let data;
    try {
        const res = await fetch(`content.json?t=${Date.now()}`, { cache: 'no-store' });
        data = await res.json();
    } catch (e) {
        $('#main').innerHTML = '<p>コンテンツを読み込めませんでした。</p>';
        return;
    }
    $('#updated').textContent = data.updated ? `最終更新 ${data.updated}` : '';

    if (page === 'home') { renderHome(data); renderSlideshow(data.events); }
    else renderSectionsPage(data, page);

    initSearch();
    if (page !== 'home' && document.querySelector('main section')) initPager();
    else initScrollspy();
    initToTop();
}

main();

// Preview: compact toolbar while scrolling (narrow screens)
addEventListener('scroll', () => {
    const y = window.scrollY;
    if (y > 160) document.body.classList.add('compact');
    else if (y < 80) document.body.classList.remove('compact');
}, { passive: true });
