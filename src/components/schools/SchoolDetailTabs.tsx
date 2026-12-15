'use client';

import { useState } from 'react';
import { ChevronDown, Check, X, Phone, Mail, Globe, MapPin, GraduationCap } from 'lucide-react';
import { NectaTrend } from './NectaTrend';
import { SchoolContactForms } from './SchoolContactForms';
import { parseNectaResults } from '@/lib/necta';

type Props = {
  description: string | null;
  features: string[];
  phones: string[];
  email: string | null;
  website: string | null;
  facebookUrl: string | null;
  twitterUrl: string | null;
  address: string | null;
  tagline: string | null;
  region: string;
  district: string | null;
  curriculum: string | null;
  subjects: string[];
  combinations: string[];
  teachersCount: number | null;
  studentsCount: number | null;
  studentRatio: string | null;
  facilities: {
    classrooms: string[];
    dormitories: string[];
    sports: string[];
    library: boolean;
    food: boolean;
    transport: boolean;
    otherActivities: boolean;
    necta7: string | null;
    necta4: string | null;
  } | null;
  feePrimary: string | null;
  feeNursery: string | null;
  gallery: string[];
  sourceUrl: string | null;
  nectaResults: string | null;
  slug: string;
  schoolName: string;
  initialTab?: TabId;
  transportRoutes: {
    id: string;
    name: string;
    stops: string[];
    fare: string | null;
    pickup: string | null;
    dropoff: string | null;
    notes: string | null;
  }[];
};

type ExamSummary = {
  title: string;
  year: number;
  type: string;
  centre: string;
  schoolName: string;
  region: string | null;
  gpa: string | null;
  gpaLabel: string | null;
  totalPassed: number | null;
  divisions: { I: number; II: number; III: number; IV: number; zero: number } | null;
  sourceUrl: string;
};

type TabId = 'basic' | 'academic' | 'facilities' | 'fee' | 'gallery' | 'apply';

const ALL_FEATURES = ['O-Level', 'A-Level', 'Boarding', 'Day', 'Boys Only', 'Girls Only', 'Boys & Girls', 'Christian', 'Islamic', 'Government', 'Private', 'Primary', 'Nursery', 'Daycare', 'Special Needs Provision'];

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="school-tab-empty">{children}</p>;
}

function FeaturePills({ features }: { features: string[] }) {
  return (
    <div className="school-feature-grid">
      {features.map((f) => {
        const label = f === 'Boys & Girls' ? 'Boys & Girls' : f;
        const on = ALL_FEATURES.includes(f);
        return (
          <span key={f} className={`school-feature-pill ${on ? 'on' : 'off'}`}>
            {label}
            <span className="school-feature-icon">{on ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}</span>
          </span>
        );
      })}
    </div>
  );
}

