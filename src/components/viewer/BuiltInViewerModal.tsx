import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Clock,
  Eye,
  EyeOff,
  Keyboard,
  List,
  Loader2,
  Maximize2,
  Minimize2,
  Minus,
  RotateCcw,
  RotateCw,
  Search,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import appIcon from '@/assets/branding/app-icon.png';
import {
  FlipbookIcon2D,
  LoupeZoomIcon2D,
  SinglePageIcon2D,
} from '@/components/viewer/ViewerIcons2D';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/formatters';
import { extractPdfToc } from '@/utils/pdfTocExtractor';
import type { ReactElement } from 'react';
import type { CollectionRecord } from '@/types/collection';
import type { TocEntry, TocSource } from '@/utils/pdfTocExtractor';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorkerUrl;

export interface BuiltInViewerModalProps {
  record: CollectionRecord | null;
  onClose: () => void;
}

type ReaderMode = 'flipbook' | 'single' | 'native';
type DrawerTab = 'toc' | 'search' | 'bookmarks';

interface SearchHit {
  pageNumber: number;
  snippet: string;
}

interface PdfBookmark {
  pageNumber: number;
  label: string;
  createdAt: string;
}

interface RenderedPageBitmap {
  dataUrl: string;
  width: number;
  height: number;
}

const MAX_CACHED_PAGES = 16;

const SHORTCUTS: Array<{ label: string; keys: string }> = [
  { label: 'Halaman sebelumnya / berikutnya', keys: '← / →' },
  { label: 'Balik ke halaman berikutnya', keys: 'Spasi' },
  { label: 'Sampul depan / halaman terakhir', keys: 'Home / End' },
  { label: 'Perbesar, perkecil, reset fokus teks', keys: '+ / - / 0' },
  { label: 'Aktifkan / keluar Mode Fokus', keys: 'Z' },
  { label: 'Layar penuh (Fullscreen)', keys: 'F' },
  { label: 'Ganti mode Flipbook / Tunggal', keys: 'M' },
  { label: 'Kaca Pembesar detail halaman', keys: 'G' },
  { label: 'Buka Daftar Isi naskah', keys: 'T' },
  { label: 'Cari kata di dalam buku', keys: '/ atau Ctrl+F' },
  { label: 'Buka Bookmark halaman', keys: 'B' },
  { label: 'Tampilkan daftar pintasan ini', keys: '?' },
  { label: 'Tutup panel / keluar Mode Fokus / tutup pembaca', keys: 'Esc' },
];

