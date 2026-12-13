'use client';

import { useState } from 'react';
import { BookOpen, Building2, Wallet, Images, GraduationCap, Trophy } from 'lucide-react';

type Props = {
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
};

const tabList = [
  { id: 'academics', label: 'Academics', icon: BookOpen },
  { id: 'facilities', label: 'Facilities', icon: Building2 },
  { id: 'fees', label: 'Fees', icon: Wallet },
  { id: 'gallery', label: 'Gallery', icon: Images },
] as const;

type TabId = (typeof tabList)[number]['id'];

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="school-tab-empty">{children}</p>;
}

export function SchoolDetailTabs(props: Props) {
  const [active, setActive] = useState<TabId>('academics');
  const hasContent = {
    academics: props.subjects.length > 0 || props.combinations.length > 0 || props.teachersCount || props.studentsCount || props.studentRatio,
    facilities: props.facilities && (props.facilities.classrooms.length || props.facilities.dormitories.length || props.facilities.sports.length || props.facilities.library || props.facilities.food || props.facilities.transport || props.facilities.necta7 || props.facilities.necta4),
    fees: props.feePrimary || props.feeNursery,
    gallery: props.gallery.length > 0,
  };

  return (
    <div className="school-tabs">
      <div className="school-tabs-nav" role="tablist">
        {tabList.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={active === t.id}
            className={`school-tab-btn ${active === t.id ? 'active' : ''}`}
            onClick={() => setActive(t.id)}
          >
            <t.icon className="h-4 w-4" /> {t.label}
            {hasContent[t.id] && <span className="school-tab-dot" />}
          </button>
        ))}
      </div>

      <div className="school-tabs-panel" role="tabpanel">
        {active === 'academics' && (
          <div className="school-tab-grid">
            <div>
              <h3 className="school-tab-h3"><GraduationCap className="h-4 w-4" /> Ordinary Level Subjects</h3>
              {props.subjects.length ? (
                <div className="school-chip-list">{props.subjects.map((s) => <span key={s} className="school-profile-chip">{s}</span>)}</div>
              ) : <Empty>No subject list published for this school.</Empty>}
            </div>
            <div>
              <h3 className="school-tab-h3"><Trophy className="h-4 w-4" /> Advanced Level Combinations</h3>
              {props.combinations.length ? (
                <div className="school-chip-list">{props.combinations.map((c) => <span key={c} className="school-profile-chip">{c}</span>)}</div>
              ) : <Empty>No combination list published for this school.</Empty>}
            </div>
            <div className="school-stats">
              {props.teachersCount ? <div><strong>{props.teachersCount}</strong><span>Teachers</span></div> : null}
              {props.studentsCount ? <div><strong>{props.studentsCount}</strong><span>Students</span></div> : null}
              {props.studentRatio ? <div><strong>{props.studentRatio}</strong><span>Student–teacher ratio</span></div> : null}
            </div>
          </div>
        )}

        {active === 'facilities' && (
          <div className="school-tab-grid">
            {props.facilities?.necta7 && (
              <div><h3 className="school-tab-h3">Standard 7 NECTA</h3><p className="school-tab-text">{props.facilities.necta7}</p></div>
            )}
            {props.facilities?.necta4 && (
              <div><h3 className="school-tab-h3">Standard 4 NECTA</h3><p className="school-tab-text">{props.facilities.necta4}</p></div>
            )}
            <div>
              <h3 className="school-tab-h3">Services</h3>
              <div className="school-chip-list">
                {props.facilities?.library && <span className="school-profile-chip">Library</span>}
                {props.facilities?.food && <span className="school-profile-chip">Food</span>}
                {props.facilities?.transport && <span className="school-profile-chip">Transport</span>}
                {props.facilities?.otherActivities && <span className="school-profile-chip">Other activities</span>}
              </div>
              {!props.facilities?.library && !props.facilities?.food && !props.facilities?.transport && !props.facilities?.otherActivities && (
                <Empty>No service information published.</Empty>
              )}
            </div>
            {(['classrooms', 'dormitories', 'sports'] as const).map((key) => (
              <div key={key}>
                <h3 className="school-tab-h3">{key.charAt(0).toUpperCase() + key.slice(1)}</h3>
                {props.facilities?.[key].length ? (
                  <div className="school-photo-grid">
                    {props.facilities[key].map((src) => <img key={src} src={src} alt={`${key} at school`} />)}
                  </div>
                ) : <Empty>No uploaded pictures.</Empty>}
              </div>
            ))}
          </div>
        )}

        {active === 'fees' && (
          <div className="school-tab-grid">
            <div>
              <h3 className="school-tab-h3">Primary fee</h3>
              <p className="school-tab-fee">{props.feePrimary || 'Not published — contact the school.'}</p>
            </div>
            <div>
              <h3 className="school-tab-h3">Nursery fee</h3>
              <p className="school-tab-fee">{props.feeNursery || 'Not published — contact the school.'}</p>
            </div>
          </div>
        )}

        {active === 'gallery' && (
          props.gallery.length ? (
            <div className="school-photo-grid">
              {props.gallery.map((src) => <img key={src} src={src} alt="School gallery" />)}
            </div>
          ) : <Empty>No gallery images published for this school.</Empty>
        )}
      </div>
    </div>
  );
}
