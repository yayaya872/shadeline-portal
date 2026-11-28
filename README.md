# Shadeline RP 公式ポータル

FiveMサーバー「Shadeline RP」の公式ポータルサイト。ルール・仕様・更新履歴・FAQを掲載する。
ゲーム内コマンド `/portal`（slr-hud）からも同じページが開けるので、更新はここだけで済む。

- 公開URL: https://yayaya872.github.io/shadeline-portal/
- 表示内容はすべて `content.json` で管理（このファイルを編集して push すれば数分で反映される）
- ビルド不要の静的サイト（index.html / style.css / app.js / content.json）

## content.json の編集

- `updated`: 最終更新日（YYYY-MM-DD）
- `about`: サーバー紹介の段落（文字列の配列）
- `rules`: 禁止事項（`title` と `text` の配列）
- `rulesNotes`: ルールの補足（段落の配列）
- `systems`: 仕様・遊び方（`name` / `status` / `text`。未定のものは status を「準備中」に）
- `changelog`: 更新履歴（`date` と `text`、新しいものを上）
- `faq`: よくある質問（`q` と `a`）
