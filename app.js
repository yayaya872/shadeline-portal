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

async function main() {
    let data;
    try {
        const res = await fetch(`content.json?t=${Date.now()}`, { cache: 'no-store' });
        data = await res.json();
    } catch (e) {
        $('#main').innerHTML = '<p>コンテンツを読み込めませんでした。</p>';
        return;
    }
    document.title = `${data.serverName} — 公式ポータル`;
    $('#server-name').textContent = data.serverName || 'Shadeline RP';
    $('#tagline').textContent = data.tagline || '';
    $('#updated').textContent = data.updated ? `最終更新 ${data.updated}` : '';

    const sections = data.sections || [];
    const navItems = sections.map((s) =>
        `<a href="#${esc(s.id)}">${esc(s.nav || s.title)}</a>`);
    if ((data.changelog || []).length) navItems.push('<a href="#changelog">更新履歴</a>');
    $('#nav').innerHTML = navItems.join('');

    let html = sections.map((s) => `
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
}

main();
