# Shadeline RP 公式ポータル

FiveMサーバー「Shadeline RP」の公式ポータルサイト。サーバールール等を掲載する。
ゲーム内コマンド `/portal`（slr-hud）からも同じページが開けるので、更新はここだけで済む。

- 公開URL: https://yayaya872.github.io/shadeline-portal/
- 表示内容はすべて `content.json` で管理（このファイルを編集して push すれば数分で反映される）
- ビルド不要の静的サイト（index.html / style.css / app.js / content.json）

## content.json の編集

- `updated`: 最終更新日（YYYY-MM-DD）
- `sections`: 本文のセクション配列。各セクションは `id`（URLアンカー）/ `nav`（ナビの短い名前）/ `title`（見出し）/ `blocks`
- `blocks` の種類:
  - `{"type": "p", "text": "..."}` 段落
  - `{"type": "h3", "text": "..."}` 小見出し
  - `{"type": "list", "items": ["...", "..."]}` 箇条書き
  - `{"type": "note", "text": "..."}` 強調ボックス
- `changelog`: 更新履歴（`date` と `text`、新しいものを上）

掲載中のルール文面は Discord の公式ルール（2026-11-28 に運営から提供されたもの）が正本。
