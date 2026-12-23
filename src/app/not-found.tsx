import { ErrorPage } from '@/components/layout/ErrorPage';

export default function RootNotFound() {
  return (
    <ErrorPage
      code="404"
      title="Page not found"
      description="We could not find the page you requested. Go Back or return to the ZevPdf home page."
    />
  );
}
