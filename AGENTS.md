# AGENTS.md — RepoIG v1.0

> Permanent system instructions for AI coding agents working on the **RepoIG** codebase in Antigravity IDE.

---

## 1. Project Overview

- **Name**: RepoIG (Repositori Informasi Geospasial)
- **Description**: An offline-first, local-PC desktop cataloging and digital repository application for the PKIG Library at Badan Informasi Geospasial (BIG).
- **Goal**: Provide a secure, zero-cloud, zero-SLiMS-dependency library workbench to catalog 4 internal BIG collection pillars (Cartographic Maps, BIG Serial Publications, Staff Theses/Dissertations, Open Access E-Books), manage local digital files, print A4 call-number/QR labels, monitor disk storage, and perform 1-click full backups.
- **Target Users**: PKIG Librarians (Admin mode) and internal BIG staff / PKIG training participants (Read-Only browsing mode on the library PC).
- **Version**: v1.0.0-dev (MVP)
- **Status**: Active Development

---

## 2. Tech Stack

- **Runtime / Desktop Wrapper**: Electron (with `electron-builder` for Windows `.exe` & portable `.zip`)
- **Language**: TypeScript (`strict: true`)
- **Frontend Framework**: Vite + React 18
- **Styling**: Tailwind CSS (`clsx`, `tailwind-merge`)
- **Icons**: `lucide-react` (clean 2D line icons, no generic AI-slop visuals)
- **Database**: SQLite via `better-sqlite3` (runs exclusively in Electron Main Process)
- **Validation**: `zod` + `react-hook-form`
- **PDF / Label / Export**: `jspdf`, `qrcode`, `xlsx`
- **Backup Compression**: `archiver` (zip) & `adm-zip` (unzip/restore)
- **State Management**: React `useState` / `useContext` (or `zustand` only if global state grows complex)
- **Package Manager**: `npm` (Always use `npm`; never mix with `yarn`, `pnpm`, or `bun`)
- **Target OS**: Windows 10/11 (64-bit), offline-first local PC

---

## 3. Commands

```bash
# Development
npm run dev            # Start Vite renderer + Electron main in dev mode
npm run build          # Type-check and build renderer + main process
npm run lint           # Run ESLint
npm run format         # Run Prettier
npm run test           # Run Vitest unit tests

# Package Management
npm install <package>  # Mandatory package manager

# Desktop Packaging (Windows)
npm run dist:portable  # Build portable .zip (no Windows Admin rights needed)
npm run dist:exe       # Build NSIS Windows installer (.exe)
```

---

## 4. Project Structure

Architecture: **Electron Main / Preload / Renderer separation (Feature-modular)**

```text
repo-ig/
├── AGENTS.md                   # AI agent rules (root)
├── docs/                       # Project documentation (PRD, ARCHITECTURE, DESIGN, etc.)
├── electron/
│   ├── main.ts                 # Electron lifecycle, BrowserWindow, IPC registration
│   ├── preload.ts              # Safe contextBridge IPC API (window.repoig)
│   ├── db/
│   │   ├── database.ts         # SQLite connection & table initialization
│   │   └── queries.ts          # Parameterized CRUD, search, filter, storage stats
│   └── services/
│       ├── storageService.ts   # Custom storage root path, safe file copy/delete, disk check
│       ├── backupService.ts    # Full .zip backup (DB + digital files) & 1-click restore
│       └── exportService.ts    # Excel (.xlsx) & CSV (.csv) open-standard export
├── src/
│   ├── components/
│   │   ├── ui/                 # Reusable base UI primitives (Button, Input, Modal, Badge)
│   │   ├── layout/             # Sidebar, Topbar, ReadOnlyToggle
│   │   ├── forms/              # Dynamic 4-pillar catalog form & RDA auto-fill
│   │   ├── viewer/             # Built-in PDF & Map image viewer
│   │   └── labels/             # Call number generator & A4 label/QR preview
│   ├── pages/
│   │   ├── Dashboard.tsx       # Collection metrics + Storage Monitor widget
│   │   ├── CatalogList.tsx     # Searchable, filterable collection table
│   │   ├── CatalogForm.tsx     # Create / Edit / Duplicate catalog entry
│   │   ├── LabelStudio.tsx     # Batch select & export A4 PDF labels
│   │   └── Settings.tsx        # Storage path picker, Full Backup/Restore, Export
│   ├── schemas/                # Zod validation schemas for 4 collection pillars
│   ├── types/                  # Shared TypeScript interfaces & IPC types
│   ├── utils/                  # Call number builder, file size formatter, cn()
│   └── App.tsx
└── package.json
```

File placement rules:
- All database and filesystem logic MUST live in `electron/`. Never import `fs`, `path`, or `better-sqlite3` inside `src/`.
- All IPC contracts MUST be typed in `src/types/ipc.ts` and exposed cleanly via `electron/preload.ts`.
- NEVER create new top-level root directories without explicit user confirmation.

---

## 5. Naming Conventions

