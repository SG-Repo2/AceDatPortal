/**
 * schoolListPDF.js — Generates a branded PDF report of the school list
 *
 * Uses browser-native approach: renders an HTML template and triggers
 * window.print() with print-optimized CSS. No external PDF lib required.
 */

import { BUCKETS } from './schoolRecommendation';

const TIER_LABELS = {
  [BUCKETS.REACH]: 'Reach',
  [BUCKETS.TARGET]: 'Target',
  [BUCKETS.SAFER]: 'Safety',
  [BUCKETS.MISSION_FIT]: 'Mission Fit',
  [BUCKETS.WILDCARD]: 'Wildcard',
};

const TIER_ORDER = [BUCKETS.TARGET, BUCKETS.REACH, BUCKETS.SAFER, BUCKETS.MISSION_FIT, BUCKETS.WILDCARD];

const TIER_COLORS = {
  [BUCKETS.REACH]: '#e74c3c',
  [BUCKETS.TARGET]: '#C9A84C',
  [BUCKETS.SAFER]: '#27ae60',
  [BUCKETS.MISSION_FIT]: '#8e44ad',
  [BUCKETS.WILDCARD]: '#2980b9',
};

export async function generateSchoolListPDF(results, formData, leadData) {
  const { recommendations, health } = results;

  const grouped = {};
  TIER_ORDER.forEach(tier => {
    const schools = recommendations.filter(r => r.bucket === tier);
    if (schools.length > 0) grouped[tier] = schools;
  });

  const name = leadData?.firstName
    ? `${leadData.firstName}${leadData.lastName ? ' ' + leadData.lastName : ''}`
    : 'Student';

  const date = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

  let rank = 0;

  const tiersHTML = TIER_ORDER.map(tier => {
    const schools = grouped[tier];
    if (!schools || schools.length === 0) return '';
    const color = TIER_COLORS[tier];

    const schoolRows = schools.map(rec => {
      rank++;
      const s = rec.school;
      const match = Math.max(0, Math.min(100, Math.round(100 - rec.scores.composite)));
      return `
        <tr>
          <td style="font-weight:600;color:${color}">#${rank}</td>
          <td>
            <strong>${s.name}</strong><br/>
            <span style="color:#888;font-size:11px">${s.city}, ${s.state} &middot; ${s.isPrivate ? 'Private' : 'Public'}</span>
          </td>
          <td style="text-align:center">${s.avgDat}</td>
          <td style="text-align:center">${s.avgGpa}</td>
          <td style="text-align:center">${s.acceptRate}%</td>
          <td style="text-align:center">$${(s.oosAnnual/1000).toFixed(0)}k</td>
          <td style="text-align:center;font-weight:600;color:${color}">${match}%</td>
          <td style="font-size:11px;color:#666">${rec.tags.slice(0, 3).join(', ')}</td>
        </tr>
      `;
    }).join('');

    return `
      <div style="margin-top:28px;">
        <h2 style="color:${color};border-bottom:2px solid ${color};padding-bottom:6px;margin-bottom:12px;font-size:16px;">
          ${TIER_LABELS[tier]} Schools (${schools.length})
        </h2>
        <table style="width:100%;border-collapse:collapse;font-size:12px;">
          <thead>
            <tr style="background:#f8f8f8;">
              <th style="padding:6px 4px;text-align:left;border-bottom:1px solid #ddd;">#</th>
              <th style="padding:6px 4px;text-align:left;border-bottom:1px solid #ddd;">School</th>
              <th style="padding:6px 4px;text-align:center;border-bottom:1px solid #ddd;">DAT</th>
              <th style="padding:6px 4px;text-align:center;border-bottom:1px solid #ddd;">GPA</th>
              <th style="padding:6px 4px;text-align:center;border-bottom:1px solid #ddd;">Accept</th>
              <th style="padding:6px 4px;text-align:center;border-bottom:1px solid #ddd;">OOS $</th>
              <th style="padding:6px 4px;text-align:center;border-bottom:1px solid #ddd;">Match</th>
              <th style="padding:6px 4px;text-align:left;border-bottom:1px solid #ddd;">Tags</th>
            </tr>
          </thead>
          <tbody>
            ${schoolRows}
          </tbody>
        </table>
      </div>
    `;
  }).join('');

  const warningsHTML = health.warnings.length > 0 ? `
    <div style="margin-top:28px;padding:14px;background:#fff5f5;border:1px solid #fdd;border-radius:8px;">
      <h3 style="color:#c0392b;margin-bottom:8px;font-size:14px;">Warnings</h3>
      <ul style="margin:0;padding-left:20px;font-size:12px;color:#555;">
        ${health.warnings.map(w => `<li style="margin-bottom:4px;">${w}</li>`).join('')}
      </ul>
    </div>
  ` : '';

  const tipsHTML = health.tips.length > 0 ? `
    <div style="margin-top:12px;padding:14px;background:#f5f9ff;border:1px solid #cde;border-radius:8px;">
      <h3 style="color:#2980b9;margin-bottom:8px;font-size:14px;">Strategic Tips</h3>
      <ul style="margin:0;padding-left:20px;font-size:12px;color:#555;">
        ${health.tips.map(t => `<li style="margin-bottom:4px;">${t}</li>`).join('')}
      </ul>
    </div>
  ` : '';

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>${name}'s Dental School List — AceTheDAT</title>
      <style>
        @media print {
          body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
          .no-print { display: none !important; }
          @page { margin: 0.5in; size: letter; }
        }
        body { font-family: -apple-system, 'Segoe UI', sans-serif; color: #222; line-height: 1.5; padding: 0; margin: 0; }
        table { page-break-inside: auto; }
        tr { page-break-inside: avoid; }
        thead { display: table-header-group; }
        tbody tr { border-bottom: 1px solid #eee; }
        tbody td { padding: 8px 4px; vertical-align: top; }
      </style>
    </head>
    <body style="padding:32px;">
      <div style="display:flex;align-items:center;justify-content:space-between;border-bottom:3px solid #C9A84C;padding-bottom:12px;margin-bottom:20px;">
        <div>
          <h1 style="margin:0;font-size:22px;color:#1a1a2e;">Dental School List</h1>
          <p style="margin:4px 0 0;color:#888;font-size:13px;">Prepared for <strong>${name}</strong> &middot; ${date}</p>
        </div>
        <div style="text-align:right;">
          <div style="font-size:18px;font-weight:700;color:#C9A84C;">AceTheDAT</div>
          <div style="font-size:11px;color:#888;">acethedat.com</div>
        </div>
      </div>

      <div style="display:flex;gap:16px;flex-wrap:wrap;margin-bottom:16px;">
        <div style="background:#f8f8f8;padding:10px 16px;border-radius:8px;flex:1;min-width:120px;">
          <div style="font-size:11px;color:#888;">DAT AA</div>
          <div style="font-size:20px;font-weight:700;">${formData.datAA || '—'}</div>
        </div>
        <div style="background:#f8f8f8;padding:10px 16px;border-radius:8px;flex:1;min-width:120px;">
          <div style="font-size:11px;color:#888;">GPA</div>
          <div style="font-size:20px;font-weight:700;">${formData.cumulativeGPA || '—'}</div>
        </div>
        <div style="background:#f8f8f8;padding:10px 16px;border-radius:8px;flex:1;min-width:120px;">
          <div style="font-size:11px;color:#888;">State</div>
          <div style="font-size:20px;font-weight:700;">${formData.residencyState || '—'}</div>
        </div>
        <div style="background:#f8f8f8;padding:10px 16px;border-radius:8px;flex:1;min-width:120px;">
          <div style="font-size:11px;color:#888;">Schools</div>
          <div style="font-size:20px;font-weight:700;">${recommendations.length}</div>
        </div>
      </div>

      ${warningsHTML}
      ${tipsHTML}
      ${tiersHTML}

      <div style="margin-top:40px;padding:20px;background:#1a1a2e;color:#fff;border-radius:8px;text-align:center;">
        <div style="font-size:16px;font-weight:700;color:#C9A84C;">Ready to Take the Next Step?</div>
        <p style="color:#ccc;font-size:13px;margin:8px 0;">Book a free 15-minute advising call with an AceTheDAT coach to fine-tune your list and build your application strategy.</p>
        <div style="font-size:14px;font-weight:600;color:#C9A84C;">acethedat.com/advising</div>
      </div>

      <div style="margin-top:20px;text-align:center;font-size:10px;color:#aaa;">
        Generated by AceTheDAT School List Builder &middot; ${date} &middot; Data is for guidance only — verify all stats on official school websites.
      </div>
    </body>
    </html>
  `;

  // Open print window
  const printWindow = window.open('', '_blank', 'width=900,height=700');
  if (!printWindow) {
    alert('Please allow popups to download your PDF report.');
    return;
  }
  printWindow.document.write(html);
  printWindow.document.close();

  // Wait for content to render, then trigger print
  printWindow.onload = () => {
    setTimeout(() => {
      printWindow.print();
    }, 300);
  };
}