export function SchoolDetailTabs(props: Props) {
  const [active, setActive] = useState<TabId>(props.initialTab ?? 'basic');
  const [academicSub, setAcademicSub] = useState<'subjects' | 'combinations' | 'stats' | 'necta'>('subjects');
  const examSummaries: Record<string, ExamSummary> = (() => {
    if (!props.nectaResults) return {};
    try { return JSON.parse(props.nectaResults); } catch { return {}; }
  })();
  const [facilitySub, setFacilitySub] = useState<'classrooms' | 'dormitories' | 'sports' | 'transport' | 'others'>('classrooms');
  const parsedNecta = parseNectaResults(props.nectaResults);
  const [feeSub, setFeeSub] = useState<'primary' | 'nursery'>('primary');

  const tabs: { id: TabId; label: string; caret?: boolean; disabled?: boolean }[] = [
    { id: 'basic', label: 'Basic Info' },
    { id: 'academic', label: 'Academic', caret: true },
    { id: 'facilities', label: 'Facilities', caret: true },
    { id: 'fee', label: 'Fee', caret: true },
    { id: 'gallery', label: 'Gallery' },
    { id: 'apply', label: 'Apply' },
  ];

  return (
    <div className="school-tabs" id="school-tabs">
      <div className="school-tabs-nav" role="tablist">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active === t.id}
            disabled={t.disabled}
            className={`school-tab-btn ${active === t.id ? 'active' : ''} ${t.disabled ? 'disabled' : ''}`}
            onClick={() => !t.disabled && setActive(t.id)}
          >
            {t.label} {t.caret && <ChevronDown className="h-3.5 w-3.5" />}
          </button>
        ))}
      </div>

      <div className="school-tabs-panel" role="tabpanel">
        {/* BASIC INFO — everything from the source profile */}
        {active === 'basic' && (
          <div className="school-basic-info">
            <h2 className="school-tab-h2">Features</h2>
            <FeaturePills features={props.features} />

            <div className="school-basic-grid">
              <div>
                <h3 className="school-tab-h3"><GraduationCap className="h-4 w-4" /> About</h3>
                {props.tagline && <p className="school-tagline">{props.tagline}</p>}
                {props.description ? <p className="school-tab-text">{props.description}</p> : <Empty>No description is published on the source directory.</Empty>}
              </div>
              <div>
                <h3 className="school-tab-h3"><MapPin className="h-4 w-4" /> Location</h3>
                <p className="school-tab-text">{props.region}{props.district ? `, ${props.district}` : ''}</p>
                {props.address && <p className="school-tab-text">{props.address}</p>}
              </div>
              <div>
                <h3 className="school-tab-h3"><Phone className="h-4 w-4" /> Contacts</h3>
                <div className="school-contact-list">
                  {props.phones.map((p, i) => <a key={p} href={`tel:${p}`}>{p}{i === 0 ? ' (main)' : ''}</a>)}
                  {props.email && <a href={`mailto:${props.email}`}><Mail className="h-4 w-4" /> {props.email}</a>}
                  {props.website && <a href={props.website} target="_blank" rel="noopener noreferrer"><Globe className="h-4 w-4" /> {props.website}</a>}
                  {props.facebookUrl && <a href={props.facebookUrl} target="_blank" rel="noopener noreferrer">Facebook page</a>}
                  {props.twitterUrl && <a href={props.twitterUrl} target="_blank" rel="noopener noreferrer">Twitter page</a>}
                  {props.phones.length === 0 && !props.email && !props.website && <Empty>No contact details are published on the source directory.</Empty>}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ACADEMIC */}
        {active === 'academic' && (
          <div>
            <div className="school-subnav">
              {(['subjects', 'combinations', 'stats', 'necta'] as const).map((s) => (
                <button key={s} type="button" className={academicSub === s ? 'active' : ''} onClick={() => setAcademicSub(s)}>
                  {s === 'subjects' ? 'Subjects' : s === 'combinations' ? 'Combinations' : s === 'stats' ? 'Class size' : 'NECTA Results'}
                </button>
              ))}
            </div>
            {academicSub === 'subjects' && (
              props.subjects.length ? <div className="school-chip-list">{props.subjects.map((s) => <span key={s} className="school-profile-chip">{s}</span>)}</div>
                : <Empty>The source directory has no subject list for this school.</Empty>
            )}
            {academicSub === 'combinations' && (
              props.combinations.length ? <div className="school-chip-list">{props.combinations.map((c) => <span key={c} className="school-profile-chip">{c}</span>)}</div>
                : <Empty>The source directory has no combination list for this school.</Empty>
            )}
            {academicSub === 'stats' && (
              <div className="school-stats">
                {props.teachersCount ? <div><strong>{props.teachersCount}</strong><span>Teachers</span></div> : null}
                {props.studentsCount ? <div><strong>{props.studentsCount}</strong><span>Students</span></div> : null}
                {props.studentRatio ? <div><strong>{props.studentRatio}</strong><span>Student–teacher ratio</span></div> : null}
                {!props.teachersCount && !props.studentsCount && !props.studentRatio && <Empty>Class-size data has not been published on the source directory.</Empty>}
              </div>
            )}
            {academicSub === 'necta' && (
              Object.keys(examSummaries).length ? (
                <div>
                  {parsedNecta.length > 1 && (
                    <div style={{ marginBottom: 18 }}>
                      <NectaTrend schoolName={props.schoolName} results={parsedNecta} />
                    </div>
                  )}
                <div className="necta-list">
                  {Object.values(examSummaries)
                    .sort((a, b) => b.year - a.year || a.type.localeCompare(b.type))
                    .map((exam) => (
                      <div key={`${exam.type}-${exam.year}`} className="necta-card">
                        <div className="necta-card-head">
                          <div>
                            <h4 className="necta-title">{exam.title}</h4>
                            <p className="necta-school">{exam.schoolName} · Centre {exam.centre}{exam.region ? ` · ${exam.region}` : ''}</p>
                          </div>
                          <div className="necta-actions">
                            <a href={`/schools/results/${exam.year}/${exam.type}/${props.slug}`} className="necta-link">Full results page →</a>
                            <a href={exam.sourceUrl} target="_blank" rel="noopener noreferrer" className="necta-link">View on NECTA →</a>
                          </div>
                        </div>
                        {exam.divisions && (
                          <div className="necta-div-grid">
                            {(['I', 'II', 'III', 'IV', 'zero'] as const).map((d) => (
                              <div key={d}>
                                <strong>{exam.divisions?.[d] ?? 0}</strong>
                                <span>{d === 'zero' ? 'Division 0' : `Division ${d}`}</span>
                              </div>
                            ))}
                          </div>
                        )}
                        {(exam.gpa || exam.totalPassed !== null) && (
                          <p className="necta-meta">
                            {exam.totalPassed !== null && <>Passed: <strong>{exam.totalPassed}</strong> · </>}
                            {exam.gpa && <>Centre GPA: <strong>{exam.gpa}</strong>{exam.gpaLabel ? ` (${exam.gpaLabel})` : ''}</>}
                          </p>
                        )}
                      </div>
                    ))}
                </div>
                </div>
              ) : <Empty>No NECTA result summary has been published for this school&apos;s centre number.</Empty>
            )}
          </div>
        )}

        {/* FACILITIES */}
        {active === 'facilities' && (
          <div>
            <div className="school-subnav">
              {(['classrooms', 'dormitories', 'sports', 'transport', 'others'] as const).map((s) => (
                <button key={s} type="button" className={facilitySub === s ? 'active' : ''} onClick={() => setFacilitySub(s)}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            {facilitySub === 'transport' ? (
              props.transportRoutes.length ? (
                <div className="school-transport">
                  {props.transportRoutes.map((r) => (
                    <div key={r.id} className="school-transport-route">
                      <div className="school-transport-head">
                        <h4>{r.name}</h4>
                        {r.fare && <span className="school-transport-fare">{r.fare}</span>}
                      </div>
                      {r.stops.length > 0 && (
                        <ol className="school-transport-stops">
                          {r.stops.map((stop) => <li key={stop}>{stop}</li>)}
                        </ol>
                      )}
                      <p className="school-transport-meta">
                        {r.pickup && <>Pick-up: {r.pickup}</>}
                        {r.pickup && r.dropoff && ' · '}
                        {r.dropoff && <>Drop-off: {r.dropoff}</>}
                      </p>
                      {r.notes && <p className="school-transport-notes">{r.notes}</p>}
                    </div>
                  ))}
                </div>
              ) : <Empty>The school has not published transport routes yet.</Empty>
            ) : facilitySub === 'others' ? (
              <div>
                <h3 className="school-tab-h3">Services</h3>
                <div className="school-chip-list">
                  {props.facilities?.library && <span className="school-profile-chip">Library</span>}
                  {props.facilities?.food && <span className="school-profile-chip">Food</span>}
                  {props.facilities?.transport && <span className="school-profile-chip">Transport</span>}
                  {props.facilities?.otherActivities && <span className="school-profile-chip">Other activities</span>}
                </div>
                {!props.facilities?.library && !props.facilities?.food && !props.facilities?.transport && !props.facilities?.otherActivities && <Empty>No service information has been published on the source directory.</Empty>}
                {props.facilities?.necta7 && <><h3 className="school-tab-h3" style={{ marginTop: 16 }}>Standard 7 NECTA</h3><p className="school-tab-text">{props.facilities.necta7}</p></>}
                {props.facilities?.necta4 && <><h3 className="school-tab-h3" style={{ marginTop: 16 }}>Standard 4 NECTA</h3><p className="school-tab-text">{props.facilities.necta4}</p></>}
              </div>
            ) : (
              props.facilities?.[facilitySub]?.length ? (
                <div className="school-photo-grid">
                  {props.facilities[facilitySub].map((src) => <img key={src} src={src} alt={`${facilitySub} at school`} />)}
                </div>
              ) : <Empty>The source directory has no uploaded pictures for {facilitySub}.</Empty>
            )}
          </div>
        )}

        {/* FEE */}
        {active === 'fee' && (
          <div>
            <div className="school-subnav">
              {(['primary', 'nursery'] as const).map((s) => (
                <button key={s} type="button" className={feeSub === s ? 'active' : ''} onClick={() => setFeeSub(s)}>
                  {s === 'primary' ? 'Primary Fee' : 'Nursery / A-Level Fee'}
                </button>
              ))}
            </div>
            {feeSub === 'primary'
              ? <p className="school-tab-fee">{props.feePrimary || 'Fee has not been published on the source directory.'}</p>
              : <p className="school-tab-fee">{props.feeNursery || 'Nursery / A-Level fee has not been published on the source directory.'}</p>}
          </div>
        )}

        {/* GALLERY — only show when images exist; otherwise hide tab */}
        {props.gallery.length && active === 'gallery' && (
          <div className="school-photo-grid">{props.gallery.map((src) => <img key={src} src={src} alt="School gallery" />)}</div>
        )}

        {/* APPLY */}
        {active === 'apply' && (
          <div>
            <h3 className="school-tab-h3">Apply to {props.schoolName}</h3>
            <p className="school-tab-text" style={{ marginBottom: 14 }}>
              Send an application straight to the school. You can also message them or ask for a call back.
            </p>
            <SchoolContactForms slug={props.slug} schoolName={props.schoolName} defaultMode="apply" />
          </div>
        )}
      </div>
    </div>
  );
}
