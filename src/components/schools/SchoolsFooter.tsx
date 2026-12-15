import Link from 'next/link';
import Image from 'next/image';
import { MapPin, Mail } from 'lucide-react';
import { SCHOOL_TYPES, schoolTypeSlug } from '@/lib/schools';
import logoSchools from '@/branding/logo-footer.webp';

export function SchoolsFooter() {
  return (
    <footer className="sc-footer">
      <div className="sc-footer-inner">
        <div className="sc-advert" style={{ marginLeft: 0, width: '100%', marginBottom: '2rem', border: '1.5px solid rgba(255,255,255,.25)', borderLeft: '5px solid var(--gold)' }}>
          <p><strong>Want to reach parents and students across Tanzania?</strong><br />List your school or promote your service on ZevPdf Schools.</p>
          <a href="https://zevpdf.com/contact" className="sc-advert-btn">Advertise With Us</a>
        </div>

        <div className="sc-footer-grid">
          <div className="sc-footer-brand">
            <Link href="/schools" className="sc-logo" style={{ marginBottom: '1rem' }} aria-label="ZevPdf Schools home">
              <Image src={logoSchools} alt="ZevPdf Schools" width={168} height={36} className="sc-logo-img sc-logo-img-lg" />
            </Link>
            <p>Tanzania&apos;s school directory — find primary, secondary, vocational and international schools, plus free study resources from ZevPdf.</p>
            <div className="sc-footer-contact" style={{ color: 'rgba(255,255,255,.75)', fontSize: '.83rem', lineHeight: 1.6 }}>
              <span><MapPin className="h-4 w-4" style={{ display: 'inline', verticalAlign: 'middle' }} /> Dar es Salaam, Tanzania</span><br />
              <span><Mail className="h-4 w-4" style={{ display: 'inline', verticalAlign: 'middle' }} /> <a href="mailto:info@zevpdf.com">info@zevpdf.com</a></span>
            </div>
          </div>

          <div className="sc-footer-col">
            <h3>Explore Schools</h3>
            <ul>
              {SCHOOL_TYPES.map((type) => (
                <li key={type}><Link href={`/schools/${schoolTypeSlug(type)}`}>{type} Schools</Link></li>
              ))}
            </ul>
          </div>

          <div className="sc-footer-col">
            <h3>Resources</h3>
            <ul>
              <li><Link href="https://zevpdf.com/past-papers">NECTA Past Papers</Link></li>
              <li><Link href="https://zevpdf.com/notes">Study Notes &amp; TIE Books</Link></li>
              <li><Link href="https://zevpdf.com/books-analysis">Book Analyses</Link></li>
              <li><Link href="https://zevpdf.com/tools">Free PDF Tools</Link></li>
              <li><Link href="https://zevpdf.com/blog">Education Blog</Link></li>
              <li><Link href="/schools/for-schools">For School Owners</Link></li>
            </ul>
          </div>

          <div className="sc-footer-col">
            <h3>ZevPdf</h3>
            <ul>
              <li><Link href="https://zevpdf.com/about">About ZevPdf</Link></li>
              <li><Link href="https://zevpdf.com/contact">Contact Us</Link></li>
              <li><Link href="https://zevpdf.com/privacy">Privacy Policy</Link></li>
              <li><Link href="https://zevpdf.com/terms">Terms &amp; Conditions</Link></li>
              <li><Link href="https://zevpdf.com/faq">FAQ &amp; Help</Link></li>
            </ul>
          </div>
        </div>

        <div className="sc-footer-bottom">
          © {new Date().getFullYear()} ZevPdf Schools. Powered by ZevPdf Tanzania. All Rights Reserved.
        </div>
      </div>
    </footer>
  );
}
