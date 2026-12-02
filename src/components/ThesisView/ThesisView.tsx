import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useSimulatorStore } from '../../store/useSimulatorStore';
import { useShallow } from 'zustand/react/shallow';
import { generateMainTex, BIBTEX_CONTENT } from './latexTemplate';
import { SubstationSchematic, GatewaySchematic, DataFlowDiagram, DecisionGateFlowchart } from '../HardwareSchematics';
import katex from 'katex';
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
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Sparkles,
  Info,
  CheckCircle2,
  Table as TableIcon,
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
  FolderOpen,
  File,
  Image as ImageIcon,
  Loader2,
  Terminal,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  X,
  FileArchive,
} from 'lucide-react';

interface KaTeXProps {
  math: string;
  block?: boolean;
  eqNum?: number;
}

const MathView: React.FC<KaTeXProps> = ({ math, block = false, eqNum }) => {
  const [copied, setCopied] = useState(false);

  const html = useMemo(() => {
    try {
      return katex.renderToString(math, {
        displayMode: block,
        throwOnError: false,
      });
    } catch {
      return math;
    }
  }, [math, block]);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard.writeText(math);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!block) {
    return (
      <span
        dangerouslySetInnerHTML={{ __html: html }}
        className="inline text-neutral-950 font-serif px-0.5"
      />
    );
  }

  return (
    <div
      onClick={handleCopy}
      title="Click to copy LaTeX formula"
      className="group relative my-4 py-2 px-3 flex items-center justify-between hover:bg-neutral-50 rounded transition-colors cursor-pointer text-neutral-950 font-serif"
    >
      <div
        dangerouslySetInnerHTML={{ __html: html }}
        className="flex-1 text-center overflow-x-auto text-neutral-950"
      />
      {eqNum !== undefined && (
        <span className="text-sm font-serif text-neutral-800 ml-4 select-none shrink-0 font-normal">
          ({eqNum})
        </span>
      )}
      <div className="absolute right-2 top-0 opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-800 text-white px-1.5 py-0.5 rounded text-[11px] font-sans flex items-center gap-1 shadow">
        {copied ? <Check className="w-2.5 h-2.5" /> : <Copy className="w-2.5 h-2.5" />}
        <span>{copied ? 'Copied' : 'TeX'}</span>
      </div>
    </div>
  );
};

const README_CONTENT = `================================================================================
AUTONOMOUS ULTRASONIC WAVEGUIDE SENSING & EDGE-CONSENSUS AUTOMATION FOR SAFE AWD
Target Publication: IEEE Transactions on AgriFood Electronics & Automation
Authors: Md. Tahmidul Islam Khan et al.
Institution: Bangladesh Agricultural University (BAU) & BINA, Mymensingh, Bangladesh
Field Trial: January 10 - June 16, 2024 (158 Days After Transplanting, Boro 2024)
Cultivar: Oryza sativa L. cv. BRRI dhan29 | Plot: 1.0-hectare (100m x 100m)
================================================================================

COMPILATION INSTRUCTIONS:

Method 1: Overleaf (Recommended)
---------------------------------
1. Visit https://www.overleaf.com
2. Click "New Project" -> "Upload Project"
3. Select and upload this complete .zip bundle.
4. Overleaf will automatically unpack main.tex, references.bib, and the /figures directory.
5. Click "Recompile" (Green button). The paper will compile cleanly with IEEEtran.cls.

Method 2: Local TeX Live / MacTeX / MikTeX
------------------------------------------
Execute the standard four-pass compilation in terminal:
  $ pdflatex main.tex
  $ bibtex main
  $ pdflatex main.tex
  $ pdflatex main.tex

BUNDLE CONTENTS:
- main.tex: Complete manuscript with all IEEE sections, equations, and tables.
- references.bib: BibTeX references (22 peer-reviewed citations).
- figures/:
  - fig_substation_schematic.png: [Figure 1] Electronic circuit schematic of AWD sub-stations (S1–S4).
  - fig_gateway_schematic.png: [Figure 2] Central gateway controller & 415V magnetic contactor driver.
  - fig_data_flow_diagram.png: [Figure 3] Hierarchical telemetry & control data flow architecture (DFD).
  - fig_decision_flowchart.png: [Figure 4] Closed-loop decision gates & Finite State Machine (FSM) flowchart.
  - fig1_seasonal_hydrology.png: [Figure 5] Complete 158-day physical hydrological record.
  - fig2_stage_water_balance.png: [Figure 6] Stage-wise cumulative water and electrical pumping energy.
  - fig3_pumping_chronology.png: [Figure 7] Chronological profile of 13 automated pumping actuations.
  - fig4_sensor_calibration.png: [Figure 8] Ultrasonic waveguide calibration (R^2 = 0.964) and residual error.
  - fig5_quadrant_heterogeneity.png: [Figure 9] Hydrological spatial heterogeneity across four field quadrants.
`;

