export const toolContent: Record<string, {
  description: string;
  steps: { name: string; text: string; image?: string }[];
  faqs: { question: string; answer: string }[];
  supplies: string[];
  tools: string[];
  timeMinutes: number;
}> = {
  'merge': {
    description: 'Combine multiple PDF documents into a single file. Perfect for joining invoices, reports, chapters, or any PDFs you need as one document.',
    steps: [
      {
        name: 'Upload PDF Files',
        text: 'Click the upload area or drag and drop 2 or more PDF files. You can select multiple files at once. The files will appear in a list where you can reorder them by dragging.',
        image: '/images/tools/merge/upload.png'
      },
      {
        name: 'Arrange File Order',
        text: 'Drag the files up or down to set the exact order you want them merged. The first file in the list will be the first pages in the final PDF. You can also remove files you added by mistake.',
        image: '/images/tools/merge/arrange.png'
      },
      {
        name: 'Merge and Download',
        text: 'Click "Merge PDF" to combine your files. Processing usually takes a few seconds. Once complete, click "Download PDF" to save the merged file to your device.',
        image: '/images/tools/merge/download.png'
      }
    ],
    faqs: [
      {
        question: 'How many PDF files can I merge at once?',
        answer: 'You can merge as many PDF files as you need. For best performance, we recommend merging up to 50 files at a time. Larger batches may take longer to process.'
      },
      {
        question: 'Is there a file size limit for merging?',
        answer: 'Free users can merge files up to 50MB each. Premium users have a 200MB per file limit. The total combined size should not exceed 500MB per operation.'
      },
      {
        question: 'Will the merged PDF preserve bookmarks and links?',
        answer: 'Yes, internal bookmarks, hyperlinks, and form fields from the original PDFs are preserved in the merged document where possible.'
      },
      {
        question: 'Can I merge password-protected PDFs?',
        answer: 'You need to unlock password-protected PDFs first using our Unlock PDF tool. Once unlocked, they can be merged normally.'
      },
      {
        question: 'Is my data secure when merging PDFs?',
        answer: 'Yes, all files are processed securely and automatically deleted from our servers after 1 hour. We do not store or share your documents.'
      }
    ],
    supplies: ['PDF files to merge (2 or more)', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Merge Tool'],
    timeMinutes: 2
  },
  'split': {
    description: 'Extract specific pages or split a PDF into multiple documents. Choose page ranges, split by page count, or separate every page into its own file.',
    steps: [
      {
        name: 'Upload Your PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to split. The file will load and display the total number of pages.',
        image: '/images/tools/split/upload.png'
      },
      {
        name: 'Choose Split Method',
        text: 'Select how you want to split: by page ranges (e.g., 1-5, 6-10), split every N pages, or extract each page as a separate PDF file.',
        image: '/images/tools/split/choose-method.png'
      },
      {
        name: 'Split and Download',
        text: 'Click "Split PDF" to process. Once complete, download individual files or a ZIP archive containing all split documents.',
        image: '/images/tools/split/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I split a PDF into individual pages?',
        answer: 'Yes, select "Split every page" option to create a separate PDF file for each page in your document.'
      },
      {
        question: 'How do I specify custom page ranges?',
        answer: 'Use the "Custom ranges" option and enter ranges like "1-3, 5, 7-10" to extract specific pages or page groups.'
      },
      {
        question: 'Is there a limit on the number of pages I can split?',
        answer: 'You can split PDFs with up to 2,000 pages. For larger documents, consider splitting in batches.'
      },
      {
        question: 'Can I split password-protected PDFs?',
        answer: 'You must first unlock the PDF using our Unlock PDF tool before splitting.'
      },
      {
        question: 'Will the split files maintain original quality?',
        answer: 'Yes, splitting preserves the original quality, resolution, and formatting of each page.'
      }
    ],
    supplies: ['PDF file to split', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Split Tool'],
    timeMinutes: 2
  },
  'compress': {
    description: 'Reduce PDF file size while maintaining visual quality. Choose from multiple compression levels to balance size and quality for email, web, or storage.',
    steps: [
      {
        name: 'Upload PDF File',
        text: 'Click the upload area or drag and drop your PDF file. You can see the original file size displayed.',
        image: '/images/tools/compress/upload.png'
      },
      {
        name: 'Select Compression Level',
        text: 'Choose from: Low (minimal size reduction, highest quality), Medium (balanced), High (maximum compression, lower quality), or Extreme (smallest size for web).',
        image: '/images/tools/compress/select-level.png'
      },
      {
        name: 'Compress and Download',
        text: 'Click "Compress PDF" to process. The tool will show the compressed size and reduction percentage. Download the optimized file.',
        image: '/images/tools/compress/download.png'
      }
    ],
    faqs: [
      {
        question: 'How much can I reduce my PDF file size?',
        answer: 'Typically 40-80% reduction depending on content. PDFs with many images compress more than text-only documents.'
      },
      {
        question: 'Will compression affect text quality?',
        answer: 'Text remains sharp at all levels. Images are compressed based on the level chosen. Use "Low" for documents where image quality is critical.'
      },
      {
        question: 'What is the maximum file size I can compress?',
        answer: 'Free users: 50MB per file. Premium users: 200MB per file.'
      },
      {
        question: 'Can I compress multiple PDFs at once?',
        answer: 'Currently, you can compress one PDF at a time. For batch compression, process files sequentially.'
      },
      {
        question: 'Is the compressed PDF still editable?',
        answer: 'Yes, the PDF structure is preserved. You can still edit, annotate, or extract text from compressed files.'
      }
    ],
    supplies: ['PDF file to compress', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Compress Tool'],
    timeMinutes: 1
  },
  'word-to-pdf': {
    description: 'Convert Word documents (DOC, DOCX) to PDF format. Preserve formatting, fonts, images, and layout exactly as in the original document.',
    steps: [
      {
        name: 'Upload Word Document',
        text: 'Click the upload area or drag and drop your .doc or .docx file. Multiple files can be converted in sequence.',
        image: '/images/tools/word-to-pdf/upload.png'
      },
      {
        name: 'Convert to PDF',
        text: 'Click "Convert to PDF" to start the conversion. The process maintains all formatting, fonts, tables, and images.',
        image: '/images/tools/word-to-pdf/convert.png'
      },
      {
        name: 'Download PDF',
        text: 'Once conversion completes, click "Download PDF" to save your new PDF file.',
        image: '/images/tools/word-to-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Which Word formats are supported?',
        answer: 'We support .doc (Word 97-2003) and .docx (Word 2007+) formats.'
      },
      {
        question: 'Will the PDF look exactly like my Word document?',
        answer: 'Yes, conversion preserves fonts, formatting, tables, images, headers, footers, and page layout.'
      },
      {
        question: 'Can I convert password-protected Word documents?',
        answer: 'No, you must remove the password from the Word document before uploading.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'Can I batch convert multiple Word files?',
        answer: 'Currently, files are converted one at a time. Process each file sequentially for batch conversion.'
      }
    ],
    supplies: ['Word document (.doc or .docx)', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Word to PDF Converter'],
    timeMinutes: 1
  },
  'pdf-to-word': {
    description: 'Convert PDF files to editable Word documents (DOCX). Extract text, tables, and images while preserving layout for easy editing.',
    steps: [
      {
        name: 'Upload PDF File',
        text: 'Click the upload area or drag and drop the PDF you want to convert to Word format.',
        image: '/images/tools/pdf-to-word/upload.png'
      },
      {
        name: 'Convert to Word',
        text: 'Click "Convert to Word" to start the conversion. OCR is automatically applied for scanned PDFs.',
        image: '/images/tools/pdf-to-word/convert.png'
      },
      {
        name: 'Download DOCX',
        text: 'Once complete, download the editable .docx file and open it in Microsoft Word, Google Docs, or any compatible editor.',
        image: '/images/tools/pdf-to-word/download.png'
      }
    ],
    faqs: [
      {
        question: 'How accurate is the PDF to Word conversion?',
        answer: 'Very accurate for text-based PDFs. Scanned PDFs use OCR which may have minor errors depending on scan quality.'
      },
      {
        question: 'Can I convert scanned PDFs to Word?',
        answer: 'Yes, OCR (Optical Character Recognition) is automatically applied to extract text from scanned/image-based PDFs.'
      },
      {
        question: 'Will tables and formatting be preserved?',
        answer: 'Tables, columns, and basic formatting are preserved. Complex layouts may need minor adjustments in Word.'
      },
      {
        question: 'What is the maximum file size?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'Can I convert password-protected PDFs?',
        answer: 'You must unlock the PDF first using our Unlock PDF tool.'
      }
    ],
    supplies: ['PDF file to convert', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf PDF to Word Converter'],
    timeMinutes: 2
  },
  'jpg-to-pdf': {
    description: 'Convert JPG, PNG, and other images to PDF. Combine multiple images into a single PDF or create separate PDFs for each image.',
    steps: [
      {
        name: 'Upload Images',
        text: 'Click the upload area or drag and drop your JPG, PNG, BMP, TIFF, or WebP images. Select multiple images to combine them.',
        image: '/images/tools/jpg-to-pdf/upload.png'
      },
      {
        name: 'Arrange and Configure',
        text: 'Drag images to reorder. Choose page size (A4, Letter, Fit to image), orientation, and margins.',
        image: '/images/tools/jpg-to-pdf/configure.png'
      },
      {
        name: 'Create and Download PDF',
        text: 'Click "Create PDF" to convert. Download the resulting PDF file with your images.',
        image: '/images/tools/jpg-to-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Which image formats are supported?',
        answer: 'JPG, PNG, BMP, TIFF, WebP, GIF (first frame), and HEIC/HEIF.'
      },
      {
        question: 'Can I put multiple images in one PDF?',
        answer: 'Yes, upload multiple images and they will be combined into a single PDF, one image per page.'
      },
      {
        question: 'What page sizes are available?',
        answer: 'A4, Letter, Legal, and "Fit to image" which creates pages matching each image\'s dimensions.'
      },
      {
        question: 'Is there a limit on the number of images?',
        answer: 'You can convert up to 100 images at once. For more, process in batches.'
      },
      {
        question: 'Will image quality be preserved?',
        answer: 'Yes, images are embedded at their original resolution without recompression.'
      }
    ],
    supplies: ['Image files (JPG, PNG, etc.)', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf JPG to PDF Converter'],
    timeMinutes: 1
  },
  'pdf-to-jpg': {
    description: 'Convert PDF pages to high-quality JPG images. Choose DPI, extract all pages or specific ranges, download as ZIP.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop your PDF file.',
        image: '/images/tools/pdf-to-jpg/upload.png'
      },
      {
        name: 'Select Options',
        text: 'Choose DPI (72, 150, 300, 600), page range (all pages or custom range), and output format (JPG or PNG).',
        image: '/images/tools/pdf-to-jpg/options.png'
      },
      {
        name: 'Convert and Download',
        text: 'Click "Convert to JPG" to process. Download images as a ZIP file or individually.',
        image: '/images/tools/pdf-to-jpg/download.png'
      }
    ],
    faqs: [
      {
        question: 'What DPI should I choose?',
        answer: '72 DPI for web/screen, 150 DPI for standard printing, 300 DPI for high-quality prints, 600 DPI for professional printing.'
      },
      {
        question: 'Can I convert only specific pages?',
        answer: 'Yes, use the page range option to specify pages like "1-5, 8, 10-15".'
      },
      {
        question: 'What is the maximum file size?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'Can I get PNG instead of JPG?',
        answer: 'Yes, select PNG as the output format for lossless quality with transparency support.'
      },
      {
        question: 'Are the images compressed?',
        answer: 'JPG uses standard compression. PNG is lossless. Quality depends on the DPI setting chosen.'
      }
    ],
    supplies: ['PDF file to convert', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf PDF to JPG Converter'],
    timeMinutes: 2
  },
  'powerpoint-to-pdf': {
    description: 'Convert PowerPoint presentations (PPT, PPTX) to PDF. Preserve slides, animations (as static), notes, and formatting.',
    steps: [
      {
        name: 'Upload PowerPoint File',
        text: 'Click the upload area or drag and drop your .ppt or .pptx file.',
        image: '/images/tools/powerpoint-to-pdf/upload.png'
      },
      {
        name: 'Convert to PDF',
        text: 'Click "Convert to PDF" to start. Each slide becomes a PDF page. Speaker notes can be included.',
        image: '/images/tools/powerpoint-to-pdf/convert.png'
      },
      {
        name: 'Download PDF',
        text: 'Once complete, download your presentation as a PDF file.',
        image: '/images/tools/powerpoint-to-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Which PowerPoint formats are supported?',
        answer: '.ppt (PowerPoint 97-2003) and .pptx (PowerPoint 2007+).'
      },
      {
        question: 'Are animations preserved in the PDF?',
        answer: 'Animations are rendered as static slides. Each animation step may appear as a separate page depending on complexity.'
      },
      {
        question: 'Can I include speaker notes?',
        answer: 'Yes, there is an option to include speaker notes in the PDF output.'
      },
      {
        question: 'What is the file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'Will fonts be embedded correctly?',
        answer: 'Standard fonts are embedded. Custom fonts may be substituted if not available on the server.'
      }
    ],
    supplies: ['PowerPoint file (.ppt or .pptx)', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf PowerPoint to PDF Converter'],
    timeMinutes: 2
  },
  'excel-to-pdf': {
    description: 'Convert Excel spreadsheets (XLS, XLSX) to PDF. Preserve formatting, formulas (as values), charts, and multiple sheets.',
    steps: [
      {
        name: 'Upload Excel File',
        text: 'Click the upload area or drag and drop your .xls or .xlsx file.',
        image: '/images/tools/excel-to-pdf/upload.png'
      },
      {
        name: 'Configure Conversion',
        text: 'Choose which sheets to convert, page orientation, scaling (fit to page), and whether to show gridlines.',
        image: '/images/tools/excel-to-pdf/configure.png'
      },
      {
        name: 'Convert and Download',
        text: 'Click "Convert to PDF" to process. Download the resulting PDF with your spreadsheet data.',
        image: '/images/tools/excel-to-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Which Excel formats are supported?',
        answer: '.xls (Excel 97-2003) and .xlsx (Excel 2007+).'
      },
      {
        question: 'Can I convert multiple sheets?',
        answer: 'Yes, select "All sheets" or choose specific sheets to include in the PDF.'
      },
      {
        question: 'Will formulas be preserved?',
        answer: 'Formulas are converted to their calculated values. The PDF shows results, not formulas.'
      },
      {
        question: 'What about charts and pivot tables?',
        answer: 'Charts and pivot tables are rendered as images in the PDF.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['Excel file (.xls or .xlsx)', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Excel to PDF Converter'],
    timeMinutes: 2
  },
  'html-to-pdf': {
    description: 'Convert HTML files or web pages to PDF. Enter a URL or upload an HTML file with CSS and JavaScript support.',
    steps: [
      {
        name: 'Provide HTML Source',
        text: 'Enter a website URL or upload an .html/.htm file. You can also paste HTML code directly.',
        image: '/images/tools/html-to-pdf/upload.png'
      },
      {
        name: 'Configure Options',
        text: 'Set page size, margins, orientation, and choose whether to include background graphics and run JavaScript.',
        image: '/images/tools/html-to-pdf/configure.png'
      },
      {
        name: 'Convert and Download',
        text: 'Click "Convert to PDF" to render the page. Download the resulting PDF file.',
        image: '/images/tools/html-to-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I convert a live website URL?',
        answer: 'Yes, enter any public URL. The tool will fetch and render the page as PDF.'
      },
      {
        question: 'Does it support JavaScript?',
        answer: 'Yes, JavaScript is executed during rendering. You can disable it if needed.'
      },
      {
        question: 'What about CSS and responsive design?',
        answer: 'Full CSS support including media queries. The page is rendered at the specified viewport size.'
      },
      {
        question: 'Can I convert local HTML files with assets?',
        answer: 'Upload a ZIP file containing the HTML file and all assets (CSS, JS, images) for local files.'
      },
      {
        question: 'Is there a page limit?',
        answer: 'The output is limited to 200 pages per conversion.'
      }
    ],
    supplies: ['HTML file or website URL', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf HTML to PDF Converter'],
    timeMinutes: 2
  },
  'pdf-to-powerpoint': {
    description: 'Convert PDF files to editable PowerPoint presentations (PPTX). Each PDF page becomes a slide with editable elements.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to convert.',
        image: '/images/tools/pdf-to-powerpoint/upload.png'
      },
      {
        name: 'Convert to PowerPoint',
        text: 'Click "Convert to PowerPoint" to start. Text, images, and shapes become editable PowerPoint objects.',
        image: '/images/tools/pdf-to-powerpoint/convert.png'
      },
      {
        name: 'Download PPTX',
        text: 'Once complete, download the .pptx file and edit in PowerPoint, Google Slides, or Keynote.',
        image: '/images/tools/pdf-to-powerpoint/download.png'
      }
    ],
    faqs: [
      {
        question: 'How accurate is the conversion?',
        answer: 'Good for standard PDFs. Complex layouts, overlapping elements, and custom fonts may need manual adjustment.'
      },
      {
        question: 'Can I edit text after conversion?',
        answer: 'Yes, text is converted to editable text boxes in PowerPoint.'
      },
      {
        question: 'What about scanned PDFs?',
        answer: 'Scanned PDFs are converted as images on slides. Use OCR first for editable text.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'Are animations preserved?',
        answer: 'No, PDF animations are not converted to PowerPoint animations. Slides are static.'
      }
    ],
    supplies: ['PDF file to convert', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf PDF to PowerPoint Converter'],
    timeMinutes: 3
  },
  'pdf-to-excel': {
    description: 'Convert PDF tables to Excel spreadsheets (XLSX). Extract tabular data from PDFs into editable cells with rows and columns.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF containing tables you want to extract.',
        image: '/images/tools/pdf-to-excel/upload.png'
      },
      {
        name: 'Convert to Excel',
        text: 'Click "Convert to Excel" to start. The tool detects tables and converts them to spreadsheet format.',
        image: '/images/tools/pdf-to-excel/convert.png'
      },
      {
        name: 'Download XLSX',
        text: 'Download the Excel file. Each detected table becomes a separate worksheet.',
        image: '/images/tools/pdf-to-excel/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can it extract tables from scanned PDFs?',
        answer: 'Yes, OCR is automatically applied to scanned/image-based PDFs to detect and extract tables.'
      },
      {
        question: 'What if the PDF has multiple tables?',
        answer: 'Each detected table is placed on a separate worksheet in the Excel file.'
      },
      {
        question: 'How accurate is table detection?',
        answer: 'High accuracy for well-structured tables. Borderless tables or complex merged cells may need manual review.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'Can I convert password-protected PDFs?',
        answer: 'Unlock the PDF first using our Unlock PDF tool.'
      }
    ],
    supplies: ['PDF file with tables', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf PDF to Excel Converter'],
    timeMinutes: 3
  },
  'rotate-pdf': {
    description: 'Rotate PDF pages by 90°, 180°, or 270°. Rotate all pages, specific pages, or only portrait/landscape pages.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to rotate.',
        image: '/images/tools/rotate-pdf/upload.png'
      },
      {
        name: 'Select Rotation',
        text: 'Choose rotation angle: 90° clockwise, 180°, or 90° counter-clockwise. Apply to all pages, specific pages, or only portrait/landscape pages.',
        image: '/images/tools/rotate-pdf/select.png'
      },
      {
        name: 'Rotate and Download',
        text: 'Click "Rotate PDF" to process. Download the rotated PDF file.',
        image: '/images/tools/rotate-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I rotate only specific pages?',
        answer: 'Yes, enter page numbers or ranges (e.g., "1, 3, 5-10") to rotate only those pages.'
      },
      {
        question: 'What rotation options are available?',
        answer: '90° clockwise, 180° (upside down), and 90° counter-clockwise (270° clockwise).'
      },
      {
        question: 'Can I auto-rotate portrait/landscape pages?',
        answer: 'Yes, use "Rotate portrait pages" or "Rotate landscape pages" to fix mixed orientations.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'Does rotation affect quality?',
        answer: 'No, rotation is lossless. Page content is not re-rendered or compressed.'
      }
    ],
    supplies: ['PDF file to rotate', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Rotate PDF Tool'],
    timeMinutes: 1
  },
  'page-numbers': {
    description: 'Add page numbers to PDF documents. Customize position, format, font, size, color, and starting number. Add prefixes/suffixes like "Page 1 of 10".',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to number.',
        image: '/images/tools/page-numbers/upload.png'
      },
      {
        name: 'Configure Page Numbers',
        text: 'Choose position (top/bottom, left/center/right), format (1, 2, 3 or i, ii, iii or A, B, C), font, size, color, starting number, and prefix/suffix text.',
        image: '/images/tools/page-numbers/configure.png'
      },
      {
        name: 'Apply and Download',
        text: 'Click "Add Page Numbers" to process. Download the PDF with page numbers added.',
        image: '/images/tools/page-numbers/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I start numbering from a specific page?',
        answer: 'Yes, set the starting page number and choose which page to start numbering from.'
      },
      {
        question: 'What number formats are available?',
        answer: 'Arabic (1, 2, 3), Roman lowercase (i, ii, iii), Roman uppercase (I, II, III), Letters lowercase (a, b, c), Letters uppercase (A, B, C).'
      },
      {
        question: 'Can I add "Page X of Y" format?',
        answer: 'Yes, use prefix "Page " and suffix " of {total}" to get "Page 1 of 10" format.'
      },
      {
        question: 'Can I skip numbering on the first page?',
        answer: 'Yes, set the starting page to 0 or configure the first page to have no number.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to number', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Add Page Numbers Tool'],
    timeMinutes: 1
  },
  'watermark': {
    description: 'Add text or image watermarks to PDF pages. Customize opacity, rotation, position, size, and apply to all or specific pages.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to watermark.',
        image: '/images/tools/watermark/upload.png'
      },
      {
        name: 'Add Watermark',
        text: 'Choose text or image watermark. For text: enter text, font, size, color, opacity, rotation. For image: upload image file. Set position and page range.',
        image: '/images/tools/watermark/configure.png'
      },
      {
        name: 'Apply and Download',
        text: 'Click "Add Watermark" to process. Download the watermarked PDF.',
        image: '/images/tools/watermark/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I use an image as a watermark?',
        answer: 'Yes, upload any image (PNG, JPG, SVG) to use as a watermark. Transparent PNGs work best.'
      },
      {
        question: 'Can I apply watermark to specific pages only?',
        answer: 'Yes, specify page ranges (e.g., "1, 3-5, 10") to apply watermark only to those pages.'
      },
      {
        question: 'What opacity levels are available?',
        answer: '0% (invisible) to 100% (fully opaque). Typical watermarks use 10-30% opacity.'
      },
      {
        question: 'Can I add different watermarks to different pages?',
        answer: 'Currently, one watermark configuration applies to all selected pages. Process in batches for different watermarks.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to watermark', 'Watermark text or image file', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Add Watermark Tool'],
    timeMinutes: 2
  },
  'crop-pdf': {
    description: 'Crop PDF pages to remove margins, white space, or unwanted areas. Set crop box manually or use auto-crop to detect content boundaries.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to crop.',
        image: '/images/tools/crop-pdf/upload.png'
      },
      {
        name: 'Set Crop Area',
        text: 'Drag the crop rectangle on the preview to select the area to keep. Or use "Auto-crop" to automatically detect content boundaries. Apply to all pages or specific pages.',
        image: '/images/tools/crop-pdf/configure.png'
      },
      {
        name: 'Crop and Download',
        text: 'Click "Crop PDF" to process. Download the cropped PDF.',
        image: '/images/tools/crop-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I crop each page differently?',
        answer: 'Currently, the same crop area applies to all selected pages. For different crops per page, process pages individually.'
      },
      {
        question: 'What does "Auto-crop" do?',
        answer: 'Automatically detects the content boundaries on each page and crops to the smallest rectangle containing all content.'
      },
      {
        question: 'Can I undo a crop?',
        answer: 'Once cropped and downloaded, the original cannot be restored from the cropped file. Keep a backup of the original.'
      },
      {
        question: 'Does cropping reduce file size?',
        answer: 'It may slightly reduce file size if large white margins are removed, but content is not re-compressed.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to crop', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Crop PDF Tool'],
    timeMinutes: 2
  },
  'edit-pdf': {
    description: 'Edit PDF text, images, and annotations directly in the browser. Add text, shapes, highlights, signatures, and form fields.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to edit.',
        image: '/images/tools/edit-pdf/upload.png'
      },
      {
        name: 'Edit Content',
        text: 'Use the toolbar to add text, draw shapes, highlight, add sticky notes, insert images, or add signature fields. Click existing text to edit (limited).',
        image: '/images/tools/edit-pdf/edit.png'
      },
      {
        name: 'Save and Download',
        text: 'Click "Save PDF" to apply changes. Download the edited PDF.',
        image: '/images/tools/edit-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I edit existing text in the PDF?',
        answer: 'Limited text editing is available for simple text objects. Complex layouts may not be editable. For major changes, convert to Word first.'
      },
      {
        question: 'What annotations can I add?',
        answer: 'Text boxes, shapes (rectangle, circle, line), highlights, sticky notes, freehand drawing, signatures, and stamps.'
      },
      {
        question: 'Can I fill out PDF forms?',
        answer: 'Yes, click form fields to fill them. You can also add new form fields (text, checkbox, radio, dropdown).'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'Can I collaborate with others?',
        answer: 'This is a single-user editor. For collaboration, download and share the edited file.'
      }
    ],
    supplies: ['PDF file to edit', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Edit PDF Tool'],
    timeMinutes: 5
  },
  'remove-watermark': {
    description: 'Remove watermarks from PDF pages. Automatically detects and removes text/image watermarks while preserving underlying content.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file with watermarks you want to remove.',
        image: '/images/tools/remove-watermark/upload.png'
      },
      {
        name: 'Remove Watermark',
        text: 'Click "Remove Watermark" to automatically detect and remove watermarks from all pages. Preview the result before downloading.',
        image: '/images/tools/remove-watermark/process.png'
      },
      {
        name: 'Download Clean PDF',
        text: 'Download the PDF with watermarks removed.',
        image: '/images/tools/remove-watermark/download.png'
      }
    ],
    faqs: [
      {
        question: 'Does it remove all types of watermarks?',
        answer: 'Works best on semi-transparent text and image watermarks. Solid opaque overlays may not be fully removable.'
      },
      {
        question: 'Will it affect the original content?',
        answer: 'The tool attempts to preserve underlying content. Results vary based on watermark opacity and overlap with content.'
      },
      {
        question: 'Can I remove watermarks from specific pages only?',
        answer: 'Currently, watermarks are removed from all pages. For specific pages, split the PDF first.'
      },
      {
        question: 'Is this legal?',
        answer: 'Only remove watermarks from documents you own or have permission to modify. Respect copyright and licensing.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file with watermarks', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Remove Watermark Tool'],
    timeMinutes: 2
  },
  'unlock-pdf': {
    description: 'Remove password protection from PDF files. Upload a password-protected PDF, enter the password, and download an unrestricted version.',
    steps: [
      {
        name: 'Upload Protected PDF',
        text: 'Click the upload area or drag and drop the password-protected PDF file.',
        image: '/images/tools/unlock-pdf/upload.png'
      },
      {
        name: 'Enter Password',
        text: 'Enter the open password (user password) for the PDF. This is the password required to view the document.',
        image: '/images/tools/unlock-pdf/enter-password.png'
      },
      {
        name: 'Unlock and Download',
        text: 'Click "Unlock PDF" to remove protection. Download the unrestricted PDF that can be viewed, edited, printed, and copied without a password.',
        image: '/images/tools/unlock-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'What if I don\'t know the password?',
        answer: 'You must know the open password (user password) to unlock the PDF. We cannot recover or crack unknown passwords.'
      },
      {
        question: 'Does it remove both user and owner passwords?',
        answer: 'Yes, entering the user password removes both the open password and all permission restrictions (printing, copying, editing).'
      },
      {
        question: 'Is it legal to unlock PDFs?',
        answer: 'Only unlock PDFs you own or have explicit permission to access. Unlocking unauthorized documents may violate copyright law.'
      },
      {
        question: 'Is my password stored?',
        answer: 'No, passwords are used only for the unlock operation and are never stored or logged.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['Password-protected PDF file', 'PDF open password', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Unlock PDF Tool'],
    timeMinutes: 1
  },
  'protect-pdf': {
    description: 'Add password protection and permissions to PDF files. Set open password, restrict printing, copying, editing, and form filling.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to protect.',
        image: '/images/tools/protect-pdf/upload.png'
      },
      {
        name: 'Set Protection',
        text: 'Enter an open password (required to view) and/or a permissions password. Choose restrictions: printing, copying, editing, form filling, commenting, accessibility.',
        image: '/images/tools/protect-pdf/configure.png'
      },
      {
        name: 'Protect and Download',
        text: 'Click "Protect PDF" to apply encryption. Download the password-protected PDF.',
        image: '/images/tools/protect-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'What encryption standard is used?',
        answer: 'AES 256-bit encryption (PDF 2.0 standard) for maximum security.'
      },
      {
        question: 'Can I set different passwords for opening vs permissions?',
        answer: 'Yes, set an "Open Password" (user password) to restrict viewing, and a "Permissions Password" (owner password) to restrict actions like printing/editing.'
      },
      {
        question: 'What permissions can I restrict?',
        answer: 'Printing (none/low/high), copying content, editing, form filling, commenting, accessibility extraction, and document assembly.'
      },
      {
        question: 'Can I remove protection later?',
        answer: 'Yes, use our Unlock PDF tool with the permissions password to remove restrictions.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to protect', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Protect PDF Tool'],
    timeMinutes: 1
  },
  'sign-pdf': {
    description: 'Add electronic signatures to PDF documents. Draw, type, or upload a signature image. Place multiple signatures, initials, and date fields.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF document you need to sign.',
        image: '/images/tools/sign-pdf/upload.png'
      },
      {
        name: 'Create Signature',
        text: 'Draw your signature with mouse/touch, type your name (styled as signature), or upload a signature image. Save it for reuse.',
        image: '/images/tools/sign-pdf/create-signature.png'
      },
      {
        name: 'Place and Sign',
        text: 'Drag your signature to the desired location on the page. Add multiple signatures, initials, and date fields. Resize as needed.',
        image: '/images/tools/sign-pdf/place.png'
      },
      {
        name: 'Download Signed PDF',
        text: 'Click "Save & Download" to apply signatures. Download the signed PDF document.',
        image: '/images/tools/sign-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Is this a legally binding electronic signature?',
        answer: 'This creates a simple electronic signature. For legally binding digital signatures with certificates, use a qualified e-signature service.'
      },
      {
        question: 'Can I save my signature for future use?',
        answer: 'Yes, signatures are saved in your browser\'s local storage for reuse across sessions.'
      },
      {
        question: 'Can multiple people sign the same PDF?',
        answer: 'Process sequentially: first person signs, downloads, then next person uploads the signed version and adds their signature.'
      },
      {
        question: 'Can I add a date next to my signature?',
        answer: 'Yes, add a date field that automatically inserts the current date, or type a custom date.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF document to sign', 'Internet connection', 'Web browser', 'Mouse/touchscreen for drawing'],
    tools: ['ZevPdf Sign PDF Tool'],
    timeMinutes: 2
  },
  'redact-pdf': {
    description: 'Permanently remove sensitive text and images from PDFs. Redact confidential information before sharing. Search and redact patterns like SSN, emails, phone numbers.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF containing sensitive information.',
        image: '/images/tools/redact-pdf/upload.png'
      },
      {
        name: 'Mark for Redaction',
        text: 'Use the selection tool to highlight text or areas to redact. Or use "Search & Redact" to automatically find patterns (SSN, emails, phones, credit cards, custom regex).',
        image: '/images/tools/redact-pdf/mark.png'
      },
      {
        name: 'Apply Redaction',
        text: 'Click "Apply Redaction" to permanently remove the marked content. The redacted areas become black boxes (or custom color). Content cannot be recovered.',
        image: '/images/tools/redact-pdf/apply.png'
      },
      {
        name: 'Download Redacted PDF',
        text: 'Download the PDF with sensitive information permanently removed.',
        image: '/images/tools/redact-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can redacted content be recovered?',
        answer: 'No, redaction permanently removes the underlying text and images. The original content cannot be recovered from the redacted PDF.'
      },
      {
        question: 'What patterns can be auto-detected?',
        answer: 'Social Security Numbers, email addresses, phone numbers, credit card numbers, IP addresses, dates, and custom regex patterns.'
      },
      {
        question: 'Can I change the redaction color?',
        answer: 'Yes, choose black, white, or a custom color for redaction boxes.'
      },
      {
        question: 'Does it remove metadata too?',
        answer: 'Use the "Sanitize" option to also remove metadata, hidden layers, comments, and form field data.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file with sensitive data', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Redact PDF Tool'],
    timeMinutes: 3
  },
  'compare-pdf': {
    description: 'Compare two PDF files side-by-side to find differences. Highlights added, deleted, and changed text. Visual diff with color coding.',
    steps: [
      {
        name: 'Upload Two PDFs',
        text: 'Click the upload areas or drag and drop the two PDF files you want to compare (original and revised).',
        image: '/images/tools/compare-pdf/upload.png'
      },
      {
        name: 'Compare Documents',
        text: 'Click "Compare" to analyze differences. Changes are highlighted: green for additions, red for deletions, yellow for modifications.',
        image: '/images/tools/compare-pdf/compare.png'
      },
      {
        name: 'Review and Download Report',
        text: 'Navigate through differences using the sidebar. Download a comparison report PDF with side-by-side view and change summary.',
        image: '/images/tools/compare-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'What types of differences are detected?',
        answer: 'Text additions, deletions, modifications, formatting changes, and page insertions/deletions.'
      },
      {
        question: 'Can it compare scanned PDFs?',
        answer: 'For scanned PDFs, OCR is automatically run first. Best results with text-based PDFs.'
      },
      {
        question: 'Is there a page limit?',
        answer: 'Up to 500 pages per document. Larger documents should be split first.'
      },
      {
        question: 'Can I ignore formatting changes?',
        answer: 'Yes, enable "Ignore formatting" to focus only on text content changes.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB per file. Premium users: 200MB per file.'
      }
    ],
    supplies: ['Two PDF files to compare', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Compare PDF Tool'],
    timeMinutes: 3
  },
  'organize-pdf': {
    description: 'Organize PDF pages visually. Reorder, rotate, delete, and duplicate pages. Drag-and-drop interface for easy page management.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to organize.',
        image: '/images/tools/organize-pdf/upload.png'
      },
      {
        name: 'Organize Pages',
        text: 'Drag page thumbnails to reorder. Click pages to rotate (90° increments) or delete. Use "Duplicate" to copy pages. Select multiple pages for batch actions.',
        image: '/images/tools/organize-pdf/organize.png'
      },
      {
        name: 'Save and Download',
        text: 'Click "Save PDF" to apply changes. Download the reorganized PDF.',
        image: '/images/tools/organize-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I select multiple pages at once?',
        answer: 'Yes, hold Ctrl/Cmd and click to select multiple pages, then apply actions (rotate, delete, duplicate) to all selected.'
      },
      {
        question: 'Can I insert pages from another PDF?',
        answer: 'Not directly. Merge the PDFs first, then organize the combined pages.'
      },
      {
        question: 'Is there a page limit?',
        answer: 'Up to 500 pages per document.'
      },
      {
        question: 'Can I undo changes?',
        answer: 'Yes, use the undo button or reset to original before saving.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to organize', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Organize PDF Tool'],
    timeMinutes: 2
  },
  'remove-pages': {
    description: 'Delete specific pages from a PDF document. Remove single pages, page ranges, or blank pages automatically.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to remove pages from.',
        image: '/images/tools/remove-pages/upload.png'
      },
      {
        name: 'Select Pages to Remove',
        text: 'Enter page numbers or ranges (e.g., "1, 3, 5-10") to remove. Or click "Remove Blank Pages" to automatically detect and remove empty pages.',
        image: '/images/tools/remove-pages/select.png'
      },
      {
        name: 'Remove and Download',
        text: 'Click "Remove Pages" to process. Download the PDF with selected pages removed.',
        image: '/images/tools/remove-pages/download.png'
      }
    ],
    faqs: [
      {
        question: 'How do I specify pages to remove?',
        answer: 'Enter page numbers separated by commas (1, 3, 5) or ranges with hyphens (5-10). Combine: "1, 3, 5-10, 15".'
      },
      {
        question: 'Can I remove blank pages automatically?',
        answer: 'Yes, click "Remove Blank Pages" to detect and remove pages with no visible content.'
      },
      {
        question: 'What if I remove the wrong pages?',
        answer: 'The original file is unchanged. Re-upload and try again with correct page numbers.'
      },
      {
        question: 'Is there a page limit?',
        answer: 'Up to 2,000 pages per document.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to modify', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Remove Pages Tool'],
    timeMinutes: 1
  },
  'extract-pages': {
    description: 'Extract specific pages from a PDF into a new document. Save selected pages as a separate PDF file.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to extract pages from.',
        image: '/images/tools/extract-pages/upload.png'
      },
      {
        name: 'Select Pages to Extract',
        text: 'Enter page numbers or ranges (e.g., "1, 3, 5-10") to extract. Choose to extract as a single PDF or separate PDFs per page.',
        image: '/images/tools/extract-pages/select.png'
      },
      {
        name: 'Extract and Download',
        text: 'Click "Extract Pages" to create the new PDF. Download the extracted pages as a single PDF or ZIP of individual PDFs.',
        image: '/images/tools/extract-pages/download.png'
      }
    ],
    faqs: [
      {
        question: 'Can I extract non-consecutive pages?',
        answer: 'Yes, specify multiple ranges like "1-3, 5, 7-9" to extract pages 1, 2, 3, 5, 7, 8, 9 into one PDF.'
      },
      {
        question: 'Can I extract each page as a separate PDF?',
        answer: 'Yes, select "Separate PDFs" option to get a ZIP file with each selected page as its own PDF.'
      },
      {
        question: 'Does the original PDF get modified?',
        answer: 'No, the original PDF is unchanged. A new PDF is created with only the extracted pages.'
      },
      {
        question: 'Is there a page limit?',
        answer: 'Up to 2,000 pages per document.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to extract from', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Extract Pages Tool'],
    timeMinutes: 1
  },
  'repair-pdf': {
    description: 'Fix corrupted or damaged PDF files. Recover content from PDFs that won\'t open, show errors, or have structural issues.',
    steps: [
      {
        name: 'Upload Damaged PDF',
        text: 'Click the upload area or drag and drop the corrupted/damaged PDF file.',
        image: '/images/tools/repair-pdf/upload.png'
      },
      {
        name: 'Repair PDF',
        text: 'Click "Repair PDF" to analyze and fix the file structure. The tool attempts to recover pages, text, images, and fonts.',
        image: '/images/tools/repair-pdf/repair.png'
      },
      {
        name: 'Download Repaired PDF',
        text: 'If repair succeeds, download the fixed PDF. A report shows what was recovered and any remaining issues.',
        image: '/images/tools/repair-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'What types of corruption can be fixed?',
        answer: 'Header/footer damage, cross-reference table errors, stream corruption, missing fonts, invalid objects, and structural inconsistencies.'
      },
      {
        question: 'Will I recover all content?',
        answer: 'Recovery depends on corruption severity. Most text and images are recoverable. Severely damaged files may have partial recovery.'
      },
      {
        question: 'Can it repair password-protected PDFs?',
        answer: 'No, unlock the PDF first using the Unlock PDF tool, then repair.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'What if repair fails?',
        answer: 'If the file is too severely damaged, the tool will report what could not be recovered. Try opening in different viewers first.'
      }
    ],
    supplies: ['Corrupted PDF file', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Repair PDF Tool'],
    timeMinutes: 3
  },
  'ocr-pdf': {
    description: 'Add searchable text layer to scanned PDFs using OCR (Optical Character Recognition). Make image-based PDFs searchable and selectable.',
    steps: [
      {
        name: 'Upload Scanned PDF',
        text: 'Click the upload area or drag and drop the scanned/image-based PDF file.',
        image: '/images/tools/ocr-pdf/upload.png'
      },
      {
        name: 'Configure OCR',
        text: 'Select language(s) for recognition (supports 100+ languages). Choose output: searchable PDF (image + text layer) or text-only file.',
        image: '/images/tools/ocr-pdf/configure.png'
      },
      {
        name: 'Run OCR and Download',
        text: 'Click "Apply OCR" to process. Download the searchable PDF with selectable, copyable text.',
        image: '/images/tools/ocr-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Which languages are supported?',
        answer: '100+ languages including English, Spanish, French, German, Chinese, Japanese, Korean, Arabic, Hindi, and many more. Multiple languages can be selected.'
      },
      {
        question: 'Does OCR work on handwritten text?',
        answer: 'Best for printed/typed text. Handwriting recognition is limited and may have low accuracy.'
      },
      {
        question: 'What is the output format?',
        answer: 'Searchable PDF (original image with invisible text layer) or plain text (.txt) file.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      },
      {
        question: 'How accurate is OCR?',
        answer: '95%+ accuracy for clear scans (300 DPI+). Lower quality scans may have reduced accuracy.'
      }
    ],
    supplies: ['Scanned/image-based PDF file', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf OCR PDF Tool'],
    timeMinutes: 5
  },
  'pdf-to-pdfa': {
    description: 'Convert PDF to PDF/A format for long-term archiving. Ensures compliance with PDF/A-1b, PDF/A-2b, or PDF/A-3b standards.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to convert to PDF/A.',
        image: '/images/tools/pdf-to-pdfa/upload.png'
      },
      {
        name: 'Select PDF/A Standard',
        text: 'Choose compliance level: PDF/A-1b (basic), PDF/A-2b (supports transparency, layers), or PDF/A-3b (allows embedded files).',
        image: '/images/tools/pdf-to-pdfa/select.png'
      },
      {
        name: 'Convert and Validate',
        text: 'Click "Convert to PDF/A" to process. The tool embeds fonts, converts colors, and validates compliance.',
        image: '/images/tools/pdf-to-pdfa/convert.png'
      },
      {
        name: 'Download Archival PDF',
        text: 'Download the PDF/A compliant file suitable for long-term preservation.',
        image: '/images/tools/pdf-to-pdfa/download.png'
      }
    ],
    faqs: [
      {
        question: 'What is PDF/A?',
        answer: 'PDF/A is an ISO-standardized version of PDF specialized for archiving and long-term preservation. It prohibits features unsuitable for archiving (encryption, audio/video, external references).'
      },
      {
        question: 'Which PDF/A level should I choose?',
        answer: 'PDF/A-1b for basic compatibility. PDF/A-2b for modern features (transparency, layers). PDF/A-3b if you need to embed source files.'
      },
      {
        question: 'Does it validate the output?',
        answer: 'Yes, the converted file is validated for PDF/A compliance. A validation report is available.'
      },
      {
        question: 'Can I convert password-protected PDFs?',
        answer: 'Unlock first using the Unlock PDF tool.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to convert', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf PDF to PDF/A Converter'],
    timeMinutes: 3
  },
  'scan-to-pdf': {
    description: 'Create PDF from scanner or camera. Capture documents with your phone camera or webcam. Auto-detect edges, enhance, and save as PDF.',
    steps: [
      {
        name: 'Open Camera/Scanner',
        text: 'Click "Start Scanning" to access your camera. Grant permission when prompted.',
        image: '/images/tools/scan-to-pdf/start.png'
      },
      {
        name: 'Capture Pages',
        text: 'Position document in frame. Auto-detection finds edges. Tap to capture. Adjust corners if needed. Capture multiple pages for a multi-page PDF.',
        image: '/images/tools/scan-to-pdf/capture.png'
      },
      {
        name: 'Enhance and Save',
        text: 'Apply filters (color, grayscale, B&W, photo). Reorder pages. Click "Save as PDF" to generate and download.',
        image: '/images/tools/scan-to-pdf/save.png'
      }
    ],
    faqs: [
      {
        question: 'Does it work on mobile phones?',
        answer: 'Yes, optimized for mobile cameras. Works on iOS Safari, Android Chrome, and other modern mobile browsers.'
      },
      {
        question: 'Can I use a desktop scanner?',
        answer: 'This tool uses camera capture. For scanner integration, use your scanner software to create PDF directly.'
      },
      {
        question: 'What image enhancements are available?',
        answer: 'Color, Grayscale, Black & White (threshold), and Photo mode. Auto-enhance adjusts contrast and brightness.'
      },
      {
        question: 'How many pages can I scan?',
        answer: 'Up to 50 pages per session. For more, save and start a new session, then merge PDFs.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Individual captures are limited to 10MB. Final PDF: Free users 50MB, Premium 200MB.'
      }
    ],
    supplies: ['Device with camera (phone, tablet, laptop)', 'Good lighting', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Scan to PDF Tool'],
    timeMinutes: 3
  },
  'summarize-pdf': {
    description: 'Generate AI-powered summaries of PDF documents. Get key points, executive summary, or detailed chapter-by-chapter breakdown.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF document you want to summarize.',
        image: '/images/tools/summarize-pdf/upload.png'
      },
      {
        name: 'Choose Summary Type',
        text: 'Select: Executive Summary (2-3 paragraphs), Key Points (bullet list), Detailed Summary (section by section), or Custom prompt.',
        image: '/images/tools/summarize-pdf/select.png'
      },
      {
        name: 'Generate and Download',
        text: 'Click "Summarize" to process with AI. View the summary and download as text or PDF.',
        image: '/images/tools/summarize-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'What AI model is used?',
        answer: 'Advanced large language model optimized for document understanding and summarization.'
      },
      {
        question: 'How long can the PDF be?',
        answer: 'Up to 100 pages or 50,000 words. For longer documents, split first or use chapter-by-chapter summary.'
      },
      {
        question: 'Can I summarize in a different language?',
        answer: 'Yes, select the output language. The summary will be in your chosen language regardless of the source document language.'
      },
      {
        question: 'Is my document used for training?',
        answer: 'No, documents are processed temporarily and deleted. They are not used for model training.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF document to summarize', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Summarize PDF Tool'],
    timeMinutes: 2
  },
  'translate-pdf': {
    description: 'Translate PDF documents to 100+ languages while preserving layout, formatting, images, and tables.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF document you want to translate.',
        image: '/images/tools/translate-pdf/upload.png'
      },
      {
        name: 'Select Target Language',
        text: 'Choose from 100+ target languages. Optionally specify source language (auto-detect by default).',
        image: '/images/tools/translate-pdf/select.png'
      },
      {
        name: 'Translate and Download',
        text: 'Click "Translate PDF" to process. The layout, fonts, images, and formatting are preserved in the translated version.',
        image: '/images/tools/translate-pdf/download.png'
      }
    ],
    faqs: [
      {
        question: 'Which languages are supported?',
        answer: '100+ languages including English, Spanish, French, German, Chinese, Japanese, Korean, Arabic, Hindi, Portuguese, Russian, Italian, and many more.'
      },
      {
        question: 'Is the layout preserved?',
        answer: 'Yes, the tool maintains page layout, fonts, images, tables, and formatting. Text expands/contracts to fit.'
      },
      {
        question: 'Can I translate scanned PDFs?',
        answer: 'Yes, OCR is automatically applied to extract text from scanned/image-based PDFs before translation.'
      },
      {
        question: 'What is the maximum document length?',
        answer: 'Up to 100 pages or 50,000 words per translation.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF document to translate', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf Translate PDF Tool'],
    timeMinutes: 5
  },
  'pdf-to-markdown': {
    description: 'Convert PDF to Markdown format. Preserve headings, lists, tables, code blocks, and formatting for use in documentation, blogs, or note-taking apps.',
    steps: [
      {
        name: 'Upload PDF',
        text: 'Click the upload area or drag and drop the PDF file you want to convert to Markdown.',
        image: '/images/tools/pdf-to-markdown/upload.png'
      },
      {
        name: 'Configure Conversion',
        text: 'Choose options: extract images, preserve tables as Markdown tables, convert formatting (bold, italic), handle code blocks, and set heading detection.',
        image: '/images/tools/pdf-to-markdown/configure.png'
      },
      {
        name: 'Convert and Download',
        text: 'Click "Convert to Markdown" to process. Download the .md file with your content in Markdown format.',
        image: '/images/tools/pdf-to-markdown/download.png'
      }
    ],
    faqs: [
      {
        question: 'What Markdown elements are supported?',
        answer: 'Headings (H1-H6), paragraphs, bold/italic, lists (ordered/unordered), tables, code blocks, blockquotes, links, and images.'
      },
      {
        question: 'Can it handle scanned PDFs?',
        answer: 'Yes, OCR is automatically applied to extract text from scanned/image-based PDFs.'
      },
      {
        question: 'How are tables converted?',
        answer: 'Tables are converted to GitHub-flavored Markdown tables with pipes and alignment.'
      },
      {
        question: 'What about images?',
        answer: 'Images can be extracted and saved as separate files with relative links in the Markdown, or embedded as base64.'
      },
      {
        question: 'Is there a file size limit?',
        answer: 'Free users: 50MB. Premium users: 200MB per file.'
      }
    ],
    supplies: ['PDF file to convert', 'Internet connection', 'Web browser'],
    tools: ['ZevPdf PDF to Markdown Converter'],
    timeMinutes: 2
  }
};

export type ToolContent = typeof toolContent[string];