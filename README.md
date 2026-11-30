<div align="center">

# Cakrawala Docs

**An IDE-grade Integrated Document Environment for Documents, Spreadsheets, and Presentations — built for deterministic layout fidelity, keyboard-first workflows, and desktop portability.**

![React 19](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![TipTap v3](https://img.shields.io/badge/TipTap-v3-111827?style=flat-square)
![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Electron](https://img.shields.io/badge/Electron-Desktop-47848F?style=flat-square&logo=electron&logoColor=white)

</div>

---

## Overview

**Cakrawala Docs** brings the ergonomics of a modern developer IDE (Activity Bar, Primary Explorer/Outline/Templates Sidebar, Editor Tab Bar with Back/Forward history, Command Center `Ctrl+P`, Right Inspector/Comments/Edit Log drawers, and Bottom Metrics/Export panel) together with three dedicated authoring engines inside one local-first web & Electron application:

1. **Word / Document Studio (`.docx`, `.pdf`, `.md`, `.html`, `.txt`)**
2. **Spreadsheet Studio (`A–Z × 1000+` Grid, Formulas & `.csv`)**
3. **Presentation / Slide Studio (`16:9` / `4:3`, Slideshow & `.pptx`)**

Zero backend database or bundled API credentials required — documents persist cleanly in browser storage and export directly to industry-standard desktop formats on the client.

---

## Key Capabilities

### 1. Document Studio (Google Docs & Word Inspired)
- **Focused Pill Toolbar:** Clean single-row editing bar with Search, Undo/Redo, Print, Spellcheck toggle, Format Painter, Zoom (`50%–200%`), Paragraph Styles (`Teks normal`, `Judul`, `Heading 1–4`), Searchable Font Family selector (70+ fonts), Font Size stepper, inline formatting, Text/Highlight color swatches, Links, Inline Comments, Images, Alignment, Line & Paragraph spacing, Checklists/Bullets/Numbered lists, Indentation, and Clear Formatting.
- **Precision Paper & Margin Engine:**
  - Supports **18 preset paper sizes** (`A4`, `F4`, `US Letter`, `US Legal`, `A3`, `A5`, `A6`, `B4`, `B5`, `Tabloid`, etc.) plus free **Custom dimensions** (`in` / `mm`) in Portrait or Landscape.
  - Physical separated **Kanvas** pagination (`A4` features subtle 3D physical sheet elevation) or continuous **Pageless** mode.
  - Interactive horizontal **inch margin ruler** with draggable left/right margin handles.
- **Unified Direct-on-Paper Header, Footer & Page Numbers:**
  - Scale-responsive Header & Footer bands automatically sized to the active paper width and margins.
  - True **`Kiri` | `Tengah` | `Kanan`** alignment controls that shift the active Header/Footer text cleanly without creating conflicting text slots.
  - Support for **Different First Page** (`Halaman pertama berbeda`) and custom numbering (`1, 2, 3`, `i, ii, iii`, `I, II, III`).
  - Browser-clean printing via `@media print` (`@page { margin: 0; }`) without browser URL/timestamp headers.

### 2. Spreadsheet Studio (Google Sheets Inspired)
- **High-FPS Virtualized Grid:** Smoothly renders `26 columns (A–Z)` × `1,000 rows` out of the box with 1-click `+ Baris` and `+ Kolom` expansion, draggable column width dividers, autofill corner handle drag, sticky row/column headers, and Freeze Row 1.
- **Formula Bar & Evaluator (`spreadsheetEngine.ts`):** Evaluates `=SUM(...)`, `=AVERAGE(...)`, `=MIN(...)`, `=MAX(...)`, `=COUNT(...)`, cell references (`A1`, `$B$2`), and safe arithmetic expressions.
- **Dedicated Spreadsheet Formatting:**
  - Number formats: Currency (`Rp`), Percent (`%`), Decimal precision steppers (`.0←` / `.00→`), General/Number.
  - 2×5 visual **Borders** preset popover (`Semua batas`, `Batas dalam`, `Batas horizontal`, `Batas vertikal`, `Batas luar`, `Kiri/Atas/Kanan/Bawah`, `Hapus batas`) with custom border color and line style (`solid`, `dashed`, `dotted`, `1px–3px`).
  - Cell Merge / Unmerge (`merges`), horizontal & vertical alignment, text wrapping (`Overflow`, `Wrap`, `Clip`), text rotation, format painter, and column `A→Z` / `Z→A` sorting.

### 3. Presentation Studio (PowerPoint / Google Slides Inspired)
- **Dedicated Slide Toolbar:** Quick `+ Slide Baru`, slide layout presets (`Polos`, `Judul & Subjudul`, `Judul & Poin`, `Kartu Sorotan`), zoom fit (`Paskan`), text-box formatting sub-bar (`Tт`), shapes/images/tables/callouts, slide background color & themes, `16:9` / `4:3` aspect ratio toggle, and slide transitions (`None`, `Fade`, `Slide`).
- **Built-in Slideshow (`Present`):** Interactive slide viewer generated from slide page breaks.
- **Client-side `.pptx` Generator (`exportPptx.ts`):** Builds standard Office Open XML `.pptx` decks using JSZip.

### 4. IDE Workbench & Pipelines
- **Command Center (`Ctrl+P`):** Quickly create `Word (.docx)`, `PowerPoint (.pptx)`, `Spreadsheet (.csv)`, or `Technical Spec (.md)` files, switch documents, run commands (`>`), or jump to headings (`@`).
- **Collaboration & Audit:** Manage `Restricted` vs `Public` share links, review inline anchored comment threads, and track who edited what & when inside the **Edit Activity** panel.
- **Lossless Client-Side Import & Export:**
  - **Import:** `.docx` (via Mammoth), `.md`, `.html`, `.txt`, `.json`
  - **Export:** `.docx` (`docx`), `.pptx` (`jszip`), `.pdf` (`pdfmake`), `.csv`, `.md`, `.html`, `.txt`, `.json`
- **Optional AI Template Drafting (BYOK):** Integrates optionally with Groq (`llama-3.3-70b-versatile` / `llama-3.1-8b-instant`) using **your own runtime API key** entered in the UI (`localStorage` only) or a local `.env` file (`VITE_GROQ_API_KEY`). **No API keys are shipped in this repository.**

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `Ctrl+P` | Open Command Center (Create Format / Open File) |
| `Ctrl+Shift+P` | Open Command Palette (`>`) |
| `Ctrl+Alt+N` | Create New Blank Document (resets page & view settings to defaults) |
| `Ctrl+S` | Save Manual Version Snapshot & Activity Entry |
| `Ctrl+F` / `Ctrl+H` | Find / Find & Replace |
| `Ctrl+K` | Insert or Edit Hyperlink |
| `Ctrl+Alt+M` | Add Anchored Comment on Selection |
| `Ctrl+Enter` | Insert Page Break / New Slide |
| `Ctrl+Shift+B` | Toggle Primary Left Sidebar |
| `Ctrl+J` | Toggle Bottom Metrics & Export Panel |
| `Ctrl+Shift+C` | Word Count & Document Statistics |
| `Ctrl+,` | Open Workbench Settings |
| `Ctrl+/` | Open Keyboard Shortcuts Reference |

---

## Project Structure

```text
cakrawala/
├── build/                      # Desktop application icons
├── electron/                   # Electron main process, preload, and dev runner
│   ├── dev.mjs
│   ├── main.cjs
│   └── preload.cjs
├── src/
│   ├── components/             # Toolbars, Sidebars, Canvases, Dialogs, Modals
│   │   ├── ActivityBar.tsx
│   │   ├── BottomPanel.tsx
│   │   ├── CommandPalette.tsx
│   │   ├── EditorRuler.tsx
│   │   ├── EditorTabBar.tsx
│   │   ├── FormattingToolbar.tsx
│   │   ├── HeaderFooterModal.tsx
│   │   ├── IdeTitleBar.tsx
│   │   ├── InspectorSidebar.tsx
│   │   ├── PageSetupModal.tsx
│   │   ├── PresentationSlideshowModal.tsx
│   │   ├── PresentationToolbar.tsx
│   │   ├── PrimarySidebar.tsx
│   │   ├── ShareModal.tsx
│   │   ├── SpreadsheetCanvas.tsx
│   │   ├── SpreadsheetToolbar.tsx
│   │   ├── StatusBar.tsx
│   │   ├── TemplateAiModal.tsx
│   │   ├── WelcomeTabView.tsx
│   │   └── WorkbenchDialogs.tsx
│   ├── constants/
│   │   └── editor.ts           # Paper geometry presets, fonts, header/footer resolvers
│   ├── data/
│   │   └── templates.ts        # Starter document, spec, CV, brief, sheet & slide templates
│   ├── editor/                 # TipTap v3 extensions & real-time pagination plugin
│   │   ├── createExtensions.ts
│   │   └── extensions/
│   ├── types/
│   │   └── document.ts         # Document, PageSetup, Spreadsheet & Presentation types
│   └── utils/                  # Import/export pipelines, spreadsheet engine, local storage
│       ├── exportDocx.ts
│       ├── exportFormats.ts
│       ├── exportPdf.ts
│       ├── exportPptx.ts
│       ├── groqAi.ts
│       ├── importFiles.ts
│       ├── shareCodec.ts
│       ├── spreadsheetEngine.ts
│       └── storage.ts
├── .env.example                # Empty template for optional local VITE_GROQ_API_KEY
├── .gitignore
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

---

## Getting Started

### Prerequisites
- **Node.js** `>= 20`
- **npm** `>= 10`

### Installation
```bash
git clone https://github.com/rifqizainartano05/Cakrawala.git
cd Cakrawala
npm install
```

### Run Web Development Server
```bash
npm run dev
```

### Build & Preview Production Bundle
```bash
npm run build
npm run preview
```

### Run & Package Desktop App (Electron)
```bash
# Development mode inside Electron window
npm run desktop:dev

# Run built app in Electron
npm run desktop

# Package portable Windows executable (outputs to release/)
npm run desktop:exe
```

### Optional AI Template Generation
If you want to enable AI document drafting via Groq:
1. Copy `.env.example` to `.env` (already git-ignored) and set `VITE_GROQ_API_KEY`, **or**
2. Paste your key directly into the AI Template modal inside the app (stored strictly in your browser `localStorage`).

> **Security Note:** Never commit `.env` or API keys to version control.