- **React Components**: `PascalCase.tsx` (e.g., `StorageWidget.tsx`, `MapMetadataFields.tsx`)
- **Non-component modules / services / utils**: `camelCase.ts` (e.g., `storageService.ts`, `callNumber.ts`)
- **Folders**: `kebab-case` or lowercase single words (`forms/`, `viewer/`, `services/`)
- **Variables & Functions**: `camelCase` (`getCollectionById`, `storageRootPath`)
- **Constants**: `UPPER_SNAKE_CASE` (`STORAGE_WARNING_THRESHOLD`, `ALLOWED_FILE_EXTENSIONS`)
- **Types & Interfaces**: `PascalCase` (`CollectionRecord`, `MapExtraMetadata`, `IpcResponse`)
- **Git Branches**: `feat/<feature-name>`, `fix/<bug-name>`

---

## 6. Code Conventions

- Follow Clean Code and DRY principles. Extract repeated UI/logic into reusable components or utils.
- Write all code, identifiers, and technical comments in **English**. UI labels/copy for librarians MUST be in **Bahasa Indonesia** (formal, clear institutional tone).
- TypeScript `strict: true` is mandatory.
- **NEVER use `any`**. Use `unknown` with type guards or explicit interfaces.
- Always specify explicit return types for exported functions and IPC handlers.
- Always wrap async IPC calls, file I/O, and SQLite transactions in `try-catch` blocks.

Import order:
1. External libraries (`react`, `lucide-react`, `zod`)
2. Internal absolute imports (`@/components/...`, `@/utils/...`)
3. Relative imports (`./MapFields`, `../types`)
4. Type-only imports (`import type { ... }`)
5. Assets / CSS

---

## 7. Component Rules

Structure order inside every React component:
1. Imports
2. Props interface / types
3. Component definition
4. Hooks (`useState`, `useEffect`, `useMemo`)
5. Event handlers
6. JSX return
7. Export

Rules:
- Keep components focused. Split large forms (like the 4-pillar catalog form) into sub-components per collection type.
- Provide sensible default values for optional props.

---

## 8. Styling Rules

- Use **Tailwind CSS** utility classes exclusively.
- Use `cn()` (`clsx` + `tailwind-merge`) for conditional classes.
- **NO inline styles** unless values are strictly dynamic (e.g., progress bar width percentage).
- **NO `!important`**.
- **Design Aesthetic**: Clean Institutional Light Mode (`#F8FAFC` background, `#FFFFFF` surface, `#E2E8F0` borders, `#0F172A` text, `#1E3A8A` Navy primary accent).
- **NO AI-slop aesthetics**: No neon gradients, no heavy glassmorphism, no flashy decorative animations. Prioritize clarity, dense-yet-breathable tables, and readable 2-column forms.

---

## 9. IPC & Data Rules

All Electron IPC handlers (`ipcMain.handle`) MUST return a standardized response envelope:

```ts
export interface IpcResponse<T> {
  success: boolean;
  data: T | null;
  message: string;
}
```

- Never store binary files (PDF/JPG/PNG) as SQLite BLOBs. Always store files on disk under `storage_root_path` and store only the **relative path** in SQLite.
- Always use parameterized SQL queries (`?` or `@named`) in `better-sqlite3`. Never concatenate user input into SQL strings.

---

## 10. Git Rules

Commit immediately after completing and verifying each task/phase:
- `feat: <description>`
- `fix: <description>`
- `refactor: <description>`
- `style: <description>`
- `docs: <description>`

NEVER commit `node_modules/`, `dist/`, `release/`, `.env`, or local test `.db` files.

---

## 11. Features Checklist

### v1.0 (MVP — Current Scope)
- [ ] Phase 1: Electron + Vite + React + SQLite foundation, Sidebar layout, Custom Storage Path picker, Storage Monitor Dashboard widget
- [ ] Phase 2: Dynamic 4-pillar catalog form (Peta, Seri BIG, Karya Staf, E-Book OA), RDA auto-fill, Duplicate entry
- [ ] Phase 3: Collection list with instant search/filters, local file manager, Read-Only mode toggle, Built-in PDF/Image viewer
- [ ] Phase 4: Call Number generator & Label Studio (batch A4 PDF + QR Code)
- [ ] Phase 5: 1-Click Full Backup (.zip), Restore, and Open Export (Excel/CSV)
- [ ] Phase 6: Windows packaging (Portable `.zip` & Installer `.exe`) and end-to-end verification

### v2.0 (Planned — Do Not Implement in v1.0)
- [ ] Simple physical circulation module (borrow/return)
- [ ] Internal member registry (NIP, Name, Unit)
- [ ] Performance statistics dashboard
- [ ] Bulk CSV import (for legacy SLiMS migration)
- [ ] Optional Intranet/LAN read-only OPAC mode

---

## 12. Do Not

> IF USER INSTRUCTIONS ARE AMBIGUOUS, STOP AND ASK FIRST. DO NOT ASSUME.

- **DO NOT** enable `nodeIntegration: true` or disable `contextIsolation` in Electron `BrowserWindow`.
- **DO NOT** store PDF/image binaries inside SQLite.
- **DO NOT** hardcode `C:\` paths; always read `storage_root_path` from `app_settings` (with safe fallback to `app.getPath('userData')`).
- **DO NOT** modify database schema without explicit user instruction.
- **DO NOT** install new npm packages without asking the user first.
- **DO NOT** use TypeScript `any`.
- **DO NOT** implement v2.0 features while working on v1.0 tasks.
