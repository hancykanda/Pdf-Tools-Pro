/**
 * Sandboxed iframe preview of a rendered CV document. The HTML is generated
 * by our own pure renderers (no scripts), and sandbox="" keeps it inert.
 */
export function TemplatePreviewFrame({
  html,
  title,
  height = 900,
}: {
  html: string;
  title: string;
  height?: number;
}) {
  return (
    <iframe
      title={title}
      srcDoc={html}
      sandbox=""
      loading="lazy"
      className="w-full rounded-lg border bg-white shadow-sm"
      style={{ height }}
    />
  );
}