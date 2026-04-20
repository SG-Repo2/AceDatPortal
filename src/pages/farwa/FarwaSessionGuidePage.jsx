import { useState } from 'react';

export function FarwaSessionGuidePage() {
  const [activeSection, setActiveSection] = useState('overview');
  const [expandedFramework, setExpandedFramework] = useState(null);
  const [checkedItems, setCheckedItems] = useState({});

  const toggleCheckbox = (key) => {
    setCheckedItems(prev => ({
      ...prev,
      [key]: !prev[key]
    }));
  };

  const toggleFramework = (index) => {
    setExpandedFramework(expandedFramework === index ? null : index);
  };

  return (
    <div className="fw-page" style={{ maxWidth: '1100px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '2rem', alignItems: 'start' }}>
        {/* LEFT SIDEBAR NAVIGATION */}
        <nav style={{
          position: 'sticky',
          top: '20px',
          background: 'var(--fw-green)',
          borderRadius: '8px',
          padding: '1.2rem 0',
          height: 'fit-content'
        }}>
          <div style={{ padding: '0 1rem' }}>
            <div style={{
              fontSize: '0.72rem',
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--fw-cream)',
              marginBottom: '0.75rem',
              fontWeight: '500'
            }}>
              Guide Sections
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            {/* Overview */}
            <button
              onClick={() => setActiveSection('overview')}
              style={{
                padding: '0.65rem 1rem',
                background: activeSection === 'overview' ? 'rgba(255,255,255,0.15)' : 'transparent',
                border: 'none',
                color: 'var(--fw-cream)',
                fontSize: '0.82rem',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'background 0.2s',
                fontWeight: activeSection === 'overview' ? '500' : '400'
              }}
              onMouseOver={(e) => e.target.style.background = activeSection === 'overview' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)'}
              onMouseOut={(e) => e.target.style.background = activeSection === 'overview' ? 'rgba(255,255,255,0.15)' : 'transparent'}
            >
              Overview
            </button>

            {/* Personal Statement with sub-items */}
            <div>
              <button
                onClick={() => setActiveSection(activeSection.startsWith('personalStatement') ? 'overview' : 'personalStatement-intro')}
                style={{
                  padding: '0.65rem 1rem',
                  background: activeSection.startsWith('personalStatement') ? 'rgba(255,255,255,0.15)' : 'transparent',
                  border: 'none',
                  color: 'var(--fw-cream)',
                  fontSize: '0.82rem',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                  fontWeight: activeSection.startsWith('personalStatement') ? '500' : '400',
                  width: '100%'
                }}
                onMouseOver={(e) => e.target.style.background = activeSection.startsWith('personalStatement') ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)'}
                onMouseOut={(e) => e.target.style.background = activeSection.startsWith('personalStatement') ? 'rgba(255,255,255,0.15)' : 'transparent'}
              >
                Personal Statement
              </button>
              {activeSection.startsWith('personalStatement') && (
                <div style={{ background: 'rgba(255,255,255,0.05)', borderLeft: '2px solid var(--fw-cream)' }}>
                  <button
                    onClick={() => setActiveSection('personalStatement-dosdonts')}
                    style={{
                      padding: '0.5rem 1rem 0.5rem 1.6rem',
                      background: 'transparent',
                      border: 'none',
                      color: activeSection === 'personalStatement-dosdonts' ? 'var(--fw-cream)' : 'rgba(248,244,238,0.7)',
                      fontSize: '0.75rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                      width: '100%',
                      fontWeight: activeSection === 'personalStatement-dosdonts' ? '500' : '400'
                    }}
                  >
                    Do's and Don'ts
                  </button>
                  <button
                    onClick={() => setActiveSection('personalStatement-frameworks')}
                    style={{
                      padding: '0.5rem 1rem 0.5rem 1.6rem',
                      background: 'transparent',
                      border: 'none',
                      color: activeSection === 'personalStatement-frameworks' ? 'var(--fw-cream)' : 'rgba(248,244,238,0.7)',
                      fontSize: '0.75rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                      width: '100%',
                      fontWeight: activeSection === 'personalStatement-frameworks' ? '500' : '400'
                    }}
                  >
                    Frameworks
                  </button>
                  <button
                    onClick={() => setActiveSection('personalStatement-selfcheck')}
                    style={{
                      padding: '0.5rem 1rem 0.5rem 1.6rem',
                      background: 'transparent',
                      border: 'none',
                      color: activeSection === 'personalStatement-selfcheck' ? 'var(--fw-cream)' : 'rgba(248,244,238,0.7)',
                      fontSize: '0.75rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                      width: '100%',
                      fontWeight: activeSection === 'personalStatement-selfcheck' ? '500' : '400'
                    }}
                  >
                    Self-Check
                  </button>
                </div>
              )}
            </div>

            {/* Your Resume with sub-items */}
            <div>
              <button
                onClick={() => setActiveSection(activeSection.startsWith('resume') ? 'overview' : 'resume-intro')}
                style={{
                  padding: '0.65rem 1rem',
                  background: activeSection.startsWith('resume') ? 'rgba(255,255,255,0.15)' : 'transparent',
                  border: 'none',
                  color: 'var(--fw-cream)',
                  fontSize: '0.82rem',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'background 0.2s',
                  fontWeight: activeSection.startsWith('resume') ? '500' : '400',
                  width: '100%'
                }}
                onMouseOver={(e) => e.target.style.background = activeSection.startsWith('resume') ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)'}
                onMouseOut={(e) => e.target.style.background = activeSection.startsWith('resume') ? 'rgba(255,255,255,0.15)' : 'transparent'}
              >
                Your Resume
              </button>
              {activeSection.startsWith('resume') && (
                <div style={{ background: 'rgba(255,255,255,0.05)', borderLeft: '2px solid var(--fw-cream)' }}>
                  <button
                    onClick={() => setActiveSection('resume-dosdonts')}
                    style={{
                      padding: '0.5rem 1rem 0.5rem 1.6rem',
                      background: 'transparent',
                      border: 'none',
                      color: activeSection === 'resume-dosdonts' ? 'var(--fw-cream)' : 'rgba(248,244,238,0.7)',
                      fontSize: '0.75rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                      width: '100%',
                      fontWeight: activeSection === 'resume-dosdonts' ? '500' : '400'
                    }}
                  >
                    Do's and Don'ts
                  </button>
                  <button
                    onClick={() => setActiveSection('resume-formatting')}
                    style={{
                      padding: '0.5rem 1rem 0.5rem 1.6rem',
                      background: 'transparent',
                      border: 'none',
                      color: activeSection === 'resume-formatting' ? 'var(--fw-cream)' : 'rgba(248,244,238,0.7)',
                      fontSize: '0.75rem',
                      textAlign: 'left',
                      cursor: 'pointer',
                      width: '100%',
                      fontWeight: activeSection === 'resume-formatting' ? '500' : '400'
                    }}
                  >
                    Formatting
                  </button>
                </div>
              )}
            </div>

            {/* Supplemental Essays */}
            <button
              onClick={() => setActiveSection('supplementalEssays')}
              style={{
                padding: '0.65rem 1rem',
                background: activeSection === 'supplementalEssays' ? 'rgba(255,255,255,0.15)' : 'transparent',
                border: 'none',
                color: 'var(--fw-cream)',
                fontSize: '0.82rem',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'background 0.2s',
                fontWeight: activeSection === 'supplementalEssays' ? '500' : '400'
              }}
              onMouseOver={(e) => e.target.style.background = activeSection === 'supplementalEssays' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)'}
              onMouseOut={(e) => e.target.style.background = activeSection === 'supplementalEssays' ? 'rgba(255,255,255,0.15)' : 'transparent'}
            >
              Supplemental Essays
            </button>

            {/* Activity Descriptions */}
            <button
              onClick={() => setActiveSection('activityDescriptions')}
              style={{
                padding: '0.65rem 1rem',
                background: activeSection === 'activityDescriptions' ? 'rgba(255,255,255,0.15)' : 'transparent',
                border: 'none',
                color: 'var(--fw-cream)',
                fontSize: '0.82rem',
                textAlign: 'left',
                cursor: 'pointer',
                transition: 'background 0.2s',
                fontWeight: activeSection === 'activityDescriptions' ? '500' : '400'
              }}
              onMouseOver={(e) => e.target.style.background = activeSection === 'activityDescriptions' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.08)'}
              onMouseOut={(e) => e.target.style.background = activeSection === 'activityDescriptions' ? 'rgba(255,255,255,0.15)' : 'transparent'}
            >
              Activity Descriptions
            </button>
          </div>
        </nav>

        {/* MAIN CONTENT AREA */}
        <div>
          {/* OVERVIEW SECTION */}
          {activeSection === 'overview' && (
            <div>
              <h1 className="fw-title">Your application tells one <em>complete</em> story.</h1>
              <p className="fw-subtitle">
                The best applicants use each piece of writing to strategically showcase personal qualities and characteristics that strengthen your application—all while being united by a common theme. At Ace, we call this your personal brand.
              </p>
              <p style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', marginBottom: '1.75rem', lineHeight: '1.7' }}>
                Click on each writing piece below to see the details.
              </p>

              {/* 2x2 Grid of Tiles */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem', marginBottom: '1.5rem' }}>
                {/* Personal Statement Tile */}
                <div
                  onClick={() => setActiveSection('personalStatement-intro')}
                  style={{
                    background: 'var(--bg-panel-elevated)',
                    border: '1px solid var(--fw-bd)',
                    borderRadius: '8px',
                    padding: '1.2rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--fw-ink)', margin: 0 }}>Personal Statement</h3>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      fontSize: '0.67rem',
                      padding: '2px 8px',
                      borderRadius: '20px',
                      fontWeight: '500',
                      background: 'var(--fw-eml)',
                      color: 'var(--fw-em)'
                    }}>
                      Personality
                    </span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--fw-muted)', lineHeight: '1.6', margin: 0 }}>
                    The heart of your application. Ties everything together. Answers 'Why dentistry?' in a way that is specific, honest, and compelling.
                  </p>
                </div>

                {/* The Resume Tile */}
                <div
                  onClick={() => setActiveSection('resume-intro')}
                  style={{
                    background: 'var(--bg-panel-elevated)',
                    border: '1px solid var(--fw-bd)',
                    borderRadius: '8px',
                    padding: '1.2rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--fw-ink)', margin: 0 }}>The Resume</h3>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      fontSize: '0.67rem',
                      padding: '2px 8px',
                      borderRadius: '20px',
                      fontWeight: '500',
                      background: 'var(--purple-bg)',
                      color: '#9333ea'
                    }}>
                      Professional
                    </span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--fw-muted)', lineHeight: '1.6', margin: 0 }}>
                    Summarizes your experiences, education, and timeline. For non-traditional students, it contextualizes your path to dentistry.
                  </p>
                </div>

                {/* Supplemental Essays Tile */}
                <div
                  onClick={() => setActiveSection('supplementalEssays')}
                  style={{
                    background: 'var(--bg-panel-elevated)',
                    border: '1px solid var(--fw-bd)',
                    borderRadius: '8px',
                    padding: '1.2rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--fw-ink)', margin: 0 }}>Supplemental Essays</h3>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      fontSize: '0.67rem',
                      padding: '2px 8px',
                      borderRadius: '20px',
                      fontWeight: '500',
                      background: 'var(--warning-bg)',
                      color: '#d97706'
                    }}>
                      School-specific
                    </span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--fw-muted)', lineHeight: '1.6', margin: 0 }}>
                    School-specific essays. Show how you fit their program's culture. Often more than one prompt—each should say something unique about you.
                  </p>
                </div>

                {/* Activity Descriptions Tile */}
                <div
                  onClick={() => setActiveSection('activityDescriptions')}
                  style={{
                    background: 'var(--bg-panel-elevated)',
                    border: '1px solid var(--fw-bd)',
                    borderRadius: '8px',
                    padding: '1.2rem',
                    cursor: 'pointer',
                    transition: 'all 0.2s',
                    boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.1)';
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.05)';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <div style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: '600', color: 'var(--fw-ink)', margin: 0 }}>Activity Descriptions</h3>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      fontSize: '0.67rem',
                      padding: '2px 8px',
                      borderRadius: '20px',
                      fontWeight: '500',
                      background: 'var(--danger-bg)',
                      color: '#dc2626'
                    }}>
                      Character-limited
                    </span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--fw-muted)', lineHeight: '1.6', margin: 0 }}>
                    AADSAS entries with character limits. Format: Introduce, Describe, Reflect. Every word counts—reflections matter as much as descriptions.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* PERSONAL STATEMENT - INTRO */}
          {activeSection === 'personalStatement-intro' && (
            <div>
              <h1 className="fw-title">The Personal <em>Statement</em></h1>
              <p className="fw-subtitle">
                This is the heart and soul of your application. It provides personal context for everything else in your file, demonstrates your dedication to this career, and answers the most important question in the entire application: Why dentistry?
              </p>

              <h2 style={{
                fontFamily: 'Playfair Display, serif',
                fontSize: '1.1rem',
                fontWeight: '400',
                color: 'var(--fw-ink)',
                marginBottom: '0.9rem',
                marginTop: '1.5rem'
              }}>
                How a strong personal statement can help you level up your application:
              </h2>
              <ul style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 1.5rem 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.6rem'
              }}>
                <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                  <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                  <span>It helps set you apart from other applicants.</span>
                </li>
                <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                  <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                  <span>It helps tie your experiences into your personal motivation for pursuing this field.</span>
                </li>
                <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                  <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                  <span>For non-traditional students, it can help document your journey to dentistry.</span>
                </li>
              </ul>

              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
                <button
                  onClick={() => setActiveSection('personalStatement-dosdonts')}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'var(--fw-gold)',
                    color: 'var(--bg-deep)',
                    border: 'none',
                    borderRadius: '5px',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseOver={(e) => e.target.style.background = '#a07c3a'}
                  onMouseOut={(e) => e.target.style.background = 'var(--fw-gold)'}
                >
                  Do's and Don'ts
                </button>
                <button
                  onClick={() => setActiveSection('personalStatement-frameworks')}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'transparent',
                    color: 'var(--fw-muted)',
                    border: '1px solid var(--fw-bd)',
                    borderRadius: '5px',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.borderColor = 'var(--fw-hint)';
                    e.target.style.color = 'var(--fw-ink)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.borderColor = 'var(--fw-bd)';
                    e.target.style.color = 'var(--fw-muted)';
                  }}
                >
                  Frameworks
                </button>
                <button
                  onClick={() => setActiveSection('personalStatement-selfcheck')}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'transparent',
                    color: 'var(--fw-muted)',
                    border: '1px solid var(--fw-bd)',
                    borderRadius: '5px',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.borderColor = 'var(--fw-hint)';
                    e.target.style.color = 'var(--fw-ink)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.borderColor = 'var(--fw-bd)';
                    e.target.style.color = 'var(--fw-muted)';
                  }}
                >
                  Self-Check
                </button>
              </div>
            </div>
          )}

          {/* PERSONAL STATEMENT - DO'S AND DON'TS */}
          {activeSection === 'personalStatement-dosdonts' && (
            <div>
              <h1 className="fw-title">Do's and <em>Don'ts</em></h1>
              <p className="fw-subtitle">
                Keep these principles in mind as you draft and revise your personal statement.
              </p>

              <div style={{ marginBottom: '1.75rem' }}>
                <h2 style={{
                  fontFamily: 'Playfair Display, serif',
                  fontSize: '1.1rem',
                  fontWeight: '400',
                  color: 'var(--fw-ink)',
                  marginBottom: '0.9rem'
                }}>
                  DO's
                </h2>
                <ul style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem'
                }}>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Be authentic and specific to your own journey.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Show personality—let the reader get to know you.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Give each paragraph a clear purpose.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Go deeper than "I want to help people."</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Reference 3–4 AAMCAS core competencies naturally throughout.</span>
                  </li>
                </ul>
              </div>

              <div>
                <h2 style={{
                  fontFamily: 'Playfair Display, serif',
                  fontSize: '1.1rem',
                  fontWeight: '400',
                  color: 'var(--fw-ink)',
                  marginBottom: '0.9rem'
                }}>
                  DON'Ts
                </h2>
                <ul style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem'
                }}>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't summarize your resume or repeat experiences listed elsewhere.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't use overly clinical or impersonal language.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't try to cover everything—focus on what matters most.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't submit without multiple rounds of revision.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't rely on AI to write your essay.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* PERSONAL STATEMENT - FRAMEWORKS */}
          {activeSection === 'personalStatement-frameworks' && (
            <div>
              <h1 className="fw-title">Personal Statement <em>Frameworks</em></h1>
              <p className="fw-subtitle">
                There's more than one way to write your essay. If you're struggling to get started, read through the common methods below, and see if one approach resonates with you.
              </p>

              <div className="fw-card-label" style={{ margin: '1.5rem 0 1rem 0' }}>Farwa's four frameworks for writing a personal statement:</div>

              {/* Framework 1 */}
              <div className="fw-accordion" style={{ marginBottom: '0.5rem' }}>
                <button
                  className="fw-accordion-header"
                  onClick={() => toggleFramework(0)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%'
                  }}
                >
                  <span><strong>1. The Career-Specific Anecdote</strong></span>
                  <span className="fw-accordion-icon">{expandedFramework === 0 ? '−' : '+'}</span>
                </button>
                {expandedFramework === 0 && (
                  <div className="fw-accordion-body" style={{ display: 'block' }}>
                    <p style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.7', margin: 0 }}>
                      This essay is centered around one specific link to dentistry, and how it inspired you to pursue this field. It works best when a student has a clear, defining moment or person that drew them to the career. It must show how you learned or grew from that experience.
                    </p>
                  </div>
                )}
              </div>

              {/* Framework 2 */}
              <div className="fw-accordion" style={{ marginBottom: '0.5rem' }}>
                <button
                  className="fw-accordion-header"
                  onClick={() => toggleFramework(1)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%'
                  }}
                >
                  <span><strong>2. The Mission-Oriented Statement</strong></span>
                  <span className="fw-accordion-icon">{expandedFramework === 1 ? '−' : '+'}</span>
                </button>
                {expandedFramework === 1 && (
                  <div className="fw-accordion-body" style={{ display: 'block' }}>
                    <p style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.7', marginBottom: '0.7rem' }}>
                      Written like a thesis. You open with a mission statement that explicitly states why you want to become a dentist. Each subsequent paragraph includes an argument that supports that mission with specific examples from your experience.
                    </p>
                    <div style={{
                      background: 'var(--bg-surface)',
                      padding: '0.75rem',
                      borderRadius: '5px',
                      fontSize: '0.8rem',
                      color: 'var(--fw-muted)',
                      lineHeight: '1.6'
                    }}>
                      <strong>Structure note:</strong> Mission statement → Supporting argument 1 with example → Supporting argument 2 with example → Supporting argument 3 → Conclusion tied back to mission.
                    </div>
                  </div>
                )}
              </div>

              {/* Framework 3 */}
              <div className="fw-accordion" style={{ marginBottom: '0.5rem' }}>
                <button
                  className="fw-accordion-header"
                  onClick={() => toggleFramework(2)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%'
                  }}
                >
                  <span><strong>3. The 5 Part Framework</strong></span>
                  <span className="fw-accordion-icon">{expandedFramework === 2 ? '−' : '+'}</span>
                </button>
                {expandedFramework === 2 && (
                  <div className="fw-accordion-body" style={{ display: 'block' }}>
                    <p style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.7', margin: 0 }}>
                      A structured approach that walks the reader through your journey in five clear sections. It's best for students who want to show personal growth or how their understanding of dentistry has changed.
                    </p>
                  </div>
                )}
              </div>

              {/* Framework 4 */}
              <div className="fw-accordion" style={{ marginBottom: '0.5rem' }}>
                <button
                  className="fw-accordion-header"
                  onClick={() => toggleFramework(3)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    width: '100%'
                  }}
                >
                  <span><strong>4. The Personal Narrative</strong></span>
                  <span className="fw-accordion-icon">{expandedFramework === 3 ? '−' : '+'}</span>
                </button>
                {expandedFramework === 3 && (
                  <div className="fw-accordion-body" style={{ display: 'block' }}>
                    <p style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.7', margin: 0 }}>
                      This essay starts with a first person narrative, then describes your personal journey to dentistry. The rest of the essay discusses your motivations for pursuing dentistry in that context.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PERSONAL STATEMENT - SELF-CHECK */}
          {activeSection === 'personalStatement-selfcheck' && (
            <div>
              <h1 className="fw-title">The Self-<em>Check</em></h1>
              <h2 style={{
                fontSize: '0.95rem',
                fontWeight: '500',
                color: 'var(--fw-ink)',
                marginBottom: '0.5rem',
                marginTop: 0
              }}>
                How do I know that I'm doing it right?
              </h2>
              <p className="fw-subtitle">
                If your essay checks each of these five boxes, you're on the right track.
              </p>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', marginBottom: '1.5rem' }}>
                {[
                  'Your essay leaves the reader with a clear sense of why you are pursuing dentistry.',
                  "It doesn't just tell a story, it has personality.",
                  'Each paragraph and example has a clear purpose.',
                  'Your reasoning goes deeper than wanting to help people.',
                  'It exhibits 3–4 criteria from the AAMCAS core competencies.'
                ].map((item, idx) => (
                  <div key={idx} style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.8rem',
                    padding: '0.8rem 1rem',
                    background: 'var(--bg-panel-elevated)',
                    border: '1px solid var(--fw-bd)',
                    borderRadius: '6px'
                  }}>
                    <input
                      type="checkbox"
                      checked={checkedItems[`ps-selfcheck-${idx}`] || false}
                      onChange={() => toggleCheckbox(`ps-selfcheck-${idx}`)}
                      style={{
                        width: '16px',
                        height: '16px',
                        accentColor: 'var(--fw-gold)',
                        cursor: 'pointer',
                        flexShrink: 0,
                        marginTop: '2px'
                      }}
                    />
                    <span style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6' }}>
                      {item}
                    </span>
                  </div>
                ))}
              </div>

              <div className="fw-note">
                <strong>This is our secret—</strong> even in dental admissions, schools are looking for certain qualities in applicants, and most of them are on this list. Several academic advisors and staff members have told me they look for these in student essays.
              </div>
            </div>
          )}

          {/* RESUME - INTRO */}
          {activeSection === 'resume-intro' && (
            <div>
              <h1 className="fw-title">The <em>Resume</em></h1>
              <p className="fw-subtitle">
                Your resume gives admissions committees a quick, structured snapshot of who you are professionally. It should complement your personal statement, not repeat it.
              </p>

              <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
                <button
                  onClick={() => setActiveSection('resume-dosdonts')}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'var(--fw-gold)',
                    color: 'var(--bg-deep)',
                    border: 'none',
                    borderRadius: '5px',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                  }}
                  onMouseOver={(e) => e.target.style.background = '#a07c3a'}
                  onMouseOut={(e) => e.target.style.background = 'var(--fw-gold)'}
                >
                  Do's and Don'ts
                </button>
                <button
                  onClick={() => setActiveSection('resume-formatting')}
                  style={{
                    padding: '0.5rem 1rem',
                    background: 'transparent',
                    color: 'var(--fw-muted)',
                    border: '1px solid var(--fw-bd)',
                    borderRadius: '5px',
                    fontSize: '0.8rem',
                    fontWeight: '500',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onMouseOver={(e) => {
                    e.target.style.borderColor = 'var(--fw-hint)';
                    e.target.style.color = 'var(--fw-ink)';
                  }}
                  onMouseOut={(e) => {
                    e.target.style.borderColor = 'var(--fw-bd)';
                    e.target.style.color = 'var(--fw-muted)';
                  }}
                >
                  Formatting
                </button>
              </div>
            </div>
          )}

          {/* RESUME - DO'S AND DON'TS */}
          {activeSection === 'resume-dosdonts' && (
            <div>
              <h1 className="fw-title">Resume Do's and <em>Don'ts</em></h1>
              <p className="fw-subtitle">
                A well-crafted resume is an essential component of your application.
              </p>

              <div style={{ marginBottom: '1.75rem' }}>
                <h2 style={{
                  fontFamily: 'Playfair Display, serif',
                  fontSize: '1.1rem',
                  fontWeight: '400',
                  color: 'var(--fw-ink)',
                  marginBottom: '0.9rem'
                }}>
                  DO's
                </h2>
                <ul style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem'
                }}>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Be informative but concise—use the space on each page wisely.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Start with the most recent experience and work backwards.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Include years and locations to help build a clear timeline.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Include your degree(s) and institutions, even though they appear in AADSAS.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Use consistent formatting throughout: margins, punctuation, fonts.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-em)', fontWeight: '600', flexShrink: 0 }}>✓</span>
                    <span>Prioritize fonts with serifs for a professional appearance.</span>
                  </li>
                </ul>
              </div>

              <div>
                <h2 style={{
                  fontFamily: 'Playfair Display, serif',
                  fontSize: '1.1rem',
                  fontWeight: '400',
                  color: 'var(--fw-ink)',
                  marginBottom: '0.9rem'
                }}>
                  DON'Ts
                </h2>
                <ul style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem'
                }}>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't stand out for the wrong reasons—keep colors and design professional.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't use excessive bullet points without context.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't include a photo or personal details like age or marital status.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-red)', fontWeight: '600', flexShrink: 0 }}>✕</span>
                    <span>Don't forget to proofread—typos on a resume are unforgivable.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* RESUME - FORMATTING */}
          {activeSection === 'resume-formatting' && (
            <div>
              <h1 className="fw-title">Resume <em>Formatting</em></h1>
              <p className="fw-subtitle">
                The presentation of your resume matters just as much as the content.
              </p>

              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  color: 'var(--fw-ink)',
                  marginBottom: '1rem',
                  marginTop: 0
                }}>
                  Key Formatting Rules
                </h3>
                <ul style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.8rem'
                }}>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>List each individual role at a company, with context in the bullet points below each.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>Most relevant or recent experience at the top, working backwards.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>Use color selectively and professionally.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* SUPPLEMENTAL ESSAYS */}
          {activeSection === 'supplementalEssays' && (
            <div>
              <h1 className="fw-title">Supplemental <em>Essays</em></h1>
              <p className="fw-subtitle">
                School-specific essays are your chance to show each program that you've done your research and that you're a genuine fit for their culture and mission.
              </p>

              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  color: 'var(--fw-ink)',
                  marginBottom: '1rem',
                  marginTop: 0
                }}>
                  Key Principles
                </h3>
                <ul style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.8rem'
                }}>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>Each answer should say something unique about you—do not repeat what is already in the application.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>Be careful not to neglect these essays—it delays submission and committee members notice.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>Research the program: read their mission, outreach programs, and vision statements, then incorporate those themes.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>Be careful if recycling essays for different programs—consistency must not suffer.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>Every essay does not have to mention dentistry—it just needs to showcase a valuable skill, diversity, or characteristic.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>End with a strong conclusion that summarizes your supporting points—leave a lasting impression.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>If you're mentioning a dentist, you do not need to include their name unless they wrote a letter of recommendation.</span>
                  </li>
                </ul>
              </div>
            </div>
          )}

          {/* ACTIVITY DESCRIPTIONS */}
          {activeSection === 'activityDescriptions' && (
            <div>
              <h1 className="fw-title">Activity <em>Descriptions</em></h1>
              <p className="fw-subtitle">
                Your AADSAS activity entries are character-limited snapshots of your experiences. Every word counts.
              </p>

              <div className="fw-card" style={{ marginBottom: '1.5rem' }}>
                <h3 style={{
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  color: 'var(--fw-ink)',
                  marginBottom: '1rem',
                  marginTop: 0
                }}>
                  The IDR Format
                </h3>
                <ul style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.8rem'
                }}>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span><strong>Introduce</strong> what the activity is and your role.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span><strong>Describe</strong> your specific contributions and responsibilities.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span><strong>Reflect</strong> on what you learned or how it shaped your path to dentistry.</span>
                  </li>
                  <li style={{ fontSize: '0.86rem', color: 'var(--fw-muted)', lineHeight: '1.6', display: 'flex', alignItems: 'flex-start', gap: '0.7rem' }}>
                    <span style={{ color: 'var(--fw-green)', fontWeight: '600', flexShrink: 0 }}>•</span>
                    <span>Avoid typing directly into the application. Writing in a separate document allows for spell check and better tracking.</span>
                  </li>
                </ul>
              </div>

              <div style={{
                background: 'var(--fw-eml)',
                border: '1px solid var(--fw-em)',
                borderRadius: '6px',
                padding: '1rem 1.2rem',
                marginBottom: '1.5rem'
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.8rem' }}>
                  <span style={{ fontSize: '1.2rem', flexShrink: 0 }}>⭐</span>
                  <div>
                    <p style={{ fontSize: '0.86rem', color: 'var(--fw-em)', lineHeight: '1.6', margin: '0 0 0.3rem 0', fontWeight: '500' }}>
                      Pro tip from an admissions committee member at Texas Tech:
                    </p>
                    <p style={{ fontSize: '0.86rem', color: 'var(--fw-em)', lineHeight: '1.6', margin: 0 }}>
                      Always draft your descriptions in a separate document first.
                    </p>
                  </div>
                </div>
              </div>

              <div className="fw-card">
                <h3 style={{
                  fontSize: '0.95rem',
                  fontWeight: '600',
                  color: 'var(--fw-ink)',
                  marginBottom: '1rem',
                  marginTop: 0
                }}>
                  Character Limits Reference
                </h3>
                <div style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.7rem'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.7rem', borderBottom: '1px solid var(--fw-cd)' }}>
                    <span style={{ fontSize: '0.86rem', color: 'var(--fw-muted)' }}>Activity Description</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--fw-ink)' }}>700 characters</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.7rem', borderBottom: '1px solid var(--fw-cd)' }}>
                    <span style={{ fontSize: '0.86rem', color: 'var(--fw-muted)' }}>Most Meaningful Essay</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--fw-ink)' }}>1,325 characters</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '0.7rem', borderBottom: '1px solid var(--fw-cd)' }}>
                    <span style={{ fontSize: '0.86rem', color: 'var(--fw-muted)' }}>Disadvantaged Essay</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--fw-ink)' }}>1,325 characters</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.86rem', color: 'var(--fw-muted)' }}>Personal Statement</span>
                    <span style={{ fontSize: '0.9rem', fontWeight: '600', color: 'var(--fw-ink)' }}>4,500 characters</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
