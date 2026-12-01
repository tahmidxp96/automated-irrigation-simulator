import JSZip from 'jszip';
import { saveAs } from 'file-saver';

/**
 * Utility to convert an image URL to a base64 Data URI
 */
async function fetchImageAsBase64(url: string): Promise<string> {
  try {
    const response = await fetch(url);
    if (!response.ok) return '';
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  } catch (err) {
    console.warn('Could not convert image to base64:', url, err);
    return '';
  }
}

/**
 * Prepare and clean the paper HTML specifically for Microsoft Word
 */
async function prepareWordHtml(paperElement: HTMLElement): Promise<string> {
  // Clone element to avoid modifying the DOM
  const clone = paperElement.cloneNode(true) as HTMLElement;

  // Remove elements with no-print or interactive buttons
  clone.querySelectorAll('.no-print, button').forEach((el) => el.remove());

  // Preload and convert figures to self-contained Base64 PNGs
  const figureMap: Record<string, string> = {
    '/figures/fig_substation_schematic.svg': '/figures/fig_substation_schematic.png',
    '/figures/fig_gateway_schematic.svg': '/figures/fig_gateway_schematic.png',
    '/figures/fig_data_flow_diagram.svg': '/figures/fig_data_flow_diagram.png',
    '/figures/fig_decision_flowchart.svg': '/figures/fig_decision_flowchart.png',
  };

  const images = Array.from(clone.querySelectorAll('img'));
  for (const img of images) {
    const src = img.getAttribute('src') || '';
    const pngPath = figureMap[src] || src.replace('.svg', '.png');
    const base64 = await fetchImageAsBase64(pngPath);
    if (base64) {
      img.setAttribute('src', base64);
    }
    img.removeAttribute('srcset');
    img.setAttribute('style', 'max-width: 6.5in; width: 100%; height: auto; display: block; margin: 8pt auto;');
  }

  // Format tables for clean Word layout
  clone.querySelectorAll('table').forEach((tbl) => {
    tbl.setAttribute('border', '1');
    tbl.setAttribute('style', 'width: 100%; border-collapse: collapse; margin: 12pt 0; font-family: "Times New Roman", serif; font-size: 9pt;');
    tbl.querySelectorAll('th, td').forEach((cell) => {
      cell.setAttribute('style', 'border: 1pt solid #000000; padding: 4pt 6pt; text-align: left; vertical-align: top;');
    });
    tbl.querySelectorAll('th').forEach((th) => {
      th.setAttribute('style', 'border: 1pt solid #000000; padding: 4pt 6pt; background-color: #f3f4f6; font-weight: bold; text-align: center;');
    });
  });

  return clone.innerHTML;
}

/**
 * Generate full Word-compatible HTML document with Office XML schemas
 */
