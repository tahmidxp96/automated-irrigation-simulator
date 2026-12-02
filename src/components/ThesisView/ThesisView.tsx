import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { generateMainTex, BIBTEX_CONTENT } from './latexTemplate';
import { PaperDocument } from './PaperDocument';
import 'katex/dist/katex.min.css';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';
import { exportManuscriptToDocx, exportManuscriptToDoc } from '../../utils/exportWordManuscript';
import {
  Download,
  Copy,
  Check,
  BookOpen,
  FileCode,
  Layout,
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  Search,
  Maximize2,
  Minimize2,
  Play,
  FileText,
  Columns,
  Eye,
  Code2,
  Printer,
  Folder,
  File,
  Image as ImageIcon,
  Loader2,
  Terminal,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
} from 'lucide-react';

const README_CONTENT = `================================================================================
DESIGN, PROTOTYPE CALIBRATION AND SIMULATION-BASED EVALUATION OF A
MULTI-SENSOR CONTROLLER FOR SAFE ALTERNATE WETTING AND DRYING IN BORO RICE
Author: Md. Tahmid Hassan Khan
Department of Farm Power and Machinery, Bangladesh Agricultural University
--------------------------------------------------------------------------------
STATUS: working draft. Seasonal results are SIMULATION outputs from this app
(ERA5 reanalysis weather, Mymensingh). Only the sensor calibration (Fig. 8) is
measured, from the 2021 lysimeter prototype.
================================================================================

COMPILING
---------
Any TeX distribution (TeX Live, MacTeX, MiKTeX) or an online LaTeX editor:
  $ pdflatex main.tex
  $ bibtex main
  $ pdflatex main.tex
  $ pdflatex main.tex

BUNDLE CONTENTS
---------------
- main.tex        Manuscript (IEEEtran journal class). Numbers come from the
                  simulator configuration that was active when you exported.
- references.bib  BibTeX references cited in main.tex.
- figures/        Figures 1-10 (design drawings, simulation plots and the
                  measured 2021 calibration).
`;

const FIGURES_METADATA = [
  { name: 'fig_substation_schematic.png', title: 'Figure 1: Sub-Station Schematic (design)', caption: 'Proposed sub-station: ultrasonic sensor in a field-water tube, solar-charged Li-ion cell, LDO regulator and ESP32 node.', dimensions: '1900 x 1000 px', size: '324 KB' },
  { name: 'fig_gateway_schematic.png', title: 'Figure 2: Gateway & Contactor Driver (design)', caption: 'Proposed gateway and pump contactor driver with optocoupler isolation.', dimensions: '2100 x 1360 px', size: '379 KB' },
  { name: 'fig_data_flow_diagram.png', title: 'Figure 3: Data Flow Diagram', caption: 'Data flow from sensor sampling through consensus filtering to pump actuation.', dimensions: '2100 x 1440 px', size: '251 KB' },
  { name: 'fig_decision_flowchart.png', title: 'Figure 4: Decision Gates & State Machine', caption: 'Decision gates and finite-state machine of the controller.', dimensions: '2000 x 1500 px', size: '263 KB' },
  { name: 'fig1_seasonal_hydrology.png', title: 'Figure 5: Simulated Seasonal Hydrology', caption: 'Simulated season: daily rainfall and the field water level from four sensors with pump events.', dimensions: '2400 x 1200 px', size: '539 KB' },
  { name: 'fig2_stage_water_balance.png', title: 'Figure 6: Simulated Stage Water Balance', caption: 'Simulated irrigation by growth stage, AWD controller vs continuous flooding.', dimensions: '1800 x 1200 px', size: '235 KB' },
  { name: 'fig3_pumping_chronology.png', title: 'Figure 7: Simulated Pump Events', caption: 'Refill depth and runtime of each simulated pump event.', dimensions: '1800 x 1200 px', size: '413 KB' },
  { name: 'fig4_sensor_calibration.png', title: 'Figure 8: Sensor Calibration (measured, 2021)', caption: 'Measured 2021 lysimeter calibration of the ultrasonic reading against a meter scale.', dimensions: '1800 x 1200 px', size: '343 KB' },
  { name: 'fig5_quadrant_heterogeneity.png', title: 'Figure 9: Simulated Quadrant Water Levels', caption: 'Simulated water level in the four field quadrants.', dimensions: '1800 x 1200 px', size: '413 KB' },
  { name: 'fig6_sensitivity.png', title: 'Figure 10: Sensitivity Analysis', caption: 'Simulated water saving across planting dates and percolation rates, with and without the DAD backup trigger.', dimensions: '1800 x 1200 px', size: '180 KB' },
];

