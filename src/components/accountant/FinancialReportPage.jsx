import React, { useState, useEffect, useRef } from 'react';
import {
  FileText, Download, RefreshCw, AlertCircle, CheckCircle,
  Filter, ChevronDown, ChevronUp, Activity, Loader, X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import html2pdf from 'html2pdf.js';

/* ─────────────────────────────────────────────
   PDF STYLES — mirrors Receptionist & Admin Reports
───────────────────────────────────────────── */
const PRINT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .fin-pdf * { box-sizing: border-box; }
  .fin-pdf {
    font-family: 'Inter', Arial, sans-serif;
    font-size: 12px;
    color: #1a1a1a;
    background: #fff;
  }

  /* ── HEADER ── */
  .fin-header {
    background: #fff;
    padding: 36px 48px 28px;
    border-bottom: 3px solid #16a34a;
  }
  .fin-header-top {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 24px;
    margin-bottom: 20px;
  }
  .fin-header-logo {
    display: flex;
    align-items: center;
    justify-content: flex-start;
  }
  .fin-header-logo img {
    height: 64px;
    width: auto;
    object-fit: contain;
  }
  .fin-header-center { text-align: center; flex-shrink: 0; }
  .fin-header-title {
    font-size: 24px;
    font-weight: 700;
    color: #14532d;
    margin: 0 0 4px;
    letter-spacing: -0.5px;
    line-height: 1.2;
    white-space: nowrap;
  }
  .fin-header-subtitle {
    font-size: 11px;
    color: #16a34a;
    text-transform: uppercase;
    letter-spacing: 2px;
    font-weight: 500;
    margin: 0;
  }
  .fin-header-period { text-align: right; flex-shrink: 0; }
  .fin-header-period-label {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .fin-header-period-value {
    font-size: 14px;
    font-weight: 700;
    color: #14532d;
    line-height: 1.4;
  }
  .fin-header-period-sep { font-size: 11px; color: #9ca3af; margin: 1px 0; }
  .fin-header-meta {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5;
    border-radius: 8px;
    overflow: hidden;
  }
  .fin-header-meta-cell {
    padding: 10px 14px;
    border-right: 1px solid #d1fae5;
  }
  .fin-header-meta-cell:last-child { border-right: none; }
  .fin-header-meta-cell .lbl {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .fin-header-meta-cell .val {
    font-size: 12px;
    font-weight: 600;
    color: #14532d;
  }

  /* ── SECTIONS ── */
  .fin-section {
    padding: 22px 48px;
    border-bottom: 1px solid #e5e7eb;
  }
  .fin-section-heading {
    display: flex;
    align-items: center;
    margin: 0 0 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid #16a34a;
  }
  .fin-section-heading h3 {
    font-size: 13px;
    font-weight: 700;
    color: #14532d;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }

  /* ── TABLES ── */
  .fin-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    margin-bottom: 16px;
  }
  .fin-table:last-child { margin-bottom: 0; }
  .fin-table thead tr { background: #166534; }
  .fin-table thead th {
    padding: 9px 12px;
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #fff;
  }
  .fin-table thead th:last-child { text-align: right; }
  .fin-table tbody tr:nth-child(odd)  { background: #f0fdf4; }
  .fin-table tbody tr:nth-child(even) { background: #fff; }
  .fin-table tbody td {
    padding: 8px 12px;
    border-bottom: 1px solid #d1fae5;
    color: #1a1a1a;
    vertical-align: middle;
  }
  .fin-table tbody td:first-child { font-weight: 500; }
  .fin-table tbody td:last-child  { text-align: right; font-weight: 600; color: #166534; }
  .fin-table tfoot td {
    padding: 9px 12px;
    background: #14532d;
    font-weight: 700;
    font-size: 12px;
    color: #fff;
  }
  .fin-table tfoot td:last-child { text-align: right; }

  /* red-right for negative/expense tables */
  .fin-table.red-ra tbody td:last-child { color: #991b1b; }
  .fin-table.no-ra tbody td:last-child  { text-align: left; color: #1a1a1a; font-weight: 400; }
  .fin-table.no-ra thead th:last-child  { text-align: left; }
  .fin-table.no-ra tfoot td:last-child  { text-align: left; }

  /* ── TWO-COLUMN GRID ── */
  .fin-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .fin-table-box-title {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #166534;
    margin-bottom: 6px;
    padding-bottom: 5px;
    border-bottom: 1px solid #bbf7d0;
  }

  /* ── INSIGHT / RECOMMENDATION BOXES ── */
  .fin-insight-box {
    padding: 14px 18px;
    border-radius: 6px;
    border-left: 4px solid #2563eb;
    background: #eff6ff;
    margin-bottom: 10px;
  }
  .fin-insight-box.amber {
    border-left-color: #d97706;
    background: #fffbeb;
  }
  .fin-insight-box-title {
    font-size: 11px;
    font-weight: 700;
    color: #1e3a8a;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    margin-bottom: 8px;
  }
  .fin-insight-box.amber .fin-insight-box-title { color: #78350f; }
  .fin-insight-list { margin: 0; padding-left: 16px; }
  .fin-insight-list li {
    font-size: 11px;
    color: #1e40af;
    margin-bottom: 4px;
    line-height: 1.5;
  }
  .fin-insight-box.amber .fin-insight-list li { color: #92400e; }

  /* ── COMPLIANCE CHECKLIST ── */
  .fin-compliance-list { margin: 0; padding: 0; list-style: none; }
  .fin-compliance-list li {
    font-size: 11px;
    color: #166534;
    padding: 5px 0;
    border-bottom: 1px solid #d1fae5;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .fin-compliance-list li:last-child { border-bottom: none; }
  .fin-compliance-check {
    display: inline-block;
    width: 14px;
    height: 14px;
    background: #16a34a;
    border-radius: 50%;
    color: #fff;
    font-size: 9px;
    text-align: center;
    line-height: 14px;
    flex-shrink: 0;
  }

  /* ── SIGNATURE + FOOTER BLOCK ── */
  .fin-signature-footer-block {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .fin-signature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    padding: 28px 48px 24px;
    border-top: 1px solid #e5e7eb;
  }
  .fin-signature-box {
    border: 1px solid #d1fae5;
    border-radius: 8px;
    padding: 20px 24px 16px;
    background: #f9fffe;
  }
  .fin-signature-box-title {
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #14532d;
    text-align: center;
    margin-bottom: 28px;
    padding-bottom: 8px;
    border-bottom: 1px solid #bbf7d0;
  }
  .fin-signature-line {
    border: none;
    border-bottom: 1.5px solid #374151;
    width: 100%;
    margin-bottom: 8px;
    height: 28px;
    display: block;
  }
  .fin-signature-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    text-align: center;
  }
  .fin-signature-role {
    font-size: 10px;
    color: #374151;
    font-weight: 600;
    text-align: center;
    margin-top: 6px;
  }
  .fin-signature-date-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
  }
  .fin-signature-date-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    white-space: nowrap;
  }
  .fin-signature-date-line {
    flex: 1;
    border: none;
    border-bottom: 1.5px solid #374151;
    height: 18px;
    display: block;
  }

  /* ── FOOTER ── */
  .fin-footer {
    background: #14532d;
    color: rgba(255,255,255,0.65);
    padding: 14px 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10px;
  }
  .fin-footer strong { color: #fff; }
`;

/* ─────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────── */
const FinancialReportPage = () => {
  const { token, user } = useAuth();

  const [loading,    setLoading]    = useState(false);
  const [reportData, setReportData] = useState(null);
  const [error,      setError]      = useState('');
  const [success,    setSuccess]    = useState('');
  const [generating, setGenerating] = useState(false);
  const reportRef = useRef(null);

  const [startDate,    setStartDate]    = useState('');
  const [endDate,      setEndDate]      = useState('');
  const [quickFilter,  setQuickFilter]  = useState('THIS_MONTH');

  const [expandedSections, setExpandedSections] = useState({
    profitLoss: true,
    cashFlow:   true,
    receivables: true,
    payables:    true,
  });

  useEffect(() => { applyQuickFilter('THIS_MONTH'); }, []);

  /* ── quick filter ── */
  const applyQuickFilter = (filter) => {
    const now = new Date();
    let start, end;
    switch (filter) {
      case 'THIS_MONTH':
        start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        end   = new Date().toISOString().split('T')[0];
        break;
      case 'LAST_MONTH':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
        end   = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];
        break;
      case 'THIS_QUARTER':
        const q = Math.floor(now.getMonth() / 3);
        start = new Date(now.getFullYear(), q * 3, 1).toISOString().split('T')[0];
        end   = new Date().toISOString().split('T')[0];
        break;
      case 'THIS_YEAR':
        start = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
        end   = new Date().toISOString().split('T')[0];
        break;
      default: return;
    }
    setStartDate(start); setEndDate(end); setQuickFilter(filter);
  };

  /* ── helpers ── */
  const safeNum  = (v) => { const n = parseFloat(v); return isNaN(n) || !isFinite(n) ? 0 : n; };
  const fmtC     = (v) => new Intl.NumberFormat('en-RW', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeNum(v));
  const fmtDate  = (s) => s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const fmtDateS = (s) => s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
  const fmtDT    = (s) => s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';
  const pct      = (n, d) => { const nd = safeNum(d); return nd === 0 ? '0.0' : (safeNum(n) / nd * 100).toFixed(1); };
  const clean    = (s) => (s || '').replace(/[✅📊💰⚠️💡📉📋📝✓✗]/g, '').trim();

  /* ── fetch ── */
  const loadReport = async () => {
    if (!startDate || !endDate) { setError('Please select start and end dates'); return; }
    setLoading(true); setError('');
    try {
      const s = new Date(startDate).toISOString();
      const e = new Date(endDate + 'T23:59:59').toISOString();
      const [cashFlowData, profitLossData, receivablesData, payablesData] = await Promise.all([
        orderApiService.getCashFlowStatement(token, s, e),
        orderApiService.getProfitLossStatement(token, s, e),
        orderApiService.getAllAccountsReceivable(token),
        orderApiService.getAllAccountsPayable(token),
      ]);
      const inRange = (arr) => arr.filter(x => {
        const d = new Date(x.createdAt);
        return d >= new Date(startDate) && d <= new Date(endDate + 'T23:59:59');
      });
      setReportData({
        cashFlow:       cashFlowData,
        profitLoss:     profitLossData,
        receivables:    inRange(receivablesData),
        payables:       inRange(payablesData),
        allReceivables: receivablesData,
        allPayables:    payablesData,
        generatedAt:    new Date().toISOString(),
        generatedBy:    `${user.firstName} ${user.lastName}`,
        periodStart:    startDate,
        periodEnd:      endDate,
      });
      setSuccess('Financial report generated successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to load financial report');
    } finally { setLoading(false); }
  };

  /* ── PDF export ── */
  const generatePDF = async () => {
    if (!reportData || !reportRef.current) return;
    setGenerating(true);
    try {
      await html2pdf().set({
        margin: [0, 0, 0, 0],
        filename: `Financial_Report_${reportData.periodStart}_to_${reportData.periodEnd}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.fin-section', 'table', '.fin-signature-footer-block'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  const toggleSection = (s) => setExpandedSections(p => ({ ...p, [s]: !p[s] }));

  /* ── render helpers ── */
  const SectionHead = ({ title }) => (
    <div className="fin-section-heading"><h3>{title}</h3></div>
  );

  const T = ({ title, cols, rows, foot, noRA, redRA, content }) => {
    // If raw JSX content is passed, just render it directly
    if (content) return <div>{content}</div>;
    // Guard against undefined cols/rows
    const safeCols = cols || [];
    const safeRows = rows || [];
    return (
      <div>
        {title && <div className="fin-table-box-title">{title}</div>}
        <table className={`fin-table${noRA ? ' no-ra' : ''}${redRA ? ' red-ra' : ''}`}>
          <thead><tr>{safeCols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>
            {safeRows.map((row, ri) => (
              <tr key={ri}>{(Array.isArray(row) ? row : []).map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>
            ))}
          </tbody>
          {foot && <tfoot><tr>{foot.map((c, i) => <td key={i}>{c}</td>)}</tr></tfoot>}
        </table>
      </div>
    );
  };

  const Grid2 = ({ left, right }) => (
    <div className="fin-grid-2">
      <T {...left} />
      <T {...right} />
    </div>
  );

  let n = 0;
  const N = () => { n++; return n; };

  /* ── derived values ── */
  const d = reportData;
  const totalOutstandingAR  = d ? d.allReceivables.filter(r => r.status !== 'PAID').reduce((s, r) => s + safeNum(r.balanceDue), 0) : 0;
  const totalOverdueAR      = d ? d.allReceivables.filter(r => r.status === 'OVERDUE').reduce((s, r) => s + safeNum(r.balanceDue), 0) : 0;
  const totalAllAR          = d ? d.allReceivables.reduce((s, r) => s + safeNum(r.totalAmountDue), 0) : 0;
  const totalOutstandingAP  = d ? d.allPayables.filter(p => p.status !== 'PAID').reduce((s, p) => s + safeNum(p.balanceDue), 0) : 0;
  const totalOverdueAP      = d ? d.allPayables.filter(p => p.status === 'OVERDUE').reduce((s, p) => s + safeNum(p.balanceDue), 0) : 0;
  const totalAllAP          = d ? d.allPayables.reduce((s, p) => s + safeNum(p.totalAmountDue), 0) : 0;

  /* ── RENDER ── */
  return (
    <div className="space-y-6">
      <style>{PRINT_STYLE}</style>

      {/* error / success */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start justify-between gap-2">
          <span className="flex-1 break-words">{error}</span>
          <button onClick={() => setError('')}><X className="w-5 h-5" /></button>
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-center gap-2">
          <CheckCircle className="w-5 h-5 flex-shrink-0" /><span>{success}</span>
        </div>
      )}

      {/* Controls */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-gray-500" />
          <h3 className="text-lg font-semibold text-gray-800">Report Configuration</h3>
        </div>

        {/* quick filters */}
        <div className="flex flex-wrap gap-2 mb-4">
          {[
            { label: 'This Month',   value: 'THIS_MONTH' },
            { label: 'Last Month',   value: 'LAST_MONTH' },
            { label: 'This Quarter', value: 'THIS_QUARTER' },
            { label: 'This Year',    value: 'THIS_YEAR' },
          ].map(f => (
            <button key={f.value} onClick={() => applyQuickFilter(f.value)}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                quickFilter === f.value
                  ? 'bg-green-700 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}>
              {f.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input type="date" value={startDate} disabled={loading}
              onChange={e => { setStartDate(e.target.value); setQuickFilter('CUSTOM'); }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input type="date" value={endDate} disabled={loading}
              onChange={e => { setEndDate(e.target.value); setQuickFilter('CUSTOM'); }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
          </div>
          <div className="flex items-end gap-2">
            <button onClick={loadReport} disabled={loading || !startDate || !endDate}
              className="flex-1 bg-green-700 hover:bg-green-800 text-white px-6 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium">
              {loading
                ? <><Loader className="w-5 h-5 animate-spin" /><span>Generating…</span></>
                : <><FileText className="w-5 h-5" /><span>Generate Report</span></>}
            </button>
            {reportData && (
              <button onClick={generatePDF} disabled={generating}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium">
                {generating ? <Loader className="w-5 h-5 animate-spin" /> : <><Download className="w-5 h-5" /><span>PDF</span></>}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ══════════════════ PDF DOCUMENT ══════════════════ */}
      {reportData && (() => { n = 0; return (
        <div ref={reportRef} className="fin-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* ── HEADER ── */}
          <div className="fin-header">
            <div className="fin-header-top">
              <div className="fin-header-logo">
                <img src="/logo.png" alt="Madras Materials Logo" crossOrigin="anonymous" />
              </div>
              <div className="fin-header-center">
                <div className="fin-header-title">Financial Report</div>
                <div className="fin-header-subtitle">P&amp;L · Cash Flow · Receivables · Payables</div>
              </div>
              <div className="fin-header-period">
                <div className="fin-header-period-label">Report Period</div>
                <div className="fin-header-period-value">{fmtDate(reportData.periodStart)}</div>
                <div className="fin-header-period-sep">—</div>
                <div className="fin-header-period-value">{fmtDate(reportData.periodEnd)}</div>
              </div>
            </div>
            <div className="fin-header-meta">
              {[
                { lbl: 'Period Start', val: fmtDate(reportData.periodStart) },
                { lbl: 'Period End',   val: fmtDate(reportData.periodEnd) },
                { lbl: 'Generated By', val: reportData.generatedBy },
                { lbl: 'Generated At', val: fmtDT(reportData.generatedAt) },
              ].map((c, i) => (
                <div key={i} className="fin-header-meta-cell">
                  <div className="lbl">{c.lbl}</div>
                  <div className="val">{c.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── 1. EXECUTIVE SUMMARY ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Executive Summary`} />
            <Grid2
              left={{
                title: 'Financial Overview',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Revenue',       `${fmtC(d.profitLoss.revenue?.totalRevenue)} RWF`],
                  ['Gross Profit',        `${fmtC(d.profitLoss.grossProfit)} RWF`],
                  ['Net Profit',          `${d.profitLoss.netProfit >= 0 ? '+' : ''}${fmtC(d.profitLoss.netProfit)} RWF`],
                  ['Gross Profit Margin', `${safeNum(d.profitLoss.grossProfitMargin).toFixed(1)}%`],
                  ['Net Profit Margin',   `${safeNum(d.profitLoss.netProfitMargin).toFixed(1)}%`],
                ],
              }}
              right={{
                title: 'Cash & Working Capital',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Beginning Cash',         `${fmtC(d.cashFlow.beginningCashBalance)} RWF`],
                  ['Net Cash Flow',           `${d.cashFlow.netCashFlow >= 0 ? '+' : ''}${fmtC(d.cashFlow.netCashFlow)} RWF`],
                  ['Ending Cash Balance',     `${fmtC(d.cashFlow.endingCashBalance)} RWF`],
                  ['Outstanding Receivables', `${fmtC(totalOutstandingAR)} RWF`],
                  ['Outstanding Payables',    `${fmtC(totalOutstandingAP)} RWF`],
                ],
              }}
            />
          </div>

          {/* ── 2. PROFIT & LOSS ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Profit & Loss Statement`} />
            <Grid2
              left={{
                title: 'Revenue Breakdown',
                cols: ['Source', 'Amount (RWF)'],
                rows: [
                  ['Custom Orders',  `${fmtC(d.profitLoss.revenue?.customOrderRevenue)} (${safeNum(d.profitLoss.revenue?.customOrderPercentage).toFixed(1)}%)`],
                  ['Direct Sales',   `${fmtC(d.profitLoss.revenue?.directSalesRevenue)} (${safeNum(d.profitLoss.revenue?.directSalesPercentage).toFixed(1)}%)`],
                  ['Online Orders',  `${fmtC(d.profitLoss.revenue?.onlineOrderRevenue)} (${safeNum(d.profitLoss.revenue?.onlineOrderPercentage).toFixed(1)}%)`],
                ],
                foot: ['Total Revenue', `${fmtC(d.profitLoss.revenue?.totalRevenue)} RWF`],
              }}
              right={{
                title: 'Cost of Goods Sold',
                cols: ['Item', 'Amount (RWF)'],
                rows: [
                  ['Raw Materials',        fmtC(d.profitLoss.costOfGoodsSold?.rawMaterialCosts)],
                  ['Direct Labor',         fmtC(d.profitLoss.costOfGoodsSold?.directLaborCosts)],
                  ['Production Overhead',  fmtC(d.profitLoss.costOfGoodsSold?.productionSupplies)],
                ],
                foot: ['Total COGS', `${fmtC(d.profitLoss.costOfGoodsSold?.totalCOGS)} RWF`],
              }}
            />
            <div style={{ marginTop: 12 }}>
              <Grid2
                left={{
                  title: 'Operating Expenses',
                  cols: ['Category', 'Amount (RWF)'],
                  rows: [
                    ['Personnel',         fmtC(d.profitLoss.operatingExpenses?.totalPersonnelExpenses)],
                    ['Administrative',    fmtC(d.profitLoss.operatingExpenses?.totalAdministrativeExpenses)],
                    ['Selling & Marketing', fmtC(d.profitLoss.operatingExpenses?.totalSellingExpenses)],
                    ['Other',             fmtC(d.profitLoss.operatingExpenses?.totalOtherExpenses)],
                  ],
                  foot: ['Total OpEx', `${fmtC(d.profitLoss.operatingExpenses?.totalOperatingExpenses)} RWF`],
                }}
                right={{
                  title: 'Profitability Summary',
                  cols: ['Metric', 'Value'],
                  rows: [
                    ['Total Revenue',     `${fmtC(d.profitLoss.revenue?.totalRevenue)} RWF`],
                    ['Total COGS',        `${fmtC(d.profitLoss.costOfGoodsSold?.totalCOGS)} RWF`],
                    ['Gross Profit',      `${fmtC(d.profitLoss.grossProfit)} RWF`],
                    ['Total OpEx',        `${fmtC(d.profitLoss.operatingExpenses?.totalOperatingExpenses)} RWF`],
                    ['Net Profit',        `${d.profitLoss.netProfit >= 0 ? '+' : ''}${fmtC(d.profitLoss.netProfit)} RWF`],
                  ],
                  foot: ['Net Margin', `${safeNum(d.profitLoss.netProfitMargin).toFixed(1)}%`],
                }}
              />
            </div>
          </div>

          {/* ── 3. CASH FLOW ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Cash Flow Statement`} />
            <Grid2
              left={{
                title: 'Cash Inflows',
                cols: ['Source', 'Amount (RWF)'],
                rows: [
                  ['Custom Orders',  fmtC(d.cashFlow.cashInflows?.cashFromOrders)],
                  ['Direct Sales',   fmtC(d.cashFlow.cashInflows?.cashFromSales)],
                  ['Online Orders',  fmtC(d.cashFlow.cashInflows?.cashFromClientOrders)],
                ],
                foot: ['Total Cash Inflow', `${fmtC(d.cashFlow.cashInflows?.totalCashInflow)} RWF`],
              }}
              right={{
                title: 'Cash Outflows',
                cols: ['Item', 'Amount (RWF)'],
                rows: [
                  ['Operating Expenses', fmtC(d.cashFlow.cashOutflows?.totalOperatingExpenses)],
                  ['Supplier Payments',  fmtC(d.cashFlow.cashOutflows?.totalSupplierPayments)],
                  ['Payroll',            fmtC(d.cashFlow.cashOutflows?.totalPayrollPayments)],
                ],
                foot: ['Total Cash Outflow', `${fmtC(d.cashFlow.cashOutflows?.totalCashOutflow)} RWF`],
              }}
            />
            <div style={{ marginTop: 12 }}>
              <T
                title="Cash Position Summary"
                cols={['Metric', 'Value']}
                rows={[
                  ['Beginning Cash Balance', `${fmtC(d.cashFlow.beginningCashBalance)} RWF`],
                  ['Total Cash Inflow',      `${fmtC(d.cashFlow.cashInflows?.totalCashInflow)} RWF`],
                  ['Total Cash Outflow',     `${fmtC(d.cashFlow.cashOutflows?.totalCashOutflow)} RWF`],
                  ['Net Cash Flow',          `${d.cashFlow.netCashFlow >= 0 ? '+' : ''}${fmtC(d.cashFlow.netCashFlow)} RWF`],
                ]}
                foot={['Ending Cash Balance', `${fmtC(d.cashFlow.endingCashBalance)} RWF`]}
              />
            </div>
          </div>

          {/* ── 4. ACCOUNTS RECEIVABLE ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Accounts Receivable`} />
            <Grid2
              left={{
                title: 'Receivables Overview',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Receivables',    `${fmtC(totalAllAR)} RWF`],
                  ['Outstanding',          `${fmtC(totalOutstandingAR)} RWF`],
                  ['Overdue',              `${fmtC(totalOverdueAR)} RWF`],
                  ['Overdue Accounts',     `${d.allReceivables.filter(r => r.status === 'OVERDUE').length}`],
                ],
                foot: ['Collection Rate', `${pct(totalAllAR - totalOutstandingAR, totalAllAR)}%`],
              }}
              right={{
                title: 'AR Status Breakdown',
                cols: ['Status', 'Count', 'Amount (RWF)'],
                rows: [
                  ['Paid',         d.allReceivables.filter(r => r.status === 'PAID').length,         fmtC(d.allReceivables.filter(r => r.status === 'PAID').reduce((s, r) => s + safeNum(r.totalAmountDue), 0))],
                  ['Pending',      d.allReceivables.filter(r => r.status === 'PENDING').length,      fmtC(d.allReceivables.filter(r => r.status === 'PENDING').reduce((s, r) => s + safeNum(r.balanceDue), 0))],
                  ['Partial Paid', d.allReceivables.filter(r => r.status === 'PARTIAL_PAID').length, fmtC(d.allReceivables.filter(r => r.status === 'PARTIAL_PAID').reduce((s, r) => s + safeNum(r.balanceDue), 0))],
                  ['Overdue',      d.allReceivables.filter(r => r.status === 'OVERDUE').length,      fmtC(totalOverdueAR)],
                ],
                noRA: true,
              }}
            />
            {/* Outstanding AR table */}
            {d.allReceivables.filter(r => r.status !== 'PAID').length > 0 && (
              <div style={{ marginTop: 12 }}>
                <T
                  title="Outstanding Receivables (Top 10)"
                  noRA
                  cols={['Account #', 'Customer', 'Balance (RWF)', 'Due Date', 'Status', 'Days Overdue']}
                  rows={d.allReceivables
                    .filter(r => r.status !== 'PAID')
                    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                    .slice(0, 10)
                    .map(r => [r.accountNumber, r.customerName, fmtC(r.balanceDue), fmtDateS(r.dueDate), r.status, r.daysOverdue || 0])}
                />
              </div>
            )}
          </div>

          {/* ── 5. ACCOUNTS PAYABLE ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Accounts Payable`} />
            <Grid2
              left={{
                title: 'Payables Overview',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Payables',    `${fmtC(totalAllAP)} RWF`],
                  ['Outstanding',       `${fmtC(totalOutstandingAP)} RWF`],
                  ['Overdue',           `${fmtC(totalOverdueAP)} RWF`],
                  ['Overdue Payments',  `${d.allPayables.filter(p => p.status === 'OVERDUE').length}`],
                ],
                foot: ['Payment Rate', `${pct(totalAllAP - totalOutstandingAP, totalAllAP)}%`],
              }}
              right={{
                title: 'AP Status Breakdown',
                cols: ['Status', 'Count', 'Amount (RWF)'],
                rows: [
                  ['Paid',         d.allPayables.filter(p => p.status === 'PAID').length,         fmtC(d.allPayables.filter(p => p.status === 'PAID').reduce((s, p) => s + safeNum(p.totalAmountDue), 0))],
                  ['Pending',      d.allPayables.filter(p => p.status === 'PENDING').length,      fmtC(d.allPayables.filter(p => p.status === 'PENDING').reduce((s, p) => s + safeNum(p.balanceDue), 0))],
                  ['Partial Paid', d.allPayables.filter(p => p.status === 'PARTIAL_PAID').length, fmtC(d.allPayables.filter(p => p.status === 'PARTIAL_PAID').reduce((s, p) => s + safeNum(p.balanceDue), 0))],
                  ['Overdue',      d.allPayables.filter(p => p.status === 'OVERDUE').length,      fmtC(totalOverdueAP)],
                ],
                noRA: true,
              }}
            />
            {d.allPayables.filter(p => p.status !== 'PAID').length > 0 && (
              <div style={{ marginTop: 12 }}>
                <T
                  title="Outstanding Payables (Top 10)"
                  noRA
                  cols={['Account #', 'Vendor', 'Balance (RWF)', 'Due Date', 'Status', 'Days Overdue']}
                  rows={d.allPayables
                    .filter(p => p.status !== 'PAID')
                    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                    .slice(0, 10)
                    .map(p => [p.accountNumber, p.vendorName, fmtC(p.balanceDue), fmtDateS(p.dueDate), p.status, p.daysOverdue || 0])}
                />
              </div>
            )}
          </div>

          {/* ── 7. COMPLIANCE & RECOMMENDATIONS ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Compliance & Recommendations`} />
            <div className="fin-grid-2">
              {/* Left — compliance checklist */}
              <div>
                <div className="fin-table-box-title">Compliance Checklist</div>
                <ul className="fin-compliance-list">
                  {[
                    'All financial transactions are recorded and auditable',
                    'Revenue recognition follows accrual accounting principles',
                    'Expense tracking categorized per accounting standards',
                    'Cash flow statement follows direct method',
                    'All receivables and payables tracked with aging analysis',
                  ].map((item, i) => (
                    <li key={i}><span className="fin-compliance-check">✓</span>{item}</li>
                  ))}
                </ul>
              </div>
              {/* Right — recommendations or empty */}
              <div>
                {d.profitLoss.recommendations?.length > 0 ? (
                  <>
                    <div className="fin-table-box-title">Recommendations</div>
                    <ul className="fin-insight-list" style={{ paddingLeft: 16 }}>
                      {d.profitLoss.recommendations.slice(0, 5).map((r, i) => (
                        <li key={i} style={{ color: '#92400e' }}>{clean(r)}</li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <>
                    <div className="fin-table-box-title">Recommendations</div>
                    <p style={{ fontSize: 11, color: '#6b7280', marginTop: 8 }}>
                      All financial indicators are within acceptable parameters. No critical recommendations at this time.
                    </p>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* ── SIGNATURE + FOOTER (never split) ── */}
          <div className="fin-signature-footer-block">
            <div className="fin-signature-grid">
              <div className="fin-signature-box">
                <div className="fin-signature-box-title">Prepared By</div>
                <span className="fin-signature-line" />
                <div className="fin-signature-label">Signature</div>
                <div className="fin-signature-role">Accountant</div>
                <div className="fin-signature-date-row">
                  <span className="fin-signature-date-label">Date:</span>
                  <span className="fin-signature-date-line" />
                </div>
              </div>
              <div className="fin-signature-box">
                <div className="fin-signature-box-title">Approved By</div>
                <span className="fin-signature-line" />
                <div className="fin-signature-label">Signature</div>
                <div className="fin-signature-role">Director of Finance</div>
                <div className="fin-signature-date-row">
                  <span className="fin-signature-date-label">Date:</span>
                  <span className="fin-signature-date-line" />
                </div>
              </div>
            </div>
          </div>

        </div>
      ); })()}

      {/* ── On-screen collapsible panels (non-PDF view) ── */}
      {reportData && (
        <div className="space-y-4">

          {/* P&L collapsible */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <button onClick={() => toggleSection('profitLoss')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-gray-600" />
                <span className="text-base font-semibold text-gray-800">Profit &amp; Loss Detail</span>
              </div>
              {expandedSections.profitLoss ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
            </button>
            {expandedSections.profitLoss && (
              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-green-50 rounded-lg p-4 border border-green-100">
                  <p className="text-xs text-gray-500 mb-1">Total Revenue</p>
                  <p className="text-xl font-bold text-green-700">{fmtC(d.profitLoss.revenue?.totalRevenue)} RWF</p>
                </div>
                <div className="bg-red-50 rounded-lg p-4 border border-red-100">
                  <p className="text-xs text-gray-500 mb-1">Total Costs</p>
                  <p className="text-xl font-bold text-red-700">
                    {fmtC(safeNum(d.profitLoss.costOfGoodsSold?.totalCOGS) + safeNum(d.profitLoss.operatingExpenses?.totalOperatingExpenses))} RWF
                  </p>
                </div>
                <div className={`${d.profitLoss.netProfit >= 0 ? 'bg-green-50 border-green-100' : 'bg-red-50 border-red-100'} rounded-lg p-4 border`}>
                  <p className="text-xs text-gray-500 mb-1">Net Profit</p>
                  <p className={`text-xl font-bold ${d.profitLoss.netProfit >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                    {d.profitLoss.netProfit >= 0 ? '+' : ''}{fmtC(d.profitLoss.netProfit)} RWF
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Cash Flow collapsible */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <button onClick={() => toggleSection('cashFlow')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 text-gray-600" />
                <span className="text-base font-semibold text-gray-800">Cash Flow Summary</span>
              </div>
              {expandedSections.cashFlow ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
            </button>
            {expandedSections.cashFlow && (
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-green-50 rounded-lg p-4 border border-green-100">
                  <p className="text-xs text-gray-500 mb-1">Total Cash Inflow</p>
                  <p className="text-xl font-bold text-green-700">+{fmtC(d.cashFlow.cashInflows?.totalCashInflow)} RWF</p>
                </div>
                <div className="bg-red-50 rounded-lg p-4 border border-red-100">
                  <p className="text-xs text-gray-500 mb-1">Total Cash Outflow</p>
                  <p className="text-xl font-bold text-red-700">-{fmtC(d.cashFlow.cashOutflows?.totalCashOutflow)} RWF</p>
                </div>
              </div>
            )}
          </div>

          {/* Compliance note */}
          <div className="bg-amber-50 border-l-4 border-amber-500 rounded-lg p-5">
            <h3 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600" /> Compliance &amp; Audit Notes
            </h3>
            <ul className="space-y-1.5 text-sm text-gray-700">
              {[
                'All financial transactions are recorded and auditable',
                'Revenue recognition follows accrual accounting principles',
                'Expense tracking categorized per accounting standards',
                'Cash flow statement follows direct method',
                'All receivables and payables are tracked with aging analysis',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

        </div>
      )}

      {/* Empty state */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No report generated yet</p>
          <p className="text-gray-400 text-sm">Select a reporting period and click "Generate Report" to view comprehensive financial data</p>
        </div>
      )}
    </div>
  );
};

export default FinancialReportPage;