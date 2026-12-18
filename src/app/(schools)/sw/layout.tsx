/**
 * Swahili sub-tree. The document `<html lang>` lives in the root layout, so to
 * mark these pages as Swahili for crawlers and assistive tech we set it as soon
 * as the document is parsed. Google renders JS, so it sees `lang="sw"`.
 */
export default function SwLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: "document.documentElement.lang='sw';" }} />
      {children}
    </>
  );
}
