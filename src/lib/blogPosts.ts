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
    title: 'How to Study for NECTA Exams: A Practical Guide',
    category: 'Study Tips',
    date: '2026-01-15',
    readTime: '6 min read',
    author: 'ZevPdf Team',
    excerpt: 'A simple, proven study plan for NECTA candidates — from building a timetable to practising with past papers.',
    body: [
      'Preparing for NECTA exams can feel overwhelming, but the students who do best are rarely the ones who study the longest. They are the ones who study with a clear plan. The good news is that a strong preparation routine is simple to build and does not require expensive materials.',
      'Start by collecting your resources. Download the relevant past papers and study notes for your class and subject, then skim the syllabus to see which topics carry the most weight. Having everything in one place prevents the common mistake of studying random chapters and missing high-value material.',
      'Next, build a realistic timetable. Give each subject a fixed slot every week, and alternate between reading notes, doing exam questions, and reviewing your mistakes. Short, focused sessions of 45 to 60 minutes with a five-minute break work better than a single exhausting marathon session.',
      'Past papers are your most valuable tool. Attempt a full paper under timed conditions, then mark it honestly and write down every topic you got wrong. Revisit those weak areas first in the next session. Repeating this cycle two or three times before the real exam builds both knowledge and confidence.',
      'Finally, look after yourself. Sleep, regular meals, and short walks improve memory and concentration far more than an extra hour of late-night reading. In the final week, focus on revision and rest rather than trying to learn entirely new material.',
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
    ],
  },
];