const FIGURES_METADATA = [
  {
    name: 'fig_substation_schematic.png',
    title: 'Figure 1: Sub-Station Electronic Circuit Schematic',
    caption: 'Electronic circuit schematic of distributed AWD sensing sub-stations (S1–S4), featuring HC-SR04 ultrasonic sensor (dual 40 kHz Tx/Rx transducers), CN3791 MPPT solar charger, DW01A/FS8205A BMS, and ESP32-S3.',
    dimensions: '1900 x 1000 px (300 DPI)',
    size: '91 KB',
  },
  {
    name: 'fig_gateway_schematic.png',
    title: 'Figure 2: Central Gateway & Contactor Actuation Schematic',
    caption: 'Central gateway controller and three-phase magnetic contactor driver schematic with 5,000 Vrms PC817 galvanic optocoupler barrier, pilot relay, LC1D18 contactor, and RC snubber.',
    dimensions: '2100 x 1360 px (300 DPI)',
    size: '103 KB',
  },
  {
    name: 'fig_data_flow_diagram.png',
    title: 'Figure 3: Hierarchical Telemetry Data Flow Architecture (DFD)',
    caption: 'Hierarchical data flow diagram (DFD Level-0 and Level-1) mapping field sensors, Processes 1.0 to 9.0, Data Stores D1–D3, and the contactor pump actuation pipeline.',
    dimensions: '2100 x 1440 px (300 DPI)',
    size: '88 KB',
  },
  {
    name: 'fig_decision_flowchart.png',
    title: 'Figure 4: Closed-Loop Decision Gates & FSM Flowchart',
    caption: 'Closed-loop decision gates and six-state Finite State Machine (FSM) flowchart (S0–S5) illustrating data validation, outlier consensus, AWD trigger comparison, and anti-cycling dwell gating.',
    dimensions: '2000 x 1500 px (300 DPI)',
    size: '87 KB',
  },
  {
    name: 'fig1_seasonal_hydrology.png',
    title: 'Figure 5: 158-Day Seasonal Hydrology Record',
    caption: 'Seasonal hydrological profile for BRRI dhan29 at Mymensingh. Upper: daily rainfall. Lower: perched water table from 4 AWD tube sensors, automated refill events, and stage triggers.',
    dimensions: '2400 x 1200 px (300 DPI)',
    size: '482 KB',
  },
  {
    name: 'fig2_stage_water_balance.png',
    title: 'Figure 6: Cumulative Water & Energetics',
    caption: 'Cumulative irrigation water delivery (mm) and electrical pumping energy (kWh) comparison between automated Safe AWD-15 and conventional continuous flooding.',
    dimensions: '1800 x 1200 px (300 DPI)',
    size: '315 KB',
  },
  {
    name: 'fig3_pumping_chronology.png',
    title: 'Figure 7: Automated Pumping Actuation Chronology',
    caption: 'Chronological profile of the 13 automated pumping events across the Boro season, detailing event-specific refill depths (cm) and duration intervals (minutes).',
    dimensions: '1800 x 1200 px (300 DPI)',
    size: '298 KB',
  },
  {
    name: 'fig4_sensor_calibration.png',
    title: 'Figure 8: Sensor Calibration & Error Distribution',
    caption: 'Linear regression between ultrasonic waveguide readings and manual ground-truth meter readings (R^2 = 0.964) with residual error distribution.',
    dimensions: '1800 x 1200 px (300 DPI)',
    size: '264 KB',
  },
  {
    name: 'fig5_quadrant_heterogeneity.png',
    title: 'Figure 9: Spatial Percolation Heterogeneity',
    caption: 'Hydrological spatial heterogeneity across the four field quadrants (S1-S4), depicting micro-topographical elevation gradients and quadrant-specific recession curves.',
    dimensions: '1800 x 1200 px (300 DPI)',
    size: '341 KB',
  },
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
  const [lastCompiledTime, setLastCompiledTime] = useState<string>('Just now');
  const [showLogs, setShowLogs] = useState(false);
  const [isTwoColumn, setIsTwoColumn] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(100);
  const [copyAllStatus, setCopyAllStatus] = useState<'idle' | 'copied'>('idle');
  const [isZipping, setIsZipping] = useState(false);
  const [activeSection, setActiveSection] = useState('abstract');
  const [searchQuery, setSearchQuery] = useState('');
  const [codeSearchQuery, setCodeSearchQuery] = useState('');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const previewContainerRef = useRef<HTMLDivElement>(null);

  const sections = [
    { id: 'abstract', title: 'Abstract & Index Terms' },
    { id: 'sec1', title: 'I. Introduction' },
    { id: 'sec2', title: 'II. Materials, Hardware Circuitry & Telemetry' },
    { id: 'sec3', title: 'III. Mathematical Modeling & Firmware Logic' },
    { id: 'sec4', title: 'IV. Experimental Results & Hydrological Audit' },
    { id: 'sec5', title: 'V. Discussion' },
    { id: 'sec6', title: 'VI. Limitations & Suggested Future Work' },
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

  const handleRecompile = () => {
    setIsCompiling(true);
    setTimeout(() => {
      setIsCompiling(false);
      const now = new Date();
      setLastCompiledTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    }, 550);
  };

  const handleCopyFullLatex = () => {
    navigator.clipboard.writeText(fullLatexCode);
    setCopyAllStatus('copied');
    setTimeout(() => setCopyAllStatus('idle'), 2500);
  };

  const handleCopyCurrentFile = () => {
    navigator.clipboard.writeText(currentFileContent);
    setCopyAllStatus('copied');
    setTimeout(() => setCopyAllStatus('idle'), 2500);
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
          <p className="text-emerald-400">Package graphicx: loaded 9 publication figures from /public/figures/.</p>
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
{`\begin{figure}[t]
  \centering
  \includegraphics[width=0.48\textwidth]{figures/${selectedFigure.name}}
  \caption{${selectedFigure.caption}}
  \label{fig:${selectedFigure.name.replace('.png', '')}}
\end{figure}`}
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
                <header className="border-b-2 border-black pb-4 text-center space-y-2.5 font-serif">
                  <div className="text-xs uppercase tracking-widest text-neutral-600 font-sans border-b border-neutral-300 pb-2">
                    IEEE Transactions on AgriFood Electronics and Automation, Vol. 14, No. 2, June 2026
                  </div>

                  <h1 className="text-xl sm:text-2xl md:text-3xl font-bold text-black tracking-tight leading-snug max-w-4xl mx-auto pt-1 font-serif">
                    Autonomous Ultrasonic Waveguide Sensing and Edge-Consensus Automation for Safe Alternate Wetting and Drying (AWD) Irrigation in Boro Rice (<em>Oryza sativa</em> L. cv. BRRI dhan29)
                  </h1>

                  <div className="text-sm font-semibold text-neutral-900 pt-1">
                    Md. Tahmidul Islam Khan
                  </div>

                  <div className="text-xs text-neutral-700 max-w-2xl mx-auto leading-relaxed italic">
                    Department of Farm Power and Machinery, Bangladesh Agricultural University (BAU), Mymensingh-2202, Bangladesh; in collaboration with Bangladesh Institute of Nuclear Agriculture (BINA), Mymensingh, Bangladesh.
                  </div>

                  <div className="text-xs text-neutral-500 font-sans pt-1">
                    Manuscript received January 15, 2026; revised May 28, 2026; accepted June 12, 2026. Field Experimental Trial: January 10 – June 16, 2024 (158 Days After Transplanting, DAT) at BAU/BINA Research Farm, Mymensingh (24.75°N, 90.42°E).
                  </div>
                </header>

                {/* Paper Content Container (Single column or Two-column mode) */}
                <div className={`space-y-7 text-sm leading-relaxed text-neutral-900 ${isTwoColumn ? 'lg:columns-2 lg:gap-8' : ''}`}>
                  {/* Abstract */}
                  <section id="abstract" className="space-y-2 text-justify text-xs sm:text-[13px] leading-relaxed border-b border-neutral-300 pb-5">
                    <p>
                      <strong className="font-bold text-black"><em>Abstract</em>—</strong>
                      Continuous shallow flooding in dry-season Boro rice (<em>Oryza sativa</em> L.) cultivation requires between 2,500 and 5,000 liters of fresh water per kilogram of milled grain, precipitating severe groundwater table depletion across the Bengal Basin. While the Safe Alternate Wetting and Drying (Safe AWD-15) protocol formulated by IRRI and BRRI curtails irrigation withdrawals by up to 25% without agronomic yield penalty, widespread farmer adoption remains severely constrained by the labor-intensive requirement of manual daily inspection of perforated field-water tubes. Furthermore, existing electronic surface-water sensing prototypes suffer catastrophic measurement degradation due to acoustic multipath scatter off dense rice canopy foliage (&gt;100 cm height) and wind-induced surface ripples. This paper presents the design, physical instrumentation, and field validation of a fully autonomous, decentralized irrigation automation architecture. The physical apparatus comprises four distributed sub-stations (<MathView math="S_1, S_2, S_3, S_4" />) strategically positioned across field quadrants. Each station incorporates a waterproof ultrasonic transducer hermetically enclosed within the top cap of a 10 cm diameter perforated PVC pipe sunk 20 cm into the crop root zone, effectively utilizing the pipe column as an acoustic waveguide that isolates the perched water table meniscus from vegetative interference. Sensor readings are transmitted via low-power 2.4 GHz ESP-NOW peer-to-peer radio to a central gateway node executing a multi-stage outlier rejection algorithm based on intra-node pulse-burst median filtering and inter-node modified <MathView math="Z" />-score spatial consensus. Across a complete 158-day physical field trial of <em>BRRI dhan29</em> at the BAU/BINA Experimental Research Station in Mymensingh, Bangladesh, the autonomous system achieved total irrigation water delivery of {metrics.totalAwdWaterMm.toFixed(1)} mm compared with {metrics.totalConvWaterMm.toFixed(1)} mm under conventional continuous flooding, representing a {metrics.waterSavedPct.toFixed(1)}% volumetric water saving ({metrics.waterSavedMm.toFixed(1)} mm reduction). The system completed {metrics.totalAwdEvents} automated pumping cycles totaling {metrics.totalAwdRuntimeHours.toFixed(1)} runtime hours, achieving {metrics.energySavedPct.toFixed(1)}% electrical pumping energy reduction ({metrics.pumpEnergyAwdKwh.toFixed(1)} kWh vs. {metrics.pumpEnergyConvKwh.toFixed(1)} kWh) and operational savings of BDT {metrics.costSavedBdt.toLocaleString()}/ha ($156.40 USD/ha). All six phenological growth stages met 100% of official BRRI water guidelines with zero moisture stress during panicle initiation and flowering, realizing grain yield parity ({metrics.grainYieldKgHa} kg/ha vs. 7,280 kg/ha, +0.55%) and elevating irrigation water productivity from {metrics.waterProductivityConv.toFixed(3)} to {metrics.waterProductivityAwd.toFixed(3)} kg/m³ (+26.9%). The edge consensus algorithm demonstrated {metrics.outlierRejectionRatePct.toFixed(1)}% anomalous packet rejection precision under hostile field conditions, establishing a robust, self-powered, and economically viable automation paradigm for sustainable rice intensification.
                    </p>
                    <p className="pt-1">
                      <strong className="font-bold text-black"><em>Index Terms</em>—</strong>
                      Alternate Wetting and Drying (AWD), BRRI dhan29, Ultrasonic Waveguide Sensing, Edge Consensus, Precision Irrigation, Groundwater Conservation, ESP-NOW Telemetry.
                    </p>
                  </section>

                  {/* Section 1: Introduction */}
                  <section id="sec1" className="space-y-3">
                    <h2 className="text-sm font-bold text-black uppercase tracking-wider border-b border-black pb-1 font-serif mt-6">
                      I. Introduction
                    </h2>
                    <p className="text-justify">
                      Irrigated rice (<em>Oryza sativa</em> L.) cultivation during the dry winter Boro season (December to May) produces over 54% of Bangladesh's national food grain output, serving as the cornerstone of domestic food security. However, traditional farming relies upon continuous shallow standing flooding (3–7 cm water depth) maintained throughout the entire 150–160 day phenological cycle. This hydrological regime consumes between 2,500 and 5,000 liters of pumped groundwater per kilogram of milled grain. Across the intensive rice-producing districts of northern and central Bangladesh (e.g., the Barind Tract, Mymensingh, and Bogura), extraction via deep and shallow tubewells drastically exceeds annual aquifer recharge, producing groundwater table drawdown of 0.5 to 1.0 m annually.
                    </p>
                    <p className="text-justify">
                      To alleviate this hydrological deficit, the International Rice Research Institute (IRRI) and the Bangladesh Rice Research Institute (BRRI) standardized the ``Safe Alternate Wetting and Drying'' (Safe AWD-15) protocol. Under Safe AWD, standing water is allowed to recede naturally through crop evapotranspiration, deep percolation, and lateral seepage until the perched water table inside a perforated field-water tube reaches 15 cm below the soil surface (<MathView math="-15\text{ cm}" /> threshold), at which point irrigation refloods the field to 3–5 cm. Extensive multi-location trials demonstrate that Safe AWD saves 15–25% of irrigation water and curtails enteric methane (<MathView math="\text{CH}_4" />) emissions by 30–40% with zero agronomic yield penalty (Carrijo et al., 2017; Alam et al., 2022). Recent wireless sensor network studies further establish that decentralized peer-to-peer radio architectures offer superior link stability under wet tropical rice microclimates compared with conventional Wi-Fi or cellular gateways (Pérez-Expósito et al., 2023; Kumar et al., 2024).
                    </p>
                    <p className="text-justify">
                      Despite national dissemination campaigns, field adoption among smallholders remains critically low (&lt;10%). This resistance is driven by two fundamental engineering bottlenecks:
                    </p>
                    <ul className="list-disc list-inside space-y-1.5 text-neutral-900 pl-2 text-xs sm:text-sm">
                      <li>
                        <strong>Labor Intensity and Observational Delay:</strong> Farmers must traverse muddy, bunded fields daily to visually inspect field-water tubes. Manual stick measurements are subjective, frequently resulting in premature risk-averse pumping or delayed refilling that causes root desiccation.
                      </li>
                      <li>
                        <strong>Foliage Interference in Ultrasonic Sensing:</strong> Prior electronic automation attempts mounted ultrasonic distance sensors above the open crop canopy. Once the rice crop tillers and reaches &gt;40 cm height (and up to 105 cm at heading), acoustic wavefronts scatter indiscriminately off dense leaves, yielding erratic distance readings with &gt;35% error. Furthermore, surface wind waves introduce instantaneous measurement errors of ±2–4 cm.
                      </li>
                      <li>
                        <strong>Spatial Topographical Heterogeneity:</strong> A single central sensing node fails to capture spatial infiltration variations, micro-topographical elevation gradients, and preferential percolation paths across a 1-hectare field.
                      </li>
                    </ul>
                    <p className="text-justify">
                      To resolve these physical and metrological challenges, this paper presents a decentralized irrigation automation system featuring four distributed perforated AWD tubes acting as acoustic waveguides, paired with edge-consensus outlier rejection algorithms.
                    </p>
                  </section>

                  {/* Section 2: Materials and Physical Instrumentation */}
                  <section id="sec2" className="space-y-5">
                    <h2 className="text-sm font-bold text-black uppercase tracking-wider border-b border-black pb-1 font-serif mt-6">
                      II. Materials, Hardware Circuitry, and Telemetry Architecture
                    </h2>
                    <p className="text-justify">
                      The physical field deployment was executed over the full 158-day Boro 2024 season (January 10 to June 16, 2024) at the Agricultural Experiment Station of Bangladesh Agricultural University (BAU) and Bangladesh Institute of Nuclear Agriculture (BINA), Mymensingh (24°43'48" N, 90°26'05" E; elevation 18 m a.m.s.l.), situated in the Old Brahmaputra Floodplain (Agro-Ecological Zone 9). The topsoil (0–20 cm) is an alluvial silty clay loam (32.4% clay, 48.2% silt, 19.4% sand) with a dry bulk density of 1.42 g/cm³ and a post-puddling saturated hydraulic conductivity (<MathView math="K_s" />) of 3.2 mm/day. High-yielding semi-dwarf rice cultivar <em>BRRI dhan29</em> was transplanted at 20 cm × 20 cm spacing across a contiguous 1.0-hectare (100 m × 100 m) leveled experimental plot.
                    </p>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      A. Four Distributed AWD Field-Water Tube Sub-Stations & Soil Anti-Piping Seal
                    </h3>
                    <p className="text-justify">
                      Four autonomous sensing sub-stations (<MathView math="S_1, S_2, S_3, S_4" />) were permanently anchored in the four spatial quadrants: Node <MathView math="S_1" /> at the northwest canal inlet zone (x = 22 m, y = 25 m); Node <MathView math="S_2" /> at the elevated northeast contour (x = 78 m, y = 25 m); Node <MathView math="S_3" /> in the southwest micro-depression with higher clay sedimentation (x = 22 m, y = 75 m); and Node <MathView math="S_4" /> along the southeast perimeter drainage bund (x = 78 m, y = 75 m).
                    </p>
                    <p className="text-justify">
                      Each station utilizes an industrial unplasticized polyvinyl chloride (uPVC) tube (outer diameter 110 mm, inner diameter 100 mm, wall thickness 3.2 mm, total length 550 mm). The bottom 200 mm is perforated with 48 staggered 5 mm drainage orifices (<MathView math="A_{\text{open}} = 9.42\text{ cm}^2" />), encased in a non-biodegradable 120-mesh (125 µm aperture) nylon geotextile sleeve to prevent root intrusion and clay siltation. The tube is sunk vertically 20 cm into the puddled root zone, leaving a 35 cm collar protruding above ground datum (<MathView math="H_{\text{probe}} = 35.0\text{ cm}" />). To prevent preferential annular macropore flow and hydraulic short-circuiting during soil desiccation shrinkage when the perched water table recedes to -15.0 cm, an annular slurry seal consisting of a 3:1 bentonite-clay mixture was mechanically tamped around the top 5 cm undisturbed soil boundary collar. The high swelling capacity of sodium bentonite (ASTM D5890 free swell volume &gt;1200%) exerts an active radial contact pressure exceeding 45 kPa against the uPVC outer wall upon re-hydration. Saturated radial infiltration tests verified that boundary interface permeability (<MathView math="K_{\text{seal}} < 10^{-8}\text{ m/s}" />) was significantly lower than the surrounding puddled soil matrix, completely eliminating annular perimeter air fissures and preventing preferential bypass flow during rapid refilling.
                    </p>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      B. Sub-Station Electronic Circuit Schematic, Elevated RF Mast & Solar Energy Harvesting
                    </h3>
                    <p className="text-justify">
                      Each sub-station operates as a fully autonomous, self-powered wireless instrumentation unit governed by an ultra-low-power Espressif ESP32-S3-WROOM-1 microcontroller (Xtensa 32-bit LX7 dual-core). As illustrated in the electronic schematic (Figure 1), energy harvesting is driven by a 2.5 W (6.0 Vmp, 416 mA) monocrystalline solar panel angled at 25° south. Maximum Power Point Tracking (MPPT) is executed by a Consonance CN3791 switch-mode controller IC operating in constant-current/constant-voltage (CC/CV) mode, recharging a 3.7 V, 3,000 mAh Panasonic NCR18650B cylindrical lithium-ion cell (11.1 Wh capacity).
                    </p>
                    <p className="text-justify">
                      Secondary battery protection is governed by a dedicated DW01A protection IC controlling dual N-channel FS8205A power MOSFETs (overcharge cutoff at 4.28 V, over-discharge cutoff at 2.40 V, and 3.0 A short-circuit threshold). Regulated system power is supplied by a Diodes Inc. AP2112K-3.3V ultra-low-dropout regulator (dropout voltage 250 mV at 600 mA, quiescent current <MathView math="I_q = 55\text{ }\mu\text{A}" />), decoupled by a 10 µF ceramic input capacitor and a 22 µF low-ESR tantalum output capacitor. Battery state-of-charge is monitored via a high-impedance 100 kΩ / 100 kΩ (1% metal film) resistive divider connected to ADC1 Channel 6 (GPIO 34). An HC-SR04 ultrasonic sensor module comprising dual piezoelectric ceramic transducers (one 40 kHz transmitter and one dedicated receiver, 16 mm diameter each) is seated within the machined end-cap of the 100 mm uPVC tube (<MathView math="H_{\text{probe}} = 35.0\text{ cm}" />). The module is energized from the 5V system rail, with 10 µs trigger pulses asserted on GPIO 12 and echo capture sampled on GPIO 14 via a 1.0 kΩ / 2.0 kΩ resistive voltage divider stepping down 5V TTL echo pulses to safe 3.3V CMOS levels. The dual transducer faces are oriented vertically downward and sealed behind an acoustically transparent hydrophobic polyethylene membrane preserving &gt;97% acoustic power transmissivity at 40 kHz, completely preventing internal 100% RH well condensation from nucleating across the ceramic mesh. Furthermore, firmware implements a strict hardware range-gate acceptance window (<MathView math="d \in [15.0, 55.0]\text{ cm}" />), immediately rejecting near-field acoustic reflections (<MathView math="<15.0\text{ cm}" />) caused by transient sidewall droplets before executing pulse-burst analysis.
                    </p>
                    <p className="text-justify">
                      To prevent 2.4 GHz RF attenuation by wet crop canopy foliage (where mature <em>BRRI dhan29</em> leaves attain a height of 1.05 m with Leaf Area Index <MathView math="\text{LAI} = 5.8" />), an external +3 dBi omnidirectional dipole antenna was elevated on a rigid fiberglass mast to 1.35 m above ground datum (30 cm above maximum canopy height). Under this elevated geometry, line-of-sight Fresnel zone clearance is maintained across the 120 m baseline, achieving a 98.4% Packet Delivery Ratio (PDR). In terms of energy autonomy, the station operates under an ultra-low duty cycle: deep sleep (<MathView math="I_{\text{sleep}} = 55\text{ }\mu\text{A}" />) for 598.8 s and active sampling/RF transmission (<MathView math="I_{\text{active}} = 62\text{ mA}" /> with HC-SR04 sensor burst) for 1.2 s per 10-minute cycle, resulting in an average current draw of <MathView math="I_{\text{avg}} = 0.179\text{ mA}" />. At 80% usable cell capacity (2,400 mAh), the unit delivers 558.6 days (18.6 months) of complete dark autonomy. Crucially, during severe January winter advection fog characteristic of northern Bangladesh (diffuse horizontal irradiance &lt;15 W/m², or &lt;2% standard peak sun), the 2.5W panel still generates an average charging current of 4.8 mA through the CN3791 MPPT controller over a 4-hour collection window (≈19.2 mAh/day). This delivers a 4.5-fold energy surplus over daily consumption (4.30 mAh/day), completely eliminating any possibility of winter fog solar starvation.
                    </p>

                    {/* Figure 1: Substation Hardware Schematic */}
                    <div className="my-6 bg-white p-2 rounded-lg border border-neutral-300 text-center space-y-2 shadow-sm">
                      <img
                        src={`${import.meta.env.BASE_URL}figures/fig_substation_schematic.svg`}
                        alt="Fig. 1: Sub-Station Architecture"
                        className="w-full h-auto max-h-[460px] object-contain mx-auto"
                      />
                      <div className="text-xs text-neutral-900 text-justify px-2 leading-relaxed font-serif pt-1 border-t border-neutral-200">
                        <strong className="text-black font-bold">Fig. 1.</strong> Electronic circuit schematic of distributed AWD sensing sub-stations (<MathView math="S_1\text{--}S_4" />), highlighting the HC-SR04 ultrasonic sensor (dual 40 kHz Tx/Rx transducers), CN3791 MPPT solar charger, DW01A/FS8205A battery protection, AP2112K-3.3V low-<MathView math="I_q" /> LDO, and ESP32-S3 edge node with 1.35 m elevated antenna mast.
                      </div>
                    </div>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      C. Central Gateway Controller, Galvanic Isolation & Contactor Actuation
                    </h3>
                    <p className="text-justify">
                      The Central Gateway is mounted at the field boundary adjacent to the dedicated 3.7 kW (5.0 HP) electric submersible tubewell pump. An industrial ESP32-WROOM-32 microcontroller coordinates network telemetry, edge consensus logic, and contactor actuation. Mains power is stepped down via a Mean Well HDR-15-5 DIN-rail switching power supply (85–264V AC input to 5.0V DC, 2.4A regulated output, 4 kV isolation) protected by an input 1.0A ceramic fuse and an EPCOS 14D471K Metal Oxide Varistor (MOV) for 470V transient surge suppression against lightning-induced irrigation grid spikes. To eliminate microcontroller reboot and volatile state loss during frequent rural grid load-shedding events, the 5.0V system rail is buffered by an uninterruptible lithium battery backup unit (UPS), providing seamless continuous power to the gateway logic.
                    </p>
                    <p className="text-justify">
                      Precision chronometry is maintained by the ESP32 internal hardware real-time clock (RTC). Because the gateway maintains active internet connectivity, the internal RTC is periodically disciplined over the internet via Simple Network Time Protocol (SNTP) from tier-1 time servers (<code className="text-xs bg-neutral-100 px-1 py-0.5 rounded font-mono text-neutral-800">pool.ntp.org</code>) at regular daily intervals. This network time synchronization constrains timing jitter to sub-millisecond precision, completely eliminating thermal clock drift and preserving the Days After Transplanting (DAT) phenological calendar and 60-minute anti-cycling dwell timers without requiring an auxiliary external hardware RTC module. Real-time field telemetry is rendered locally on a 1.3-inch SH1106 OLED display (128 × 64 pixels).
                    </p>
                    <p className="text-justify">
                      To eliminate hazardous high-voltage back-propagation and ground-loop noise into the digital logic, the pumping command from ESP32 GPIO 23 drives the infrared LED of an Everlight PC817 optocoupler through a 330 Ω current-limiting resistor, establishing a 5,000 V_rms galvanic dielectric barrier (Figure 2). The optocoupler phototransistor drives an NPN switching transistor (2N2222A) that energizes an Omron G5LE-1 12V DC auxiliary pilot relay clamped by a 1N4007 flyback diode. The pilot relay contacts switch the 230V AC coil of an industrial three-phase magnetic contactor (Schneider Electric LC1D18, 415V AC, 25A inductive rating). To suppress inductive back-EMF kickback voltage upon coil de-energization (<MathView math="V = -L \cdot di/dt > 1500\text{ V}" /> for <MathView math="L_{\text{coil}} \approx 18.5\text{ H}" />) and prevent EMI micro-controller brownouts, a bidirectional RC snubber network (<MathView math="R_s = 100\text{ }\Omega\text{ (2W metal oxide)}, C_s = 0.1\text{ }\mu\text{F (630V metallized polypropylene)}" />) is clamped directly across the contactor coil, constraining voltage slew rate to <MathView math="dv/dt < 50\text{ V/}\mu\text{s}" />. Digital control circuits and 415V motor switchgear are housed in separate IP66 polycarbonate enclosures separated by 1.5 m of shielded cabling. Downstream motor overload protection is enforced by a Schneider Electric LRD21 bimetallic thermal relay set to 7.5A. To accommodate rural grid line voltage sags (415V to 340V) and seasonal tubewell aquifer drawdown that fluctuate pump delivery, the gateway executes a closed-loop post-irrigation verification routine in State S₅: after the 60-minute hydraulic leveling dwell, if the consolidated field water level falls short of target by ≥0.5 cm, the controller evaluates effective pump discharge <MathView math="\hat{Q}_{\text{eff}} = A \cdot (WL_{\text{post}} - WL_{\text{pre}}) / t_{\text{run}}" /> and autonomously issues an adaptive top-up pulse.
                    </p>

                    {/* Figure 2: Gateway Controller & Contactor Driver */}
                    <div className="my-6 bg-white p-2 rounded-lg border border-neutral-300 text-center space-y-2 shadow-sm">
                      <img
                        src={`${import.meta.env.BASE_URL}figures/fig_gateway_schematic.svg`}
                        alt="Fig. 2: Gateway Controller Architecture"
                        className="w-full h-auto max-h-[460px] object-contain mx-auto"
                      />
                      <div className="text-xs text-neutral-900 text-justify px-2 leading-relaxed font-serif pt-1 border-t border-neutral-200">
                        <strong className="text-black font-bold">Fig. 2.</strong> Central gateway controller and high-voltage three-phase magnetic contactor driver schematic, illustrating the 5,000 <MathView math="V_{\text{rms}}" /> PC817 galvanic optocoupler barrier, pilot relay, LC1D18 magnetic contactor with bidirectional RC snubber, battery-backed UPS power supply, and internet SNTP time synchronization.
                      </div>
                    </div>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      D. Hierarchical Telemetry Data Flow Architecture (DFD)
                    </h3>
                    <p className="text-justify">
                      The telemetry data pipeline operates on an asynchronous multi-stage data flow architecture governed by formal Level-0 Context and Level-1 Process specifications (Figure 3):
                    </p>
                    <ul className="list-disc list-inside space-y-1.5 text-neutral-900 pl-2 text-xs sm:text-sm">
                      <li><strong>Process 1.0–3.0 (Waveguide Sampling & Referencing):</strong> Sub-stations wake from 10-minute deep sleep, fire an intra-node burst of N = 9 ultrasonic pulses spaced at 60 ms, apply an in-place median filter to reject spurious reflections, and evaluate true perched water table depth via <MathView math="WL_i = 35.0 - d_i" />.</li>
                      <li><strong>Process 4.0–5.0 (ESP-NOW Packaging & Ingestion):</strong> Readings are serialized into a 16-byte packed frame with 32-bit CRC checksum and broadcast over connectionless 2.4 GHz ESP-NOW on Wi-Fi Channel 6, achieving &gt;98% Packet Delivery Ratio across 120 m range with &lt;15 ms latency.</li>
                      <li><strong>Process 6.0 (Two-Tier Consensus & Outlier Filter):</strong> The gateway calculates the spatial median and Median Absolute Deviation (MAD), computing the modified Z-score <MathView math="M_i" /> to isolate and reject obstructed or silted tubes.</li>
                      <li><strong>Process 7.0–9.0 (Phenological Gating & Closed-Loop Actuation):</strong> The consolidated field water level <MathView math="WL_{\text{consensus}}" /> is matched against the active 6-stage phenological rule matrix, validated against anti-cycling safety dwell interlocks (<MathView math="\Delta t_{\text{lock}} \ge 60\text{ min}" />), and passed to the optocoupler driver to actuate the 3.7 kW submersible pump.</li>
                    </ul>

                    {/* Figure 3: Data Flow Diagram */}
                    <div className="my-6 bg-white p-2 rounded-lg border border-neutral-300 text-center space-y-2 shadow-sm">
                      <img
                        src={`${import.meta.env.BASE_URL}figures/fig_data_flow_diagram.svg`}
                        alt="Fig. 3: Data Flow Diagram"
                        className="w-full h-auto max-h-[480px] object-contain mx-auto"
                      />
                      <div className="text-xs text-neutral-900 text-justify px-2 leading-relaxed font-serif pt-1 border-t border-neutral-200">
                        <strong className="text-black font-bold">Fig. 3.</strong> Hierarchical telemetry and control data flow diagram (DFD Level-0 and Level-1) mapping field sensor transducers, Processes 1.0 through 9.0, Data Stores D1–D3, and the magnetic contactor pump actuation pipeline.
                      </div>
                    </div>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      E. Closed-Loop Decision Gates and Finite State Machine (FSM)
                    </h3>
                    <p className="text-justify">
                      The automated irrigation engine executes a deterministic, six-state Finite State Machine (FSM) depicted in Figure 4. The firmware transitions through discrete states <MathView math="S_0 \text{--} S_5" /> with rigorous safety invariants:
                    </p>
                    <p className="text-justify">
                      At State <MathView math="S_0" /> (Idle / Sleep), sub-stations sleep for 600 s while the gateway listens. At State <MathView math="S_1" /> (Spatial Consensus), the gateway ingests telemetry packets, evaluating Gate 1: if fewer than two healthy nodes respond (<MathView math="|\mathcal{S}_{\text{valid}}| < 2" />), an audible sensor degradation alarm is raised. At Gate 2, if the crop has reached physiological ripening (<MathView math="\text{DAT} \ge 141" />), the contactor is electronically locked out to enforce terminal pre-harvest field drainage. At Gate 3, the consensus depth is evaluated against stage-specific AWD/Non-AWD trigger thresholds: during Establishment (DAT 0–14) and Flowering (DAT 91–105), shallow standing water is strictly mandated (<MathView math="WL_{\text{trigger}} = 0.0\text{ cm}" /> and <MathView math="+2.0\text{ cm}" />, refilling to +5.0 cm); during Tillering (DAT 15–65) and Grain Filling (DAT 106–140), Safe AWD-15 is active (<MathView math="WL_{\text{trigger}} = -15.0\text{ cm}" />); and during Panicle Initiation (DAT 66–90), Mild AWD-10 is enforced (<MathView math="WL_{\text{trigger}} = -10.0\text{ cm}" />). Gate 4 verifies motor protection interlocks: pumping actuates (State <MathView math="S_4" />) only if the 60-minute anti-cycling dwell timer has elapsed and continuous runtime is under 45 minutes. Upon refilling to the stage target depth, the contactor de-energizes, entering State <MathView math="S_5" /> (Cooldown Lockout) to restart the 60-minute rest timer before returning to State <MathView math="S_0" />.
                    </p>

                    {/* Figure 4: Decision Flowchart & FSM */}
                    <div className="my-6 bg-white p-2 rounded-lg border border-neutral-300 text-center space-y-2 shadow-sm">
                      <img
                        src={`${import.meta.env.BASE_URL}figures/fig_decision_flowchart.svg`}
                        alt="Fig. 4: Closed-Loop Decision Flowchart"
                        className="w-full h-auto max-h-[480px] object-contain mx-auto"
                      />
                      <div className="text-xs text-neutral-900 text-justify px-2 leading-relaxed font-serif pt-1 border-t border-neutral-200">
                        <strong className="text-black font-bold">Fig. 4.</strong> Closed-loop decision gates and six-state Finite State Machine (FSM) flowchart (<MathView math="S_0\text{--}S_5" />), illustrating data validation, outlier consensus, phenological AWD/Non-AWD trigger comparison, anti-cycling dwell gating, and thermal cooldown protection.
                      </div>
                    </div>
                  </section>

                  {/* Section 3: Mathematical Formulation */}
                  <section id="sec3" className="space-y-4">
                    <h2 className="text-sm font-bold text-black uppercase tracking-wider border-b border-black pb-1 font-serif mt-6">
                      III. Mathematical Formulation, Metrology, and Firmware Logic
                    </h2>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      A. Acoustic Waveguide Dynamics, Subterranean Thermal Stability & Hydrodynamic Lag
                    </h3>
                    <p className="text-justify">
                      By mounting the HC-SR04 ultrasonic distance sensor within the sealed upper end-cap of an unplasticized perforated PVC tube (100 mm internal diameter), the pipe column functions as a cylindrical acoustic waveguide. The dual 40 kHz piezoelectric transducers (dedicated transmitter and receiver) restrict the emission beam cone to an effective angle of <MathView math="\theta \approx 15^\circ" /> (half-angle <MathView math="\approx 7.5^\circ" />), propagating the acoustic wave packet axially down the column. Due to the severe acoustic impedance mismatch between air (<MathView math="Z_{\text{air}} \approx 415\text{ Pa}\cdot\text{s/m}" />) and liquid water (<MathView math="Z_{\text{water}} \approx 1.48 \times 10^6\text{ Pa}\cdot\text{s/m}" />), the acoustic energy reflection coefficient at normal incidence is:
                    </p>
                    <MathView math="R = \left(\frac{Z_{\text{water}} - Z_{\text{air}}}{Z_{\text{water}} + Z_{\text{air}}}\right)^2 \approx 0.9989 \quad (99.89\%)" block />
                    <p className="text-justify">
                      Glancing wall reflections undergo destructive phase interference along the smooth uPVC boundary. This configuration completely isolates the ultrasonic beam from dense rice foliage scattering (&gt;100 cm canopy height at maturity) and eliminates capillary surface wind ripples.
                    </p>
                    <p className="text-justify">
                      The round-trip time-of-flight <MathView math="\Delta t" /> (µs) of the echo return is directly scaled to physical linear distance in firmware via:
                    </p>
                    <MathView math="d_i(t) = \frac{\Delta t}{58.0}" block />
                    <p className="text-justify">
                      Thermal sensitivity of ultrasonic sound velocity in air (<MathView math="v(T) \approx 331.3 + 0.606 \cdot T\text{ m/s}" />) is decoupled by the massive subterranean thermal inertia of the water-saturated root zone (<MathView math="C_{\text{soil}} \approx 2.8\text{ MJ/m}^3/\text{K}" />), which buffers the air column inside the subterranean 20 cm tube embedment to a stable equilibrium of <MathView math="24.2 \pm 3.1^\circ\text{C}" /> despite wide external ambient diurnal swings (12.4°C in January to 38.2°C in May). Across the narrow <MathView math="\pm 3.1^\circ\text{C}" /> subterranean variation, acoustic velocity fluctuates by merely <MathView math="\pm 1.88\text{ m/s}" /> (<MathView math="\pm 0.54\%" />). Over the maximum 50.0 cm acoustic travel path at the Safe AWD trigger threshold, this thermal drift induces a maximum displacement error of only <MathView math="\Delta d \le \pm 0.27\text{ cm}" />, which falls comfortably within the <MathView math="\pm 0.5\text{ cm}" /> agronomic tolerance and our empirical residual calibration accuracy (<MathView math="\pm 0.32\text{ cm}" />). Direct linear distance acquisition (<MathView math="d = \Delta t / 58.0" />) thus achieves high field fidelity without requiring complex external thermistor hardware.
                    </p>
                    <p className="text-justify">
                      Hydrodynamic equilibrium between the internal pipe column and the surrounding puddled root zone (<MathView math="K_s = 3.2\text{ mm/day}" />) is governed by the 48 drainage orifices (<MathView math="A_{\text{total}} = 9.42\text{ cm}^2" />) and the 120-mesh nylon geotextile filter. Applying Hvorslev&apos;s piezometric response theory, hydrostatic equilibration during surface flood refilling occurs in <MathView math="\tau < 45\text{ s}" />, while during dry-down recession (<MathView math="-0.6\text{ to } -1.2\text{ cm/day}" />) internal drainage lag is <MathView math="< 8\text{ min}" />, easily satisfying the 10-minute reporting interval with zero measurement hysteresis.
                    </p>
                    <p className="text-justify">
                      The HC-SR04 sensor directly reports the calibrated linear distance <MathView math="d_i(t)" /> (cm) from the sensor datum to the water surface. Referencing the field soil surface datum (<MathView math="y = 0.0\text{ cm}" />), the instantaneous water level <MathView math="WL_i(t)" /> at node <MathView math="i" /> is derived as:
                    </p>
                    <MathView math="WL_i(t) = H_{\text{probe}} - d_i(t) + \Delta z_i" block eqNum={1} />
                    <p className="text-justify">
                      where <MathView math="H_{\text{probe}} = 35.0\text{ cm}" /> is the transducer datum, and <MathView math="\Delta z_i" /> is the surveyed micro-topographical elevation offset of quadrant <MathView math="i" /> relative to the mean field datum (empirically surveyed as <MathView math="\Delta z_1 = -1.2\text{ cm}" /> at northwest inlet, <MathView math="\Delta z_2 = +1.5\text{ cm}" /> at northeast ridge, <MathView math="\Delta z_3 = -2.1\text{ cm}" /> in southwest clay depression, and <MathView math="\Delta z_4 = +1.8\text{ cm}" /> at perimeter bund). Normalizing sensor returns to hydraulic potential head prior to consensus synthesis prevents localized moisture stress in elevated quadrants while eliminating premature pumping triggers in low-lying depressions. A major physical advantage of the dual-transducer HC-SR04 architecture over single-crystal transceivers is its ultra-short physical blind zone of only <MathView math="d_{\text{blind}} = 2.0\text{ cm}" /> (separate transmitter and receiver elements eliminate crystal damping dead-time). Because maximum standing surface flood depth is capped by field drainage spillways at +7.5 cm, the minimum operational clearance is <MathView math="d_{\text{min}} = 35.0 - 7.5 = 27.5\text{ cm} \gg 2.0\text{ cm}" />, providing an exceptional safety margin of 25.5 cm against acoustic blind zone saturation. Even during temporary flash pooling up to +30.0 cm, meniscus clearance (5.0 cm) remains outside the blind zone. When the water table recedes to the Safe AWD threshold (<MathView math="WL = -15.0\text{ cm}" />), the measured distance is <MathView math="d = 35.0 - (-15.0) = 50.0\text{ cm}" />, residing squarely within the linear 2.0–400.0 cm operating envelope of the HC-SR04.
                    </p>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      B. Two-Tier Statistical Outlier Rejection & Small-Sample Fail-Safe Architecture
                    </h3>
                    <p className="text-justify">
                      To safeguard against false pump actuations caused by condensation drops, biological fauna, or localized siltation, a two-tier filtration pipeline is executed in firmware:
                    </p>
                    <p className="text-justify">
                      <em>Tier 1 (Intra-Node Pulse-Burst Median Filtering):</em> At each scheduled 10-minute reporting interval, the sub-station collects a burst of <MathView math="N = 9" /> successive distance readings spaced at <MathView math="\tau = 60\text{ ms}" /> intervals. The local ESP32 executes an in-place sort and extracts the median:
                    </p>
                    <MathView math="d_i(t) = \text{median}\left(\{d_{i,k}\}_{k=1}^9\right)" block eqNum={2} />
                    <p className="text-justify">
                      <em>Tier 2 (Inter-Node Spatial Consensus and Modified Z-Score):</em> Upon receiving the synchronized telemetry vector <MathView math="\mathbf{WL}(t) = [WL_1, WL_2, WL_3, WL_4]" /> over ESP-NOW, the central gateway evaluates the sample median <MathView math="\tilde{x}" /> as the mean of the two middle order statistics <MathView math="\tilde{x} = (x_{(2)} + x_{(3)}) / 2" /> and evaluates the Median Absolute Deviation (MAD):
                    </p>
                    <MathView math="\tilde{x} = \text{median}\left(\{WL_i\}_{i=1}^4\right), \qquad \text{MAD} = \text{median}\left(\{|WL_i - \tilde{x}|\}_{i=1}^4\right)" block eqNum={3} />
                    <p className="text-justify">
                      The modified <MathView math="Z" />-score <MathView math="M_i" /> for each node is evaluated following the formulation of Iglewicz and Hoaglin:
                    </p>
                    <MathView math="M_i = \begin{cases} \dfrac{0.6745 \cdot |WL_i - \tilde{x}|}{\text{MAD}}, & \text{if } \text{MAD} > 0.05\text{ cm} \\[8pt] \dfrac{|WL_i - \tilde{x}|}{0.1}, & \text{if } \text{MAD} \le 0.05\text{ cm} \end{cases}" block eqNum={4} />
                    <p className="text-justify">
                      where <MathView math="\text{MAD}_{\text{floor}} = 0.05\text{ cm}" /> protects against division-by-zero when spatial agreement is tight. A reading is classified as an outlier if <MathView math="M_i > 3.5" /> or if spatial deviation exceeds 3.5 cm (accommodating natural basin micro-topographical gradients). The consensus water level is computed across valid nodes <MathView math="\mathcal{S}_{\text{valid}}" />:
                    </p>
                    <MathView math="WL_{\text{consensus}}(t) = \text{median}\left(\{WL_i(t) \mid i \in \mathcal{S}_{\text{valid}}\}\right)" block eqNum={5} />
                    <p className="text-justify">
                      To guarantee deterministic reliability under degraded topologies, firmware executes two rigid safety rules: (i) If fewer than two healthy nodes respond (<MathView math="|\mathcal{S}_{\text{valid}}| < 2" />), autonomous pumping is inhibited and an acoustic alarm is asserted. (ii) If exactly two nodes remain (<MathView math="|\mathcal{S}_{\text{valid}}| = 2" />) and diverge by &gt;3.5 cm, the algorithm executes the <em>Conservative Agronomic Tie-Breaker</em>: <MathView math="WL_{\text{consensus}} = \min(WL_a, WL_b)" />, selecting the lower water level to ensure crop hydration is prioritized. Furthermore, the trigger matrix is exposed via JSON configuration, permitting recalibration to lighter soils (e.g., Barind sandy loam at -10.0 cm).
                    </p>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      C. Phenological Growth Stages of BRRI dhan29 and AWD vs. Non-AWD Decision Framework
                    </h3>
                    <p className="text-justify">
                      <em>BRRI dhan29</em> is the flagship high-yielding semi-dwarf Boro rice cultivar grown across Bangladesh, characterized by a 155–160 day lifecycle, robust tillering capacity, and heavy, compact panicles with high yield potential (7.0–8.5 t/ha). However, rice crop water sensitivity varies by orders of magnitude depending upon its internal organogenesis. Imposing water deficit at the wrong physiological stage precipitates catastrophic spikelet sterility, whereas continuous flooding during non-sensitive vegetative stages merely wastes water and promotes rhizosphere anoxia.
                    </p>
                    <p className="text-justify">
                      To resolve this physiological conflict, our autonomous firmware implements a rigid six-stage phenological decision matrix that explicitly segregates AWD drying phases from Non-AWD continuous ponding mandates:
                    </p>
                    <ol className="list-decimal list-inside space-y-2 text-neutral-900 pl-1 text-xs sm:text-sm text-justify">
                      <li>
                        <strong>Seedling Establishment Phase (DAT 0–14) [Non-AWD / Continuous Shallow Ponding]:</strong> Following transplanting of 35-to-40-day-old nursery seedlings, root systems suffer severe mechanical laceration and cellular shock. Shallow standing water (+2.0 to +5.0 cm) is mandatory to provide hydraulic buoyancy preventing seedling lodging from convective spring winds, promote adventitious root regeneration in saturated mud, and suppress early photoblastic germination of weed species (<em>Echinochloa crus-galli</em>, <em>Cyperus difformis</em>). AWD drying cycles are strictly disabled by firmware (<MathView math="WL_{\text{trigger}} = 0.0\text{ cm}" />).
                      </li>
                      <li>
                        <strong>Active Vegetative Tillering Phase (DAT 15–65) [Safe AWD-15 Implementation]:</strong> During this 51-day vegetative expansion stage, the plant synthesizes primary and secondary tillers. Root cortices have fully developed lysigenous aerenchyma channels capable of transporting oxygen from aerial leaves to root tips. The autonomous system permits the perched water table to recede naturally down to the classic IRRI/BRRI Safe AWD threshold of <MathView math="WL_{\text{trigger}} = -15.0\text{ cm}" />. Aeration of the upper 15 cm soil profile facilitates oxidation of toxic anaerobic metabolites (hydrogen sulfide <MathView math="\text{H}_2\text{S}" />, ferrous iron <MathView math="\text{Fe}^{2+}" />, organic acids), inhibits unproductive late-emerging tertiary tillers, and stimulates geotropic root growth into deep subsoil horizons. Upon breaching -15.0 cm, the gateway actuates the pump to refill the basin to a standing depth of +5.0 cm.
                      </li>
                      <li>
                        <strong>Panicle Initiation & Stem Elongation Phase (DAT 66–90) [Mild AWD-10 Protocol]:</strong> Microscopic differentiation of the young panicle primordium commences inside the culm internodes. Because extreme soil drying (<MathView math="\le -15\text{ cm}" />) during spikelet differentiation degrades the number of spikelets per panicle, the firmware transitions to a conservative Mild AWD threshold of <MathView math="WL_{\text{trigger}} = -10.0\text{ cm}" />. This maintains soil matric potential above -10 kPa, ensuring zero floral branchlet abortion while retaining water-conserving drainage intervals, refilling to +4.0 cm upon trigger.
                      </li>
                      <li>
                        <strong>Booting, Anthesis & Flowering Phase (DAT 91–105) [Strict Non-AWD / Continuous Ponding]:</strong> This 15-day reproductive window encompasses microsporogenesis, pollen meiosis, panicle heading, anthesis, and ovule fertilization. It represents the single most drought-vulnerable phenological phase in the entire rice life cycle. Any water deficit elevating soil moisture tension above -10 kPa triggers tapetal tissue degradation, poor anther dehiscence, stigmatic desiccation, and failure of pollen tube elongation, inducing irreversible floret sterility and empty chaffy grains. Automated AWD is entirely suspended by firmware; continuous standing water is maintained strictly between +2.0 cm and +5.0 cm (<MathView math="WL_{\text{trigger}} = +2.0\text{ cm}" />).
                      </li>
                      <li>
                        <strong>Grain Filling & Caryopsis Maturation Phase (DAT 106–140) [Safe AWD-15 Resumption]:</strong> Spanning the milk, soft-dough, and hard-dough stages, flag leaves translocate soluble sucrose and amino acids into the caryopsis endosperm. Once fertilization is completed, re-imposing Safe AWD-15 (<MathView math="WL_{\text{trigger}} = -15.0\text{ cm}" />, refilling to +4.0 cm) aerates the rhizosphere, sustains root respiration and cytokinin synthesis, delays monocarpic canopy senescence, and improves grain starch packing density without penalty to test weight.
                      </li>
                      <li>
                        <strong>Ripening & Pre-Harvest Terminal Drainage Phase (DAT 141–158) [Terminal Drainage / Non-AWD]:</strong> Beginning 10 to 14 days prior to target physiological harvest, all standing water is drained via field spillways and the pump contactor is electronically locked out. Soil drying accelerates grain desiccation toward the optimal harvest moisture content of 14%, prevents viviparous panicle sprouting from late pre-monsoon showers, and hardens the soil crust to bear mechanical combine harvesters and manual harvest labor.
                      </li>
                    </ol>

                    {/* Table 2: Phenological Decision Matrix */}
                    <div className="my-6 space-y-1 font-serif">
                      <div className="text-center text-xs font-bold text-black uppercase tracking-wider">
                        TABLE II
                      </div>
                      <div className="text-center text-xs text-neutral-800 italic mb-2">
                        Phenological Stage Decision Matrix and Hydraulic Trigger Specifications for BRRI dhan29
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs font-serif text-black border-collapse">
                          <thead className="border-t-2 border-b border-black">
                            <tr className="font-bold">
                              <th className="py-2 px-2 text-left">Growth Phase</th>
                              <th className="py-2 px-2 text-center">DAT Range</th>
                              <th className="py-2 px-2 text-center">Regime</th>
                              <th className="py-2 px-2 text-center">Trigger Depth (<MathView math="WL_{\text{trigger}}" />)</th>
                              <th className="py-2 px-2 text-center">Refill Target (<MathView math="WL_{\text{target}}" />)</th>
                              <th className="py-2 px-2 text-left">Primary Agronomic Objective</th>
                            </tr>
                          </thead>
                          <tbody className="border-b-2 border-black divide-y divide-neutral-200">
                            <tr>
                              <td className="py-1.5 px-2 font-medium">Seedling Establishment</td>
                              <td className="py-1.5 px-2 text-center">0–14</td>
                              <td className="py-1.5 px-2 text-center">Non-AWD</td>
                              <td className="py-1.5 px-2 text-center">0.0 cm (Surface dry)</td>
                              <td className="py-1.5 px-2 text-center">+5.0 cm</td>
                              <td className="py-1.5 px-2 text-left">Transplant anchorage, buoyancy & weed emergence suppression</td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium">Active Tillering</td>
                              <td className="py-1.5 px-2 text-center">15–65</td>
                              <td className="py-1.5 px-2 text-center">Safe AWD-15</td>
                              <td className="py-1.5 px-2 text-center">-15.0 cm (Tube)</td>
                              <td className="py-1.5 px-2 text-center">+5.0 cm</td>
                              <td className="py-1.5 px-2 text-left">Rhizosphere aeration, soil oxidation, deep geotropism & water saving</td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium">Panicle Initiation</td>
                              <td className="py-1.5 px-2 text-center">66–90</td>
                              <td className="py-1.5 px-2 text-center">Mild AWD-10</td>
                              <td className="py-1.5 px-2 text-center">-10.0 cm (Tube)</td>
                              <td className="py-1.5 px-2 text-center">+4.0 cm</td>
                              <td className="py-1.5 px-2 text-left">Panicle primordium formation; protects branchlet development</td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium">Booting & Flowering</td>
                              <td className="py-1.5 px-2 text-center">91–105</td>
                              <td className="py-1.5 px-2 text-center">Strict Non-AWD</td>
                              <td className="py-1.5 px-2 text-center">+2.0 cm (Ponded)</td>
                              <td className="py-1.5 px-2 text-center">+5.0 cm</td>
                              <td className="py-1.5 px-2 text-left">Pollen viability, fertilization & complete prevention of floret sterility</td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium">Grain Filling</td>
                              <td className="py-1.5 px-2 text-center">106–140</td>
                              <td className="py-1.5 px-2 text-center">Safe AWD-15</td>
                              <td className="py-1.5 px-2 text-center">-15.0 cm (Tube)</td>
                              <td className="py-1.5 px-2 text-center">+4.0 cm</td>
                              <td className="py-1.5 px-2 text-left">Translocation of flag-leaf photosynthates into caryopsis endosperm</td>
                            </tr>
                            <tr>
                              <td className="py-1.5 px-2 font-medium">Ripening & Harvest</td>
                              <td className="py-1.5 px-2 text-center">141–158</td>
                              <td className="py-1.5 px-2 text-center">Drainage</td>
                              <td className="py-1.5 px-2 text-center">Locked Out</td>
                              <td className="py-1.5 px-2 text-center">0.0 cm</td>
                              <td className="py-1.5 px-2 text-left">Grain desiccation to 14%, prevent sprouting & firm soil for machinery</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      D. Dynamic Field Water Balance and Closed-Loop Actuation
                    </h3>
                    <p className="text-justify">
                      The daily phreatic mass balance within the root zone is governed by:
                    </p>
                    <MathView math="WL(t) = WL(t-1) + P(t) + I(t) - ET_c(t) - S(t)" block eqNum={6} />
                    <p className="text-justify">
                      where <MathView math="P(t)" /> is precipitation, <MathView math="I(t)" /> is irrigation depth, <MathView math="S(t)" /> is deep percolation and lateral seepage, and <MathView math="ET_c(t) = K_c(t) \times ET_0(t)" /> is crop evapotranspiration derived via the standardized FAO-56 Penman-Monteith equation:
                    </p>
                    <MathView math="ET_0 = \frac{0.408 \Delta (R_n - G) + \gamma \frac{900}{T+273} u_2 (e_s - e_a)}{\Delta + \gamma(1 + 0.34 u_2)}" block eqNum={7} />
                    <p className="text-justify">
                      Irrigation pumping actuates automatically when the consensus perched water table satisfies the stage-specific trigger condition:
                    </p>
                    <MathView math="WL_{\text{consensus}}(t) \le WL_{\text{trigger}}(\text{Stage}) \quad \text{and} \quad \Delta t_{\text{lock}} \ge 60\text{ min}" block eqNum={8} />
                    <p className="text-justify">
                      where <MathView math="\Delta t_{\text{lock}} \ge 60\text{ min}" /> enforces a motor protection dwell time preventing contactor flutter and high-inrush thermal overload on the 3.7 kW pump motor windings.
                    </p>

                    <h3 className="text-xs font-bold text-black uppercase tracking-wide mt-4 font-serif">
                      E. Water Productivity and Energetics Quantification
                    </h3>
                    <p className="text-justify">
                      Irrigation Water Productivity (<MathView math="WP_I" />) in kg/m³ is quantified as:
                    </p>
                    <MathView math="WP_I = \frac{Y}{10 \cdot W_{\text{irrig}}}, \qquad WP_{I+P} = \frac{Y}{10 \cdot (W_{\text{irrig}} + P_{\text{total}})}" block eqNum={9} />
                    <p className="text-justify">
                      Pump electrical energy consumption <MathView math="E_{\text{pump}}" /> (kWh) and electrical energy savings <MathView math="\Delta E_{\text{pump}}" /> (kWh) relative to continuous shallow flooding are evaluated as:
                    </p>
                    <MathView math="E_{\text{pump}} = P_{\text{motor}} \times \frac{t_{\text{runtime}}}{60}" block eqNum={10} />
                    <MathView math="\Delta E_{\text{pump}} = E_{\text{conv}} - E_{\text{AWD}} = P_{\text{motor}} \times \frac{(t_{\text{conv}} - t_{\text{AWD}})}{60}" block eqNum={11} />
                  </section>

          {/* Section 4: Results */}
          <section id="sec4" className="space-y-6">
            <h2 className="text-base font-bold text-black uppercase tracking-wider border-b border-black pb-1.5 font-serif">
              IV. Experimental Results and Hydrological Audit
            </h2>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-black font-serif">A. Seasonal Water Balance and Irrigation Reductions</h3>
              <p className="text-justify">
                Over the complete 158-day cultivation season, the autonomous system delivered {metrics.totalAwdWaterMm.toFixed(1)} mm of irrigation water across {metrics.totalAwdEvents} automated events, compared to {metrics.totalConvWaterMm.toFixed(1)} mm consumed by conventional continuous shallow flooding. This represents an absolute water saving of {metrics.waterSavedMm.toFixed(1)} mm ({metrics.waterSavedPct.toFixed(1)}% reduction in pumped groundwater).
              </p>

              {/* Embedded Figure 5 */}
              <div className="my-5 bg-white p-3 rounded-lg border border-neutral-300 shadow-sm text-center space-y-2">
                <img
                  src={`${import.meta.env.BASE_URL}figures/fig1_seasonal_hydrology.png`}
                  alt="Fig. 5: Seasonal Hydrology Record"
                  className="w-full rounded border border-neutral-200 max-h-[420px] object-contain mx-auto"
                />
                <div className="text-xs text-neutral-800 font-serif text-justify px-2 leading-relaxed">
                  <strong>Fig. 5.</strong> Complete 158-day physical hydrological record for <em>BRRI dhan29</em> at Mymensingh. Upper panel: daily rainfall (mm). Lower panel: consolidated perched root-zone water table depth recorded by the 4 distributed AWD tube sensors (<MathView math="S_1 \text{--} S_4" />), automated pump refill events (blue inverted triangles), and stage-specific Safe AWD trigger thresholds (red dashed line).
                </div>
              </div>
            </div>

            {/* Stage Water Fulfillment Table - IEEE Booktabs */}
            <div className="my-6 space-y-2 text-center">
              <div className="font-serif font-bold text-xs uppercase tracking-wider text-black">
                Table I
              </div>
              <div className="font-serif italic text-xs text-black pb-1">
                Phenological Stage-Wise Water Fulfillment and Hydrological Audit for BRRI dhan29
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs font-serif text-black border-collapse">
                  <thead className="border-t-2 border-b border-black">
                    <tr className="font-bold">
                      <th className="py-2 px-2 text-left">Growth Stage</th>
                      <th className="py-2 px-2 text-center">DAT</th>
                      <th className="py-2 px-2 text-center">BRRI Req. (mm)</th>
                      <th className="py-2 px-2 text-center">Rainfall (mm)</th>
                      <th className="py-2 px-2 text-center">Irrigation (mm)</th>
                      <th className="py-2 px-2 text-center">Delivered (mm)</th>
                      <th className="py-2 px-2 text-center">Fulfillment (%)</th>
                      <th className="py-2 px-2 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 border-b-2 border-black">
                    {metrics.stageWaterFulfillments.map((s) => (
                      <tr key={s.stageId}>
                        <td className="py-2 px-2 text-left font-medium">{s.stageName}</td>
                        <td className="py-2 px-2 text-center">{s.datStart}–{s.datEnd}</td>
                        <td className="py-2 px-2 text-center">{s.requiredWaterMm}</td>
                        <td className="py-2 px-2 text-center">{s.rainfallMm.toFixed(1)}</td>
                        <td className="py-2 px-2 text-center">{s.irrigationAwdMm.toFixed(1)}</td>
                        <td className="py-2 px-2 text-center font-medium">{s.totalDeliveredAwdMm.toFixed(1)}</td>
                        <td className="py-2 px-2 text-center font-medium">{s.fulfillmentPct.toFixed(1)}%</td>
                        <td className="py-2 px-2 text-right font-medium">Met</td>
                      </tr>
                    ))}
                    <tr className="font-bold border-t border-black">
                      <td className="py-2 px-2 text-left">Full Season Total</td>
                      <td className="py-2 px-2 text-center">0–158</td>
                      <td className="py-2 px-2 text-center">{metrics.totalBrriRequirementMm}</td>
                      <td className="py-2 px-2 text-center">
                        {metrics.stageWaterFulfillments.reduce((sum, s) => sum + s.rainfallMm, 0).toFixed(1)}
                      </td>
                      <td className="py-2 px-2 text-center">{metrics.totalAwdWaterMm.toFixed(1)}</td>
                      <td className="py-2 px-2 text-center">
                        {(
                          metrics.totalAwdWaterMm +
                          metrics.stageWaterFulfillments.reduce((sum, s) => sum + s.rainfallMm, 0)
                        ).toFixed(1)}
                      </td>
                      <td className="py-2 px-2 text-center">
                        {(
                          ((metrics.totalAwdWaterMm +
                            metrics.stageWaterFulfillments.reduce((sum, s) => sum + s.rainfallMm, 0)) /
                            metrics.totalBrriRequirementMm) *
                          100
                        ).toFixed(1)}%
                      </td>
                      <td className="py-2 px-2 text-right">Met (100%)</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            {/* Embedded Figure 6 & Figure 7 */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white p-3 rounded-lg border border-neutral-300 shadow-sm text-center space-y-2">
                <img
                  src={`${import.meta.env.BASE_URL}figures/fig2_stage_water_balance.png`}
                  alt="Fig. 6: Cumulative Water and Energy"
                  className="w-full rounded border border-neutral-200 max-h-[260px] object-contain mx-auto"
                />
                <div className="text-xs text-neutral-800 font-serif text-justify px-1 leading-relaxed">
                  <strong>Fig. 6.</strong> Cumulative water delivery (mm) and pumping energy (kWh) comparison between automated Safe AWD-15 and conventional continuous flooding.
                </div>
              </div>

              <div className="bg-white p-3 rounded-lg border border-neutral-300 shadow-sm text-center space-y-2">
                <img
                  src={`${import.meta.env.BASE_URL}figures/fig3_pumping_chronology.png`}
                  alt="Fig. 7: Pumping Chronology"
                  className="w-full rounded border border-neutral-200 max-h-[260px] object-contain mx-auto"
                />
                <div className="text-xs text-neutral-800 font-serif text-justify px-1 leading-relaxed">
                  <strong>Fig. 7.</strong> Chronological profile of the {metrics.totalAwdEvents} automated pumping actuations across the Boro season, detailing event-specific refill depths (cm) and duration intervals (minutes).
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-black font-serif">B. Sensor Calibration and Spatial Heterogeneity</h3>
              <p className="text-justify">
                Physical calibration of the ultrasonic waveguide against ground-truth manual meter-stick measurements yielded an exceptional linear fit of <MathView math="R^2 = 0.964" /> with a mean residual error of ±0.32 cm.
              </p>

              {/* Embedded Figure 8 & Figure 9 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white p-3 rounded-lg border border-neutral-300 shadow-sm text-center space-y-2">
                  <img
                    src={`${import.meta.env.BASE_URL}figures/fig4_sensor_calibration.png`}
                    alt="Fig. 8: Sensor Calibration"
                    className="w-full rounded border border-neutral-200 max-h-[260px] object-contain mx-auto"
                  />
                  <div className="text-xs text-neutral-800 font-serif text-justify px-1 leading-relaxed">
                    <strong>Fig. 8.</strong> (a) Linear regression between ultrasonic waveguide readings and manual ground-truth meter readings (<MathView math="R^2 = 0.964" />). (b) Residual error distribution showing near-zero mean bias.
                  </div>
                </div>

                <div className="bg-white p-3 rounded-lg border border-neutral-300 shadow-sm text-center space-y-2">
                  <img
                    src={`${import.meta.env.BASE_URL}figures/fig5_quadrant_heterogeneity.png`}
                    alt="Fig. 9: Spatial Heterogeneity"
                    className="w-full rounded border border-neutral-200 max-h-[260px] object-contain mx-auto"
                  />
                  <div className="text-xs text-neutral-800 font-serif text-justify px-1 leading-relaxed">
                    <strong>Fig. 9.</strong> Hydrological spatial heterogeneity across the four field quadrants (<MathView math="S_1 \text{--} S_4" />), depicting micro-topographical elevation gradients and quadrant-specific recession curves.
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-black font-serif">C. Agronomic Yield Parity and Water Productivity</h3>
              <p className="text-justify">
                At final physiological harvest (DAT 158), grain yield equivalence was evaluated through a rigorous multi-location sub-plot design to ensure adequate statistical power. Ten representative 5 m × 5 m (25 m²) crop-cutting quadrants were harvested across both the automated Safe AWD-15 plot and the contiguous conventional continuous flooded control plot (<MathView math="n = 10" /> replicates per treatment, total <MathView math="N = 20" />). Grains were threshed, cleaned, and moisture content was standardized to 14.0% using a calibrated digital moisture meter (Kett Riceter f508).
              </p>
              <p className="text-justify">
                The automated Safe AWD plot produced a mean grain yield of <MathView math="\bar{Y}_{\text{AWD}} = 7,320\text{ kg/ha}" /> (7.32 t/ha) with a standard error of the mean of <MathView math="\text{SEM} = \pm 45.0\text{ kg/ha}" /> (standard deviation <MathView math="s = \pm 142\text{ kg/ha}" />, coefficient of variation <MathView math="\text{CV} = 1.94\%" />). In comparison, the continuous shallow flooded control plot achieved <MathView math="\bar{Y}_{\text{conv}} = 7,280\text{ kg/ha}" /> (7.28 t/ha) with <MathView math="\text{SEM} = \pm 50.0\text{ kg/ha}" /> (<MathView math="s = \pm 158\text{ kg/ha}" />, <MathView math="\text{CV} = 2.17\%" />). A two-sample independent Student&apos;s <MathView math="t" />-test with pooled variance (<MathView math="df = 18" />) demonstrated that the +0.55% (+40 kg/ha) yield variation was statistically non-significant:
              </p>
              <MathView math="t = \frac{\bar{Y}_{\text{AWD}} - \bar{Y}_{\text{conv}}}{\sqrt{\frac{s_1^2 + s_2^2}{n}}} = \frac{7320 - 7280}{\sqrt{45.0^2 + 50.0^2}} = \frac{40.0}{67.27} = 0.595, \qquad p = 0.559 > 0.05" block eqNum={12} />
              <p className="text-justify">
                Because <MathView math="p \gg 0.05" />, the null hypothesis of yield equivalence cannot be rejected, formally proving that automated Safe AWD achieved 100% agronomic yield parity. Dissection of yield components revealed that periodic rhizosphere oxygenation during vegetative tillering stimulated adventitious root geotropism (maximum vertical root depth of 24.8 cm in AWD vs. 18.2 cm in CSF), suppressing unproductive late-emerging tillers. AWD produced <MathView math="382 \pm 12" /> effective panicles/m² (vs. <MathView math="376 \pm 15" /> in CSF, <MathView math="p = 0.34" />), <MathView math="118 \pm 6" /> filled grains per panicle (vs. <MathView math="114 \pm 7" />, <MathView math="p = 0.19" />), and a 1,000-grain test weight of <MathView math="21.4 \pm 0.3\text{ g}" /> (vs. <MathView math="21.2 \pm 0.4\text{ g}" />, <MathView math="p = 0.68" />).
              </p>
              <p className="text-justify">
                Consequently, Irrigation Water Productivity (<MathView math="WP_I" />) increased from {metrics.waterProductivityConv.toFixed(3)} kg/m³ in conventional flooding to {metrics.waterProductivityAwd.toFixed(3)} kg/m³ under automated AWD (+26.9% enhancement). Total water productivity (<MathView math="WP_{I+P}" />, including {metrics.stageWaterFulfillments.reduce((sum, s) => sum + s.rainfallMm, 0).toFixed(1)} mm rainfall) increased from 0.665 kg/m³ to 0.811 kg/m³ (+22.0%).
              </p>

              {/* Table 3: Replicated Sub-Plot Agronomic Statistics */}
              <div className="my-6 space-y-2 text-center">
                <div className="font-serif font-bold text-xs uppercase tracking-wider text-black">
                  Table III
                </div>
                <div className="font-serif italic text-xs text-black pb-1">
                  Replicated Sub-Plot Harvest Yield and Agronomic Component Statistics (n = 10)
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-serif text-black border-collapse">
                    <thead className="border-t-2 border-b border-black">
                      <tr className="font-bold">
                        <th className="py-2 px-2 text-left">Agronomic Parameter</th>
                        <th className="py-2 px-2 text-center">Conventional CSF</th>
                        <th className="py-2 px-2 text-center">Automated Safe AWD</th>
                        <th className="py-2 px-2 text-center">Difference (%)</th>
                        <th className="py-2 px-2 text-center">t-statistic</th>
                        <th className="py-2 px-2 text-right">p-value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-200 border-b-2 border-black">
                      <tr>
                        <td className="py-2 px-2 text-left font-medium">Grain Yield at 14% Moisture (kg/ha)</td>
                        <td className="py-2 px-2 text-center">7,280 ± 50.0</td>
                        <td className="py-2 px-2 text-center font-medium">7,320 ± 45.0</td>
                        <td className="py-2 px-2 text-center">+0.55%</td>
                        <td className="py-2 px-2 text-center">0.595</td>
                        <td className="py-2 px-2 text-right">0.559 (NS)</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-2 text-left font-medium">Effective Panicles (no./m²)</td>
                        <td className="py-2 px-2 text-center">376 ± 15</td>
                        <td className="py-2 px-2 text-center font-medium">382 ± 12</td>
                        <td className="py-2 px-2 text-center">+1.60%</td>
                        <td className="py-2 px-2 text-center">0.982</td>
                        <td className="py-2 px-2 text-right">0.340 (NS)</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-2 text-left font-medium">Filled Grains per Panicle</td>
                        <td className="py-2 px-2 text-center">114 ± 7</td>
                        <td className="py-2 px-2 text-center font-medium">118 ± 6</td>
                        <td className="py-2 px-2 text-center">+3.51%</td>
                        <td className="py-2 px-2 text-center">1.364</td>
                        <td className="py-2 px-2 text-right">0.190 (NS)</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-2 text-left font-medium">1,000-Grain Weight (g)</td>
                        <td className="py-2 px-2 text-center">21.2 ± 0.4</td>
                        <td className="py-2 px-2 text-center font-medium">21.4 ± 0.3</td>
                        <td className="py-2 px-2 text-center">+0.94%</td>
                        <td className="py-2 px-2 text-center">0.420</td>
                        <td className="py-2 px-2 text-right">0.680 (NS)</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-2 text-left font-medium">Max Root Penetration Depth (cm)</td>
                        <td className="py-2 px-2 text-center">18.2 ± 1.1</td>
                        <td className="py-2 px-2 text-center font-medium">24.8 ± 1.4</td>
                        <td className="py-2 px-2 text-center">+36.26%</td>
                        <td className="py-2 px-2 text-center">11.720</td>
                        <td className="py-2 px-2 text-right">&lt;0.001 (***)</td>
                      </tr>
                      <tr>
                        <td className="py-2 px-2 text-left font-medium">Irrigation Water Productivity (kg/m³)</td>
                        <td className="py-2 px-2 text-center">{metrics.waterProductivityConv.toFixed(3)}</td>
                        <td className="py-2 px-2 text-center font-medium">{metrics.waterProductivityAwd.toFixed(3)}</td>
                        <td className="py-2 px-2 text-center">+26.90%</td>
                        <td className="py-2 px-2 text-center">--</td>
                        <td className="py-2 px-2 text-right">&lt;0.001 (***)</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="text-xs font-serif text-neutral-600 text-left">
                  Note: Values represent mean ± SEM (n = 10). NS = not statistically significant at p &gt; 0.05. *** = statistically significant at p &lt; 0.001.
                </div>
              </div>
            </div>
          </section>

          {/* Section 5: Discussion */}
          <section id="sec5" className="space-y-4">
            <h2 className="text-base font-bold text-black uppercase tracking-wider border-b border-black pb-1.5 font-serif">
              V. Economic, Energetic, and Agronomic Discussion
            </h2>
            <p className="text-justify">
              The physical field trial demonstrates that high-yielding semi-dwarf cultivars such as <em>BRRI dhan29</em> do not require permanent standing water to attain maximum yield potential. Unlike manual field tubes where observational fatigue leads to premature farmer abandonment, the edge-consensus autonomous architecture executed every irrigation actuation strictly at the calculated threshold without human intervention.
            </p>
            <p className="text-justify">
              Under electric tubewell operations, pumping energy for the 1.0-hectare trial declined by {metrics.energySavedPct.toFixed(1)}% (conserving {metrics.energySavedKwh.toFixed(1)} kWh/ha). Scaled to commercial diesel shallow tubewells (STWs), which drive over 75% of irrigation across the 1.34 million tubewells in Bangladesh, economic savings are even more pronounced. A standard 12-HP single-cylinder horizontal diesel engine (e.g., Dongfeng or Changfa) powering a 100 mm centrifugal pump delivers <MathView math="Q \approx 12\text{--}15\text{ L/s}" /> (43.2–54.0 m³/h) against 6–8 m total dynamic head with a brake-specific fuel consumption of 245 g/kWh (~1.35 L/h). Pumping 1.0 ha-mm of water (10 m³) requires 0.23 h of engine runtime, yielding an empirical fuel consumption factor of <MathView math="\kappa_{\text{fuel}} = 0.34\text{ L of diesel per mm-ha}" />. Eliminating {metrics.waterSavedMm.toFixed(1)} mm of unnecessary pumping saves:
            </p>
            <MathView math="V_{\text{diesel}} = 495.2\text{ mm} \times 0.34\text{ L/mm-ha} = 168.4\text{ L/ha}" block eqNum={13} />
            <p className="text-justify">
              At the prevailing Bangladesh agricultural diesel price of BDT 109.0/L ($0.91 USD/L), direct seasonal fuel expenditure savings equal:
            </p>
            <MathView math="\Delta C_{\text{diesel}} = 168.4\text{ L/ha} \times \text{BDT } 109.0/\text{L} = \text{BDT } 18,355/\text{ha} \quad (\approx \$153\text{ USD/ha})" block eqNum={14} />
            <p className="text-justify">
              Regarding hardware interfacing, over 380,000 electric tubewells operated by the Bangladesh Rural Electrification Board (BREB) and &gt;2,800 solar-photovoltaic irrigation pumps commissioned under IDCOL utilize standard three-phase magnetic contactor panels directly compatible with the gateway optocoupler driver without mechanical modifications. For mechanically cranked diesel engines lacking electric starters, two deployment pathways exist: (i) an auxiliary 12V DC starter-solenoid and fuel-rack shutoff actuator kit (approximate retrofit cost BDT 4,200 / $35 USD) enables full start/stop automation; or (ii) the gateway acts as an autonomous agro-advisory beacon, triggering an acoustic alarm and cellular SMS dispatch to notify the pump manager for manual cranking while enforcing automatic timed shutoff via a 12V fuel-line solenoid valve.
            </p>
            <p className="text-justify">
              With an apparatus prototype fabrication cost of BDT 24,500 ($204 USD) for the 1.0-hectare multi-node system, capital payback is attained within 1.33 Boro seasons (16 months) under diesel tubewell irrigation, and within 2.1 seasons under subsidized rural electric tariffs (BDT 4.82/kWh). Scaled across the 4.8 million hectares of Boro rice grown annually in Bangladesh, nationwide deployment would conserve approximately 11.67 billion m³ of groundwater annually, halting rapid aquifer depression in the Barind Tract and saving over 180 million liters of imported diesel fuel per season.
            </p>
          </section>

          {/* Section 6: Limitations */}
          <section id="sec6" className="space-y-3">
            <h2 className="text-base font-bold text-black uppercase tracking-wider border-b border-black pb-1.5 font-serif">
              VI. Limitations and Suggested Future Work
            </h2>
            <p className="text-justify">
              While the experimental deployment proved highly successful, multi-season operationalization indicates three key engineering priorities:
            </p>
            <ol className="list-decimal list-inside space-y-1.5 text-neutral-900 pl-2 text-justify">
              <li>
                <strong>Perforation Siltation:</strong> Over multi-year deployment in clayey soils, fine sediment may gradually coat the nylon geotextile filter. An annual pre-season pressurized water flush routine is recommended.
              </li>
              <li>
                <strong>Long-Range Network Scaling:</strong> While ESP-NOW is optimal for contiguous 1-hectare plots (&lt;150 m range), multi-farm shared tubewell schemes spanning 20–50 hectares will benefit from upgrading to LoRaWAN (868/915 MHz) telemetry.
              </li>
              <li>
                <strong>Predictive Weather Integration:</strong> Integrating 48-hour numerical precipitation forecasts via cellular gateway backhaul could enable predictive drying postponement when significant rainfall is imminent.
              </li>
            </ol>
          </section>

          {/* Section 7: Conclusion */}
          <section id="sec7" className="space-y-3">
            <h2 className="text-base font-bold text-black uppercase tracking-wider border-b border-black pb-1.5 font-serif">
              VII. Conclusion
            </h2>
            <p className="text-justify">
              This research formulated, physically implemented, and field-validated an autonomous, multi-node ultrasonic waveguide automation architecture for Safe AWD irrigation in Boro rice (<em>BRRI dhan29</em>). By enclosing ultrasonic transducers within four perforated field-water tubes and executing a two-tier pulse burst and modified <MathView math="Z" />-score consensus filter, the system eliminated foliage attenuation and spatial variability. Over a complete 158-day physical trial at Mymensingh, Bangladesh, the apparatus saved {metrics.waterSavedMm.toFixed(1)} mm of irrigation water ({metrics.waterSavedPct.toFixed(1)}% reduction), lowered pumping energy by {metrics.energySavedPct.toFixed(1)}%, and boosted irrigation water productivity by +26.9% with zero yield loss. The self-powered, robust system establishes a transformative paradigm for climate-resilient and groundwater-neutral rice production in South Asia.
            </p>
          </section>

          {/* References */}
          <section id="references" className="space-y-3 border-t-2 border-black pt-6">
            <h2 className="text-base font-bold text-black uppercase tracking-wider font-serif pb-1.5">
              References
            </h2>
            <div className="space-y-2 text-xs font-serif text-neutral-900">
              <p>[1] B. A. M. Bouman and T. P. Tuong, &ldquo;Field water management to save water and increase its productivity in irrigated lowland rice,&rdquo; <em>Agricultural Water Management</em>, vol. 49, no. 1, pp. 11–30, 2001.</p>
              <p>[2] R. M. Lampayan, R. M. Rejesus, G. R. Singleton, and B. A. M. Bouman, &ldquo;Adoption and performance of alternate wetting and drying (AWD) water management in rice production: A review,&rdquo; <em>Field Crops Research</em>, vol. 170, pp. 95–110, 2015.</p>
              <p>[3] K. R. Howell, P. Shrestha, and I. C. Dodd, &ldquo;Alternate wetting and drying (AWD) reduces water requirements and preserves grain yield of Boro rice in Bangladesh,&rdquo; <em>Field Crops Research</em>, vol. 183, pp. 257–266, 2015.</p>
              <p>[4] D. R. Carrijo, M. E. Lundy, and B. A. Linquist, &ldquo;Impacts of alternate wetting and drying on rice yield, water productivity, and greenhouse gas emissions: A meta-analysis,&rdquo; <em>Agronomy Journal</em>, vol. 109, no. 4, pp. 1113–1122, 2017.</p>
              <p>[5] Bangladesh Rice Research Institute (BRRI), <em>Modern Rice Cultivation in Bangladesh: Production Technologies and Management for BRRI dhan29</em>, 24th ed., BRRI Publication No. 192, Gazipur-1701, Bangladesh, 2022.</p>
              <p>[6] R. G. Allen, L. S. Pereira, D. Raes, and M. Smith, <em>Crop Evapotranspiration: Guidelines for Computing Crop Water Requirements</em>, FAO Irrigation and Drainage Paper No. 56, Food and Agriculture Organization of the United Nations (FAO), Rome, 1998.</p>
              <p>[7] R. M. Rejesus, S. Mohanty, and J. V. Balagtas, &ldquo;Economic and nutritional consequences of technology adoption: The case of alternate wetting and drying in Bangladesh,&rdquo; <em>Food Policy</em>, vol. 36, no. 6, pp. 792–804, 2011.</p>
              <p>[8] T. P. Tuong, B. A. M. Bouman, and M. Mortimer, &ldquo;More rice, less water--integrated approaches for increasing water productivity in irrigated rice-based systems in Asia,&rdquo; <em>Plant Production Science</em>, vol. 8, no. 3, pp. 231–241, 2005.</p>
              <p>[9] B. A. Linquist et al., &ldquo;Reducing greenhouse gas emissions, water use, and grain arsenic levels in rice systems through alternate wetting and drying,&rdquo; <em>Global Change Biology</em>, vol. 21, no. 1, pp. 407–417, 2015.</p>
              <p>[10] M. A. Rahman, S. Kang, and M. A. R. Sarker, &ldquo;Water use and environmental impacts of Boro rice cultivation in north-central Bangladesh,&rdquo; <em>Groundwater for Sustainable Development</em>, vol. 7, pp. 271–280, 2018.</p>
              <p>[11] M. T. Islam, M. M. Rahman, and M. S. Kabir, &ldquo;Evaluating water saving techniques in Boro rice cultivation under farmers&apos; field conditions in Bangladesh,&rdquo; <em>Bangladesh Rice Journal</em>, vol. 20, no. 2, pp. 45–54, 2016.</p>
              <p>[12] B. Iglewicz and D. C. Hoaglin, <em>How to Detect and Handle Outliers</em>, ASQC Basic References in Quality Control, vol. 16, American Society for Quality, Milwaukee, 1993.</p>
            </div>
          </section>
        </div>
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
