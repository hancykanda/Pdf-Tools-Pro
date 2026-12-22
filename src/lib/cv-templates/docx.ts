/**
 * Minimal, dependency-light HTML → DOCX conversion (jszip only).
 * Strips the rendered CV HTML to styled paragraphs and packages a real
 * Office Open XML document: [Content_Types].xml, _rels/.rels,
 * word/document.xml, word/_rels/document.xml.rels, word/styles.xml.
 */
import JSZip from 'jszip';
import type { CvPaper } from './types';

const HEADING_STYLE: Record<string, string> = {
  h1: 'Heading1',
  h2: 'Heading2',
  h3: 'Heading3',
  h4: 'Heading3',
};

const BLOCK_TAGS = new Set([
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'p', 'li', 'div', 'section', 'header', 'footer', 'article',
  'ul', 'ol', 'table', 'tr', 'blockquote', 'dl', 'dt', 'dd',
]);

function safeChar(code: number): string {
  return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => safeChar(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => safeChar(parseInt(dec, 10)))
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'");
}

function xmlEscape(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface DocBlock {
  style: string;
  text: string;
}

/** Scan HTML and emit one block per paragraph/heading/list item. */
export function htmlToBlocks(html: string): DocBlock[] {
  let source = html;
  const bodyMatch = /<body[^>]*>([\s\S]*)<\/body>/i.exec(source);
  if (bodyMatch) source = bodyMatch[1];
  source = source
    .replace(/<head[\s\S]*?<\/head>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '');

  const blocks: DocBlock[] = [];
  let buffer = '';
  let style = 'Normal';

  const flush = () => {
    const text = decodeEntities(buffer).replace(/[ \t\r]+/g, ' ').trim();
    buffer = '';
    if (!text) return;
    for (const line of text.split('\n')) {
      const trimmed = line.trim();
      if (trimmed) blocks.push({ style, text: trimmed });
    }
  };

  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b[^>]*?(\/?)>/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(source)) !== null) {
    buffer += source.slice(lastIndex, match.index);
    lastIndex = match.index + match[0].length;
    const closing = match[1] === '/';
    const tag = match[2].toLowerCase();
    const selfClosing = match[3] === '/';

    if (tag === 'br') {
      buffer += '\n';
      continue;
    }
    if (tag === 'img' || tag === 'hr') {
      flush();
      continue;
    }
    if (!BLOCK_TAGS.has(tag)) continue;

    if (!closing && !selfClosing) {
      flush();
      if (HEADING_STYLE[tag]) style = HEADING_STYLE[tag];
      else if (tag === 'li') {
        style = 'ListBullet';
        buffer = '• ';
      } else style = 'Normal';
    } else if (closing) {
      flush();
      style = 'Normal';
    }
  }
  buffer += source.slice(lastIndex);
  flush();
  return blocks;
}

function paragraphXml(block: DocBlock): string {
  const pPr = block.style !== 'Normal' ? `<w:pPr><w:pStyle w:val="${block.style}"/></w:pPr>` : '';
  return `<w:p>${pPr}<w:r><w:t xml:space="preserve">${xmlEscape(block.text)}</w:t></w:r></w:p>`;
}

export function documentXml(blocks: DocBlock[], paper: CvPaper): string {
  // Page sizes in twips (1/1440 inch): A4 = 11906×16838, Letter = 12240×15840.
  const [w, h] = paper === 'letter' ? [12240, 15840] : [11906, 16838];
  const body = blocks.map(paragraphXml).join('') || '<w:p/>';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:body>${body}<w:sectPr><w:pgSz w:w="${w}" w:h="${h}"/><w:pgMar w:top="850" w:right="960" w:bottom="960" w:left="960" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body>
</w:document>`;
}

const STYLES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
<w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:cs="Arial"/><w:sz w:val="21"/><w:szCs w:val="21"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>
<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>
<w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="120" w:after="80"/><w:outlineLvl w:val="0"/></w:pPr><w:rPr><w:b/><w:sz w:val="32"/><w:szCs w:val="32"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading2"><w:name w:val="heading 2"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:spacing w:before="160" w:after="60"/><w:outlineLvl w:val="1"/></w:pPr><w:rPr><w:b/><w:sz w:val="24"/><w:szCs w:val="24"/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="Heading3"><w:name w:val="heading 3"/><w:basedOn w:val="Normal"/><w:pPr><w:keepNext/><w:outlineLvl w:val="2"/></w:pPr><w:rPr><w:b/></w:rPr></w:style>
<w:style w:type="paragraph" w:styleId="ListBullet"><w:name w:val="List Bullet"/><w:basedOn w:val="Normal"/><w:pPr><w:ind w:left="360"/></w:pPr></w:style>
</w:styles>`;

const CONTENT_TYPES_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
<Default Extension="xml" ContentType="application/xml"/>
<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
<Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

const ROOT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

const DOCUMENT_RELS_XML = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
</Relationships>`;

/** Build a real .docx package from rendered CV HTML. */
export async function buildDocx(html: string, paper: CvPaper): Promise<Buffer> {
  const blocks = htmlToBlocks(html);
  const zip = new JSZip();
  zip.file('[Content_Types].xml', CONTENT_TYPES_XML);
  zip.file('_rels/.rels', ROOT_RELS_XML);
  zip.file('word/document.xml', documentXml(blocks, paper));
  zip.file('word/_rels/document.xml.rels', DOCUMENT_RELS_XML);
  zip.file('word/styles.xml', STYLES_XML);
  return zip.generateAsync({
    type: 'nodebuffer',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}