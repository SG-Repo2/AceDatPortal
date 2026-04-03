import { usePortal } from '../../app/providers/PortalProvider';

const GUIDE_ITEMS = [
  {
    section: '01',
    title: 'Overview',
    description: 'How the AceTheDat coaching methodology works and what to expect from sessions.',
  },
  {
    section: '02',
    title: 'Personal Statement',
    description: 'Narrative types, brainstorming, and revision strategies for a compelling PS.',
  },
  {
    section: '03',
    title: 'The Resume',
    description: 'Formatting rules, action verbs, and optimizing for medical school admissions.',
  },
  {
    section: '04',
    title: 'Supplemental Essays',
    description: 'School-specific strategy and how to stand out in secondary applications.',
  },
  {
    section: '05',
    title: 'Activity Descriptions',
    description: 'Ideal Depth Range (IDR) format and maximizing impact with limited space.',
  },
];

export function FarwaSessionGuidePage() {
  const { } = usePortal();

  return (
    <div className="fw-page">
      <div className="fw-label">Section 06</div>
      <h1 className="fw-title">Session <em>Guide</em></h1>
      <p className="fw-subtitle">
        Your full methodology. Reference this before and during sessions.
      </p>

      {/* Guide items */}
      {GUIDE_ITEMS.map((item) => (
        <div key={item.section} className="fw-guide-item">
          <div style={{ flex: 1 }}>
            <div className="fw-guide-num">Section {item.section}</div>
            <div className="fw-guide-title">{item.title}</div>
            <div className="fw-guide-desc">{item.description}</div>
          </div>
          <button className="fw-link">Open ↗</button>
        </div>
      ))}

      <div className="fw-hr" />

      <div className="fw-note">
        Each section is a reference guide for coaching sessions. Open them to review best practices
        and ensure consistency in your approach with students.
      </div>
    </div>
  );
}
