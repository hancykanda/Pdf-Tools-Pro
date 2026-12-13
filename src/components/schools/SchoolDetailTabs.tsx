'use client';

import { useState } from 'react';
import { ChevronDown, Check, X, BookOpen, Building2, Wallet, Images, Phone, Mail, Globe, MapPin, GraduationCap, Trophy } from 'lucide-react';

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
};

type TabId = 'basic' | 'academic' | 'facilities' | 'fee' | 'gallery' | 'apply';

const ALL_FEATURES = ['O-Level', 'A-Level', 'Boarding', 'Day', 'Boys Only', 'Girls Only', 'Boys & Girls', 'Christian', 'Islamic', 'Government', 'Private', 'Primary', 'Nursery', 'Daycare', 'Special Needs Provision'];

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="school-tab-empty">{children}</p>;
}

function FeaturePills({ features }: { features: string[] }) {
  return (
    <div className="school-feature-grid">
      {ALL_FEATURES.map((f) => {
        const on = features.includes(f);
        const label = f === 'Boys & Girls' ? 'Boys & Girls' : f;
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
  const [active, setActive] = useState<TabId>('basic');
  const [academicSub, setAcademicSub] = useState<'subjects' | 'combinations' | 'stats'>('subjects');
  const [facilitySub, setFacilitySub] = useState<'classrooms' | 'dormitories' | 'sports' | 'others'>('classrooms');
  const [feeSub, setFeeSub] = useState<'primary' | 'nursery'>('primary');

  const tabs: { id: TabId; label: string; caret?: boolean; disabled?: boolean }[] = [
    { id: 'basic', label: 'Basic Info' },
    { id: 'academic', label: 'Academic', caret: true },
    { id: 'facilities', label: 'Facilities', caret: true },
    { id: 'fee', label: 'Fee', caret: true },
    { id: 'gallery', label: 'Gallery' },
    { id: 'apply', label: 'Apply', disabled: true },
  ];

  return (
    <div className="school-tabs">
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
                {props.curriculum && <p className="school-tab-note">Curriculum: {props.curriculum}</p>}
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
              <div>
                <h3 className="school-tab-h3"><BookOpen className="h-4 w-4" /> At a glance</h3>
                <div className="school-stats-inline">
                  {props.teachersCount ? <span><strong>{props.teachersCount}</strong> Teachers</span> : null}
                  {props.studentsCount ? <span><strong>{props.studentsCount}</strong> Students</span> : null}
                  {props.studentRatio ? <span><strong>{props.studentRatio}</strong> Student–teacher ratio</span> : null}
                </div>
                {!props.teachersCount && !props.studentsCount && !props.studentRatio && <Empty>Class-size data has not been published on the source directory.</Empty>}
              </div>
            </div>

            {props.subjects.length > 0 && (
              <div className="school-basic-extra">
                <h3 className="school-tab-h3"><BookOpen className="h-4 w-4" /> Subjects taught</h3>
                <div className="school-chip-list">{props.subjects.map((s) => <span key={s} className="school-profile-chip">{s}</span>)}</div>
              </div>
            )}
            {props.combinations.length > 0 && (
              <div className="school-basic-extra">
                <h3 className="school-tab-h3"><Trophy className="h-4 w-4" /> A-Level combinations</h3>
                <div className="school-chip-list">{props.combinations.map((c) => <span key={c} className="school-profile-chip">{c}</span>)}</div>
              </div>
            )}
            {props.sourceUrl && <p className="school-profile-source"><a href={props.sourceUrl} target="_blank" rel="noopener noreferrer">View original listing →</a></p>}
          </div>
        )}

        {/* ACADEMIC */}
        {active === 'academic' && (
          <div>
            <div className="school-subnav">
              {(['subjects', 'combinations', 'stats'] as const).map((s) => (
                <button key={s} type="button" className={academicSub === s ? 'active' : ''} onClick={() => setAcademicSub(s)}>
                  {s === 'subjects' ? 'Subjects' : s === 'combinations' ? 'Combinations' : 'Class size'}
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
          </div>
        )}

        {/* FACILITIES */}
        {active === 'facilities' && (
          <div>
            <div className="school-subnav">
              {(['classrooms', 'dormitories', 'sports', 'others'] as const).map((s) => (
                <button key={s} type="button" className={facilitySub === s ? 'active' : ''} onClick={() => setFacilitySub(s)}>
                  {s.charAt(0).toUpperCase() + s.slice(1)}
                </button>
              ))}
            </div>
            {facilitySub === 'others' ? (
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
              ? <p className="school-tab-fee">{props.feePrimary || 'Fee has not been published on the source directory — please contact the school.'}</p>
              : <p className="school-tab-fee">{props.feeNursery || 'Fee has not been published on the source directory — please contact the school.'}</p>}
          </div>
        )}

        {/* GALLERY */}
        {active === 'gallery' && (
          props.gallery.length ? (
            <div className="school-photo-grid">{props.gallery.map((src) => <img key={src} src={src} alt="School gallery" />)}</div>
          ) : <Empty>The source directory has not uploaded gallery images for this school.</Empty>
        )}

        {/* APPLY */}
        {active === 'apply' && (
          <Empty>Online application is handled on the original school directory. Use the link above.</Empty>
        )}
      </div>
    </div>
  );
}
