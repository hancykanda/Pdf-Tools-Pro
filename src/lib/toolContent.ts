/**
 * Per-tool SEO content for tool pages: a short description, how-to steps,
 * and FAQs. Used to render HowTo + FAQ structured data and visible content.
 */
export type ToolStep = { name: string; text: string };
export type ToolFaq = { question: string; answer: string };
export type ToolContent = {
  name: string;
  description: string;
  steps: ToolStep[];
  faqs: ToolFaq[];
  supplies: string[];
  totalTime: string;
};

export const toolContent: Record<string, ToolContent> = 
{
  "merge": {
    "name": "Merge PDF",
    "description": "Free merge pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Merge PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Merge PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Merge PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Merge PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for merge pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "split": {
    "name": "Split PDF",
    "description": "Free split pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Split PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Split PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Split PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Split PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for split pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "organize-pdf": {
    "name": "Organize PDF",
    "description": "Free organize pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Organize PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Organize PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Organize PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Organize PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for organize pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "remove-pages": {
    "name": "Remove Pages",
    "description": "Free remove pages online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Remove Pages. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Remove Pages as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Remove Pages?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Remove Pages without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for remove pages"
    ],
    "totalTime": "under a minute per file"
  },
  "extract-pages": {
    "name": "Extract Pages",
    "description": "Free extract pages online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Extract Pages. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Extract Pages as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Extract Pages?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Extract Pages without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for extract pages"
    ],
    "totalTime": "under a minute per file"
  },
  "compare-pdf": {
    "name": "Compare PDF",
    "description": "Free compare pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Compare PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Compare PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Compare PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Compare PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for compare pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "compress": {
    "name": "Compress PDF",
    "description": "Free compress pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Compress PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Compress PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Compress PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Compress PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for compress pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "repair-pdf": {
    "name": "Repair PDF",
    "description": "Free repair pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Repair PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Repair PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Repair PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Repair PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for repair pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "pdf-to-pdfa": {
    "name": "PDF to PDF/A",
    "description": "Free pdf to pdf/a online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for PDF to PDF/A. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for PDF to PDF/A as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with PDF to PDF/A?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use PDF to PDF/A without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for pdf to pdf/a"
    ],
    "totalTime": "under a minute per file"
  },
  "word-to-pdf": {
    "name": "Word to PDF",
    "description": "Free word to pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Word to PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Word to PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Word to PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Word to PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for word to pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "pdf-to-word": {
    "name": "PDF to Word",
    "description": "Free pdf to word online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for PDF to Word. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for PDF to Word as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with PDF to Word?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use PDF to Word without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for pdf to word"
    ],
    "totalTime": "under a minute per file"
  },
  "jpg-to-pdf": {
    "name": "JPG to PDF",
    "description": "Free jpg to pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for JPG to PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for JPG to PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with JPG to PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use JPG to PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for jpg to pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "pdf-to-jpg": {
    "name": "PDF to JPG",
    "description": "Free pdf to jpg online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for PDF to JPG. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for PDF to JPG as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with PDF to JPG?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use PDF to JPG without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for pdf to jpg"
    ],
    "totalTime": "under a minute per file"
  },
  "powerpoint-to-pdf": {
    "name": "PowerPoint to PDF",
    "description": "Free powerpoint to pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for PowerPoint to PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for PowerPoint to PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with PowerPoint to PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use PowerPoint to PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for powerpoint to pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "excel-to-pdf": {
    "name": "Excel to PDF",
    "description": "Free excel to pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Excel to PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Excel to PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Excel to PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Excel to PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for excel to pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "html-to-pdf": {
    "name": "HTML to PDF",
    "description": "Free html to pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for HTML to PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for HTML to PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with HTML to PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use HTML to PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for html to pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "pdf-to-powerpoint": {
    "name": "PDF to PowerPoint",
    "description": "Free pdf to powerpoint online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for PDF to PowerPoint. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for PDF to PowerPoint as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with PDF to PowerPoint?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use PDF to PowerPoint without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for pdf to powerpoint"
    ],
    "totalTime": "under a minute per file"
  },
  "pdf-to-excel": {
    "name": "PDF to Excel",
    "description": "Free pdf to excel online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for PDF to Excel. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for PDF to Excel as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with PDF to Excel?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use PDF to Excel without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for pdf to excel"
    ],
    "totalTime": "under a minute per file"
  },
  "scan-to-pdf": {
    "name": "Scan to PDF",
    "description": "Free scan to pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Scan to PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Scan to PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Scan to PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Scan to PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for scan to pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "pdf-to-markdown": {
    "name": "PDF to Markdown",
    "description": "Free pdf to markdown online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for PDF to Markdown. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for PDF to Markdown as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with PDF to Markdown?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use PDF to Markdown without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for pdf to markdown"
    ],
    "totalTime": "under a minute per file"
  },
  "rotate-pdf": {
    "name": "Rotate PDF",
    "description": "Free rotate pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Rotate PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Rotate PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Rotate PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Rotate PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for rotate pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "page-numbers": {
    "name": "Add Page Numbers",
    "description": "Free add page numbers online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Add Page Numbers. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Add Page Numbers as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Add Page Numbers?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Add Page Numbers without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for add page numbers"
    ],
    "totalTime": "under a minute per file"
  },
  "watermark": {
    "name": "Watermark",
    "description": "Free watermark online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Watermark. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Watermark as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Watermark?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Watermark without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for watermark"
    ],
    "totalTime": "under a minute per file"
  },
  "crop-pdf": {
    "name": "Crop PDF",
    "description": "Free crop pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Crop PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Crop PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Crop PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Crop PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for crop pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "edit-pdf": {
    "name": "Edit PDF",
    "description": "Free edit pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Edit PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Edit PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Edit PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Edit PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for edit pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "remove-watermark": {
    "name": "Remove Watermark",
    "description": "Free remove watermark online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Remove Watermark. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Remove Watermark as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Remove Watermark?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Remove Watermark without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for remove watermark"
    ],
    "totalTime": "under a minute per file"
  },
  "redact-pdf": {
    "name": "Redact PDF",
    "description": "Free redact pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Redact PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Redact PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Redact PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Redact PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for redact pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "sign-pdf": {
    "name": "Sign PDF",
    "description": "Free sign pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Sign PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Sign PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Sign PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Sign PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for sign pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "unlock-pdf": {
    "name": "Unlock PDF",
    "description": "Free unlock pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Unlock PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Unlock PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Unlock PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Unlock PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for unlock pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "protect-pdf": {
    "name": "Protect PDF",
    "description": "Free protect pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Protect PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Protect PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Protect PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Protect PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for protect pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "summarize-pdf": {
    "name": "Summarize PDF",
    "description": "Free summarize pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Summarize PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Summarize PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Summarize PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Summarize PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for summarize pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "translate-pdf": {
    "name": "Translate PDF",
    "description": "Free translate pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for Translate PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for Translate PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with Translate PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use Translate PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for translate pdf"
    ],
    "totalTime": "under a minute per file"
  },
  "ocr-pdf": {
    "name": "OCR PDF",
    "description": "Free ocr pdf online. Process your files in seconds with no sign-up required.",
    "steps": [
      {
        "name": "Add files",
        "text": "Add the file(s) for OCR PDF. You can drag and drop or browse for files."
      },
      {
        "name": "Configure options",
        "text": "Set the options for OCR PDF as described on this page. Defaults work for everyday use."
      },
      {
        "name": "Run the tool",
        "text": "Start the operation. Files are processed locally in your browser, so nothing is uploaded."
      },
      {
        "name": "Download result",
        "text": "Download the processed file(s) and verify the output. Change settings and run again if needed."
      }
    ],
    "faqs": [
      {
        "question": "How many files can I use with OCR PDF?",
        "answer": "There is no per-file limit. You can process as many files as you like in a single run, subject to the daily guest download allowance."
      },
      {
        "question": "Is my data uploaded to a server?",
        "answer": "No. Files are processed locally in your browser. ZevPdf does not keep uploaded files after the task is done."
      },
      {
        "question": "Can I use OCR PDF without an account?",
        "answer": "Yes. It is free for guests with a daily download allowance; signing in raises the limit."
      }
    ],
    "supplies": [
      "input file(s) for ocr pdf"
    ],
    "totalTime": "under a minute per file"
  }
};
