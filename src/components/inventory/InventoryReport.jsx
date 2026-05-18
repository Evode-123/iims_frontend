import React, { useState, useRef } from 'react';
import {
  FileText, TrendingUp, Download, Loader, X, BarChart3, AlertCircle,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import html2pdf from 'html2pdf.js';
import InventoryForecast from './InventoryForecast';

/* ─────────────────────────────────────────────
   PDF STYLES
───────────────────────────────────────────── */
const PRINT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .adm-pdf * { box-sizing: border-box; }
  .adm-pdf {
    font-family: 'Inter', Arial, sans-serif;
    font-size: 12px;
    color: #1a1a1a;
    background: #fff;
  }

  .adm-header {
    background: #fff;
    padding: 36px 48px 28px;
    border-bottom: 3px solid #16a34a;
  }
  .adm-header-top {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 24px;
    margin-bottom: 20px;
  }
  .adm-header-logo { display: flex; align-items: center; justify-content: flex-start; }
  .adm-header-logo img { height: 64px; width: auto; object-fit: contain; }
  .adm-header-center { text-align: center; flex-shrink: 0; }
  .adm-header-title {
    font-size: 24px; font-weight: 700; color: #14532d;
    margin: 0 0 4px; letter-spacing: -0.5px; line-height: 1.2; white-space: nowrap;
  }
  .adm-header-subtitle {
    font-size: 11px; color: #16a34a; text-transform: uppercase;
    letter-spacing: 2px; font-weight: 500; margin: 0;
  }
  .adm-header-period { text-align: right; flex-shrink: 0; }
  .adm-header-period-label { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 3px; }
  .adm-header-period-value { font-size: 14px; font-weight: 700; color: #14532d; line-height: 1.4; }
  .adm-header-period-sep { font-size: 11px; color: #9ca3af; margin: 1px 0; }
  .adm-header-meta {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5; border-radius: 8px; overflow: hidden;
  }
  .adm-header-meta-cell { padding: 10px 14px; border-right: 1px solid #d1fae5; }
  .adm-header-meta-cell:last-child { border-right: none; }
  .adm-header-meta-cell .lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 3px; }
  .adm-header-meta-cell .val { font-size: 12px; font-weight: 600; color: #14532d; }

  /* ── Section ── */
  .adm-section { padding: 16px 48px; border-bottom: 1px solid #e5e7eb; }
  .adm-section-heading { display: flex; align-items: center; margin: 0 0 10px; padding-bottom: 7px; border-bottom: 2px solid #16a34a; }
  .adm-section-heading h3 { font-size: 13px; font-weight: 700; color: #14532d; margin: 0; text-transform: uppercase; letter-spacing: 0.8px; }

  /* ── Table ── */
  .adm-table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-bottom: 16px; }
  .adm-table:last-child { margin-bottom: 0; }

  /* Header */
  .adm-table thead tr { background: #166534; }
  .adm-table thead th {
    padding: 7px 10px; text-align: center; font-size: 10px;
    font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #fff;
  }
  .adm-table thead th:first-of-type { text-align: left; }
  .adm-table thead th.adm-num-col {
    width: 36px; text-align: center; padding: 7px 6px;
    color: rgba(255,255,255,0.65); font-size: 9px; letter-spacing: 0.5px;
  }

  /* Body rows — compact, all cells centered */
  .adm-table tbody tr:nth-child(odd)  { background: #f6fdf8; }
  .adm-table tbody tr:nth-child(even) { background: #fff; }
  .adm-table tbody tr:hover           { background: #dcfce7; }
  .adm-table tbody td {
    padding: 4px 10px;
    border-bottom: 1px solid #e9f5ee;
    color: #1a1a1a;
    vertical-align: middle;
    line-height: 1.35;
    text-align: center;
  }
  .adm-table tbody td:first-child { font-weight: 500; text-align: left; }

  /* Row number cell */
  .adm-table tbody td.adm-num-col {
    text-align: center; font-size: 10px; color: #9ca3af;
    font-weight: 500; padding: 4px 4px; width: 36px;
    border-right: 1px solid #e9f5ee;
  }

  /* Footer — clean subtle total row */
  .adm-table tfoot tr { border-top: 2px solid #16a34a; }
  .adm-table tfoot td {
    padding: 5px 10px;
    background: #f0fdf4;
    font-weight: 700;
    font-size: 11.5px;
    color: #14532d;
    border-bottom: none;
    text-align: center;
  }
  .adm-table tfoot td:first-child { text-align: left; }
  .adm-table tfoot td.adm-num-col {
    background: #f0fdf4;
    border-right: 1px solid #d1fae5;
    text-align: center;
  }

  /* no-right-align variant */
  .adm-table.no-ra tbody td:last-child { color: #1a1a1a; font-weight: 400; }

  .adm-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .adm-table-box-title {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1px; color: #166534; margin-bottom: 6px;
    padding-bottom: 5px; border-bottom: 1px solid #bbf7d0;
  }

  .adm-signature-footer-block { page-break-inside: avoid; break-inside: avoid; }
  .adm-signature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; padding: 28px 48px 24px; border-top: 1px solid #e5e7eb; }
  .adm-signature-box { border: 1px solid #d1fae5; border-radius: 8px; padding: 20px 24px 16px; background: #f9fffe; }
  .adm-signature-box-title { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #14532d; text-align: center; margin-bottom: 28px; padding-bottom: 8px; border-bottom: 1px solid #bbf7d0; }
  .adm-signature-line { border: none; border-bottom: 1.5px solid #374151; width: 100%; margin-bottom: 8px; height: 28px; display: block; }
  .adm-signature-label { font-size: 10px; color: #6b7280; font-weight: 500; text-align: center; }
  .adm-signature-role { font-size: 10px; color: #374151; font-weight: 600; text-align: center; margin-top: 6px; }
  .adm-signature-date-row { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
  .adm-signature-date-label { font-size: 10px; color: #6b7280; font-weight: 500; white-space: nowrap; }
  .adm-signature-date-line { flex: 1; border: none; border-bottom: 1.5px solid #374151; height: 18px; display: block; }

  .adm-footer { background: #14532d; color: rgba(255,255,255,0.65); padding: 14px 48px; display: flex; align-items: center; justify-content: space-between; font-size: 10px; }
  .adm-footer strong { color: #fff; }
`;

/* ─────────────────────────────────────────────
   INVENTORY REPORT CONTENT
───────────────────────────────────────────── */
const InventoryReportContent = () => {
  const { token, user } = useAuth();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState('');
  const [generating, setGenerating] = useState(false);
  const [dateError, setDateError]   = useState('');
  const reportRef = useRef(null);

  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    endDate:   new Date().toISOString().slice(0, 16),
  });

  /* ── helpers ── */
  const safeNum = (v) => { const n = parseFloat(v); return isNaN(n) || !isFinite(n) ? 0 : n; };
  const fmt     = (v, d = 2) => safeNum(v).toFixed(d);
  const div     = (n, d) => { const nd = safeNum(d); return nd === 0 ? 0 : safeNum(n) / nd; };

  const formatDate = (s) =>
    s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const formatDateTime = (s) =>
    s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';

  /* ── date validation ── */
  const validateDates = (start, end) => {
    const now = new Date();
    const s   = new Date(start);
    const e   = new Date(end);
    if (s > now) return 'Start date cannot be in the future.';
    if (e > now) return 'End date cannot be in the future.';
    if (s >= e)  return 'Start date must be before end date.';
    if ((e - s) / (1000 * 60 * 60 * 24) > 730) return 'Date range cannot exceed 2 years.';
    return '';
  };

  const handleStartDateChange = (val) => {
    const r = { ...dateRange, startDate: val };
    setDateRange(r);
    setDateError(validateDates(val, r.endDate));
  };

  const handleEndDateChange = (val) => {
    const r = { ...dateRange, endDate: val };
    setDateRange(r);
    setDateError(validateDates(r.startDate, val));
  };

  /* ── calc helpers ── */
  const calcInventory = (stats, coils, pr) => ({
    totalCoils:             stats?.totalCoils || 0,
    availableCoils:         stats?.availableCoils || 0,
    inUseCoils:             stats?.inUseCoils || 0,
    depletedCoils:          stats?.depletedCoils || 0,
    totalAvailableMaterial: safeNum(stats?.totalAvailableMaterialLength || 0),
    lowStockCoils:          coils.filter(c => {
      const r = safeNum(c.remainingLength), o = safeNum(c.originalLength);
      return o > 0 && r / o < 0.2;
    }).length,
    totalProduction:        safeNum(pr.totalSheetsProduced),
    totalMaterialConsumed:  safeNum(pr.totalMaterialConsumed),
  });

  const calcProduction = (pr) => ({
    totalProductionRecords: safeNum(pr.totalProductionRecords),
    totalSheetsProduced:    safeNum(pr.totalSheetsProduced),
    totalMaterialUsed:      safeNum(pr.totalMaterialConsumed),
    avgDailyProduction:     safeNum(pr.averageDailyProduction),
    approvedProductions:    safeNum(pr.approvedProductions),
    pendingApprovals:       safeNum(pr.pendingApprovalSheets),
    correctedProductions:   safeNum(pr.correctedProductions),
    topProductions:         pr.topProductions || [],
  });

  /* ── fetch ── */
  const fetchReport = async () => {
    const dateValidErr = validateDates(dateRange.startDate, dateRange.endDate);
    if (dateValidErr) { setError(dateValidErr); return; }

    setLoading(true); setError('');
    try {
      const s    = new Date(dateRange.startDate);
      const e    = new Date(dateRange.endDate);
      const safe = (r) => Array.isArray(r) ? r : [];

      const [invStatsR, allCoilsR, prodReportR] = await Promise.all([
        inventoryApiService.getInventoryStatistics(token),
        inventoryApiService.getAllCoils(token),
        inventoryApiService.getProductionPerformanceReport(token, s.toISOString(), e.toISOString()),
      ]);

      const allCoils   = safe(allCoilsR);
      const prodReport = prodReportR || {};

      setReportData({
        reportGeneratedAt:   new Date().toISOString(),
        generatedBy:         `${user.firstName} ${user.lastName}`,
        dateRangeStart:      s.toISOString(),
        dateRangeEnd:        e.toISOString(),
        invM:                calcInventory(invStatsR, allCoils, prodReport),
        prodM:               calcProduction(prodReport),
        allCoils,
        productionsInPeriod: prodReport.topProductions || [],
      });
    } catch (err) {
      setError('Failed to generate report: ' + (err.message || 'Unknown error'));
    } finally { setLoading(false); }
  };

  /* ── PDF export ── */
  const generatePDF = async () => {
    if (!reportData || !reportRef.current) return;
    setGenerating(true);
    try {
      await html2pdf().set({
        margin:      [0, 0, 0, 0],
        filename:    `Inventory_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
        image:       { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF:       { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak:   { mode: ['css', 'legacy'], avoid: ['.adm-section', 'table', '.adm-signature-footer-block'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  /* ── render helpers ── */
  const SectionHead = ({ title }) => (
    <div className="adm-section-heading"><h3>{title}</h3></div>
  );

  /**
   * T — Table with automatic # row-numbering column
   */
  const T = ({ title, cols, rows, foot, noRA }) => (
    <div>
      {title && <div className="adm-table-box-title">{title}</div>}
      <table className={`adm-table${noRA ? ' no-ra' : ''}`}>
        <thead>
          <tr>
            <th className="adm-num-col">#</th>
            {cols.map((c, i) => <th key={i}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="adm-num-col" />
              <td colSpan={cols.length} style={{ textAlign: 'center', color: '#6b7280', padding: '12px' }}>
                No records found in this period
              </td>
            </tr>
          ) : (
            rows.map((row, ri) => (
              <tr key={ri}>
                <td className="adm-num-col">{ri + 1}</td>
                {row.map((cell, ci) => <td key={ci}>{cell}</td>)}
              </tr>
            ))
          )}
        </tbody>
        {foot && (
          <tfoot>
            <tr>
              <td className="adm-num-col" />
              {foot.map((c, i) => <td key={i}>{c}</td>)}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );

  const Grid2 = ({ left, right }) => (
    <div className="adm-grid-2">
      <T {...left} />
      <T {...right} />
    </div>
  );

  const nowISO = new Date().toISOString().slice(0, 16);

  return (
    <div className="space-y-6">
      <style>{PRINT_STYLE}</style>

      {/* Error banner */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start justify-between gap-2">
          <span className="flex-1 break-words">{error}</span>
          <button onClick={() => setError('')}><X className="w-5 h-5" /></button>
        </div>
      )}

      {/* Controls */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Report Configuration</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input
              type="datetime-local"
              value={dateRange.startDate}
              max={nowISO}
              disabled={loading}
              onChange={e => handleStartDateChange(e.target.value)}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm ${
                dateError ? 'border-red-400 bg-red-50' : 'border-gray-300'
              }`}
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input
              type="datetime-local"
              value={dateRange.endDate}
              max={nowISO}
              disabled={loading}
              onChange={e => handleEndDateChange(e.target.value)}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm ${
                dateError ? 'border-red-400 bg-red-50' : 'border-gray-300'
              }`}
            />
          </div>

          {/* Actions */}
          <div className="flex items-end gap-2">
            <button
              onClick={fetchReport}
              disabled={loading || !!dateError}
              className="flex-1 bg-green-700 hover:bg-green-800 text-white px-6 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium text-sm"
            >
              {loading
                ? <><Loader className="w-5 h-5 animate-spin" /><span>Generating…</span></>
                : <><BarChart3 className="w-5 h-5" /><span>Generate</span></>}
            </button>
            {reportData && (
              <button
                onClick={generatePDF}
                disabled={generating}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium text-sm"
              >
                {generating ? <Loader className="w-5 h-5 animate-spin" /> : <><Download className="w-5 h-5" /><span>PDF</span></>}
              </button>
            )}
          </div>
        </div>

        {/* Inline date validation error */}
        {dateError && (
          <div className="mt-3 flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{dateError}</span>
          </div>
        )}
      </div>

      {/* ══════════════════ PDF DOCUMENT ══════════════════ */}
      {reportData && (() => {
        let n = 0;
        const N = () => { n++; return n; };

        return (
          <div ref={reportRef} className="adm-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

            {/* HEADER */}
            <div className="adm-header">
              <div className="adm-header-top">
                <div className="adm-header-logo">
                  <img src="/logo.png" alt="Madras Materials Logo" crossOrigin="anonymous" />
                </div>
                <div className="adm-header-center">
                  <div className="adm-header-title">Inventory Report</div>
                  <div className="adm-header-subtitle">Inventory Entries &amp; Production Overview</div>
                </div>
                <div className="adm-header-period">
                  <div className="adm-header-period-label">Report Period</div>
                  <div className="adm-header-period-value">{formatDate(reportData.dateRangeStart)}</div>
                  <div className="adm-header-period-sep">—</div>
                  <div className="adm-header-period-value">{formatDate(reportData.dateRangeEnd)}</div>
                </div>
              </div>
              <div className="adm-header-meta">
                {[
                  { lbl: 'Period Start',  val: formatDate(reportData.dateRangeStart) },
                  { lbl: 'Period End',    val: formatDate(reportData.dateRangeEnd) },
                  { lbl: 'Generated By', val: reportData.generatedBy },
                  { lbl: 'Generated At', val: formatDateTime(reportData.reportGeneratedAt) },
                ].map((c, i) => (
                  <div key={i} className="adm-header-meta-cell">
                    <div className="lbl">{c.lbl}</div>
                    <div className="val">{c.val}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* SECTION 1 — Productions in Period */}
            <div className="adm-section">
              <SectionHead title={`${N()}. Productions in Selected Period`} />
              <T
                noRA
                cols={['Production No.', 'Sheets Produced', 'Material Used (m)', 'Produced By', 'Date']}
                rows={
                  (reportData.productionsInPeriod || []).map(p => [
                    p.productionNumber || '—',
                    p.sheetsProduced   != null ? p.sheetsProduced : '—',
                    p.materialUsed     != null ? fmt(p.materialUsed, 2) : '—',
                    p.producedBy       || '—',
                    p.productionDate   ? new Date(p.productionDate).toLocaleDateString() : '—',
                  ])
                }
                foot={['Total Productions in Period', (reportData.productionsInPeriod || []).length, '', '', '']}
              />
            </div>

            {/* SECTION 2 — Coil Details (no Coil Number; Remaining before Status) */}
            <div className="adm-section">
              <SectionHead title={`${N()}. Coil Details`} />
              <T
                noRA
                cols={['Color', 'Width', 'Type', 'BG', 'Remaining (m)', 'Status']}
                rows={
                  (reportData.allCoils || []).slice(0, 50).map(c => {
                    const status    = c.status || '—';
                    const remaining = status === 'DEPLETED'
                      ? '0'
                      : c.remainingLength != null ? String(c.remainingLength) : '—';
                    return [
                      c.color || '—',
                      c.width ? `${c.width} cm` : '—',
                      c.type  || '—',
                      c.bg    || '—',
                      remaining,
                      status,
                    ];
                  })
                }
                foot={['Total Coils Shown', Math.min((reportData.allCoils || []).length, 50), '', '', '', '']}
              />
            </div>

            {/* SIGNATURE + FOOTER */}
            <div className="adm-signature-footer-block">
              <div className="adm-signature-grid">
                <div className="adm-signature-box">
                  <div className="adm-signature-box-title">Prepared By</div>
                  <span className="adm-signature-line" />
                  <div className="adm-signature-label">Signature</div>
                  <div className="adm-signature-role">Stock Manager</div>
                  <div className="adm-signature-date-row">
                    <span className="adm-signature-date-label">Date:</span>
                    <span className="adm-signature-date-line" />
                  </div>
                </div>
                <div className="adm-signature-box">
                  <div className="adm-signature-box-title">Approved By</div>
                  <span className="adm-signature-line" />
                  <div className="adm-signature-label">Signature</div>
                  <div className="adm-signature-role">Director of Operations</div>
                  <div className="adm-signature-date-row">
                    <span className="adm-signature-date-label">Date:</span>
                    <span className="adm-signature-date-line" />
                  </div>
                </div>
              </div>
            </div>

          </div>
        );
      })()}

      {/* Empty state */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No report generated yet</p>
          <p className="text-gray-400 text-sm">Select a date range and click "Generate" to view your inventory report</p>
        </div>
      )}
    </div>
  );
};

/* ─────────────────────────────────────────────
   MAIN PAGE — tabs
───────────────────────────────────────────── */
const InventoryReport = () => {
  const [activeTab, setActiveTab] = useState('report');

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Reports &amp; Analytics</h1>
          <p className="text-gray-600 mt-1">Comprehensive inventory analysis and forecasting</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-1">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('report')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium ${
              activeTab === 'report'
                ? 'bg-green-700 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <FileText className="w-5 h-5" />
            <span className="hidden sm:inline">Inventory Report</span>
            <span className="sm:hidden">Report</span>
          </button>
          <button
            onClick={() => setActiveTab('forecast')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-lg transition-all font-medium ${
              activeTab === 'forecast'
                ? 'bg-green-700 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <TrendingUp className="w-5 h-5" />
            <span className="hidden sm:inline">Forecast &amp; Predictions</span>
            <span className="sm:hidden">Forecast</span>
          </button>
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'report'   && <InventoryReportContent />}
        {activeTab === 'forecast' && <InventoryForecast />}
      </div>
    </div>
  );
};

export default InventoryReport;