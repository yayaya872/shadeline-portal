'use strict';

const $ = (s) => document.querySelector(s);

function esc(s) {
    return String(s ?? '').replace(/[&<>"']/g, (c) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    }[c]));
}

function paragraphs(el, texts) {
    el.innerHTML = (texts || []).map((t) => `<p>${esc(t)}</p>`).join('');
}

async function main() {
    let data;
    try {
        const res = await fetch('content.json', { cache: 'no-cache' });
        data = await res.json();
    } catch (e) {
        document.querySelector('main').innerHTML = '<p>コンテンツを読み込めませんでした。</p>';
        return;
    }
    document.title = `${data.serverName} — 公式ポータル`;
    $('#server-name').textContent = data.serverName || 'Shadeline RP';
    $('#tagline').textContent = data.tagline || '';
    $('#updated').textContent = data.updated ? `最終更新 ${data.updated}` : '';

    paragraphs($('#about-body'), data.about);

    $('#rules-intro').textContent = data.rulesIntro || '';
    $('#rules-list').innerHTML = (data.rules || []).map((r, i) => `
        <div class="rule">
            <div class="rule-num">${i + 1}</div>
            <div>
                <h3>${esc(r.title)}</h3>
                <p>${esc(r.text)}</p>
            </div>
        </div>`).join('');
    paragraphs($('#rules-notes'), data.rulesNotes);

    $('#systems-list').innerHTML = (data.systems || []).map((s) => `
        <div class="system">
            <div class="system-head">
                <h3>${esc(s.name)}</h3>
                ${s.status ? `<span class="badge">${esc(s.status)}</span>` : ''}
            </div>
            <p>${esc(s.text)}</p>
        </div>`).join('');

    $('#changelog-list').innerHTML = (data.changelog || []).map((c) => `
        <div class="change">
            <span class="change-date">${esc(c.date)}</span>
            <span>${esc(c.text)}</span>
        </div>`).join('');

    $('#faq-list').innerHTML = (data.faq || []).map((f) => `
        <div class="faq-item">
            <h3>Q. ${esc(f.q)}</h3>
            <p>${esc(f.a)}</p>
        </div>`).join('');
}

main();