function formatReadingTimer(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function getBookmarksKey(recordId: number): string {
  return `repoig_pdf_bookmarks_${recordId}`;
}

export interface RecentReadEntry {
  recordId: number;
  title: string;
  collectionType: string;
  lastPage: number;
  openedAt: string;
}

export const RECENT_READS_STORAGE_KEY = 'repoig_recent_reads_v1';

function recordRecentRead(record: CollectionRecord, lastPage = 1): void {
  try {
    const raw = localStorage.getItem(RECENT_READS_STORAGE_KEY);
    const existing = raw ? (JSON.parse(raw) as RecentReadEntry[]) : [];
    const safeList = Array.isArray(existing) ? existing : [];
    const filtered = safeList.filter((item) => item.recordId !== record.id);
    const next: RecentReadEntry[] = [
      {
        recordId: record.id,
        title: record.title,
        collectionType: record.collection_type,
        lastPage,
        openedAt: new Date().toISOString(),
      },
      ...filtered,
    ].slice(0, 12);
    localStorage.setItem(RECENT_READS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function loadBookmarks(recordId: number): PdfBookmark[] {
  try {
    const raw = localStorage.getItem(getBookmarksKey(recordId));
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw) as PdfBookmark[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBookmarks(recordId: number, items: PdfBookmark[]): void {
  try {
    localStorage.setItem(getBookmarksKey(recordId), JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

function putInCache(
  cache: Map<string, RenderedPageBitmap>,
  key: string,
  value: RenderedPageBitmap
): void {
  if (cache.has(key)) {
    cache.delete(key);
  }
  cache.set(key, value);
  if (cache.size > MAX_CACHED_PAGES) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) {
      cache.delete(oldestKey);
    }
  }
}

/**
 * Full-screen Built-in PDF Reader & Map Image Viewer (single default theme).
 * Optimized for fast rendering of large PDFs with LRU page caching, background prefetching,
 * smooth loading placeholder (no blank 300x150 canvas flash), and automatic TOC extraction.
 */
export function BuiltInViewerModal({
  record,
  onClose,
}: BuiltInViewerModalProps): ReactElement | null {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const rawPdfBytesRef = useRef<Uint8Array | null>(null);
  const nativeBlobUrlRef = useRef<string | null>(null);
  const pageCacheRef = useRef<Map<string, RenderedPageBitmap>>(new Map());
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [nativePdfUrl, setNativePdfUrl] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [mode, setMode] = useState<ReaderMode>('flipbook');
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [zoomPercent, setZoomPercent] = useState(100);
  const [rotation, setRotation] = useState(0);

  const [renderedLeft, setRenderedLeft] = useState<RenderedPageBitmap | null>(null);
  const [renderedRight, setRenderedRight] = useState<RenderedPageBitmap | null>(null);
  const [isRendering, setIsRendering] = useState(false);

  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLoupeEnabled, setIsLoupeEnabled] = useState(false);
  const [loupeState, setLoupeState] = useState<{
    visible: boolean;
    src: string;
    imgW: number;
    imgH: number;
    relX: number;
    relY: number;
    clientX: number;
    clientY: number;
  } | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<DrawerTab>('toc');
  const [showShortcuts, setShowShortcuts] = useState(false);

  const [tocEntries, setTocEntries] = useState<TocEntry[]>([]);
  const [tocSource, setTocSource] = useState<TocSource>('none');
  const [isLoadingToc, setIsLoadingToc] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchHit[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchPerformed, setSearchPerformed] = useState(false);
  const [bookmarks, setBookmarks] = useState<PdfBookmark[]>([]);

  const isPdf = mimeType === 'application/pdf';
  const isImage = mimeType ? mimeType.startsWith('image/') : false;

  const displayedPages = useMemo<number[]>(() => {
    if (!isPdf || numPages === 0) {
      return [];
    }
    if (mode === 'single' || currentPage === 1) {
      return [currentPage];
    }
    const leftPage = currentPage % 2 === 0 ? currentPage : currentPage - 1;
    const pages = [leftPage];
    if (leftPage + 1 <= numPages) {
      pages.push(leftPage + 1);
    }
    return pages;
  }, [isPdf, numPages, mode, currentPage]);

  const progressPercent = useMemo(() => {
    if (numPages <= 0) {
      return 0;
    }
    const maxVisible = displayedPages.length > 0 ? Math.max(...displayedPages) : currentPage;
    return Math.min(100, Math.round((maxVisible / numPages) * 100));
  }, [numPages, displayedPages, currentPage]);

  const goToPage = useCallback(
    (target: number): void => {
      if (numPages <= 0) {
        return;
      }
      const clamped = Math.max(1, Math.min(numPages, target));
      setCurrentPage(clamped);
      setPageInput(String(clamped));
    },
    [numPages]
  );

  const goPrev = useCallback((): void => {
    if (numPages <= 0 || currentPage <= 1) {
      return;
    }
    if (mode === 'flipbook' && currentPage > 2) {
      const leftPage = currentPage % 2 === 0 ? currentPage : currentPage - 1;
      goToPage(Math.max(1, leftPage - 2));
    } else {
      goToPage(currentPage - 1);
    }
  }, [numPages, currentPage, mode, goToPage]);

  const goNext = useCallback((): void => {
    if (numPages <= 0 || currentPage >= numPages) {
      return;
    }
    if (mode === 'flipbook') {
      if (currentPage === 1) {
        goToPage(2);
      } else {
        const leftPage = currentPage % 2 === 0 ? currentPage : currentPage - 1;
        goToPage(Math.min(numPages, leftPage + 2));
      }
    } else {
      goToPage(currentPage + 1);
    }
  }, [numPages, currentPage, mode, goToPage]);

  // Hide floating window controls (minimize/maximize/close) while viewer is open
  // and record reading history for User Dashboard.
  useEffect(() => {
    if (!record) {
      return;
    }
    recordRecentRead(record, 1);
    document.body.dataset.viewerOpen = 'true';
    window.dispatchEvent(new CustomEvent('repoig:viewer-toggle', { detail: true }));
    return () => {
      delete document.body.dataset.viewerOpen;
      window.dispatchEvent(new CustomEvent('repoig:viewer-toggle', { detail: false }));
    };
  }, [record]);

  // Sync Maximize/Fullscreen state with Electron native window (or browser fallback)
  useEffect(() => {
    if (!record) {
      return;
    }
    if (window.repoig?.windowControl) {
      let cancelled = false;
      void window.repoig.windowControl.isMaximized().then((res) => {
        if (!cancelled && res.success && typeof res.data === 'boolean') {
          setIsFullscreen(res.data);
        }
      });
      return () => {
        cancelled = true;
      };
    }
    const onFsChange = (): void => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, [record]);

  // Reading timer
  useEffect(() => {
    if (!record) {
      return;
    }
    setElapsedSeconds(0);
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [record]);

  // Helper to render one PDF page to a fast cached bitmap data URL
  const renderPageCached = useCallback(
    async (
      doc: pdfjsLib.PDFDocumentProxy,
      pageNum: number,
      isSpread: boolean,
      zoom: number,
      rot: number
    ): Promise<RenderedPageBitmap | null> => {
      const cacheKey = `${pageNum}:${isSpread ? 2 : 1}:${zoom}:${rot}`;
      const cached = pageCacheRef.current.get(cacheKey);
      if (cached) {
        return cached;
      }

      const page = await doc.getPage(pageNum);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.35);
      const baseViewport = page.getViewport({ scale: 1, rotation: rot });
      const availableHeight = Math.max(400, window.innerHeight - 168);
      const availableWidth = isSpread
        ? Math.max(280, (window.innerWidth - 180) / 2)
        : Math.max(360, window.innerWidth - 160);

      const fitScale = Math.min(
        availableHeight / Math.max(1, baseViewport.height),
        availableWidth / Math.max(1, baseViewport.width)
      );
      const renderScale = fitScale * (zoom / 100);
      const cssViewport = page.getViewport({ scale: renderScale, rotation: rot });
      const hiDpiViewport = page.getViewport({ scale: renderScale * dpr, rotation: rot });

      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.floor(hiDpiViewport.width));
      canvas.height = Math.max(1, Math.floor(hiDpiViewport.height));
      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) {
        return null;
      }
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      await page.render({ canvasContext: ctx, viewport: hiDpiViewport, canvas }).promise;

      const bitmap: RenderedPageBitmap = {
        dataUrl: canvas.toDataURL('image/jpeg', 0.88),
        width: Math.floor(cssViewport.width),
        height: Math.floor(cssViewport.height),
      };
      putInCache(pageCacheRef.current, cacheKey, bitmap);
      return bitmap;
    },
    []
  );

  // Load file once (no double Uint8Array copy & no eager Blob URL for PDFs)
  useEffect(() => {
    if (!record || !record.file_path) {
      return;
    }

    let cancelled = false;
    let createdImageUrl: string | null = null;
    pageCacheRef.current.clear();
    rawPdfBytesRef.current = null;

    if (nativeBlobUrlRef.current) {
      URL.revokeObjectURL(nativeBlobUrlRef.current);
      nativeBlobUrlRef.current = null;
    }

    const loadFile = async (): Promise<void> => {
      setIsLoading(true);
      setErrorMessage(null);
      setImageUrl(null);
      setNativePdfUrl(null);
      setMimeType(null);
      setNumPages(0);
      setCurrentPage(1);
      setPageInput('1');
      setZoomPercent(100);
      setRotation(0);
      setMode('flipbook');
      setRenderedLeft(null);
      setRenderedRight(null);
      setIsRendering(false);
      setDrawerOpen(false);
      setIsFocusMode(false);
      setShowShortcuts(false);
      setTocEntries([]);
      setTocSource('none');
      setIsLoadingToc(false);
      setSearchQuery('');
      setSearchResults([]);
      setSearchPerformed(false);
      setBookmarks(loadBookmarks(record.id));

      try {
        const response = await window.repoig.storage.openFile(record.file_path as string);
        if (cancelled) {
          return;
        }
        if (!response.success || !response.data) {
          setErrorMessage(response.message || 'Gagal membuka berkas.');
          return;
        }

        const bytes =
          response.data.bytes instanceof Uint8Array
            ? response.data.bytes
            : new Uint8Array(response.data.bytes);

        setMimeType(response.data.mimeType);
        setFileName(response.data.fileName);

        if (response.data.mimeType.startsWith('image/')) {
          const blob = new Blob([bytes as BlobPart], { type: response.data.mimeType });
          createdImageUrl = URL.createObjectURL(blob);
          setImageUrl(createdImageUrl);
          return;
        }

        if (response.data.mimeType === 'application/pdf') {
          rawPdfBytesRef.current = bytes;
          const task = pdfjsLib.getDocument({
            data: bytes.slice(0),
            useSystemFonts: true,
          });
          loadingTaskRef.current = task;
          const doc = await task.promise;
          if (cancelled) {
            await task.destroy();
            return;
          }
          pdfDocRef.current = doc;
          setNumPages(doc.numPages);

          // Render page 1 immediately before doing background TOC extraction
          setIsRendering(true);
          try {
            const firstPage = await renderPageCached(doc, 1, false, 100, 0);
            if (!cancelled && firstPage) {
              setRenderedLeft(firstPage);
              setRenderedRight(null);
            }
          } finally {
            if (!cancelled) {
              setIsRendering(false);
            }
          }

          // Extract TOC in background so opening the PDF is never blocked
          setIsLoadingToc(true);
          void extractPdfToc(doc)
            .then((result) => {
              if (!cancelled) {
                setTocSource(result.source);
                setTocEntries(result.entries);
              }
            })
            .catch(() => {
              if (!cancelled) {
                setTocSource('none');
                setTocEntries([]);
              }
            })
            .finally(() => {
              if (!cancelled) {
                setIsLoadingToc(false);
              }
            });
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : 'Terjadi kesalahan saat membaca berkas.'
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadFile();

    return () => {
      cancelled = true;
      pdfDocRef.current = null;
      rawPdfBytesRef.current = null;
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy();
        loadingTaskRef.current = null;
      }
      if (createdImageUrl) {
        URL.revokeObjectURL(createdImageUrl);
      }
      if (nativeBlobUrlRef.current) {
        URL.revokeObjectURL(nativeBlobUrlRef.current);
        nativeBlobUrlRef.current = null;
      }
    };
  }, [record, renderPageCached]);

  // Create native PDF Blob URL lazily only when user switches to 'native' mode
  useEffect(() => {
    if (mode !== 'native' || !isPdf) {
      return;
    }
    if (nativeBlobUrlRef.current) {
      setNativePdfUrl(nativeBlobUrlRef.current);
      return;
    }
    if (!rawPdfBytesRef.current) {
      return;
    }
    const blob = new Blob([rawPdfBytesRef.current as BlobPart], { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    nativeBlobUrlRef.current = url;
    setNativePdfUrl(url);
  }, [mode, isPdf]);

  // Render active spread when page/mode/zoom/rotation changes + prefetch next spread
  useEffect(() => {
    if (!isPdf || mode === 'native' || displayedPages.length === 0) {
      return;
    }
    const doc = pdfDocRef.current;
    if (!doc) {
      return;
    }

    let cancelled = false;
    let prefetchTimer: number | null = null;
    const isSpread = displayedPages.length === 2;

    const loadSpread = async (): Promise<void> => {
      const leftNum = displayedPages[0];
      const rightNum = displayedPages[1] ?? null;

      const leftKey = `${leftNum}:${isSpread ? 2 : 1}:${zoomPercent}:${rotation}`;
      const rightKey = rightNum ? `${rightNum}:${isSpread ? 2 : 1}:${zoomPercent}:${rotation}` : null;
      const cachedLeft = pageCacheRef.current.get(leftKey) ?? null;
      const cachedRight = rightKey ? (pageCacheRef.current.get(rightKey) ?? null) : null;

      if (cachedLeft && (!rightNum || cachedRight)) {
        setRenderedLeft(cachedLeft);
        setRenderedRight(cachedRight);
        setIsRendering(false);
      } else {
        setIsRendering(true);
        try {
          const [leftBmp, rightBmp] = await Promise.all([
            cachedLeft ?? renderPageCached(doc, leftNum, isSpread, zoomPercent, rotation),
            rightNum
              ? (cachedRight ?? renderPageCached(doc, rightNum, isSpread, zoomPercent, rotation))
              : Promise.resolve(null),
          ]);
          if (!cancelled) {
            setRenderedLeft(leftBmp);
            setRenderedRight(rightBmp);
          }
        } catch {
          // Ignore cancelled renders
        } finally {
          if (!cancelled) {
            setIsRendering(false);
          }
        }
      }

      // Prefetch next pages in background for instant page flipping
      prefetchTimer = window.setTimeout(() => {
        if (cancelled || !pdfDocRef.current) {
          return;
        }
        const maxShown = Math.max(...displayedPages);
        const nextPages =
          mode === 'flipbook'
            ? [maxShown + 1, maxShown + 2].filter((p) => p <= doc.numPages)
            : [maxShown + 1].filter((p) => p <= doc.numPages);
        const nextIsSpread = nextPages.length === 2;
        for (const p of nextPages) {
          void renderPageCached(doc, p, nextIsSpread, zoomPercent, rotation).catch(() => {});
        }
      }, 120);
    };

    void loadSpread();

    return () => {
      cancelled = true;
      if (prefetchTimer !== null) {
        window.clearTimeout(prefetchTimer);
      }
    };
  }, [isPdf, mode, displayedPages, zoomPercent, rotation, renderPageCached]);

  const toggleFullscreen = useCallback(async (): Promise<void> => {
    try {
      if (window.repoig?.windowControl) {
        const res = await window.repoig.windowControl.toggleMaximize();
        if (res.success && typeof res.data === 'boolean') {
          setIsFullscreen(res.data);
        }
        return;
      }
      if (document.fullscreenElement) {
        await document.exitFullscreen();
        setIsFullscreen(false);
      } else if (rootRef.current) {
        await rootRef.current.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch {
      // Ignore fullscreen denial
    }
  }, []);

  const handleMinimizeWindow = useCallback((): void => {
    if (window.repoig?.windowControl) {
      void window.repoig.windowControl.minimize();
    }
  }, []);

  const handleLoupeMove = useCallback(
    (event: React.MouseEvent<HTMLImageElement>, src: string, imgW: number, imgH: number): void => {
      if (!isLoupeEnabled) {
        return;
      }
      const rect = event.currentTarget.getBoundingClientRect();
      const relX = Math.max(0, Math.min(rect.width, event.clientX - rect.left));
      const relY = Math.max(0, Math.min(rect.height, event.clientY - rect.top));
      setLoupeState({
        visible: true,
        src,
        imgW,
        imgH,
        relX,
        relY,
        clientX: event.clientX,
        clientY: event.clientY,
      });
    },
    [isLoupeEnabled]
  );

  const handleLoupeLeave = useCallback((): void => {
    setLoupeState(null);
  }, []);

  const openDrawer = useCallback((tab: DrawerTab): void => {
    setDrawerTab(tab);
    setDrawerOpen(true);
    if (tab === 'search') {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, []);

  const handleRunSearch = async (): Promise<void> => {
    const doc = pdfDocRef.current;
    const query = searchQuery.trim().toLowerCase();
    if (!doc || query.length < 2) {
      return;
    }

    setIsSearching(true);
    setSearchPerformed(true);
    const hits: SearchHit[] = [];

    try {
      const maxSearchPages = Math.min(doc.numPages, 400);
      for (let i = 1; i <= maxSearchPages; i += 1) {
        const page = await doc.getPage(i);
        const textContent = await page.getTextContent();
        const combined = textContent.items
          .map((item) => ('str' in item ? item.str : ''))
          .join(' ')
          .replace(/\s+/g, ' ');
        const idx = combined.toLowerCase().indexOf(query);
        if (idx >= 0) {
          const start = Math.max(0, idx - 45);
          const end = Math.min(combined.length, idx + query.length + 75);
          hits.push({
            pageNumber: i,
            snippet: `${start > 0 ? '...' : ''}${combined.slice(start, end)}${end < combined.length ? '...' : ''}`,
          });
          if (hits.length >= 40) {
            break;
          }
        }
      }
      setSearchResults(hits);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddBookmark = (): void => {
    if (!record || currentPage < 1) {
      return;
    }
    if (bookmarks.some((b) => b.pageNumber === currentPage)) {
      return;
    }
    const next: PdfBookmark[] = [
      ...bookmarks,
      {
        pageNumber: currentPage,
        label: `Halaman ${currentPage}`,
        createdAt: new Date().toLocaleDateString('id-ID'),
      },
    ].sort((a, b) => a.pageNumber - b.pageNumber);
    setBookmarks(next);
    saveBookmarks(record.id, next);
  };

  const handleRemoveBookmark = (pageNum: number): void => {
    if (!record) {
      return;
    }
    const next = bookmarks.filter((b) => b.pageNumber !== pageNum);
    setBookmarks(next);
    saveBookmarks(record.id, next);
  };

  // Keyboard shortcuts
  useEffect(() => {
    if (!record) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if (event.key === 'Escape') {
        if (showShortcuts) {
          setShowShortcuts(false);
        } else if (drawerOpen) {
          setDrawerOpen(false);
        } else if (isFocusMode) {
          setIsFocusMode(false);
        } else {
          onClose();
        }
        return;
      }

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'f' && isPdf) {
        event.preventDefault();
        openDrawer('search');
        return;
      }

      if (isTyping) {
        return;
      }

      if (event.key === '?') {
        event.preventDefault();
        setShowShortcuts((prev) => !prev);
      } else if (event.key === 'ArrowRight' || event.key === ' ') {
        event.preventDefault();
        goNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'Home') {
        event.preventDefault();
        goToPage(1);
      } else if (event.key === 'End') {
        event.preventDefault();
        goToPage(numPages);
      } else if (event.key === '+' || event.key === '=') {
        event.preventDefault();
        setZoomPercent((z) => Math.min(250, z + 15));
      } else if (event.key === '-') {
        event.preventDefault();
        setZoomPercent((z) => Math.max(50, z - 15));
      } else if (event.key === '0') {
        event.preventDefault();
        setZoomPercent(100);
      } else if (event.key.toLowerCase() === 'z') {
        setIsFocusMode((prev) => !prev);
      } else if (event.key.toLowerCase() === 'f') {
        void toggleFullscreen();
      } else if (event.key.toLowerCase() === 'm' && isPdf) {
        setMode((prev) => (prev === 'flipbook' ? 'single' : 'flipbook'));
      } else if (event.key.toLowerCase() === 'g' && isPdf) {
        setIsLoupeEnabled((prev) => {
          if (prev) {
            setLoupeState(null);
          }
          return !prev;
        });
      } else if (event.key.toLowerCase() === 't' && isPdf) {
        openDrawer('toc');
      } else if (event.key.toLowerCase() === 'b' && isPdf) {
        openDrawer('bookmarks');
      } else if (event.key === '/' && isPdf) {
        event.preventDefault();
        openDrawer('search');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    record,
    isPdf,
    showShortcuts,
    drawerOpen,
    isFocusMode,
    numPages,
    goNext,
    goPrev,
    goToPage,
    onClose,
    openDrawer,
    toggleFullscreen,
  ]);

  if (!record) {
    return null;
  }

  const isCurrentBookmarked = bookmarks.some((b) => b.pageNumber === currentPage);
  const tocSourceLabel =
    tocSource === 'outline'
      ? 'Sumber: metadata PDF'
      : tocSource === 'extracted_toc'
        ? 'Diekstrak otomatis dari halaman Daftar Isi'
        : null;

  return (
    <div
      ref={rootRef}
      className="fixed inset-0 z-50 flex flex-col bg-[#374151] text-white"
      role="dialog"
      aria-modal="true"
      aria-label={`Pembaca ${record.title}`}
    >
      {/* Top Toolbar */}
      {!isFocusMode ? (
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#E2E8F0] bg-white px-4 text-[#0F172A] shadow-sm">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <img
              src={appIcon}
              alt="Logo RepoBIG"
              className="h-8 w-8 shrink-0 rounded-lg object-contain shadow-xs"
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-bold text-[#0F172A]">{record.title}</div>
              <div className="truncate text-[11px] text-[#64748B]">
                {record.author_or_creator || fileName}
                {record.file_size_bytes > 0 ? ` • ${formatBytes(record.file_size_bytes)}` : ''}
              </div>
            </div>
          </div>

          {isPdf ? (
            <div className="hidden items-center gap-1.5 lg:flex">
              <div className="inline-flex items-center rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-0.5">
                <button
                  type="button"
                  onClick={() => setMode('flipbook')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                    mode === 'flipbook'
                      ? 'bg-[#1E3A8A] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  )}
                >
                  <FlipbookIcon2D className="h-3.5 w-3.5" />
                  Flipbook
                </button>
                <button
                  type="button"
                  onClick={() => setMode('single')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                    mode === 'single'
                      ? 'bg-[#1E3A8A] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  )}
                >
                  <SinglePageIcon2D className="h-3.5 w-3.5" />
                  Tunggal
                </button>
                <button
                  type="button"
                  onClick={() => setMode('native')}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors',
                    mode === 'native'
                      ? 'bg-[#1E3A8A] text-white shadow-xs'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  )}
                >
                  PDF
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setIsLoupeEnabled((prev) => {
                    if (prev) {
                      setLoupeState(null);
                    }
                    return !prev;
                  });
                }}
                className={cn(
                  'inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition-colors',
                  isLoupeEnabled
                    ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white shadow-xs'
                    : 'border-[#CBD5E1] bg-white text-[#1E3A8A] hover:bg-[#EFF6FF]'
                )}
                title="Kaca Pembesar Detail Halaman tanpa mengubah ukuran buku (G)"
              >
                <LoupeZoomIcon2D className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Detail</span>
              </button>

              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] bg-white text-[#334155] transition-colors hover:bg-[#F1F5F9]"
                title="Putar halaman 90°"
              >
                <RotateCw className="h-3.5 w-3.5" />
              </button>

              <div
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#0F172A] px-2.5 font-mono text-xs font-semibold text-white"
                title="Durasi membaca"
              >
                <Clock className="h-3.5 w-3.5 text-sky-300" />
                {formatReadingTimer(elapsedSeconds)}
              </div>

              <button
                type="button"
                onClick={() => setIsFocusMode(true)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] bg-[#EFF6FF] text-[#1E3A8A] transition-colors hover:bg-[#DBEAFE]"
                title="Mode Fokus (Z)"
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null}

          <div className="flex shrink-0 items-center gap-1">
            {isPdf ? (
              <div className="mr-1 inline-flex items-center rounded-lg border border-[#CBD5E1] bg-[#F8FAFC] p-0.5">
                <button
                  type="button"
                  onClick={() =>
                    drawerOpen && drawerTab === 'toc' ? setDrawerOpen(false) : openDrawer('toc')
                  }
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                    drawerOpen && drawerTab === 'toc'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-[#334155] hover:bg-slate-200'
                  )}
                  title="Daftar Isi (T)"
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    drawerOpen && drawerTab === 'search'
                      ? setDrawerOpen(false)
                      : openDrawer('search')
                  }
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                    drawerOpen && drawerTab === 'search'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-[#334155] hover:bg-slate-200'
                  )}
                  title="Cari Kata (Ctrl+F)"
                >
                  <Search className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    drawerOpen && drawerTab === 'bookmarks'
                      ? setDrawerOpen(false)
                      : openDrawer('bookmarks')
                  }
                  className={cn(
                    'flex h-7 w-7 items-center justify-center rounded-md transition-colors',
                    drawerOpen && drawerTab === 'bookmarks'
                      ? 'bg-[#1E3A8A] text-white'
                      : 'text-[#334155] hover:bg-slate-200'
                  )}
                  title="Bookmark (B)"
                >
                  <Bookmark className="h-4 w-4" />
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={() => setShowShortcuts(true)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#334155] transition-colors hover:border-[#CBD5E1] hover:bg-[#F1F5F9]"
              title="Pintasan Keyboard (?)"
            >
              <Keyboard className="h-4 w-4" />
            </button>

            {typeof window !== 'undefined' && window.repoig?.windowControl ? (
              <button
                type="button"
                onClick={handleMinimizeWindow}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#334155] transition-colors hover:border-[#CBD5E1] hover:bg-[#F1F5F9]"
                title="Kecilkan Jendela (Minimize)"
                aria-label="Minimize jendela"
              >
                <Minus className="h-4 w-4" />
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => void toggleFullscreen()}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-[#334155] transition-colors hover:border-[#CBD5E1] hover:bg-[#F1F5F9]"
              title={isFullscreen ? 'Pulihkan Ukuran Jendela (F)' : 'Perbesar Penuh / Maximize (F)'}
              aria-label={isFullscreen ? 'Pulihkan ukuran jendela' : 'Perbesar penuh jendela'}
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="ml-1 flex h-8 w-8 items-center justify-center rounded-lg border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
              title="Tutup Pembaca (Esc)"
              aria-label="Tutup pembaca"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>
      ) : (
        <button
          type="button"
          onClick={() => setIsFocusMode(false)}
          className="fixed right-4 top-4 z-50 inline-flex items-center gap-1.5 rounded-full bg-slate-900/80 px-3 py-1.5 text-xs font-semibold text-white shadow-lg backdrop-blur-xs transition-colors hover:bg-slate-900"
        >
          <EyeOff className="h-3.5 w-3.5" />
          Keluar Mode Fokus (Z)
        </button>
      )}

      {/* Main Content Area */}
      <div className="relative flex flex-1 overflow-hidden">
        {drawerOpen && isPdf && !isFocusMode ? (
          <aside className="z-30 flex w-80 shrink-0 flex-col border-r border-[#CBD5E1] bg-white text-[#0F172A] shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
              <h3 className="text-sm font-bold text-[#0F172A]">Navigasi Naskah</h3>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-lg text-[#64748B] hover:bg-slate-100 hover:text-[#0F172A]"
                aria-label="Tutup navigasi"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex gap-1 border-b border-[#E2E8F0] bg-[#F8FAFC] p-2">
              <button
                type="button"
                onClick={() => setDrawerTab('toc')}
                className={cn(
                  'inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors',
                  drawerTab === 'toc'
                    ? 'bg-[#1E3A8A] text-white'
                    : 'text-[#475569] hover:bg-slate-200'
                )}
              >
                <List className="h-3.5 w-3.5" />
                Daftar Isi
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('search')}
                className={cn(
                  'inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors',
                  drawerTab === 'search'
                    ? 'bg-[#1E3A8A] text-white'
                    : 'text-[#475569] hover:bg-slate-200'
                )}
              >
                <Search className="h-3.5 w-3.5" />
                Cari Kata
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('bookmarks')}
                className={cn(
                  'inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-colors',
                  drawerTab === 'bookmarks'
                    ? 'bg-[#1E3A8A] text-white'
                    : 'text-[#475569] hover:bg-slate-200'
                )}
              >
                <Bookmark className="h-3.5 w-3.5" />
                Bookmark
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {drawerTab === 'toc' ? (
                isLoadingToc ? (
                  <div className="flex flex-col items-center justify-center gap-2 py-10 text-xs text-[#64748B]">
                    <Loader2 className="h-5 w-5 animate-spin text-[#1E3A8A]" />
                    <span>Mengekstrak daftar isi dari naskah...</span>
                  </div>
                ) : tocEntries.length > 0 ? (
                  <div className="space-y-2">
                    {tocSourceLabel ? (
                      <div className="rounded-lg bg-[#EFF6FF] px-3 py-1.5 text-[11px] font-medium text-[#1E3A8A]">
                        {tocSourceLabel} ({tocEntries.length} bagian)
                      </div>
                    ) : null}
                    <ul className="space-y-0.5">
                      {tocEntries.map((entry, idx) => (
                        <li key={`${entry.title}-${idx}`}>
                          <button
                            type="button"
                            disabled={entry.pageNumber === null}
                            onClick={() => {
                              if (entry.pageNumber) {
                                goToPage(entry.pageNumber);
                              }
                            }}
                            style={{ paddingLeft: `${8 + entry.depth * 14}px` }}
                            className="flex w-full items-start justify-between gap-2 rounded-lg py-1.5 pr-2 text-left text-xs text-[#1E293B] transition-colors hover:bg-[#EFF6FF] hover:text-[#1E3A8A] disabled:opacity-50"
                          >
                            <span className="leading-snug">{entry.title}</span>
                            {entry.printedPage || entry.pageNumber ? (
                              <span className="shrink-0 font-mono text-[10px] text-[#64748B]">
                                {entry.printedPage ?? entry.pageNumber}
                              </span>
                            ) : null}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-center">
                    <BookOpen className="mx-auto mb-2.5 h-8 w-8 text-[#1E3A8A]/70" />
                    <div className="text-sm font-bold text-[#0F172A]">
                      Daftar Isi Otomatis Tidak Tersedia
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
                      Naskah PDF ini tidak memiliki metadata bab maupun halaman Daftar Isi yang
                      dapat diekstrak. Anda dapat mencari kata kunci langsung di dalam naskah.
                    </p>
                    <Button
                      variant="primary"
                      onClick={() => openDrawer('search')}
                      icon={<Search className="h-3.5 w-3.5" />}
                      className="mt-4 h-8.5 w-full justify-center text-xs"
                    >
                      Buka Pencarian Kata
                    </Button>
                  </div>
                )
              ) : null}

              {drawerTab === 'search' ? (
                <div className="space-y-3">
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void handleRunSearch();
                    }}
                    className="flex gap-1.5"
                  >
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={searchQuery}
                      onChange={(event) => setSearchQuery(event.target.value)}
                      placeholder="Ketik kata kunci (min. 2 huruf)..."
                      className="h-9 flex-1 rounded-lg border border-[#CBD5E1] px-2.5 text-xs text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
                    />
                    <Button
                      type="submit"
                      variant="primary"
                      disabled={isSearching || searchQuery.trim().length < 2}
                      className="h-9 px-3 text-xs"
                    >
                      {isSearching ? '...' : 'Cari'}
                    </Button>
                  </form>

                  {isSearching ? (
                    <div className="py-6 text-center text-xs text-[#64748B]">
                      Memindai teks naskah PDF...
                    </div>
                  ) : searchPerformed && searchResults.length === 0 ? (
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center text-xs text-[#64748B]">
                      Tidak ditemukan hasil untuk &quot;{searchQuery}&quot;.
                    </div>
                  ) : (
                    <ul className="space-y-2">
                      {searchResults.map((hit, idx) => (
                        <li key={`${hit.pageNumber}-${idx}`}>
                          <button
                            type="button"
                            onClick={() => goToPage(hit.pageNumber)}
                            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 text-left transition-colors hover:border-[#93C5FD] hover:bg-[#EFF6FF]"
                          >
                            <div className="font-mono text-[10px] font-bold text-[#1E3A8A]">
                              Halaman {hit.pageNumber}
                            </div>
                            <div className="mt-1 line-clamp-3 text-xs text-[#334155]">
                              {hit.snippet}
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}

              {drawerTab === 'bookmarks' ? (
                <div className="space-y-3">
                  <Button
                    variant={isCurrentBookmarked ? 'outline' : 'primary'}
                    onClick={handleAddBookmark}
                    disabled={isCurrentBookmarked}
                    icon={<Bookmark className="h-3.5 w-3.5" />}
                    className="h-8.5 w-full justify-center text-xs"
                  >
                    {isCurrentBookmarked
                      ? `Halaman ${currentPage} Sudah Ditandai`
                      : `Tandai Halaman ${currentPage}`}
                  </Button>

                  {bookmarks.length === 0 ? (
                    <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-center text-xs text-[#64748B]">
                      Belum ada bookmark tersimpan untuk koleksi ini.
                    </div>
                  ) : (
                    <ul className="space-y-1.5">
                      {bookmarks.map((bm) => (
                        <li
                          key={bm.pageNumber}
                          className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => goToPage(bm.pageNumber)}
                            className="flex-1 text-left text-xs font-semibold text-[#1E293B] hover:text-[#1E3A8A]"
                          >
                            {bm.label}
                            <span className="ml-2 font-normal text-[#64748B]">{bm.createdAt}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveBookmark(bm.pageNumber)}
                            className="text-[#94A3B8] hover:text-[#B91C1C]"
                            title="Hapus bookmark"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>
          </aside>
        ) : null}

        {/* Reading Canvas */}
        <div className="relative flex flex-1 items-center justify-center overflow-auto bg-[#374151] p-4">
          {isLoading ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-slate-800/80 px-8 py-6 text-slate-100 shadow-xl">
              <Loader2 className="h-7 w-7 animate-spin text-sky-300" />
              <span className="text-sm font-medium">Memuat naskah digital...</span>
            </div>
          ) : errorMessage ? (
            <div className="rounded-xl border border-red-300 bg-red-50 px-6 py-4 text-sm text-red-800 shadow-lg">
              {errorMessage}
            </div>
          ) : isPdf && mode === 'native' && nativePdfUrl ? (
            <iframe
              src={nativePdfUrl}
              title={record.title}
              className="h-full w-full rounded-lg border border-slate-500 bg-white shadow-2xl"
            />
          ) : isPdf && renderedLeft ? (
            <>
              <button
                type="button"
                onClick={goPrev}
                disabled={currentPage <= 1}
                className="fixed top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-slate-900/55 text-white shadow-lg transition-all hover:bg-[#1E3A8A] disabled:opacity-30"
                style={{ left: drawerOpen && !isFocusMode ? '336px' : '16px' }}
                aria-label="Halaman sebelumnya"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>

              <div
                className={cn(
                  'relative flex items-center justify-center transition-opacity duration-150',
                  isRendering ? 'opacity-80' : 'opacity-100',
                  displayedPages.length === 2 && renderedRight ? 'gap-0' : 'gap-4'
                )}
              >
                <div className="relative bg-white shadow-2xl">
                  <img
                    src={renderedLeft.dataUrl}
                    alt={`Halaman ${displayedPages[0]}`}
                    style={{ width: `${renderedLeft.width}px`, height: `${renderedLeft.height}px` }}
                    className={cn(
                      'block select-none',
                      isLoupeEnabled ? 'cursor-zoom-in' : 'cursor-default'
                    )}
                    draggable={false}
                    onMouseMove={(e) =>
                      handleLoupeMove(
                        e,
                        renderedLeft.dataUrl,
                        renderedLeft.width,
                        renderedLeft.height
                      )
                    }
                    onMouseLeave={handleLoupeLeave}
                  />
                  {displayedPages.length === 2 && renderedRight ? (
                    <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-slate-900/20 to-transparent" />
                  ) : null}
                </div>

                {displayedPages.length === 2 && renderedRight ? (
                  <div className="relative bg-white shadow-2xl">
                    <img
                      src={renderedRight.dataUrl}
                      alt={`Halaman ${displayedPages[1]}`}
                      style={{
                        width: `${renderedRight.width}px`,
                        height: `${renderedRight.height}px`,
                      }}
                      className={cn(
                        'block select-none',
                        isLoupeEnabled ? 'cursor-zoom-in' : 'cursor-default'
                      )}
                      draggable={false}
                      onMouseMove={(e) =>
                        handleLoupeMove(
                          e,
                          renderedRight.dataUrl,
                          renderedRight.width,
                          renderedRight.height
                        )
                      }
                      onMouseLeave={handleLoupeLeave}
                    />
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-slate-900/20 to-transparent" />
                  </div>
                ) : null}

                {/* Detail Magnifier Loupe Lens (2.4x without changing book dimensions) */}
                {isLoupeEnabled && loupeState?.visible ? (
                  <div
                    className="pointer-events-none fixed z-40 rounded-full border-2 border-[#1E3A8A] bg-white shadow-2xl ring-2 ring-white/80"
                    style={{
                      width: '196px',
                      height: '196px',
                      left: `${loupeState.clientX - 98}px`,
                      top: `${loupeState.clientY - 98}px`,
                      backgroundImage: `url("${loupeState.src}")`,
                      backgroundRepeat: 'no-repeat',
                      backgroundSize: `${loupeState.imgW * 2.4}px ${loupeState.imgH * 2.4}px`,
                      backgroundPosition: `${98 - loupeState.relX * 2.4}px ${98 - loupeState.relY * 2.4}px`,
                    }}
                  >
                    <span className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#1E3A8A]/50" />
                    <span className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-slate-900/75 px-2 py-0.5 font-mono text-[9px] font-bold text-white">
                      2.4x Detail
                    </span>
                  </div>
                ) : null}

                {isRendering ? (
                  <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-slate-900/75 px-3 py-1 text-[11px] font-medium text-white shadow">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Merender...
                  </span>
                ) : null}
              </div>

              <button
                type="button"
                onClick={goNext}
                disabled={currentPage >= numPages || displayedPages.includes(numPages)}
                className="fixed right-4 top-1/2 z-20 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-slate-900/55 text-white shadow-lg transition-all hover:bg-[#1E3A8A] disabled:opacity-30"
                aria-label="Halaman berikutnya"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          ) : isPdf && numPages > 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl bg-slate-800/80 px-8 py-6 text-slate-100 shadow-xl">
              <Loader2 className="h-7 w-7 animate-spin text-sky-300" />
              <span className="text-sm font-medium">Merender halaman pertama...</span>
            </div>
          ) : isImage && imageUrl ? (
            <div className="flex min-h-full items-center justify-center">
              <img
                src={imageUrl}
                alt={record.title}
                style={{ width: `${zoomPercent}%`, maxWidth: 'none' }}
                className="rounded bg-white shadow-2xl transition-all duration-150"
              />
            </div>
          ) : null}
        </div>
      </div>

      {/* Bottom Toolbar */}
      {!isFocusMode ? (
        <footer className="flex h-12 shrink-0 items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white px-4 text-[#0F172A]">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.max(50, z - 15))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9]"
              title="Perkecil (-)"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="w-12 text-center font-mono text-xs font-semibold text-[#0F172A]">
              {zoomPercent}%
            </span>
            <button
              type="button"
              onClick={() => setZoomPercent((z) => Math.min(250, z + 15))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9]"
              title="Perbesar (+)"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomPercent(100)}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9]"
              title="Reset zoom (0)"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          {isPdf && numPages > 0 ? (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => goToPage(1)}
                disabled={currentPage <= 1}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-40"
                title="Halaman pertama (Home)"
              >
                <ChevronsLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={goPrev}
                disabled={currentPage <= 1}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>

              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  const parsed = Number(pageInput);
                  if (!Number.isNaN(parsed)) {
                    goToPage(parsed);
                  }
                }}
                className="flex items-center gap-1 px-1"
              >
                <input
                  type="text"
                  inputMode="numeric"
                  value={pageInput}
                  onChange={(event) => setPageInput(event.target.value)}
                  onBlur={() => {
                    const parsed = Number(pageInput);
                    if (!Number.isNaN(parsed) && parsed >= 1) {
                      goToPage(parsed);
                    } else {
                      setPageInput(String(currentPage));
                    }
                  }}
                  className="h-7 w-12 rounded-md border border-[#CBD5E1] bg-[#F8FAFC] text-center font-mono text-xs font-semibold text-[#0F172A] focus:border-[#1E3A8A] focus:outline-none"
                  aria-label="Nomor halaman"
                />
                <span className="font-mono text-xs text-[#64748B]">/ {numPages}</span>
              </form>

              <button
                type="button"
                onClick={goNext}
                disabled={currentPage >= numPages || displayedPages.includes(numPages)}
                className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-40"
              >
                <span className="hidden sm:inline">Berikutnya</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => goToPage(numPages)}
                disabled={currentPage >= numPages || displayedPages.includes(numPages)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#CBD5E1] text-[#334155] hover:bg-[#F1F5F9] disabled:opacity-40"
                title="Halaman terakhir (End)"
              >
                <ChevronsRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div />
          )}

          <div className="min-w-[110px] text-right text-xs font-semibold text-[#475569]">
            {isPdf && numPages > 0 ? `${progressPercent}% Telah Dibaca` : ''}
          </div>
        </footer>
      ) : null}

      {/* Keyboard Shortcuts Modal */}
      {showShortcuts ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowShortcuts(false);
            }
          }}
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[#CBD5E1] bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0F172A] px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <Keyboard className="h-5 w-5 text-sky-300" />
                <h3 className="text-base font-bold">Pintasan Keyboard Pembaca</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowShortcuts(false)}
                className="text-slate-300 hover:text-white"
                aria-label="Tutup pintasan"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-3 bg-[#F8FAFC] p-6 sm:grid-cols-2">
              {SHORTCUTS.map((item) => (
                <div
                  key={item.label}
                  className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-xs text-[#334155]"
                >
                  <span>{item.label}</span>
                  <kbd className="shrink-0 rounded-md border border-[#CBD5E1] bg-[#F1F5F9] px-2 py-1 font-mono text-[11px] font-bold text-[#1E3A8A]">
                    {item.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
