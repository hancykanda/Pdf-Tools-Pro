import { ErrorPage } from '@/components/layout/ErrorPage';

export default function NotFound() {
  return (
    <ErrorPage
      code="404"
      title="Page not found"
      description="The page you are looking for may have moved, been renamed, or is not published yet. Use Back or Home, or explore the most popular ZevPdf sections below."
    />
  );
}
