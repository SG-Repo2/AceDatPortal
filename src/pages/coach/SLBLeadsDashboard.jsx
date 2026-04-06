/**
 * SLBLeadsDashboard — Coach-facing dashboard for School List Builder leads
 *
 * Shows all leads captured from the public SLB tool with:
 * - Lead count metrics
 * - Filterable/sortable table of leads
 * - Quick stats (avg DAT, avg GPA, top states)
 * - Lead detail expansion with their generated school list
 */
import { useState, useEffect, useMemo } from 'react';
import { Users, Mail, TrendingUp, MapPin, Calendar, Search, ChevronDown, ChevronUp, ExternalLink, RefreshCw, Download, BarChart3, GraduationCap, Target } from 'lucide-react';
import { PageShell } from '../../components/common/PageShell';
import { MetricCard } from '../../components/common/MetricCard';
import { listRecords, updateRecords } from '../../lib/airtable/client';

export function SLBLeadsDashboard() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [sortField, setSortField] = useState('capturedAt');
  const [sortDir, setSortDir] = useState('desc');
  const [expandedId, setExpandedId] = useState(null);

  // Fetch leads from Airtable
  const fetchLeads = async () => {
    setLoading(true);
    try {
      const records = await listRecords('SLB Leads', {
        sort: [{ field: 'Captured At', direction: 'desc' }],
      });
      const mapped = records.map(r => ({
        id: r._id,
        firstName: r['First Name'] || '',
        lastName: r['Last Name'] || '',
        email: r['Email'] || '',
        datAA: r['DAT AA'] || null,
        gpa: r['GPA'] || null,
        state: r['State'] || '',
        schoolCount: r['Schools Generated'] || 0,
        source: r['Source'] || 'School List Builder',
        capturedAt: r['Captured At'] || '',
        status: r['Status'] || 'New',
        notes: r['Notes'] || '',
        contacted: r['Contacted'] || false,
      }));
      setLeads(mapped);
    } catch (err) {
      console.error('[SLB] Fetch leads error:', err);
      setError(err.message);
      setLeads([]);
    }
    setLoading(false);
  };

  useEffect(() => { fetchLeads(); }, []);

  // Filter & sort
  const filtered = useMemo(() => {
    let result = leads;
    if (search) {
      const q = search.toLowerCase();
      result = result.filter(l =>
        l.firstName.toLowerCase().includes(q) ||
        l.lastName.toLowerCase().includes(q) ||
        l.email.toLowerCase().includes(q) ||
        l.state.toLowerCase().includes(q)
      );
    }
    result.sort((a, b) => {
      let av = a[sortField], bv = b[sortField];
      if (typeof av === 'string') av = av.toLowerCase();
      if (typeof bv === 'string') bv = bv.toLowerCase();
      if (av < bv) return sortDir === 'asc' ? -1 : 1;
      if (av > bv) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return result;
  }, [leads, search, sortField, sortDir]);

  // Metrics
  const metrics = useMemo(() => {
    if (leads.length === 0) return { total: 0, avgDAT: 0, avgGPA: 0, topState: '—', thisWeek: 0 };
    const dats = leads.filter(l => l.datAA).map(l => l.datAA);
    const gpas = leads.filter(l => l.gpa).map(l => l.gpa);
    const states = {};
    leads.forEach(l => { if (l.state) states[l.state] = (states[l.state] || 0) + 1; });
    const topState = Object.entries(states).sort((a, b) => b[1] - a[1])[0]?.[0] || '—';
    const weekAgo = new Date(); weekAgo.setDate(weekAgo.getDate() - 7);
    const thisWeek = leads.filter(l => new Date(l.capturedAt) > weekAgo).length;
    return {
      total: leads.length,
      avgDAT: dats.length ? (dats.reduce((a, b) => a + b, 0) / dats.length).toFixed(1) : '—',
      avgGPA: gpas.length ? (gpas.reduce((a, b) => a + b, 0) / gpas.length).toFixed(2) : '—',
      topState,
      thisWeek,
    };
  }, [leads]);

  const toggleSort = (field) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  const SortIcon = ({ field }) => {
    if (sortField !== field) return null;
    return sortDir === 'asc' ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  };

  const markContacted = async (leadId) => {
    try {
      await updateRecords('SLB Leads', {
        _id: leadId,
        'Contacted': true,
        'Status': 'Contacted',
      });
      setLeads(prev => prev.map(l => l.id === leadId ? { ...l, contacted: true, status: 'Contacted' } : l));
    } catch (err) {
      console.error('[SLB] Mark contacted error:', err);
    }
  };

  const formatDate = (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  return (
    <PageShell icon={Target} title="School List Builder — Leads" subtitle="Leads captured from the free school list tool">
      {/* Metrics */}
      <div className="metric-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
        <MetricCard label="Total Leads" value={metrics.total} tone="default" />
        <MetricCard label="This Week" value={metrics.thisWeek} tone={metrics.thisWeek > 0 ? 'success' : 'default'} />
        <MetricCard label="Avg DAT" value={metrics.avgDAT} />
        <MetricCard label="Avg GPA" value={metrics.avgGPA} />
        <MetricCard label="Top State" value={metrics.topState} />
      </div>

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-lo)' }} />
          <input
            type="text"
            placeholder="Search leads..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="form-input"
            style={{ paddingLeft: 36, width: '100%' }}
          />
        </div>
        <button className="btn btn--outline" onClick={fetchLeads} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Table */}
      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>Loading leads...</div>
      ) : error && leads.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center' }}>
          <p style={{ color: 'var(--text-lo)', marginBottom: 12 }}>
            No leads table found in Airtable yet. Create an "SLB Leads" table with fields:
            First Name, Last Name, Email, DAT AA, GPA, State, Schools Generated, Source, Captured At, Status, Contacted, Notes.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-lo)' }}>
          {search ? 'No matching leads found.' : 'No leads captured yet. Share the School List Builder link to start collecting leads.'}
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table className="data-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th onClick={() => toggleSort('firstName')} style={{ cursor: 'pointer' }}>Name <SortIcon field="firstName" /></th>
                <th onClick={() => toggleSort('email')} style={{ cursor: 'pointer' }}>Email <SortIcon field="email" /></th>
                <th onClick={() => toggleSort('datAA')} style={{ cursor: 'pointer' }}>DAT <SortIcon field="datAA" /></th>
                <th onClick={() => toggleSort('gpa')} style={{ cursor: 'pointer' }}>GPA <SortIcon field="gpa" /></th>
                <th onClick={() => toggleSort('state')} style={{ cursor: 'pointer' }}>State <SortIcon field="state" /></th>
                <th onClick={() => toggleSort('schoolCount')} style={{ cursor: 'pointer' }}>Schools <SortIcon field="schoolCount" /></th>
                <th onClick={() => toggleSort('capturedAt')} style={{ cursor: 'pointer' }}>Date <SortIcon field="capturedAt" /></th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(lead => (
                <tr key={lead.id} style={{ cursor: 'pointer', borderBottom: '1px solid var(--border)' }}>
                  <td style={{ padding: '10px 8px', color: 'var(--text-hi)', fontWeight: 600 }}>
                    {lead.firstName} {lead.lastName}
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    <a href={`mailto:${lead.email}`} style={{ color: 'var(--gold)', textDecoration: 'none' }}>
                      {lead.email}
                    </a>
                  </td>
                  <td style={{ padding: '10px 8px', textAlign: 'center', fontWeight: 600, color: 'var(--text-hi)' }}>
                    {lead.datAA || '—'}
                  </td>
                  <td style={{ padding: '10px 8px', textAlign: 'center', color: 'var(--text-hi)' }}>
                    {lead.gpa || '—'}
                  </td>
                  <td style={{ padding: '10px 8px', textAlign: 'center' }}>{lead.state || '—'}</td>
                  <td style={{ padding: '10px 8px', textAlign: 'center' }}>{lead.schoolCount}</td>
                  <td style={{ padding: '10px 8px', fontSize: '0.82rem', color: 'var(--text-lo)' }}>
                    {formatDate(lead.capturedAt)}
                  </td>
                  <td style={{ padding: '10px 8px' }}>
                    {lead.contacted ? (
                      <span style={{ fontSize: '0.78rem', padding: '3px 10px', borderRadius: 100, background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.2)', color: 'var(--success)' }}>
                        Contacted
                      </span>
                    ) : (
                      <button
                        onClick={(e) => { e.stopPropagation(); markContacted(lead.id); }}
                        style={{ fontSize: '0.78rem', padding: '3px 10px', borderRadius: 100, background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.2)', color: 'var(--gold)', cursor: 'pointer', fontFamily: 'inherit' }}
                      >
                        Mark Contacted
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageShell>
  );
}
