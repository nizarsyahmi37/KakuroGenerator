# Changelog

All notable changes to this project are listed here, newest first. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versions follow [Semantic Versioning](https://semver.org/), and commits follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) as `type(scope): summary`.

## [Unreleased]

### Changed
- The site now lives at [kakuro.nizarsyahmi37.com](https://kakuro.nizarsyahmi37.com). The README and the AdSense guide use the new address.

### Fixed
- The privacy policy and the accessibility statement name themselves as their canonical address instead of the home page, so search engines can list them.

## [1.1.0] - 2026-12-27

### Added
- **Automatic notes.** After **Fill notes** (F), the notes of every empty cell update by themselves whenever a digit is placed or erased, using the sums still needed in each run, not only the digits already used.
- Notes crossed out by hand stay crossed out when the notes update. Erasing a digit brings its candidates back.
- The button shows **Auto notes on** while active; pressing it again (or F) turns automatic notes off and leaves the notes as they are.
- The setting is saved with the game and kept through undo and redo.

### Changed
- The how-to-play page, the keyboard shortcut list and the README describe automatic notes, in all four languages.

## [1.0.0] - 2026-12-21

First public release.

### Added

**Puzzles**
- Kakuro generator: symmetric grids from 6 × 6 (level 1) to 11 × 11 (level 10), runs of 2 to 6 cells, digits that never repeat in a run, and clues repaired until there is exactly one solution.
- Ten levels graded by a human-style solver: last cell, single combination, naked single, combination limits, hidden single, combination check, naked pair and triple, run analysis, then trial and error.
- Seeded puzzles: the same seed and level always give the same puzzle.

**Playing**
- Board with clue blocks, highlighted runs for the selected cell and a combinations panel listing every set of digits for its across and down sums.
- Pencil notes, Fill notes, automatic note removal, undo and redo, check, hints that explain the reasoning, and reveal solution.
- Timer that starts on the first touch, pause (also when the tab is hidden), and an optional mistake limit of 3 or 5.
- Daily puzzle, share links, statistics with best times and streaks, and saving progress to a file.
- Full keyboard play: arrow keys skip blocks, Home/End and Page Up/Down jump to the edges, and ? lists every shortcut.

**Looks**
- Ten themes in light and dark mode, each checked for WCAG AA contrast, with an optional Three.js backdrop and particle effects.
- Interface in English, Bahasa Melayu, Español and العربية (right to left).

**Printing and export**
- Export the current board as PDF, PNG or JPG: blank, solved or both.
- Puzzle book maker: levels, page size, one or two puzzles per page, large print, covers with pictures, print-ready files with bleed and spine, ISBN barcodes, notes pages and repeatable book codes.
- Tagged, accessible PDFs with embedded fonts and extra alphabets.

**Learning**
- How-to-play guide with a worked example, a page with a diagram for every technique, a puzzle book guide and an about page.

**Site**
- Privacy policy, accessibility statement, consent banner and optional Google AdSense slots.
- Content-Security-Policy with a fresh nonce per request, security headers, error reporting with optional webhook alerts, a health check, offline support and installable app metadata.
- Search and social metadata, icons, sitemap and robots rules.

**Quality**
- Vitest unit tests, Playwright browser tests (desktop, mobile and ads), axe accessibility checks and GitHub Actions CI.

[1.1.0]: https://github.com/nizarsyahmi37/KakuroGenerator/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/nizarsyahmi37/KakuroGenerator/releases/tag/v1.0.0
