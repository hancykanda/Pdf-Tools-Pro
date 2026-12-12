/**
 * Rich, original informational content for every public tool page.
 *
 * Each entry is keyed by the route slug (e.g. 'merge' for /tools/merge) and is
 * rendered by <ToolPageShell slug="..." /> below the interactive tool. The
 * content is intentionally substantial and unique per tool so pages offer real
 * value to readers (and to crawlers) beyond the upload interface.
 */

export type ToolInfo = {
  intro: string;
  steps: string[];
  benefits: string[];
  faq: { q: string; a: string }[];
};

export const toolInfo: Record<string, ToolInfo> = {
  'merge': {
    intro: 'Merging PDFs means combining several separate documents into one continuous file while keeping the original page order, layout, and quality. It is the most common PDF task for students assembling exam materials, professionals bundling contracts and reports, and anyone who needs a single neat document instead of a pile of attachments. Our merge tool sends your file to ZevPdf for processing and does not keep it after the task.',
    steps: ['Click "Select PDF files" or drag all the files you want to combine into the upload area.', 'Drag the thumbnails into the exact order you want the final document to follow — the first file becomes page one.', 'Review the page count and preview, then click "Merge PDF" to process the files on ZevPdf servers.', 'When processing finishes, click "Download" to save the combined document to your computer or phone.'],
    benefits: ['Keep every page in the right order with simple drag-and-drop rearranging.', 'Preserve original quality — no re-scanning or re-typing of content.', 'Merge an unlimited number of files without creating an account.', 'Process documents through ZevPdf; files are not retained after processing.'],
    faq: [{ q: 'Can I merge password-protected PDFs?', a: 'Unlock the file first with our Unlock PDF tool, then merge it. Protected files cannot be read by the browser until the password is removed.' }, { q: 'Is there a file size limit?', a: 'No. Because files are sent to ZevPdf, large files may take longer to process.' }, { q: 'Will the merged file be the same quality?', a: 'Yes. Pages are copied directly without re-encoding, so text stays sharp and images keep their original resolution.' }],
  },
  'split': {
    intro: 'Splitting a PDF lets you pull apart a single document into several smaller ones — for example, extracting specific chapters from a textbook, separating pages for different students, or breaking a large scanned document into email-friendly parts. Our split tool gives you precise control over page ranges and is processed on ZevPdf servers and does not keep your file afterwards.',
    steps: ['Upload the PDF you want to split by clicking the upload area or dragging the file in.', 'Choose how to split: enter individual page ranges, split at every page, or divide the document into equal parts.', 'Preview the ranges to confirm each new document contains the pages you expect.', 'Click "Split PDF", then download the resulting files one at a time or as a batch.'],
    benefits: ['Extract any page or range without changing the original document.', 'Create smaller files that are easier to email, share, or upload.', 'Keep the original layout, fonts, and images intact.', 'Files are processed on ZevPdf servers and not retained afterwards.'],
    faq: [{ q: 'Can I split a PDF into single pages?', a: 'Yes. Choose the "every page" option and the tool will produce one PDF per page automatically.' }, { q: 'Will the original file be changed?', a: 'No. Splitting only creates new files; your source document stays exactly as it was on ZevPdf servers.' }],
  },
  'compress': {
    intro: 'Large PDFs are slow to email, slow to load, and often exceed attachment size limits. Compressing a PDF reduces its file size by re-encoding images and removing unnecessary data, while keeping the document readable and presentable. Our compressor offers three quality levels so you can trade a little detail for a much smaller file — perfect for sharing study materials or web publishing.',
    steps: ['Upload the PDF you want to shrink.', 'Pick a compression level: Low for the smallest file, Medium for a balanced result, or High to keep the most detail for printing.', 'Click "Compress PDF" and wait while the document is re-encoded on ZevPdf servers.', 'Compare the original and compressed sizes, then download the smaller file.'],
    benefits: ['Meet email attachment limits by shrinking oversized PDFs.', 'Faster uploads and downloads on slow mobile connections.', 'Choose the exact balance between file size and visual quality.', 'Private, processing on ZevPdf servers — no copy of your document is stored online.'],
    faq: [{ q: 'Will compression make text unreadable?', a: 'Text remains selectable and crisp at every level. Only embedded images are re-encoded, so choose High quality if the PDF contains detailed photographs.' }, { q: 'How much smaller will my file get?', a: 'It depends on the content. Image-heavy PDFs often shrink by 60–90%, while text-only PDFs may already be compact.' }],
  },
  'pdf-to-word': {
    intro: 'Converting a PDF to Word turns a fixed-layout document into an editable .docx file you can rewrite, reformat, and reuse. This is essential when you need to quote a passage, update a form, or turn a study PDF into your own notes. Our converter preserves headings, paragraphs, lists, and basic formatting while keeping the conversion on ZevPdf servers.',
    steps: ['Upload the PDF you want to make editable.', 'Click "Convert to Word" and let ZevPdf extract the text and layout.', 'Review the converted document in the preview to check formatting.', 'Download the .docx file and open it in Microsoft Word, Google Docs, or any compatible editor.'],
    benefits: ['Edit, copy, and reformat content that was previously locked in a PDF.', 'Save time compared with manually retyping long documents.', 'Keep most headings, lists, tables, and paragraph structure.', 'No account needed; your file is processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Why is my converted document slightly different?', a: 'PDFs describe pages visually, while Word describes content structurally. Complex layouts may shift slightly; simple text documents convert very accurately.' }, { q: 'Can I convert scanned PDFs?', a: 'Run our OCR PDF tool first to make the scan searchable, then convert it to Word for editable text.' }],
  },
  'word-to-pdf': {
    intro: 'Converting Word documents to PDF creates a fixed, professional file that looks the same on every device. Unlike .docx files, which can shift when opened in different programs, a PDF preserves your fonts, spacing, and images exactly — making it the standard format for submitting assignments, sending resumes, and sharing official documents.',
    steps: ['Upload your Word (.docx or .doc) document.', 'Click "Convert to PDF" to process the file on ZevPdf servers.', 'Check the preview to confirm pages and formatting look right.', 'Download the finished PDF and share it with confidence.'],
    benefits: ['Your layout stays identical on phones, tablets, and computers.', 'PDFs are harder to edit accidentally, which protects your final version.', 'Universally accepted for applications, submissions, and official use.', 'Fast, private conversion with no sign-up required.'],
    faq: [{ q: 'Do I need Microsoft Word installed?', a: 'No. The conversion happens on ZevPdf servers, so you only need the .docx file itself.' }, { q: 'Will comments and tracked changes be included?', a: 'Accept or reject tracked changes in Word before uploading for the cleanest result.' }],
  },
  'excel-to-pdf': {
    intro: 'Turning a spreadsheet into a PDF freezes your data into a clean, shareable document. It is ideal for reports, invoices, grade books, and tables that should not be accidentally edited by recipients. Our converter keeps your cells, formatting, and page breaks so the PDF mirrors what you see in Excel.',
    steps: ['Upload your Excel workbook (.xlsx or .xls).', 'Choose which sheet or range to include if prompted.', 'Click "Convert to PDF" and process the file on ZevPdf servers.', 'Download and share the resulting PDF report.'],
    benefits: ['Share data without exposing formulas or editable cells.', 'Consistent formatting across all devices and printers.', 'Great for reports, invoices, budgets, and grade sheets.', 'Files are processed on ZevPdf servers and not retained afterwards.'],
    faq: [{ q: 'Can I convert multiple sheets at once?', a: 'Yes — each sheet is rendered as its own page or section in the resulting PDF.' }, { q: 'Will my charts be preserved?', a: 'Charts and images embedded in the sheet are included in the PDF.' }],
  },
  'powerpoint-to-pdf': {
    intro: 'Converting PowerPoint slides to PDF makes your presentation easy to share, print, and view anywhere. A PDF locks each slide exactly as designed, so fonts and graphics look identical whether someone opens it on a phone, a laptop, or a projector. It is the preferred format for sending slides to classmates, teachers, and clients.',
    steps: ['Upload your PowerPoint file (.pptx or .ppt).', 'Click "Convert to PDF" to render each slide on ZevPdf servers.', 'Preview the slides to confirm everything looks correct.', 'Download the PDF and distribute it to your audience.'],
    benefits: ['Slides look identical on every device and operating system.', 'Smaller and easier to email than the original presentation.', 'Recipients cannot accidentally move or edit your slide content.', 'No sign-up needed; files are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Are speaker notes included?', a: 'Speaker notes are not included in the PDF; only the visible slides are exported.' }],
  },
  'html-to-pdf': {
    intro: 'HTML to PDF conversion turns a web page or HTML file into a printable, shareable document. It is useful for saving articles, reports, receipts, or any web content exactly as it appears in the browser. Our tool renders the page on ZevPdf servers and captures it as a clean PDF.',
    steps: ['Paste a URL or upload an HTML file.', 'Choose page size and orientation if needed.', 'Click "Convert to PDF" to render the content on ZevPdf servers.', 'Download the resulting PDF document.'],
    benefits: ['Save web pages for offline reading or archiving.', 'Preserve links, images, and formatting from the original page.', 'Ideal for reports, invoices, and documentation.', 'Private conversion — files are processed on ZevPdf servers and not retained to a server.'],
    faq: [{ q: 'Will JavaScript on the page still work?', a: 'The page is rendered on ZevPdf servers before capture, so most static content appears in the PDF.' }],
  },
  'jpg-to-pdf': {
    intro: 'Combining photos and images into a single PDF is the easiest way to share scanned documents, certificates, or photo collections in one file. Our JPG to PDF tool accepts JPG and PNG images, lets you arrange their order, and produces a clean PDF without uploading anything to the internet.',
    steps: ['Upload one or more JPG or PNG images.', 'Drag the thumbnails into the order you want in the final PDF.', 'Choose page size and margins, then click "Create PDF".', 'Download your new image-based PDF.'],
    benefits: ['Bundle multiple photos into one convenient document.', 'Perfect for scanned pages, receipts, and ID documents.', 'Arrange pages easily with drag-and-drop.', 'All processing happens on ZevPdf servers; files are not retained afterwards.'],
    faq: [{ q: 'Can I mix JPG and PNG files?', a: 'Yes. Both formats are accepted and combined into the same PDF.' }],
  },
  'scan-to-pdf': {
    intro: 'Turning phone photos of paper documents into a tidy PDF makes paperwork easy to store and share. Our Scan to PDF tool cleans up your images, crops edges, and assembles them into a single document — and you can add OCR afterwards to make the text searchable.',
    steps: ['Upload photos of the pages you want to scan.', 'Let the tool straighten and clean up each image automatically.', 'Arrange pages in the correct order.', 'Click "Create PDF" and download the finished document.'],
    benefits: ['Create digital copies of contracts, notes, and certificates.', 'Improved contrast and alignment make scans easier to read.', 'Combine many photos into one organized file.', 'No scanning app or account required for free use.'],
    faq: [{ q: 'How do I make a scan searchable?', a: 'After creating the PDF, run it through our OCR PDF tool to add a searchable text layer.' }],
  },
  'pdf-to-jpg': {
    intro: 'Converting PDF pages to JPG or PNG images lets you use document content in presentations, social posts, websites, and slide decks. Each page becomes a high-quality image file that you can download individually or as a set, with the conversion happening on ZevPdf servers.',
    steps: ['Upload the PDF whose pages you want as images.', 'Choose your preferred image format and resolution.', 'Click "Convert" to render each page on ZevPdf servers.', 'Download the image files to your device.'],
    benefits: ['Reuse PDF content in slides, web pages, and social media.', 'Choose the resolution that suits your needs.', 'Fast conversion with no quality loss from unwanted re-compression.', 'Files are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Which image format should I choose?', a: 'Use JPG for smaller photos-like pages and PNG when you need sharp text or transparency.' }],
  },
  'pdf-to-excel': {
    intro: 'Extracting tables from a PDF into Excel saves hours of manual typing. Our converter detects tabular data and turns it into a spreadsheet you can sort, calculate with, and update — ideal for bank statements, invoices, grade tables, and reports.',
    steps: ['Upload the PDF containing the tables you need.', 'Click "Convert to Excel" to detect and extract tabular data.', 'Check the preview to confirm columns and rows line up.', 'Download the .xlsx file and open it in Excel or Google Sheets.'],
    benefits: ['Turn static report tables into live, editable spreadsheets.', 'Run formulas and calculations on extracted data.', 'Avoid manual copying and transcription errors.', 'Keep your data private with processing on ZevPdf servers.'],
    faq: [{ q: 'Will complex tables convert perfectly?', a: 'Simple, well-defined tables convert accurately; heavily merged cells may need minor cleanup in Excel.' }],
  },
  'pdf-to-powerpoint': {
    intro: 'Converting a PDF into PowerPoint lets you reuse slide content as an editable presentation. This is handy when you receive slides as a PDF and need to update them, or when you want to turn a report into a new deck. The tool extracts each page as a slide you can edit.',
    steps: ['Upload the PDF you want to turn into slides.', 'Click "Convert to PowerPoint".', 'Review the generated slides in the preview.', 'Download the .pptx file and open it in PowerPoint or Google Slides.'],
    benefits: ['Edit and customize content that was locked in a PDF.', 'Reuse existing slides instead of rebuilding a deck.', 'Save time on design and layout work.', 'No sign-up — files are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Can I edit the text on each slide?', a: 'Yes. Text becomes editable objects in PowerPoint after conversion.' }],
  },
  'pdf-to-markdown': {
    intro: 'Converting PDFs to Markdown gives you clean, lightweight text with simple formatting — perfect for notes, documentation, blog posts, and Git repositories. Our tool extracts headings, lists, links, and paragraphs into Markdown you can paste straight into any editor.',
    steps: ['Upload the PDF document you want to convert.', 'Click "Convert to Markdown".', 'Review the extracted text and formatting.', 'Copy or download the .md file for your notes or project.'],
    benefits: ['Get plain-text content that is easy to edit and version control.', 'Ideal for researchers, developers, and students taking notes.', 'Keep headings and lists in a readable structure.', 'Files are processed on ZevPdf servers and not retained afterwards.'],
    faq: [{ q: 'Does it keep images?', a: 'Images are extracted as references where possible; complex layouts may need manual cleanup.' }],
  },
  'pdf-to-pdfa': {
    intro: 'PDF/A is an archival standard designed to keep documents readable for decades. Converting to PDF/A embeds fonts, removes dependencies on external content, and ensures the file looks the same far into the future — important for official records, academic submissions, and long-term storage.',
    steps: ['Upload the PDF you want to archive.', 'Click "Convert to PDF/A" to apply the archival standard.', 'Let the tool validate the result on ZevPdf servers.', 'Download the archive-ready PDF/A file.'],
    benefits: ['Meet archival and institutional submission requirements.', 'Fonts and content are embedded so the document never changes appearance.', 'Future-proof your important records and theses.', 'Files are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'What is the difference between PDF and PDF/A?', a: 'PDF/A is a restricted version of PDF that guarantees long-term visual consistency by embedding all required resources.' }],
  },
  'edit-pdf': {
    intro: 'Editing a PDF lets you add text, images, shapes, and annotations to an existing document without needing expensive desktop software. Our online editor makes quick changes easy — fill in details, highlight important passages, or add a note — while keeping your file on ZevPdf servers.',
    steps: ['Upload the PDF you want to edit.', 'Choose the editing tool: text, image, shape, or highlight.', 'Click on the page to place your edit and adjust its size and position.', 'Download the updated PDF when you are done.'],
    benefits: ['Make quick corrections without retyping the whole document.', 'Add notes, labels, and highlights for study or review.', 'No software installation or account required for free use.', 'Everything happens on ZevPdf servers.'],
    faq: [{ q: 'Can I change text that is already in the PDF?', a: 'Our editor adds new text and annotations over the existing content. For deep changes, convert to Word first.' }],
  },
  'crop-pdf': {
    intro: 'Cropping a PDF removes unwanted outer margins or empty space from every page, leaving a clean, focused document. This is useful for scans with thick borders, screenshots, or pages where you only want a specific section. Our crop tool applies changes uniformly and runs on ZevPdf servers.',
    steps: ['Upload the PDF you want to crop.', 'Drag the crop handles to define the area you want to keep.', 'Preview to make sure important content is inside the crop area.', 'Click "Crop PDF" and download the trimmed document.'],
    benefits: ['Remove blank margins and scanner edges in seconds.', 'Make documents look neater and more professional.', 'Reduce file size by cutting unused page area.', 'No sign-up — your pages are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Does cropping change the original file?', a: 'No. Cropping produces a new PDF and leaves your original document untouched.' }],
  },
  'rotate-pdf': {
    intro: 'Rotating PDF pages fixes documents that were scanned sideways or saved in the wrong orientation. You can turn all pages at once or rotate individual pages, then save a correctly oriented file that is comfortable to read and print.',
    steps: ['Upload the PDF with pages facing the wrong way.', 'Select the pages you want to rotate.', 'Click the rotate controls to turn them 90° left or right.', 'Download the corrected PDF.'],
    benefits: ['Fix sideways scans and photos quickly.', 'Rotate specific pages without affecting the rest.', 'Improve readability and printing results.', 'Files are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Can I rotate only one page?', a: 'Yes. Select that page in the page list and rotate it independently of the others.' }],
  },
  'page-numbers': {
    intro: 'Adding page numbers makes multi-page documents easier to navigate, reference, and discuss. It is especially useful for assignments, reports, and study materials where you need to say "see page 12". Our tool lets you choose the position, format, and starting number, then stamps the numbers onto every page.',
    steps: ['Upload the PDF you want to number.', 'Choose where numbers should appear (top or bottom, left, center, or right).', 'Pick the starting number and formatting style.', 'Click "Add Page Numbers" and download the finished file.'],
    benefits: ['Create professional, easy-to-reference documents.', 'Choose the exact position and style you need.', 'Applies to every page automatically.', 'No account or upload required.'],
    faq: [{ q: 'Can I start numbering from a number other than 1?', a: 'Yes. Set any starting number — useful for documents that continue a previous section.' }],
  },
  'watermark': {
    intro: 'A watermark marks your PDF with a name, logo, or notice — useful for branding, draft status, copyright, or confidentiality. Our tool lets you add a text or image watermark and control its size, opacity, angle, and position, with processing done on ZevPdf servers.',
    steps: ['Upload the PDF you want to watermark.', 'Enter your watermark text or upload a logo image.', 'Adjust opacity, rotation, size, and placement until it looks right.', 'Click "Add Watermark" and download the marked document.'],
    benefits: ['Protect your work with copyright or confidentiality notices.', 'Brand documents with your logo or company name.', 'Mark drafts clearly before final approval.', 'Keep files private — files are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Will the watermark be removable?', a: 'It is added as a visible layer. Use our Redact or Remove Watermark tools if you need to strip it later.' }],
  },
  'remove-watermark': {
    intro: 'Removing a watermark cleans up a document so you can read or reuse it without an overlapping logo or stamp. Our tool detects and strips watermark layers from PDFs and images, leaving the underlying content intact. Processing happens on ZevPdf servers.',
    steps: ['Upload the PDF or image containing the watermark.', 'Select the watermark area or let the tool detect it.', 'Preview the cleaned result to confirm content is untouched.', 'Download the watermark-free file.'],
    benefits: ['Read documents clearly without distracting overlays.', 'Prepare clean copies for printing or editing.', 'Remove old branding before applying new marks.', 'Files are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Is it legal to remove watermarks?', a: 'Only remove watermarks from documents you own or have permission to modify. Watermarks often indicate copyright or confidentiality.' }],
  },
  'protect-pdf': {
    intro: 'Protecting a PDF with a password keeps sensitive documents private. Our tool applies AES-256 encryption and lets you set permissions — such as whether recipients can print, copy, or edit the file — without uploading your document to any server.',
    steps: ['Upload the PDF you want to protect.', 'Enter a strong password and choose the permission settings.', 'Click "Protect PDF" to encrypt the file on ZevPdf servers.', 'Download the encrypted document and share it safely.'],
    benefits: ['Keep personal, financial, or academic records confidential.', 'Control what recipients can do with the file.', 'Use strong AES-256 encryption trusted worldwide.', 'Your password and document are sent to ZevPdf only for this task and are not retained.'],
    faq: [{ q: 'What if I forget the password?', a: 'Keep a safe copy — strong encryption cannot be bypassed without the correct password.' }],
  },
  'unlock-pdf': {
    intro: 'If you own a password-protected PDF but cannot open it easily, unlocking it removes the restriction so you can read, print, or edit the document. Our tool removes protection only from files you have the password for, and does so privately on ZevPdf servers.',
    steps: ['Upload the protected PDF.', 'Enter the document password when prompted.', 'Click "Unlock PDF" to remove the encryption on ZevPdf servers.', 'Download the unrestricted version of your file.'],
    benefits: ['Open documents that are tied to an old password.', 'Make protected files easier to edit or convert.', 'Regain printing and copying rights you are entitled to.', 'Your password is sent to ZevPdf only for this task and is not retained.'],
    faq: [{ q: 'Can I unlock a PDF without the password?', a: 'No. Only files you can supply the correct password for can be unlocked; this protects document owners.' }],
  },
  'repair-pdf': {
    intro: 'A damaged or corrupted PDF may refuse to open, show missing pages, or freeze your reader. Our repair tool rebuilds the document structure and recovers as much content as possible, producing a clean file you can open and use again — all without uploading it.',
    steps: ['Upload the corrupted PDF file.', 'Click "Repair PDF" to rebuild its structure on ZevPdf servers.', 'Review the recovered pages in the preview.', 'Download the repaired document.'],
    benefits: ['Recover files that will not open in normal readers.', 'Salvage pages from interrupted downloads or transfers.', 'Avoid paid desktop repair software.', 'Your damaged file stays private on ZevPdf servers.'],
    faq: [{ q: 'Will all content be recovered?', a: 'Most content is recoverable, but severely truncated files may lose the pages that were never fully written.' }],
  },
  'organize-pdf': {
    intro: 'Organizing a PDF means putting its pages in the right order, rotating crooked pages, duplicating important ones, or deleting extras. Our drag-and-drop page manager makes these changes visual and intuitive, so your final document is exactly how you want it.',
    steps: ['Upload the PDF you want to reorganize.', 'Drag page thumbnails into the desired order.', 'Use the controls to rotate, duplicate, or delete individual pages.', 'Click "Save PDF" and download the organized document.'],
    benefits: ['Fix a document whose pages ended up in the wrong order.', 'Duplicate cover pages or important references easily.', 'Remove blank or unwanted pages before sharing.', 'All edits happen on ZevPdf servers.'],
    faq: [{ q: 'Can I undo a change?', a: 'You can reorder or delete again at any time before saving; the original file is never modified.' }],
  },
  'extract-pages': {
    intro: 'Extracting pages lets you pull selected pages out of a larger PDF into a new, smaller document. It is perfect for sharing just one chapter of a book, a single question paper, or a specific section of a report without sending the entire file.',
    steps: ['Upload the source PDF.', 'Select the page numbers or ranges you want to keep.', 'Preview the selected pages to confirm your choice.', 'Click "Extract Pages" and download the new PDF.'],
    benefits: ['Share only the pages that matter.', 'Create smaller files that are quicker to send.', 'Keep original quality and layout of each page.', 'The extraction happens on ZevPdf servers; files are not retained.'],
    faq: [{ q: 'Can I extract non-consecutive pages?', a: 'Yes. Select any mix of pages and they will be combined into one new document in the order you choose.' }],
  },
  'remove-pages': {
    intro: 'Removing unwanted pages from a PDF is a quick way to tidy a document before sharing or printing. Instead of deleting blank pages, duplicates, or sections you no longer need by hand, select them here and save a cleaner file in seconds.',
    steps: ['Upload the PDF you want to trim.', 'Select the pages you want to remove.', 'Check the preview to make sure the right pages are marked.', 'Click "Remove Pages" and download the cleaned document.'],
    benefits: ['Delete blank, duplicate, or irrelevant pages quickly.', 'Reduce the length and size of a document.', 'Prepare a focused version for printing or sharing.', 'Files are processed on ZevPdf servers and not retained.'],
    faq: [{ q: 'Can I restore a page I removed?', a: 'Yes — simply re-upload the original file; it is never changed on ZevPdf servers.' }],
  },
  'compare-pdf': {
    intro: 'Comparing two PDFs shows the differences between versions side by side — essential when reviewing contract edits, essay drafts, or updated reports. Our tool highlights changed text so you can spot what was added, removed, or modified without reading both documents line by line.',
    steps: ['Upload the original PDF and the revised PDF.', 'Click "Compare PDFs" to analyze both documents on ZevPdf servers.', 'Review the highlighted differences in the side-by-side view.', 'Export or save the comparison for your records.'],
    benefits: ['Find edits in seconds instead of manually scanning pages.', 'Avoid missing small but important changes.', 'Ideal for legal, academic, and professional review.', 'Documents stay private on ZevPdf servers.'],
    faq: [{ q: 'Does it compare scanned PDFs?', a: 'Run OCR first on scanned files so the text can be compared accurately.' }],
  },
  'redact-pdf': {
    intro: 'Redacting a PDF permanently removes sensitive information — unlike simply drawing a black box over it. Use redaction to hide names, ID numbers, passwords, or confidential notes before sharing a document. Our tool deletes the underlying text so it cannot be selected or recovered.',
    steps: ['Upload the PDF containing information you want to hide.', 'Draw boxes over the exact text or areas to redact.', 'Apply the redaction to permanently remove the content.', 'Download the safely redacted document.'],
    benefits: ['Protect personal and confidential information before sharing.', 'Meet privacy requirements for records and reports.', 'Remove text permanently, not just visually.', 'Processed on ZevPdf servers; sensitive files are not retained afterwards.'],
    faq: [{ q: 'Why is redaction different from a black rectangle?', a: 'A rectangle only hides text visually; the text can still be copied. Redaction deletes the underlying data permanently.' }],
  },
  'sign-pdf': {
    intro: 'Signing a PDF adds your signature to a document without printing, scanning, and emailing it back. You can draw a signature with your finger or mouse, type your name in a script font, or upload an image of your signature, then place it exactly where it belongs.',
    steps: ['Upload the PDF that needs your signature.', 'Draw, type, or upload your signature.', 'Drag the signature to the correct spot and resize it as needed.', 'Click "Sign PDF" and download the signed document.'],
    benefits: ['Sign documents instantly from your phone or computer.', 'No printer, scanner, or extra software needed.', 'Place your signature precisely on the signature line.', 'Your document and signature stay on ZevPdf servers.'],
    faq: [{ q: 'Is an electronic signature valid?', a: 'In most countries, electronic signatures are legally recognized for everyday agreements; check local rules for official documents.' }],
  },
  'ocr-pdf': {
    intro: 'OCR (Optical Character Recognition) turns scanned pages and photos into searchable, selectable text. Without OCR, a scanned PDF is just an image — you cannot search, copy, or edit a single word. Our tool adds an invisible text layer on top of the scan, making the document genuinely useful.',
    steps: ['Upload your scanned PDF or images.', 'Choose the language of the text where possible.', 'Click "Run OCR" to detect text on ZevPdf servers.', 'Download the searchable PDF and try searching for a word to confirm.'],
    benefits: ['Search and copy text from scanned documents.', 'Make study notes and past papers easier to use.', 'Prepare scans for conversion to Word or Excel.', 'Keep everything private with processing on ZevPdf servers.'],
    faq: [{ q: 'Is OCR accurate?', a: 'Clear, well-lit scans are very accurate; blurry or tilted images may need cleanup or correction.' }],
  },
  'summarize-pdf': {
    intro: 'Summarizing a long PDF gives you the key points in a fraction of the reading time. It is useful for research papers, reports, and textbooks when you need to quickly understand the main ideas before diving deeper. Our AI summarizer condenses the document into clear, concise bullet points.',
    steps: ['Upload the PDF you want to summarize.', 'Click "Generate Summary" to process the document.', 'Review the key points and topics in the summary.', 'Copy the summary into your notes or download it.'],
    benefits: ['Grasp the main ideas of a long document quickly.', 'Create revision notes from textbooks and papers.', 'Decide which sections deserve a closer read.', 'Simple, fast, and accessible from any device.'],
    faq: [{ q: 'Does it replace reading the document?', a: 'No. A summary is a starting point — always check the original for details, quotes, and accuracy.' }],
  },
  'translate-pdf': {
    intro: 'Translating a PDF makes its content understandable in another language. Whether you are studying a foreign-language text or sharing a document with an international audience, our tool extracts the text and translates it while keeping the structure readable.',
    steps: ['Upload the PDF you want to translate.', 'Choose the target language.', 'Click "Translate PDF" to process the content.', 'Review and download the translated document.'],
    benefits: ['Read study materials in a language you understand.', 'Share documents with a global audience.', 'Save time compared with manual translation.', 'Convenient online workflow.'],
    faq: [{ q: 'Are formatting and images kept?', a: 'Text is translated and laid out in a readable form; complex graphics may need manual adjustment.' }],
  },
};
