# XclesiastecK BookHub (demo)

A static, front-end-only demo of an AI book & magazine publishing hub: AI co-writer slots, one-click share, network builder, sample pricing, format chooser, AI Magazine Builder, AI review, Cover Studio, Publishing Pool, Smart Publishing, Print Exchange, multimedia books, bestsellers, interviews, events, libraries, rare books and community profiles.

**Everything is demo data** (fictional people, companies, books, prices, ratings). No payments, accounts, passwords or credentials. State is saved in your browser's `localStorage` only.

- Plain HTML, CSS and vanilla JS. Relative paths, so it works under `/bookhub/` on GitHub Pages.
- Live preview: https://tmcompanyllc.github.io/bookhub/
- Part of the XclesiastecK site: https://tmcompanyllc.github.io/

## Layout
`index.html` home · `pool.html` Publishing Pool · `smart.html` Smart Publishing · `covers.html` Cover Studio · `print.html` / `printer.html` Print Exchange · `multimedia.html` · `bestsellers.html` / `book.html` / `author.html` · `interviews.html` · `events.html` · `libraries.html` / `library.html` · `rare.html` / `rare-item.html` / `dealer.html` · `partner.html` (agent, PR, creator).
Shared code lives in `assets/` (`core.js`, `social.js`, `data-*.js`).

## Hooks for real services later
- AI co-writers: `window.BookHubAI.register(id, async (prompt) => text)`.
- Network "connect" flow is a placeholder for real OAuth.
- Interview videos stream from the original source only (YouTube/podcast embeds or link-outs) — no re-hosted copies.
