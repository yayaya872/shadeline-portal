'use strict';

// When the site is embedded in an iframe (the in-game pause menu / F7 portal),
// hide the page scrollbar. Scrolling itself stays available (wheel / touch).
if (window.self !== window.top) {
    document.documentElement.classList.add('embedded');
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
                <a class="link-card" href="rules.html">
                    <span class="link-card-title">サーバールール</span>
                    <span class="link-card-desc">参加前に必ず読んでください</span>
                </a>
                <a class="link-card" href="manual.html">
                    <span class="link-card-title">市民マニュアル</span>
                    <span class="link-card-desc">コマンド一覧から各種仕様まで</span>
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
        if (s.group && s.group !== lastGroup) {
            navHtml += `<span class="nav-group">${esc(s.group)}</span>`;
            lastGroup = s.group;
        }
        navHtml += `<a href="#${esc(s.id)}">${esc(s.nav || s.title)}</a>`;
    }
    $('#nav').innerHTML = navHtml;
    $('#main').innerHTML = sections.map((s) => `
        <section id="${esc(s.id)}">
            <h2>${esc(s.title)}</h2>
            ${renderSection(s)}
        </section>`).join('');
}

async function main() {
    initTheme();
    const page = document.body.dataset.page || 'home';
    for (const a of document.querySelectorAll('#page-tabs a')) {
        if (a.dataset.tab === page) a.classList.add('active');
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

    if (page === 'home') renderHome(data);
    else renderSectionsPage(data, page);

    initSearch();
    initScrollspy();
    initToTop();
}

main();
