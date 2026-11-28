'use strict';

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
            if (hit) hits++;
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
    const obs = new IntersectionObserver((entries) => {
        for (const e of entries) {
            if (!e.isIntersecting) continue;
            for (const a of links.values()) a.classList.remove('active');
            const link = links.get(e.target.id);
            if (link) {
                link.classList.add('active');
                link.scrollIntoView({ block: 'nearest', inline: 'center' });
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

async function main() {
    initTheme();
    let data;
    try {
        const res = await fetch(`content.json?t=${Date.now()}`, { cache: 'no-store' });
        data = await res.json();
    } catch (e) {
        $('#main').innerHTML = '<p>コンテンツを読み込めませんでした。</p>';
        return;
    }
    document.title = `${data.serverName} — 公式ポータル`;
    if (data.tagline) $('#brand-name').textContent = `${data.serverName} 公式ポータル`;
    $('#updated').textContent = data.updated ? `最終更新 ${data.updated}` : '';

    const news = data.news || [];
    const sections = data.sections || [];
    const navItems = [];
    if (news.length) navItems.push('<a href="#news">ニュース</a>');
    for (const s of sections) navItems.push(`<a href="#${esc(s.id)}">${esc(s.nav || s.title)}</a>`);
    if ((data.changelog || []).length) navItems.push('<a href="#changelog">更新履歴</a>');
    $('#nav').innerHTML = navItems.join('');

    let html = '';
    if (news.length) {
        html += `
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
    html += sections.map((s) => `
        <section id="${esc(s.id)}">
            <h2>${esc(s.title)}</h2>
            ${renderBlocks(s.blocks)}
        </section>`).join('');

    if ((data.changelog || []).length) {
        html += `
        <section id="changelog">
            <h2>更新履歴</h2>
            ${data.changelog.map((c) => `
                <div class="change">
                    <span class="change-date">${esc(c.date)}</span>
                    <span>${esc(c.text)}</span>
                </div>`).join('')}
        </section>`;
    }
    $('#main').innerHTML = html;

    initSearch();
    initScrollspy();
    initToTop();
}

main();
