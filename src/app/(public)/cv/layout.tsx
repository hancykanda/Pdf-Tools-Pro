/** CV pages use the shared site header/footer from (public)/layout.tsx.
 *  Country/language dropdowns were removed (AdSense reviewers prefer English
 *  content); country choice lives in the hub chips and per-page locale links. */
export default function CvLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
