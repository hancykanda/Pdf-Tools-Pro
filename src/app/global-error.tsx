'use client';

/** Root layout error fallback — inline styles because global CSS may not load. */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#fdf9fb', color: '#2a0a1a', fontFamily: 'Inter, Arial, sans-serif', minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ maxWidth: 520, textAlign: 'center', background: '#fff', border: '1px solid #ecd8e1', borderTop: '4px solid #c8a45c', borderRadius: 16, padding: 36, boxShadow: '0 8px 30px rgba(92,6,50,.08)' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 72, height: 72, borderRadius: 16, background: '#5c0632', color: '#f3d9a4', fontSize: 28, fontWeight: 800, marginBottom: 16 }}>500</div>
          <h1 style={{ fontSize: 26, margin: '0 0 10px', color: '#450425' }}>Something went wrong</h1>
          <p style={{ fontSize: 14, color: '#6f5563', lineHeight: 1.6, margin: '0 0 24px' }}>An unexpected error occurred. Try again, go back, or return to the ZevPdf home page.</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
            <button type="button" onClick={() => window.history.back()} style={{ padding: '11px 18px', borderRadius: 10, border: '1px solid #dcc3cf', background: '#fff', color: '#5c0632', fontWeight: 700, cursor: 'pointer' }}>← Back</button>
            <a href="/" style={{ padding: '11px 18px', borderRadius: 10, background: '#5c0632', color: '#fff', fontWeight: 700, textDecoration: 'none' }}>⌂ Home</a>
            <button type="button" onClick={() => window.location.reload()} style={{ padding: '11px 18px', borderRadius: 10, border: '1px solid #c8a45c', background: '#fbf2f5', color: '#5c0632', fontWeight: 700, cursor: 'pointer' }}>↻ Try Again</button>
          </div>
        </div>
      </body>
    </html>
  );
}
