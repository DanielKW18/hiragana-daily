# ひらがな Daily

A personal 10–20 minute daily hiragana trainer. It follows the chapter order of Tofugu's
[Learn Hiragana](https://www.tofugu.com/japanese/learn-hiragana/) guide, with quizzes in the style of
[Kana Quiz](https://kana-quiz.tofugu.com/).

## Daily routine
1. **Today → Start today's session.** You first review the kana that are due (spaced repetition), then move on to your current chapter.
2. Each chapter goes **Learn (cards) → Practice → Chapter quiz**. Passing the quiz (85% by default) unlocks the next chapter and adds those kana to your reviews.
3. **Practice** tab: free, endless Kana-Quiz-style drills on any rows (type romaji, multiple choice, pick the kana, listen and pick, read words).
4. **Chart** tab: every kana, coloured by how well you know it. Tap one to see its card.

Chapters: vowels → K → S → T → N → H → M → Y → R → わをん → checkpoint (all 46) → dakuten G/Z → D/B/P → combinations → voiced combinations → small っ → final test.

## Tofugu mnemonics
Settings → *Tofugu mnemonics & pictures*: choose your saved copy of the guide (.html) and its `_files` folder.
The app reads them in the browser and stores the mnemonics, pictures and audio links **on that device only**.
None of Tofugu's content is in this code. To move everything to your phone, use *Backup with Tofugu content* and import that file on the phone.

## Running it
- **Laptop:** double-click `Start Hiragana.cmd` (needs Python), or run `python -m http.server 8642` in this folder and open http://localhost:8642.
- **Phone:** the folder must be hosted over HTTPS (e.g. GitHub Pages or Netlify). Open the link, then *Add to Home Screen*. It works offline after that.
- Progress is stored per device (browser storage). Use Settings → Backup to move it between devices.

## Files
`index.html`, `styles.css`, `sw.js` (offline cache), `manifest.webmanifest`, and `js/`:
`data.js` (kana, chapters, words, default mnemonics) · `romaji.js` (answer checking) · `srs.js` (review scheduling) ·
`store.js` (saved progress + imported pack) · `quiz.js` (quiz engine) · `lessons.js` (chapter flow, daily session) ·
`views.js` (Today, Chapters, Practice, Chart) · `settings.js` · `importer.js` (Tofugu import, backups) · `audio.js`.

When you change a file, bump `VERSION` in `sw.js` so installed copies refresh their offline cache.