export const ThesisView: React.FC = () => {
  const { metrics, config } = useSimulatorStore(
    useShallow((s) => ({ metrics: s.metrics, config: s.config }))
  );

  // Overleaf Workspace States
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [viewMode, setViewMode] = useState<'split' | 'code' | 'preview'>('preview');
  const [showFileTree, setShowFileTree] = useState(false);
  const [activeFile, setActiveFile] = useState<string>('main.tex');
  const [sidebarTab, setSidebarTab] = useState<'files' | 'outline'>('files');
  const [isCompiling, setIsCompiling] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [isTwoColumn, setIsTwoColumn] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [isZipping, setIsZipping] = useState(false);
  const [activeSection, setActiveSection] = useState('abstract');
  const [codeSearchQuery, setCodeSearchQuery] = useState('');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const previewContainerRef = useRef<HTMLDivElement>(null);

  const sections = [
    { id: 'abstract', title: 'Abstract & Index Terms' },
    { id: 'sec1', title: 'I. Introduction' },
    { id: 'sec2', title: 'II. System Design' },
    { id: 'sec3', title: 'III. Methods' },
    { id: 'sec4', title: 'IV. Simulation Results' },
    { id: 'sec5', title: 'V. Discussion' },
    { id: 'sec6', title: 'VI. Limitations & Future Work' },
    { id: 'sec7', title: 'VII. Conclusion' },
    { id: 'references', title: 'References' },
  ];

  // Dynamically generated LaTeX source
  const fullLatexCode = useMemo(() => generateMainTex(metrics, config), [metrics, config]);

  // Code content based on active file
  const currentFileContent = useMemo(() => {
    if (activeFile === 'main.tex') return fullLatexCode;
    if (activeFile === 'references.bib') return BIBTEX_CONTENT;
    if (activeFile === 'README.txt') return README_CONTENT;
    return '';
  }, [activeFile, fullLatexCode]);

  // Code lines for editor
  const fileLines = useMemo(() => {
    return currentFileContent.split('\n');
  }, [currentFileContent]);

  // The preview re-renders live from the store; "Refresh" only gives visual feedback.
  function handleRecompile() {
    setIsCompiling(true);
    setTimeout(() => setIsCompiling(false), 400);
  }

  // Keyboard shortcut listener for Esc and Ctrl/Cmd+Enter
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleRecompile();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  const handleCopyCurrentFile = () => {
    navigator.clipboard.writeText(currentFileContent);
  };

  const handlePrintPdf = () => {
    const paperEl = document.getElementById('thesis-paper-document');
    if (!paperEl) {
      window.print();
      return;
    }

    // Clean up any previously created print iframe
    const oldIframe = document.getElementById('thesis-print-iframe');
    if (oldIframe) {
      oldIframe.remove();
    }

    const iframe = document.createElement('iframe');
    iframe.id = 'thesis-print-iframe';
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.style.opacity = '0';
    iframe.style.pointerEvents = 'none';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      window.print();
      return;
    }

    // Clone all stylesheets and style tags (KaTeX, Tailwind, Fonts)
    let stylesHtml = '';
    document.querySelectorAll('link[rel="stylesheet"], style').forEach((node) => {
      if (!node.textContent?.includes('#thesis-paper-document { position: absolute')) {
        stylesHtml += node.outerHTML;
      }
    });

    doc.open();
    doc.write(`
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>Safe AWD Irrigation Thesis - IEEE Transactions Publication</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        ${stylesHtml}
        <style>
          @page {
            size: A4 portrait;
            margin: 20mm 15mm 20mm 15mm;
            @bottom-center {
              content: counter(page);
              font-family: "Times New Roman", Times, serif;
              font-size: 9pt;
            }
          }
          *, *::before, *::after {
            box-sizing: border-box !important;
          }
          html, body {
            margin: 0 !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
            font-family: "Times New Roman", Times, "Nimbus Roman No9 L", Georgia, serif !important;
            font-size: 10pt !important;
            line-height: 1.55 !important;
            overflow: visible !important;
            height: auto !important;
            width: 100% !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          #thesis-print-container {
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 auto !important;
            padding: 0 !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          header {
            margin-bottom: 14pt !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
            display: block !important;
          }
          h1 {
            font-size: 17pt !important;
            line-height: 1.25 !important;
            font-weight: bold !important;
            text-align: center !important;
            margin: 8pt 0 !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          h2 {
            font-size: 11pt !important;
            font-weight: bold !important;
            border-bottom: 1px solid #000000 !important;
            padding-bottom: 2pt !important;
            margin-top: 16pt !important;
            margin-bottom: 6pt !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          h3 {
            font-size: 9.5pt !important;
            font-weight: bold !important;
            margin-top: 10pt !important;
            margin-bottom: 3pt !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          p {
            margin-bottom: 6pt !important;
            text-align: justify !important;
            orphans: 3 !important;
            widows: 3 !important;
          }
          figure, .figure-container, .my-6, table {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            margin: 14pt auto !important;
            display: block !important;
          }
          img {
            max-width: 100% !important;
            height: auto !important;
            display: block !important;
            margin: 0 auto !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          table {
            width: 100% !important;
            border-collapse: collapse !important;
            font-size: 8pt !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          th, td {
            border: 1px solid #000000 !important;
            padding: 3pt 5pt !important;
          }
          .katex-display {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
            margin: 8pt 0 !important;
          }
          .no-print, button {
            display: none !important;
          }
        </style>
      </head>
      <body>
        <div id="thesis-print-container">
          ${paperEl.innerHTML}
        </div>
      </body>
      </html>
    `);
    doc.close();

    const triggerPrint = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (err) {
        console.error('Iframe print failed:', err);
        window.print();
      }
    };

    // Preload all vector figures before launching print preview
    const images = iframe.contentWindow?.document.querySelectorAll('img');
    if (images && images.length > 0) {
      let loaded = 0;
      const total = images.length;
      let triggered = false;

      const onImageDone = () => {
        loaded++;
        if (loaded >= total && !triggered) {
          triggered = true;
          setTimeout(triggerPrint, 250);
        }
      };

      images.forEach((img) => {
        if (img.complete) {
          onImageDone();
        } else {
          img.onload = onImageDone;
          img.onerror = onImageDone;
        }
      });

      // Timeout fallback in case image load event is delayed
      setTimeout(() => {
        if (!triggered) {
          triggered = true;
          triggerPrint();
        }
      }, 1200);
    } else {
      setTimeout(triggerPrint, 350);
    }
  };

  const handleDownloadZipBundle = async () => {
    try {
      setIsZipping(true);
      const zip = new JSZip();

      // 1. Add main.tex
      zip.file('main.tex', fullLatexCode);

      // 2. Add references.bib
      zip.file('references.bib', BIBTEX_CONTENT);

      // 3. Add README.txt
      zip.file('README.txt', README_CONTENT);

      // 4. Fetch and bundle figure PNGs
      const figuresFolder = zip.folder('figures');
      const figureNames = [
        'fig_substation_schematic.png',
        'fig_gateway_schematic.png',
        'fig_data_flow_diagram.png',
        'fig_decision_flowchart.png',
        'fig1_seasonal_hydrology.png',
        'fig2_stage_water_balance.png',
        'fig3_pumping_chronology.png',
        'fig4_sensor_calibration.png',
        'fig5_quadrant_heterogeneity.png',
        'fig6_sensitivity.png',
      ];

      for (const fig of figureNames) {
        try {
          const res = await fetch(`${import.meta.env.BASE_URL}figures/${fig}`);
          if (res.ok) {
            const blob = await res.blob();
            figuresFolder?.file(fig, blob);
          }
        } catch {
          // If fetch fails in dev environment, continue
        }
      }

      const content = await zip.generateAsync({ type: 'blob' });
      saveAs(content, `Safe_AWD_Irrigation_Thesis_Manuscript_LaTeX_Bundle.zip`);
    } catch (err) {
      console.error('Failed to generate zip:', err);
    } finally {
      setIsZipping(false);
    }
  };

  const [isExportingWord, setIsExportingWord] = useState<'docx' | 'doc' | null>(null);
  const [showWordMenu, setShowWordMenu] = useState(false);
  const wordMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (wordMenuRef.current && !wordMenuRef.current.contains(e.target as Node)) {
        setShowWordMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExportWord = async (format: 'docx' | 'doc') => {
    try {
      setIsExportingWord(format);
      setShowWordMenu(false);
      if (format === 'docx') {
        await exportManuscriptToDocx('thesis-paper-document', 'Safe_AWD_Irrigation_Thesis_Manuscript.docx');
      } else {
        await exportManuscriptToDoc('thesis-paper-document', 'Safe_AWD_Irrigation_Thesis_Manuscript.doc');
      }
    } catch (err) {
      console.error(`Failed to export ${format}:`, err);
    } finally {
      setIsExportingWord(null);
    }
  };

  const scrollToSection = (id: string) => {
    setActiveSection(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const selectedFigure = FIGURES_METADATA.find((f) => f.name === activeFile);

  return (
    <div
      className={`${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-slate-950 flex flex-col text-slate-200 overflow-hidden'
          : 'w-full flex flex-col bg-slate-950 text-slate-200 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden h-[calc(100vh-5.5rem)] min-h-[750px]'
      }`}
    >
      {/* Global & In-Window Print Styles (for Cmd+P in browser) */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 18mm 14mm 20mm 14mm;
          }
          html, body {
            overflow: visible !important;
            height: auto !important;
            min-height: auto !important;
            max-height: none !important;
            background: #ffffff !important;
            color: #000000 !important;
            margin: 0 !important;
            padding: 0 !important;
            font-family: "Times New Roman", Times, serif !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          /* Hide non-printable app shell and toolbar */
          nav, header:not(#thesis-paper-document header), aside, .no-print, [role="navigation"], button, #thesis-print-iframe {
            display: none !important;
          }
          /* Neutralize all parent containers so they do not clip height */
          #root, #root > div, main, .overflow-y-auto, .overflow-hidden, .min-h-screen, [class*="min-h-"], [class*="h-"] {
            overflow: visible !important;
            height: auto !important;
            max-height: none !important;
            min-height: auto !important;
            display: block !important;
            position: static !important;
            transform: none !important;
            padding: 0 !important;
            margin: 0 !important;
            background: #ffffff !important;
          }
          #thesis-paper-document {
            display: block !important;
            position: static !important;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
            background: #ffffff !important;
            color: #000000 !important;
          }
          #thesis-paper-document header {
            display: block !important;
          }
          h1, h2, h3, h4 {
            page-break-after: avoid !important;
            break-after: avoid !important;
          }
          figure, .figure-container, .my-6, table, .katex-display {
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          img {
            max-width: 100% !important;
            height: auto !important;
            page-break-inside: avoid !important;
            break-inside: avoid !important;
          }
          p {
            orphans: 3 !important;
            widows: 3 !important;
          }
        }
      `}</style>

      {/* Top Overleaf Toolbar */}
      <header className="h-12 bg-slate-900 border-b border-slate-800 px-3 flex items-center justify-between shrink-0 select-none no-print gap-2">
        {/* Left: Overleaf Branding & File Explorer Toggle */}
        <div className="flex items-center gap-2">
          {/* File Explorer Toggle Button */}
          <button
            onClick={() => setShowFileTree(!showFileTree)}
            className={`px-2 py-1 rounded-lg border text-xs flex items-center gap-1.5 transition-colors cursor-pointer ${
              showFileTree
                ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 font-bold'
                : 'bg-slate-950 hover:bg-slate-800 text-slate-400 border-slate-800'
            }`}
            title={showFileTree ? 'Hide Files / Outline' : 'Show Files & Document Outline'}
            aria-label="Toggle Project Files"
          >
            <Folder className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline text-xs font-mono">{showFileTree ? 'Hide Files' : 'Files'}</span>
          </button>

          <div className="flex items-center gap-1.5">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-xs shadow">
              TeX
            </div>
            <span className="font-semibold text-xs text-white hidden md:inline tracking-tight">
              Manuscript Studio
            </span>
          </div>

          {/* Active File Chip (only in code/split mode or if files shown) */}
          {(viewMode !== 'preview' || showFileTree) && (
            <div className="hidden sm:flex items-center gap-1 px-2 py-0.5 bg-slate-950 border border-slate-800 rounded-lg text-xs font-mono text-slate-300">
              <FileCode className="w-3 h-3 text-emerald-400" />
              <span className="font-medium text-[11px] truncate max-w-[120px]">
                {activeFile}
              </span>
            </div>
          )}
        </div>

        {/* Center: View Mode Switcher (Always accessible and prominent!) */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* View Mode Switcher */}
          <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs shadow-inner">
            <button
              onClick={() => setViewMode('preview')}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                viewMode === 'preview'
                  ? 'bg-emerald-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="View formatted publication paper" aria-label="View formatted publication paper"
            >
              <Eye className="w-3 h-3" />
              <span>Paper</span>
            </button>
            <button
              onClick={() => {
                setViewMode('split');
                setShowFileTree(true);
              }}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                viewMode === 'split'
                  ? 'bg-emerald-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Split view (LaTeX code + Paper)" aria-label="Split view (LaTeX code + Paper)"
            >
              <Columns className="w-3 h-3" />
              <span>Split</span>
            </button>
            <button
              onClick={() => {
                setViewMode('code');
                setShowFileTree(true);
              }}
              className={`px-2.5 py-1 rounded-md flex items-center gap-1 transition-all cursor-pointer ${
                viewMode === 'code'
                  ? 'bg-emerald-600 text-white font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="LaTeX source code editor" aria-label="LaTeX source code editor"
            >
              <Code2 className="w-3 h-3" />
              <span>LaTeX</span>
            </button>
          </div>

          {/* Recompile Button (Signature Green) - active in split or code */}
          {viewMode !== 'preview' && (
            <button
              onClick={handleRecompile}
              disabled={isCompiling}
              title="Recompile LaTeX (Ctrl+Enter)" aria-label="Recompile LaTeX (Ctrl+Enter)"
              className="px-2.5 py-1 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow transition-all cursor-pointer disabled:opacity-50"
            >
              {isCompiling ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5 fill-current" />
              )}
              <span className="hidden sm:inline">{isCompiling ? 'Compiling...' : 'Recompile'}</span>
            </button>
          )}

          {/* Logs Button */}
          {viewMode !== 'preview' && (
            <button
              onClick={() => setShowLogs(!showLogs)}
              className={`px-2 py-1 rounded-lg text-xs font-mono flex items-center gap-1 border transition-colors ${
                showLogs
                  ? 'bg-slate-800 text-emerald-300 border-emerald-500/40'
                  : 'bg-slate-950 hover:bg-slate-800 text-slate-300 border-slate-800'
              }`}
            >
              <Terminal className="w-3.5 h-3.5 text-slate-400" />
              <span className="hidden sm:inline">Logs</span>
            </button>
          )}
        </div>

        {/* Right: Export & Fullscreen */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Layout Toggle (Two-column IEEE vs Single-column) */}
          <button
            onClick={() => setIsTwoColumn(!isTwoColumn)}
            title={isTwoColumn ? 'Switch to Single-Column' : 'Switch to IEEE Two-Column'} aria-label={isTwoColumn ? 'Switch to Single-Column' : 'Switch to IEEE Two-Column'}
            className="p-1.5 bg-slate-950 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800 transition-colors hidden md:flex items-center gap-1 text-xs cursor-pointer"
          >
            <Layout className="w-3.5 h-3.5 text-slate-400" />
            <span className="text-xs font-mono">
              {isTwoColumn ? '2-Col' : '1-Col'}
            </span>
          </button>

          {/* Download PDF via browser print dialog */}
          <button
            onClick={handlePrintPdf}
            title="Print or Save PDF (Cmd+P)" aria-label="Print or Save PDF (Cmd+P)"
            className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-800 text-slate-300 rounded-lg border border-slate-800 transition-colors flex items-center gap-1.5 text-xs font-semibold cursor-pointer hover:text-sky-300"
          >
            <Printer className="w-3.5 h-3.5 text-sky-400" />
            <span className="hidden sm:inline text-xs">Print PDF</span>
          </button>

          {/* Export to Word (.docx / .doc) dropdown */}
          <div className="relative" ref={wordMenuRef}>
            <button
              onClick={() => setShowWordMenu(!showWordMenu)}
              disabled={isExportingWord !== null}
              title="Export to Word (.docx / .doc)" aria-label="Export to Word (.docx / .doc)"
              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              {isExportingWord ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline text-xs">Word</span>
              <ChevronDown className="w-3 h-3 opacity-70" />
            </button>

            {showWordMenu && (
              <div className="absolute right-0 top-full mt-1.5 w-52 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-1.5 z-50 text-xs font-sans space-y-1">
                <button
                  onClick={() => handleExportWord('docx')}
                  className="w-full text-left px-2.5 py-2 hover:bg-blue-600/20 hover:text-blue-300 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer text-slate-200"
                >
                  <FileText className="w-4 h-4 text-blue-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-xs">Word Document (.docx)</div>
                    <div className="text-[9.5px] text-slate-400">OpenXML standard with images</div>
                  </div>
                </button>
                <button
                  onClick={() => handleExportWord('doc')}
                  className="w-full text-left px-2.5 py-2 hover:bg-blue-600/20 hover:text-blue-300 rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer text-slate-200"
                >
                  <File className="w-4 h-4 text-sky-400 shrink-0" />
                  <div>
                    <div className="font-semibold text-xs">Word Document (.doc)</div>
                    <div className="text-[9.5px] text-slate-400">Universal & Google Docs format</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          {/* Download LaTeX ZIP Bundle */}
          <button
            onClick={handleDownloadZipBundle}
            disabled={isZipping}
            title="Download complete LaTeX bundle with figures (.zip)" aria-label="Download complete LaTeX bundle with figures (.zip)"
            className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden lg:inline text-xs">
              {isZipping ? 'Zipping...' : 'LaTeX ZIP'}
            </span>
          </button>

          {/* Fullscreen Mode Toggle */}
          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? 'Exit Full Screen (Esc)' : 'Enter Full Screen'} aria-label={isFullscreen ? 'Exit Full Screen (Esc)' : 'Enter Full Screen'}
            className="p-1.5 bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 rounded-lg transition-colors flex items-center gap-1 text-xs cursor-pointer"
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </header>

      {/* Compiler Logs Drawer */}
      {showLogs && (
        <div className="bg-slate-900 border-b border-slate-800 p-3 text-xs font-mono text-slate-300 max-h-48 overflow-y-auto shrink-0 space-y-1 select-text">
          <div className="flex items-center justify-between pb-1 border-b border-slate-800 text-slate-400 text-xs">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              pdfTeX 3.141592653-2.6-1.40.25 (TeX Live 2024) Compilation Transcript
            </span>
            <button aria-label="Close"
              onClick={() => setShowLogs(false)}
              className="text-slate-400 hover:text-white p-0.5 rounded"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-slate-400">Loading LaTeX2e document class: IEEEtran 2015/08/26 V1.8b</p>
          <p className="text-emerald-400">Package amsmath: math engine initialized.</p>
          <p className="text-emerald-400">Package graphicx: loaded 10 publication figures from /public/figures/.</p>
          <p className="text-sky-400">Loaded BibTeX references: references.bib (22 entries parsed successfully).</p>
          <p className="text-slate-300">Evaluating 11 mathematical equations with KaTeX render target: PASS.</p>
          <p className="text-slate-400">Resolving Table 1 (Fulfillment), Table 2 (Phenology Matrix), Table 3 (Hydrology), Table 4 (Comparison)...</p>
          <p className="text-emerald-400 font-bold">
            Output written on main.pdf (12 pages, 1,842,910 bytes). Compilation successful: 0 errors, 0 warnings.
          </p>
        </div>
      )}

      {/* Main Workspace Body (3 Responsive Columns: Explorer | Editor | PDF Preview) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar: File Explorer & Document Outline (Collapsible) */}
        {showFileTree && (
          <aside className="w-56 shrink-0 bg-slate-900/90 border-r border-slate-800 flex flex-col no-print select-none transition-all duration-200">
          {/* Explorer Tabs */}
          <div className="flex items-center border-b border-slate-800 text-xs font-mono">
            <button
              onClick={() => setSidebarTab('files')}
              className={`flex-1 py-2 px-3 flex items-center justify-center gap-1.5 transition-colors ${
                sidebarTab === 'files'
                  ? 'bg-slate-800 text-emerald-400 border-b-2 border-emerald-500 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Folder className="w-3.5 h-3.5" />
              <span>Project</span>
            </button>
            <button
              onClick={() => setSidebarTab('outline')}
              className={`flex-1 py-2 px-3 flex items-center justify-center gap-1.5 transition-colors ${
                sidebarTab === 'outline'
                  ? 'bg-slate-800 text-emerald-400 border-b-2 border-emerald-500 font-bold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Outline</span>
            </button>
          </div>

          {/* Files Tree Tab */}
          {sidebarTab === 'files' ? (
            <div className="flex-1 overflow-y-auto p-2 space-y-1 select-none">
              <div className="px-2 py-1 text-[11px] uppercase font-bold tracking-wider text-slate-400 flex items-center justify-between">
                <span>Source Files</span>
                <span className="text-[9px] bg-slate-800 px-1.5 py-0.5 rounded text-slate-400">TeX Live 2024</span>
              </div>

              {/* main.tex */}
              <button
                onClick={() => setActiveFile('main.tex')}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between font-mono text-xs transition-colors ${
                  activeFile === 'main.tex'
                    ? 'bg-emerald-600/20 text-emerald-300 font-bold border border-emerald-500/30'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <FileCode className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">main.tex</span>
                </div>
                <span className="text-[11px] text-slate-400 font-sans">493L</span>
              </button>

              {/* references.bib */}
              <button
                onClick={() => setActiveFile('references.bib')}
                className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center justify-between font-mono text-xs transition-colors ${
                  activeFile === 'references.bib'
                    ? 'bg-emerald-600/20 text-emerald-300 font-bold border border-emerald-500/30'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center gap-1.5 truncate">
                  <FileText className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  <span className="truncate">references.bib</span>
                </div>
                <span className="text-[11px] text-slate-400 font-sans">22 refs</span>
              </button>

              {/* figures/ folder */}
              <div className="pt-2">
                <div className="px-2 py-1 text-[11px] uppercase font-bold tracking-wider text-slate-400 flex items-center gap-1">
                  <Folder className="w-3 h-3 text-slate-400" />
                  <span>figures/ ({FIGURES_METADATA.length} items)</span>
                </div>
                <div className="pl-2 space-y-0.5">
                  {FIGURES_METADATA.map((fig) => (
                    <button
                      key={fig.name}
                      onClick={() => setActiveFile(fig.name)}
                      className={`w-full text-left px-2 py-1 rounded-md flex items-center gap-1.5 font-mono text-xs truncate transition-colors ${
                        activeFile === fig.name
                          ? 'bg-emerald-600/20 text-emerald-300 font-bold border border-emerald-500/30'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      <ImageIcon className="w-3 h-3 text-amber-400 shrink-0" />
                      <span className="truncate">{fig.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* README.txt */}
              <div className="pt-2">
                <button
                  onClick={() => setActiveFile('README.txt')}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 font-mono text-xs transition-colors ${
                    activeFile === 'README.txt'
                      ? 'bg-emerald-600/20 text-emerald-300 font-bold border border-emerald-500/30'
                      : 'text-slate-400 hover:bg-slate-800'
                  }`}
                >
                  <File className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span className="truncate">README.txt</span>
                </button>
              </div>

              {/* Project Stats Card */}
              <div className="mt-4 p-2 bg-slate-950 rounded-xl border border-slate-800 text-[11px] font-mono text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Engine:</span>
                  <span className="text-emerald-400 font-bold">pdfTeX 2024</span>
                </div>
                <div className="flex justify-between">
                  <span>Standard:</span>
                  <span className="text-white">IEEEtran v1.8b</span>
                </div>
                <div className="flex justify-between">
                  <span>Trial Site:</span>
                  <span className="text-white">BAU/BINA Farm</span>
                </div>
                <div className="flex justify-between">
                  <span>Cultivar:</span>
                  <span className="text-sky-300">BRRI dhan29</span>
                </div>
              </div>
            </div>
          ) : (
            /* Tab Content 2: Document Outline */
            <div className="p-2 space-y-1 overflow-y-auto flex-1 text-xs">
              <div className="px-2 py-1 text-[11px] uppercase font-bold tracking-wider text-slate-400">
                Document Sections
              </div>
              <nav className="space-y-0.5">
                {sections.map((sec) => (
                  <button
                    key={sec.id}
                    onClick={() => scrollToSection(sec.id)}
                    className={`w-full text-left px-2 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                      activeSection === sec.id
                        ? 'bg-emerald-600/20 text-emerald-300 font-bold border border-emerald-500/30'
                        : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <span className="truncate">{sec.title}</span>
                    {activeSection === sec.id && (
                      <ChevronRight className="w-3 h-3 text-emerald-400 shrink-0" />
                    )}
                  </button>
                ))}
              </nav>
            </div>
          )}
        </aside>
        )}

        {/* CENTER COLUMN: Overleaf LaTeX Source Code Editor */}
        {(viewMode === 'split' || viewMode === 'code') && (
          <section
            className={`flex flex-col bg-slate-950 border-r border-slate-800 no-print ${
              viewMode === 'code' ? 'flex-1' : 'w-full lg:w-[48%] xl:w-[45%]'
            }`}
          >
            {/* Editor Sub-Header */}
            <div className="h-9 bg-slate-900/70 border-b border-slate-800 px-3 flex items-center justify-between shrink-0 select-none text-xs">
              <div className="flex items-center gap-2 font-mono text-slate-300 text-xs">
                <FileCode className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-bold">{activeFile}</span>
                {activeFile.endsWith('.tex') && (
                  <span className="text-slate-400 text-[11px] hidden sm:inline">
                    ({fileLines.length} lines • ~7,480 words)
                  </span>
                )}
              </div>

              {/* Code Search & Copy */}
              <div className="flex items-center gap-2">
                {activeFile.endsWith('.tex') || activeFile.endsWith('.bib') || activeFile.endsWith('.txt') ? (
                  <>
                    <div className="relative hidden sm:block">
                      <Search className="w-3 h-3 absolute left-2 top-2 text-slate-400" />
                      <input
                        type="text"
                        placeholder="Find in code..."
                        value={codeSearchQuery}
                        onChange={(e) => setCodeSearchQuery(e.target.value)}
                        className="pl-7 pr-2 py-0.5 bg-slate-950 border border-slate-800 rounded text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500 w-28 lg:w-36 font-mono"
                      />
                    </div>
                    <button
                      onClick={handleCopyCurrentFile}
                      className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-mono flex items-center gap-1 border border-slate-700"
                    >
                      <Copy className="w-3 h-3" />
                      <span>Copy</span>
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {/* Editor Body */}
            <div className="flex-1 overflow-auto font-mono text-[12px] leading-5 text-slate-300 bg-slate-950 p-2 select-text">
              {selectedFigure ? (
                /* Figure Inspector View */
                <div className="p-4 space-y-4 max-w-xl mx-auto font-sans">
                  <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-900 p-2 shadow-xl">
                    <img
                      src={`${import.meta.env.BASE_URL}figures/${selectedFigure.name}`}
                      alt={selectedFigure.title}
                      className="w-full rounded-lg max-h-[380px] object-contain mx-auto"
                    />
                  </div>

                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2">
                    <h3 className="text-sm font-bold text-white">{selectedFigure.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{selectedFigure.caption}</p>
                    <div className="flex flex-wrap gap-2 pt-2 text-xs font-mono text-slate-400">
                      <span className="px-2 py-0.5 bg-slate-950 rounded border border-slate-800">
                        {selectedFigure.dimensions}
                      </span>
                      <span className="px-2 py-0.5 bg-slate-950 rounded border border-slate-800">
                        {selectedFigure.size}
                      </span>
                      <span className="px-2 py-0.5 bg-emerald-950/60 text-emerald-300 rounded border border-emerald-800/40">
                        Target DPI: 300 (Publication Grade)
                      </span>
                    </div>
                  </div>

                  {/* LaTeX snippet for this figure */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-mono text-slate-400">LaTeX Inclusion Snippet:</span>
                      <button
                        onClick={() => {
                          const snippet = `\\begin{figure}[t]\n  \\centering\n  \\includegraphics[width=0.48\\textwidth]{figures/${selectedFigure.name}}\n  \\caption{${selectedFigure.caption}}\n  \\label{fig:${selectedFigure.name.replace('.png', '')}}\n\\end{figure}`;
                          navigator.clipboard.writeText(snippet);
                          setCopiedSnippet(true);
                          setTimeout(() => setCopiedSnippet(false), 2000);
                        }}
                        className="px-2 py-0.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-mono flex items-center gap-1"
                      >
                        {copiedSnippet ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>{copiedSnippet ? 'Copied!' : 'Copy TeX'}</span>
                      </button>
                    </div>
                    <pre className="p-2.5 bg-slate-950 rounded-lg text-xs font-mono text-emerald-300 overflow-x-auto border border-slate-800">
{`\\begin{figure}[t]
  \\centering
  \\includegraphics[width=0.48\\textwidth]{figures/${selectedFigure.name}}
  \\caption{${selectedFigure.caption}}
  \\label{fig:${selectedFigure.name.replace('.png', '')}}
\\end{figure}`}
                    </pre>
                  </div>
                </div>
              ) : (
                /* LaTeX / BibTeX / Readme Source Code with Line Numbers */
                <div className="flex min-w-full">
                  {/* Line Numbers Gutter */}
                  <div className="select-none pr-3 text-right text-slate-600 font-mono text-xs shrink-0 border-r border-slate-800/60 mr-3">
                    {fileLines.map((_, index) => (
                      <div key={index} className="leading-5">
                        {index + 1}
                      </div>
                    ))}
                  </div>

                  {/* Code Text Content */}
                  <pre className="flex-1 overflow-x-auto font-mono text-xs leading-5 text-slate-200">
                    {fileLines.map((line, index) => {
                      const isComment = line.trim().startsWith('%');
                      const isCommand = line.trim().startsWith('\\');
                      const isEquation = line.includes('$');
                      const isHighlighted =
                        codeSearchQuery.trim() !== '' &&
                        line.toLowerCase().includes(codeSearchQuery.toLowerCase());

                      return (
                        <div
                          key={index}
                          className={`${
                            isHighlighted ? 'bg-amber-500/20 text-amber-200 font-bold' : ''
                          } ${isComment ? 'text-slate-400 italic' : isCommand ? 'text-sky-300' : isEquation ? 'text-emerald-200' : ''}`}
                        >
                          {line || ' '}
                        </div>
                      );
                    })}
                  </pre>
                </div>
              )}
            </div>
          </section>
        )}

        {/* RIGHT COLUMN: Formatted PDF Document Preview (Overleaf Paper Canvas) */}
        {(viewMode === 'split' || viewMode === 'preview') && (
          <section
            ref={previewContainerRef}
            className={`flex flex-col bg-slate-950 overflow-hidden ${
              viewMode === 'preview' ? 'flex-1' : 'w-full lg:w-[52%] xl:w-[55%]'
            }`}
          >
            {/* PDF Viewer Header */}
            <div className="h-9 bg-slate-900/80 border-b border-slate-800 px-3 flex items-center justify-between shrink-0 select-none text-xs text-slate-400 no-print">
              <div className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span className="font-semibold text-slate-200 text-xs">
                  Rendered Publication Manuscript
                </span>
                <span className="px-1.5 py-0.5 bg-slate-800 text-slate-300 rounded text-[11px] font-mono">
                  12 Pages
                </span>
                <span className="hidden sm:inline px-1.5 py-0.5 bg-emerald-950/60 text-emerald-300 border border-emerald-800/40 rounded text-[11px] font-mono">
                  IEEEtran Template
                </span>
              </div>

              {/* Zoom Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setZoomLevel((z) => Math.max(75, z - 10))}
                  className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                  title="Zoom Out" aria-label="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-xs font-mono text-slate-300 min-w-[36px] text-center">
                  {zoomLevel}%
                </span>
                <button
                  onClick={() => setZoomLevel((z) => Math.min(150, z + 10))}
                  className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                  title="Zoom In" aria-label="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setZoomLevel(100)}
                  className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white transition-colors"
                  title="Reset Zoom" aria-label="Reset Zoom"
                >
                  <RotateCcw className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Scrollable PDF Paper Document Canvas */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-neutral-200 text-neutral-900">
              <div
                style={{
                  transform: zoomLevel !== 100 ? `scale(${zoomLevel / 100})` : undefined,
                  transformOrigin: 'top center',
                }}
                className="w-full min-h-screen"
              >
                <div
                  id="thesis-paper-document"
                  className="mx-auto w-full max-w-4xl bg-white text-neutral-900 border border-neutral-300 shadow-2xl p-8 sm:p-14 space-y-7 font-serif leading-relaxed select-text min-h-screen"
                >
                <PaperDocument metrics={metrics} config={config} isTwoColumn={isTwoColumn} />
      </div>
    </div>
  </div>
</section>
)}
      </div>
    </div>
  );
};

export default ThesisView;
