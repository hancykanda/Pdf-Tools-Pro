export type BlogPost = {
  slug: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  author: string;
  excerpt: string;
  /** Paragraphs of the article body. */
  body: string[];
};

export const blogPosts: BlogPost[] = [
  {
    slug: 'how-to-study-for-necta-exams',
    title: 'Effective Study Strategies to Prepare for the National Examinations Council (NECTA Guide)',
    category: 'Study Tips',
    date: '2026-01-15',
    readTime: '6 min read',
    author: 'ZevPdf Team',
    excerpt: 'A practical list of effective study strategies to prepare for the national examinations council — build a timetable, practise past papers, fix weak topics and get ready for exam day.',
    body: [
      'Preparing for NECTA exams can feel overwhelming, but the students who do best are rarely the ones who study the longest. They are the ones who study with a clear plan. The good news is that a strong preparation routine is simple to build and does not require expensive materials.',
      'Start by collecting your resources. Download the relevant past papers and study notes for your class and subject, then skim the syllabus to see which topics carry the most weight. Having everything in one place prevents the common mistake of studying random chapters and missing high-value material.',
      'Next, build a realistic timetable. Give each subject a fixed slot every week, and alternate between reading notes, doing exam questions, and reviewing your mistakes. Short, focused sessions of 45 to 60 minutes with a five-minute break work better than a single exhausting marathon session.',
      'Past papers are your most valuable tool. Attempt a full paper under timed conditions, then mark it honestly and write down every topic you got wrong. Revisit those weak areas first in the next session. Repeating this cycle two or three times before the real exam builds both knowledge and confidence.',
      'Finally, look after yourself. Sleep, regular meals, and short walks improve memory and concentration far more than an extra hour of late-night reading. In the final week, focus on revision and rest rather than trying to learn entirely new material.',
      "A good plan also uses the right materials. ZevPdf hosts NECTA past papers for Form 1 through Form 6 and for Standard 7, organised by class, subject and year. At the time of writing there are more than 5,000 Form 4 papers and over 3,400 Form 6 papers available, alongside hundreds of primary-level papers. Choose your class on the past papers page, pick the subject you are revising, and work through papers in year order so you can see how question styles change over time.",
      "For each paper you attempt, write down three things: the total mark you scored, the topics where you lost marks, and one sentence explaining why you lost them. After five papers, the pattern is usually obvious — most students lose marks in the same two or three topics. Spend your next revision session on those topics rather than rereading everything. Our study notes and TIE books are grouped by level, subject and medium, so you can quickly find material that matches a weak area.",
      "If your school uses English or Swahili as the medium of instruction, filter the notes and books by medium before you start. Reading a note in the language you will use in the exam saves translation time and helps you learn the exact wording examiners expect. Our literature readings and book analyses (uchambuzi wa vitabu) cover plays, novels and poetry, and can be read online without downloading first.",
      "Finally, use the free document tools for your own revision materials. You can merge several topic notes into one file before printing, extract only the pages you need, compress a large scan so it is easier to share with classmates, and add page numbers to a revision booklet. Each tool is listed on the tools page with a short description of what it does.",
    ],
  },
  {
    slug: 'why-past-papers-are-the-best-study-tool',
    title: 'Why Past Papers Are the Best Study Tool You Are Not Using',
    category: 'Study Tips',
    date: '2026-01-10',
    readTime: '4 min read',
    author: 'ZevPdf Team',
    excerpt: 'Past papers train exam technique, reveal patterns, and show exactly where your knowledge gaps are.',
    body: [
      'Many students read their notes over and over and assume they are prepared. The problem is that recognition is not the same as recall. Past papers force you to retrieve information from memory under exam conditions, which is exactly what the real test will demand.',
      'Past papers also reveal patterns. Certain question types appear year after year, and the wording of examiners becomes familiar. Once you notice these patterns you can focus your revision on the formats and topics that actually earn marks.',
      'To get the most from a past paper, do not just complete it and move on. Mark it carefully, calculate your score, and keep a short list of every mistake with the correct answer. That list becomes your personal revision guide in the days before the exam.',
      'Use our free past papers collection to find papers by class and subject, then download and print a few copies. Aim to complete at least three full papers under timed conditions before exam day.',
      "The past papers collection on ZevPdf is organised so that you do not waste time searching. Papers are grouped by class (for example Form 2 or Standard 7), then by subject, then by year. Each listing states the year, the file type, the file size and whether a marking scheme is available. A marking scheme is especially useful because it shows exactly which steps earn marks, not just the final answer.",
      "Guests can browse and download past papers without creating an account, with a daily guest download allowance. Signing in increases the daily limit. If you are preparing for several subjects at once, plan your downloads: pick the papers that cover your weakest topics first, rather than downloading everything and never reading it.",
      "A reliable method is the three-pass approach. In the first pass, attempt the paper without notes and under exam conditions. In the second pass, mark it with the marking scheme and write the correct method beside every mistake. In the third pass, a few days later, redo only the questions you got wrong. This turns a past paper from a test into a personalised revision lesson.",
      "Past papers also help with timing. Many students know the answers but run out of time. By completing full papers with a clock, you learn how many minutes to spend on each section and when to move on. Combine this with the notes and TIE books in our library, and you have both the knowledge and the exam technique needed for NECTA assessments.",
    ],
  },
  {
    slug: 'pdf-tips-students',
    title: '12 PDF Tips Every Student Should Know',
    category: 'PDF Guides',
    date: '2026-01-05',
    readTime: '5 min read',
    author: 'ZevPdf Team',
    excerpt: 'Merge notes, compress files, extract pages, and make scanned documents searchable with these everyday PDF tricks.',
    body: [
      'PDFs are everywhere in student life — lecture handouts, past papers, textbooks, and assignment submissions. Knowing a few simple tricks can save you hours and help you organise your study material neatly.',
      'Merge related documents into one file. Instead of keeping a separate PDF for each chapter, combine them into a single subject folder file so you can scroll through everything in order. Our merge tool does this in seconds without uploading your files.',
      'Compress large files before sharing. A scanned textbook chapter can easily exceed email attachment limits. Reducing the image quality slightly usually makes the file small enough to send while keeping the text perfectly readable.',
      'Extract only the pages you need. If a question paper has ten pages but you only need two, use the extract pages tool to create a small, focused document instead of carrying the whole file around.',
      'Make scanned documents searchable with OCR. A scanned page is just a picture, so you cannot search or copy words from it. Running OCR adds a hidden text layer, letting you find a term instantly across the whole document.',
      'Finally, protect important documents with a password and add page numbers to long files. These small habits make your study library easier to navigate and safer to share.',
      "Students often receive documents in several formats: a scanned question paper as an image, notes as a Word file, a table of results as a spreadsheet, and a textbook chapter as a PDF. ZevPdf has free tools for each of these tasks. You can turn JPG or PNG images into one PDF, convert Word and Excel files into a portable document, and convert a PDF back into Word when you need to edit text. Every tool is listed with a one-line description on the tools page.",
      "Large files are a common problem when sharing with classmates. A scanned textbook chapter can be far bigger than an email attachment limit. The Compress PDF tool reduces image-heavy files, and you can choose a lower quality setting when you only need to read the text on a phone. If you only need two chapters, use Extract Pages to keep just those pages instead of sending the whole book.",
      "Scanned notes are pictures, so you cannot search or copy words from them. Run OCR on a scan to add a searchable text layer, then use the PDF to Word converter if you want to edit the text. This is useful when you want to quote a sentence from a book in your own assignment without retyping the whole page.",
      "Organisation matters as much as conversion. Use Merge PDF to combine your topic notes into one revision booklet, Add Page Numbers so you can refer to a specific page when discussing it with a teacher, and Watermark if you are sharing your own notes and want your name on every page. All of these tools are free to use as a guest, with a daily download allowance that increases when you sign in.",
    ],
  },
  {
    slug: 'how-to-compress-a-pdf-without-losing-quality',
    title: 'How to Compress a PDF Without Losing Readable Quality',
    category: 'PDF Guides',
    date: '2025-12-28',
    readTime: '4 min read',
    author: 'ZevPdf Team',
    excerpt: 'Understand compression levels and choose the right balance between a small file size and sharp content.',
    body: [
      'A PDF becomes large mostly because of the images inside it. Fonts and text take up very little space, but a few high-resolution scans can push a simple document past ten megabytes. Compression works by re-encoding those images at a lower resolution.',
      'Start with the lowest compression that solves your problem. If you only need to meet a 5 MB email limit, do not choose the smallest possible setting — you may make images blurrier than necessary. Our compressor offers Low, Medium, and High levels so you can test and compare.',
      'If the PDF contains mainly text, you may not gain much from compression because there is little extra data to remove. In that case, removing unused pages or cropping blank margins will reduce the size more effectively.',
      'Always preview the result before sending. Zoom in on a page with detailed images or small text to confirm it is still readable. Remember that compression happens locally in your browser, so your document is never uploaded anywhere.',
      "Before compressing, check whether the file is actually image-heavy. A PDF made from a text document is usually already small; compressing it further gains very little. A PDF made from phone photos or scanned pages contains large images, and this is where compression makes the biggest difference.",
      "ZevPdf offers three compression levels. Low gives the smallest file and is suitable when you only need to read text on a screen. Medium is a balanced choice for sharing by email or WhatsApp. High keeps more detail and is better if you plan to print the document. Compress the file, compare the original and new sizes, and then zoom in on one page with small text before sending it.",
      "If compression alone does not get the file small enough, combine it with other tools. Remove blank pages or pages you do not need, crop large white margins from scans, or extract only the chapters you are sharing. These steps reduce the number of images in the file and often save more space than compression by itself.",
      "Remember that files are sent to ZevPdf only to complete the task you request and are not kept afterwards. Guests have a daily download allowance; signing in increases the limit. If you are compressing a paper or a book from our library, you can also download a smaller copy from the resource page when one is provided.",
    ],
  },
  {
    slug: 'choosing-a-tie-book-study-guide',
    title: 'How to Choose the Right TIE Book or Study Guide',
    category: 'Resources',
    date: '2025-12-20',
    readTime: '4 min read',
    author: 'ZevPdf Team',
    excerpt: 'A few practical checks to make sure the book you pick actually matches your syllabus and level.',
    body: [
      'With so many books and guides available, choosing the wrong one can waste both money and study time. The first check is the syllabus match — make sure the book follows the current curriculum for your class and subject, not an older version.',
      'Next, look at how the book treats your weakest topics. A good guide explains concepts in plain language and includes plenty of worked examples and exercises, not just summaries. Flip through a few pages before committing to it.',
      'Check whether the book includes practice questions and answers. Being able to test yourself and immediately see the correct method is one of the fastest ways to improve, especially for mathematics and science subjects.',
      'Finally, combine the book with past papers and notes. No single resource covers everything, and using several sources helps you understand difficult topics from different angles. Our books and notes sections collect free resources in one place so you can compare them easily.',
      "Start with the level filter on the books page. TIE books on ZevPdf are grouped for primary (Standard 1 to 7) and secondary (Form 1 to 6), and you can filter by subject and by medium. At the time of writing the library contains 187 books, 700 study notes and 139 book analyses, so filtering first saves a lot of scrolling.",
      "For secondary school, check that the book matches your current form and the subject you are revising. A Form 2 Biology book will not cover the Form 4 syllabus, and an advanced level book will assume knowledge you may not yet have. The title and the subject filter on each listing give you this information before you open the file.",
      "Use book analyses when you are studying literature. The uchambuzi wa vitabu section covers plays, novels and poetry, and each analysis can be read online. An analysis helps you understand the plot, characters and themes before you write your own answer; it is a study aid, not a replacement for reading the actual text.",
      "Finally, combine books with past papers. Reading a chapter tells you what the syllabus contains; attempting a past paper tells you whether you can recall and apply it under exam conditions. If you find a topic you keep getting wrong, go back to the book section and read that chapter again, then attempt a different year of the same paper. This loop is more effective than reading the same book from cover to cover several times.",
    ],
  },
];