function buildFullWordDocumentHtml(bodyContent: string): string {
  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8">
  <title>Autonomous Ultrasonic Waveguide Sensing and Edge-Consensus Automation for Safe Alternate Wetting and Drying (AWD) Irrigation</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
      <w:Compatibility>
        <w:UseWord2002TableStyleRules/>
        <w:UseWord2010TableStyleRules/>
      </w:Compatibility>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: 595.3pt 841.9pt; /* A4 */
      margin: 72.0pt 54.0pt 72.0pt 54.0pt;
      mso-header-margin: 36.0pt;
      mso-footer-margin: 36.0pt;
      mso-paper-source: 0;
    }
    div.Section1 {
      page: Section1;
    }
    body {
      font-family: "Times New Roman", Times, "Nimbus Roman No9 L", Georgia, serif;
      font-size: 10.5pt;
      line-height: 1.5;
      color: #000000;
      background-color: #ffffff;
    }
    header {
      text-align: center;
      margin-bottom: 18pt;
      border-bottom: 2pt solid #000000;
      padding-bottom: 8pt;
    }
    h1 {
      font-size: 18pt;
      font-weight: bold;
      text-align: center;
      line-height: 1.25;
      margin: 10pt 0 6pt 0;
    }
    h2 {
      font-size: 11.5pt;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.5pt;
      border-bottom: 1pt solid #000000;
      padding-bottom: 2pt;
      margin-top: 18pt;
      margin-bottom: 6pt;
    }
    h3 {
      font-size: 10pt;
      font-weight: bold;
      text-transform: uppercase;
      margin-top: 12pt;
      margin-bottom: 3pt;
    }
    p {
      text-align: justify;
      text-justify: inter-ideograph;
      margin-bottom: 6pt;
      line-height: 1.5;
    }
    ul, ol {
      margin-top: 3pt;
      margin-bottom: 6pt;
      padding-left: 20pt;
    }
    li {
      margin-bottom: 4pt;
      text-align: justify;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12pt 0;
      font-size: 9pt;
    }
    th, td {
      border: 1pt solid #000000;
      padding: 4pt 6pt;
      vertical-align: top;
    }
    th {
      background-color: #f1f5f9;
      font-weight: bold;
      text-align: center;
    }
    img {
      max-width: 6.5in;
      width: 100%;
      height: auto;
      display: block;
      margin: 8pt auto;
    }
    .figure-container, .my-6 {
      text-align: center;
      margin: 14pt auto;
    }
    .caption {
      font-size: 9pt;
      text-align: justify;
      margin-top: 4pt;
      line-height: 1.35;
    }
    .katex-display {
      text-align: center;
      margin: 8pt 0;
    }
  </style>
</head>
<body>
  <div class="Section1">
    ${bodyContent}
  </div>
</body>
</html>`;
}

/**
 * Export Thesis Manuscript to Microsoft Word Document (.doc)
 * Opens natively in MS Word, Google Docs, Apple Pages, and LibreOffice.
 */
export async function exportManuscriptToDoc(
  paperElementId: string = 'thesis-paper-document',
  filename: string = 'Safe_AWD_Irrigation_Thesis_Manuscript.doc'
): Promise<void> {
  const paperEl = document.getElementById(paperElementId);
  if (!paperEl) {
    throw new Error(`Element #${paperElementId} not found`);
  }

  const bodyContent = await prepareWordHtml(paperEl);
  const wordDocumentHtml = buildFullWordDocumentHtml(bodyContent);

  const blob = new Blob([wordDocumentHtml], {
    type: 'application/msword;charset=utf-8;',
  });

  saveAs(blob, filename);
}

/**
 * Export Thesis Manuscript to Microsoft Word OpenXML Document (.docx)
 * Creates a valid OpenXML package with altChunk and embedded styles.
 */
export async function exportManuscriptToDocx(
  paperElementId: string = 'thesis-paper-document',
  filename: string = 'Safe_AWD_Irrigation_Thesis_Manuscript.docx'
): Promise<void> {
  const paperEl = document.getElementById(paperElementId);
  if (!paperEl) {
    throw new Error(`Element #${paperElementId} not found`);
  }

  const bodyContent = await prepareWordHtml(paperEl);
  const wordDocumentHtml = buildFullWordDocumentHtml(bodyContent);

  const zip = new JSZip();

  // 1. [Content_Types].xml
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="html" ContentType="text/html"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/chunk.html" ContentType="text/html"/>
</Types>`
  );

  // 2. _rels/.rels
  zip.folder('_rels')?.file(
    '.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`
  );

  // 3. word/_rels/document.xml.rels
  zip.folder('word')?.folder('_rels')?.file(
    'document.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="htmlChunk" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/aFChunk" Target="chunk.html"/>
</Relationships>`
  );

  // 4. word/document.xml
  zip.folder('word')?.file(
    'document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:altChunk r:id="htmlChunk"/>
    <w:sectPr>
      <w:pgSz w:w="11906" w:h="16838"/>
      <w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440"/>
    </w:sectPr>
  </w:body>
</w:document>`
  );

  // 5. word/chunk.html
  zip.folder('word')?.file('chunk.html', wordDocumentHtml);

  // Generate .docx zip archive
  const content = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });

  saveAs(content, filename);
}
