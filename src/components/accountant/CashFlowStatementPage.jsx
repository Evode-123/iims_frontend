import React, { useState, useEffect, useRef } from 'react';
import {
  FileText, Download, Loader, X, CheckCircle,
  Filter, ChevronDown, ChevronUp, TrendingUp, TrendingDown,
  ArrowUpRight, ArrowDownRight, Minus
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import html2pdf from 'html2pdf.js';

/* ─────────────────────────────────────────────
   PDF STYLES — mirrors Receptionist / Admin Reports
───────────────────────────────────────────── */
const PRINT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .cf-pdf * { box-sizing: border-box; }
  .cf-pdf {
    font-family: 'Inter', Arial, sans-serif;
    font-size: 12px;
    color: #1a1a1a;
    background: #fff;
  }

  /* ── HEADER ── */
  .cf-header {
    background: #fff;
    padding: 36px 48px 28px;
    border-bottom: 3px solid #16a34a;
  }
  .cf-header-top {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 24px;
    margin-bottom: 20px;
  }
  .cf-header-logo { display: flex; align-items: center; justify-content: flex-start; }
  .cf-header-logo img { height: 64px; width: auto; object-fit: contain; }
  .cf-header-center { text-align: center; flex-shrink: 0; }
  .cf-header-title {
    font-size: 24px; font-weight: 700; color: #14532d;
    margin: 0 0 4px; letter-spacing: -0.5px; line-height: 1.2; white-space: nowrap;
  }
  .cf-header-subtitle {
    font-size: 11px; color: #16a34a; text-transform: uppercase;
    letter-spacing: 2px; font-weight: 500; margin: 0;
  }
  .cf-header-period { text-align: right; flex-shrink: 0; }
  .cf-header-period-label { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 3px; }
  .cf-header-period-value { font-size: 14px; font-weight: 700; color: #14532d; line-height: 1.4; }
  .cf-header-period-sep { font-size: 11px; color: #9ca3af; margin: 1px 0; }
  .cf-header-meta {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5; border-radius: 8px; overflow: hidden;
  }
  .cf-header-meta-cell { padding: 10px 14px; border-right: 1px solid #d1fae5; }
  .cf-header-meta-cell:last-child { border-right: none; }
  .cf-header-meta-cell .lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 3px; }
  .cf-header-meta-cell .val { font-size: 12px; font-weight: 600; color: #14532d; }

  /* ── SECTIONS ── */
  .cf-section { padding: 22px 48px; border-bottom: 1px solid #e5e7eb; }
  .cf-section-heading {
    display: flex; align-items: center; margin: 0 0 14px;
    padding-bottom: 8px; border-bottom: 2px solid #16a34a;
  }
  .cf-section-heading h3 {
    font-size: 13px; font-weight: 700; color: #14532d;
    margin: 0; text-transform: uppercase; letter-spacing: 0.8px;
  }

  /* ── TABLES ── */
  .cf-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
  .cf-table:last-child { margin-bottom: 0; }
  .cf-table thead tr { background: #166534; }
  .cf-table thead th {
    padding: 9px 12px; text-align: left;
    font-size: 10px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 1px; color: #fff;
  }
  .cf-table thead th:last-child { text-align: right; }
  .cf-table tbody tr:nth-child(odd)  { background: #f0fdf4; }
  .cf-table tbody tr:nth-child(even) { background: #fff; }
  .cf-table tbody td { padding: 8px 12px; border-bottom: 1px solid #d1fae5; color: #1a1a1a; vertical-align: middle; }
  .cf-table tbody td:first-child { font-weight: 500; }
  .cf-table tbody td:last-child  { text-align: right; font-weight: 600; color: #166534; }
  .cf-table tfoot td { padding: 9px 12px; background: #14532d; font-weight: 700; font-size: 12px; color: #fff; }
  .cf-table tfoot td:last-child { text-align: right; }
  .cf-table.no-ra tbody td:last-child { text-align: left; color: #1a1a1a; font-weight: 400; }
  .cf-table.no-ra thead th:last-child { text-align: left; }
  .cf-table.red-last tbody td:last-child { color: #991b1b; }

  /* ── TWO-COLUMN GRID ── */
  .cf-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .cf-table-box-title {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1px; color: #166534; margin-bottom: 6px;
    padding-bottom: 5px; border-bottom: 1px solid #bbf7d0;
  }

  /* ── INSIGHT BOXES ── */
  .cf-insight-box {
    padding: 14px 18px; border-radius: 6px;
    border-left: 4px solid #2563eb; background: #eff6ff; margin-bottom: 10px;
  }
  .cf-insight-box.amber { border-left-color: #d97706; background: #fffbeb; }
  .cf-insight-box-title {
    font-size: 11px; font-weight: 700; color: #1e3a8a;
    text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;
  }
  .cf-insight-box.amber .cf-insight-box-title { color: #78350f; }
  .cf-insight-list { margin: 0; padding-left: 16px; }
  .cf-insight-list li { font-size: 11px; color: #1e40af; margin-bottom: 4px; line-height: 1.5; }
  .cf-insight-box.amber .cf-insight-list li { color: #92400e; }

  /* ── SIGNATURE + FOOTER ── */
  .cf-signature-footer-block { page-break-inside: avoid; break-inside: avoid; }
  .cf-signature-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 32px;
    padding: 28px 48px 24px; border-top: 1px solid #e5e7eb;
  }
  .cf-signature-box {
    border: 1px solid #d1fae5; border-radius: 8px;
    padding: 20px 24px 16px; background: #f9fffe;
  }
  .cf-signature-box-title {
    font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1.5px; color: #14532d; text-align: center;
    margin-bottom: 28px; padding-bottom: 8px; border-bottom: 1px solid #bbf7d0;
  }
  .cf-signature-line {
    border: none; border-bottom: 1.5px solid #374151;
    width: 100%; margin-bottom: 8px; height: 28px; display: block;
  }
  .cf-signature-label { font-size: 10px; color: #6b7280; font-weight: 500; text-align: center; }
  .cf-signature-role { font-size: 10px; color: #374151; font-weight: 600; text-align: center; margin-top: 6px; }
  .cf-signature-date-row { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
  .cf-signature-date-label { font-size: 10px; color: #6b7280; font-weight: 500; white-space: nowrap; }
  .cf-signature-date-line { flex: 1; border: none; border-bottom: 1.5px solid #374151; height: 18px; display: block; }

  /* ── FOOTER ── */
  .cf-footer {
    background: #14532d; color: rgba(255,255,255,0.65);
    padding: 14px 48px; display: flex; align-items: center; justify-content: space-between; font-size: 10px;
  }
  .cf-footer strong { color: #fff; }
`;

const CashFlowStatementPage = () => {
  const { token, user } = useAuth();

  const [loading,    setLoading]    = useState(false);
  const [cashFlowData, setCashFlowData] = useState(null);
  const [error,      setError]      = useState('');
  const [success,    setSuccess]    = useState('');
  const [generating, setGenerating] = useState(false);
  const reportRef = useRef(null);

  const [startDate,   setStartDate]   = useState('');
  const [endDate,     setEndDate]     = useState('');
  const [quickFilter, setQuickFilter] = useState('THIS_MONTH');

  const [expanded, setExpanded] = useState({ inflows: true, outflows: true, daily: false });

  useEffect(() => { applyQuickFilter('THIS_MONTH'); }, []);

  /* ── quick filter ── */
  const applyQuickFilter = (filter) => {
    const now = new Date();
    let start, end;
    switch (filter) {
      case 'TODAY':
        start = end = now.toISOString().split('T')[0]; break;
      case 'THIS_WEEK':
        const ws = new Date(now); ws.setDate(now.getDate() - now.getDay());
        start = ws.toISOString().split('T')[0];
        end   = new Date().toISOString().split('T')[0]; break;
      case 'THIS_MONTH':
        start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        end   = new Date().toISOString().split('T')[0]; break;
      case 'LAST_MONTH':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString().split('T')[0];
        end   = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0]; break;
      case 'THIS_QUARTER':
        const q = Math.floor(now.getMonth() / 3);
        start = new Date(now.getFullYear(), q * 3, 1).toISOString().split('T')[0];
        end   = new Date().toISOString().split('T')[0]; break;
      case 'THIS_YEAR':
        start = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
        end   = new Date().toISOString().split('T')[0]; break;
      default: return;
    }
    setStartDate(start); setEndDate(end); setQuickFilter(filter);
  };

  /* ── helpers ── */
  const safeNum = (v) => { const n = parseFloat(v); return isNaN(n) || !isFinite(n) ? 0 : n; };
  const fmtC  = (v) => new Intl.NumberFormat('en-RW', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeNum(v));
  const fmtDate  = (s) => s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const fmtDateS = (s) => s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
  const fmtDT    = (s) => s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';
  const clean    = (s) => (s || '').replace(/[✅📊💰⚠️💡📉📋📝✓✗🔴🟢]/g, '').trim();

  /* ── fetch ── */
  const loadStatement = async () => {
    if (!startDate || !endDate) { setError('Please select start and end dates'); return; }
    setLoading(true); setError('');
    try {
      const data = await orderApiService.getCashFlowStatement(
        token,
        new Date(startDate).toISOString(),
        new Date(endDate + 'T23:59:59').toISOString()
      );
      setCashFlowData(data);
      setSuccess('Cash flow statement loaded successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to load cash flow statement');
    } finally { setLoading(false); }
  };

  /* ── PDF export ── */
  const generatePDF = async () => {
    if (!cashFlowData || !reportRef.current) return;
    setGenerating(true);
    try {
      await html2pdf().set({
        margin: [0, 0, 0, 0],
        filename: `Cash_Flow_Statement_${startDate}_to_${endDate}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.cf-section', 'table', '.cf-signature-footer-block'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  const toggle = (k) => setExpanded(p => ({ ...p, [k]: !p[k] }));

  /* ── render helpers ── */
  const SectionHead = ({ title }) => (
    <div className="cf-section-heading"><h3>{title}</h3></div>
  );

  const T = ({ title, cols = [], rows = [], foot, noRA, redLast }) => (
    <div>
      {title && <div className="cf-table-box-title">{title}</div>}
      <table className={`cf-table${noRA ? ' no-ra' : ''}${redLast ? ' red-last' : ''}`}>
        <thead><tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>{(Array.isArray(row) ? row : []).map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>
          ))}
        </tbody>
        {foot && <tfoot><tr>{foot.map((c, i) => <td key={i}>{c}</td>)}</tr></tfoot>}
      </table>
    </div>
  );

  const Grid2 = ({ left, right }) => (
    <div className="cf-grid-2"><T {...left} /><T {...right} /></div>
  );

  let n = 0;
  const N = () => { n++; return n; };

  const d = cashFlowData;

  /* ── RENDER ── */
  return (
    <div className="space-y-6">
      <style>{PRINT_STYLE}</style>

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
        <div className="flex flex-wrap gap-2 mb-4">
          {[
            { label: 'Today',        value: 'TODAY' },
            { label: 'This Week',    value: 'THIS_WEEK' },
            { label: 'This Month',   value: 'THIS_MONTH' },
            { label: 'Last Month',   value: 'LAST_MONTH' },
            { label: 'This Quarter', value: 'THIS_QUARTER' },
            { label: 'This Year',    value: 'THIS_YEAR' },
          ].map(f => (
            <button key={f.value} onClick={() => applyQuickFilter(f.value)}
              className={`px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                quickFilter === f.value ? 'bg-green-700 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}>{f.label}</button>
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
            <button onClick={loadStatement} disabled={loading || !startDate || !endDate}
              className="flex-1 bg-green-700 hover:bg-green-800 text-white px-6 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium">
              {loading ? <><Loader className="w-5 h-5 animate-spin" /><span>Generating…</span></> : <><FileText className="w-5 h-5" /><span>Generate Report</span></>}
            </button>
            {cashFlowData && (
              <button onClick={generatePDF} disabled={generating}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium">
                {generating ? <Loader className="w-5 h-5 animate-spin" /> : <><Download className="w-5 h-5" /><span>PDF</span></>}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ══════════ PDF DOCUMENT ══════════ */}
      {cashFlowData && (() => { n = 0; return (
        <div ref={reportRef} className="cf-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* ── HEADER ── */}
          <div className="cf-header">
            <div className="cf-header-top">
              <div className="cf-header-logo">
                <img src="/logo.png" alt="Madras Materials Logo" crossOrigin="anonymous" />
              </div>
              <div className="cf-header-center">
                <div className="cf-header-title">Cash Flow Statement</div>
                <div className="cf-header-subtitle">Inflows · Outflows · Net Position · Trends</div>
              </div>
              <div className="cf-header-period">
                <div className="cf-header-period-label">Report Period</div>
                <div className="cf-header-period-value">{fmtDate(d.periodStartDate)}</div>
                <div className="cf-header-period-sep">—</div>
                <div className="cf-header-period-value">{fmtDate(d.periodEndDate)}</div>
              </div>
            </div>
            <div className="cf-header-meta">
              {[
                { lbl: 'Period Start', val: fmtDate(d.periodStartDate) },
                { lbl: 'Period End',   val: fmtDate(d.periodEndDate) },
                { lbl: 'Generated By', val: d.generatedBy },
                { lbl: 'Generated At', val: fmtDT(d.reportGeneratedAt) },
              ].map((c, i) => (
                <div key={i} className="cf-header-meta-cell">
                  <div className="lbl">{c.lbl}</div>
                  <div className="val">{c.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── 1. CASH POSITION SUMMARY ── */}
          <div className="cf-section">
            <SectionHead title={`${N()}. Cash Position Summary`} />
            <Grid2
              left={{
                title: 'Opening & Closing Position',
                cols: ['Metric', 'Amount (RWF)'],
                rows: [
                  ['Beginning Cash Balance', fmtC(d.beginningCashBalance)],
                  ['Total Cash Inflow',      `+${fmtC(d.cashInflows?.totalCashInflow)}`],
                  ['Total Cash Outflow',     `-${fmtC(d.cashOutflows?.totalCashOutflow)}`],
                  ['Net Cash Flow',          `${d.netCashFlow >= 0 ? '+' : ''}${fmtC(d.netCashFlow)}`],
                ],
                foot: ['Ending Cash Balance', `${fmtC(d.endingCashBalance)} RWF`],
              }}
              right={{
                title: 'Inflow vs Outflow',
                cols: ['Category', 'Amount (RWF)'],
                rows: [
                  ['Cash Inflows',  `+${fmtC(d.cashInflows?.totalCashInflow)}`],
                  ['Cash Outflows', `-${fmtC(d.cashOutflows?.totalCashOutflow)}`],
                ],
                foot: ['Net Cash Flow', `${d.netCashFlow >= 0 ? '+' : ''}${fmtC(d.netCashFlow)} RWF`],
              }}
            />
          </div>

          {/* ── 2. CASH INFLOWS ── */}
          <div className="cf-section">
            <SectionHead title={`${N()}. Cash Inflows`} />
            <Grid2
              left={{
                title: 'Inflow by Source',
                cols: ['Source', 'Amount (RWF)'],
                rows: [
                  ['Custom Orders', fmtC(d.cashInflows?.cashFromOrders)],
                  ['Direct Sales',  fmtC(d.cashInflows?.cashFromSales)],
                  ['Online Orders', fmtC(d.cashInflows?.cashFromClientOrders)],
                ],
                foot: ['Total Cash Inflow', `${fmtC(d.cashInflows?.totalCashInflow)} RWF`],
              }}
              right={{
                title: 'Inflow by Payment Method',
                cols: ['Method', 'Amount (RWF)'],
                rows: Object.entries(d.cashInflows?.cashByPaymentMethod || {}).map(([k, v]) => [
                  k.replace(/_/g, ' '), fmtC(v),
                ]),
                foot: ['Total', `${fmtC(d.cashInflows?.totalCashInflow)} RWF`],
              }}
            />
          </div>

          {/* ── 3. CASH OUTFLOWS ── */}
          <div className="cf-section">
            <SectionHead title={`${N()}. Cash Outflows`} />
            <Grid2
              left={{
                title: 'Outflow by Category',
                cols: ['Category', 'Amount (RWF)'],
                rows: [
                  ['Operating Expenses', fmtC(d.cashOutflows?.totalOperatingExpenses)],
                  ['Supplier Payments',  fmtC(d.cashOutflows?.totalSupplierPayments)],
                  ['Payroll Payments',   `${fmtC(d.cashOutflows?.totalPayrollPayments)} (${d.cashOutflows?.numberOfEmployeesPaid || 0} employees)`],
                ],
                foot: ['Total Cash Outflow', `${fmtC(d.cashOutflows?.totalCashOutflow)} RWF`],
              }}
              right={{
                title: 'Expenses by Category (Top 8)',
                cols: ['Category', 'Amount (RWF)'],
                rows: Object.entries(d.cashOutflows?.expensesByCategory || {})
                  .sort(([, a], [, b]) => b - a)
                  .slice(0, 8)
                  .map(([k, v]) => [k.replace(/_/g, ' '), fmtC(v)]),
              }}
            />
          </div>

          {/* ── 4. TRENDS ── */}
          {d.trends && (
            <div className="cf-section">
              <SectionHead title={`${N()}. Cash Flow Trends`} />
              <T
                cols={['Metric', 'Value', 'vs Previous Period']}
                noRA
                rows={[
                  ['Avg Daily Inflow',  `${fmtC(d.trends.averageDailyInflow)} RWF/day`,  `${d.trends.inflowGrowthRate > 0 ? '+' : ''}${safeNum(d.trends.inflowGrowthRate).toFixed(1)}%`],
                  ['Avg Daily Outflow', `${fmtC(d.trends.averageDailyOutflow)} RWF/day`, `${d.trends.outflowGrowthRate > 0 ? '+' : ''}${safeNum(d.trends.outflowGrowthRate).toFixed(1)}%`],
                  ['Inflow Trend',      d.trends.inflowTrend,  '—'],
                  ['Outflow Trend',     d.trends.outflowTrend, '—'],
                ]}
              />
            </div>
          )} 

          {/* ── 7. DAILY CASH FLOW ── */}
          {d.dailyCashFlow?.length > 0 && (
            <div className="cf-section">
              <SectionHead title={`${N()}. Daily Cash Flow`} />
              <T
                noRA
                cols={['Date', 'Cash Inflow (RWF)', 'Cash Outflow (RWF)', 'Net Cash Flow (RWF)']}
                rows={d.dailyCashFlow.map(day => [
                  fmtDateS(day.date),
                  `+${fmtC(day.cashInflow)}`,
                  `-${fmtC(day.cashOutflow)}`,
                  `${day.netCashFlow >= 0 ? '+' : ''}${fmtC(day.netCashFlow)}`,
                ])}
              />
            </div>
          )}

          {/* ── 6. RECOMMENDATIONS ── */}
          {d.recommendations?.length > 0 && (
            <div className="cf-section">
              <SectionHead title={`${N()}. Recommendations`} />
              <div className="cf-insight-box amber">
                <div className="cf-insight-box-title">Recommendations</div>
                <ul className="cf-insight-list">
                  {d.recommendations.map((r, i) => <li key={i}>{clean(r)}</li>)}
                </ul>
              </div>
            </div>
          )}

          {/* ── SIGNATURE + FOOTER ── */}
          <div className="cf-signature-footer-block">
            <div className="cf-signature-grid">
              <div className="cf-signature-box">
                <div className="cf-signature-box-title">Prepared By</div>
                <span className="cf-signature-line" />
                <div className="cf-signature-label">Signature</div>
                <div className="cf-signature-role">Accountant</div>
                <div className="cf-signature-date-row">
                  <span className="cf-signature-date-label">Date:</span>
                  <span className="cf-signature-date-line" />
                </div>
              </div>
              <div className="cf-signature-box">
                <div className="cf-signature-box-title">Approved By</div>
                <span className="cf-signature-line" />
                <div className="cf-signature-label">Signature</div>
                <div className="cf-signature-role">Director of Finance</div>
                <div className="cf-signature-date-row">
                  <span className="cf-signature-date-label">Date:</span>
                  <span className="cf-signature-date-line" />
                </div>
              </div>
            </div>
          </div>

        </div>
      ); })()}

      {/* ── On-screen collapsible panels ── */}
      {cashFlowData && (
        <div className="space-y-4">
          {/* Inflows */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <button onClick={() => toggle('inflows')}
              className="w-full px-6 py-4 flex items-center justify-between bg-green-50 hover:bg-green-100 transition-colors">
              <div className="flex items-center gap-3">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <span className="text-base font-semibold text-gray-800">Cash Inflows</span>
                <span className="px-3 py-0.5 bg-green-600 text-white rounded-full text-xs font-semibold">
                  {fmtC(cashFlowData.cashInflows?.totalCashInflow)} RWF
                </span>
              </div>
              {expanded.inflows ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
            </button>
            {expanded.inflows && (
              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: 'Custom Orders', val: cashFlowData.cashInflows?.cashFromOrders },
                  { label: 'Direct Sales',  val: cashFlowData.cashInflows?.cashFromSales },
                  { label: 'Online Orders', val: cashFlowData.cashInflows?.cashFromClientOrders },
                ].map((item, i) => (
                  <div key={i} className="bg-green-50 rounded-lg p-4 border border-green-100">
                    <p className="text-xs text-gray-500 mb-1">{item.label}</p>
                    <p className="text-xl font-bold text-green-700">{fmtC(item.val)} RWF</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Outflows */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <button onClick={() => toggle('outflows')}
              className="w-full px-6 py-4 flex items-center justify-between bg-red-50 hover:bg-red-100 transition-colors">
              <div className="flex items-center gap-3">
                <TrendingDown className="w-5 h-5 text-red-600" />
                <span className="text-base font-semibold text-gray-800">Cash Outflows</span>
                <span className="px-3 py-0.5 bg-red-600 text-white rounded-full text-xs font-semibold">
                  {fmtC(cashFlowData.cashOutflows?.totalCashOutflow)} RWF
                </span>
              </div>
              {expanded.outflows ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
            </button>
            {expanded.outflows && (
              <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: 'Operating Expenses', val: cashFlowData.cashOutflows?.totalOperatingExpenses },
                  { label: 'Supplier Payments',  val: cashFlowData.cashOutflows?.totalSupplierPayments },
                  { label: 'Payroll Payments',   val: cashFlowData.cashOutflows?.totalPayrollPayments },
                ].map((item, i) => (
                  <div key={i} className="bg-red-50 rounded-lg p-4 border border-red-100">
                    <p className="text-xs text-gray-500 mb-1">{item.label}</p>
                    <p className="text-xl font-bold text-red-700">{fmtC(item.val)} RWF</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Daily table (screen) */}
          {cashFlowData.dailyCashFlow?.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <button onClick={() => toggle('daily')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors">
                <span className="text-base font-semibold text-gray-800">Daily Cash Flow ({cashFlowData.dailyCashFlow.length} days)</span>
                {expanded.daily ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
              </button>
              {expanded.daily && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-green-700 text-white">
                      <tr>
                        <th className="px-4 py-3 text-left font-semibold">Date</th>
                        <th className="px-4 py-3 text-right font-semibold">Inflow (RWF)</th>
                        <th className="px-4 py-3 text-right font-semibold">Outflow (RWF)</th>
                        <th className="px-4 py-3 text-right font-semibold">Net (RWF)</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cashFlowData.dailyCashFlow.map((day, i) => (
                        <tr key={i} className={i % 2 === 0 ? 'bg-green-50' : 'bg-white'}>
                          <td className="px-4 py-2.5 font-medium">{fmtDateS(day.date)}</td>
                          <td className="px-4 py-2.5 text-right text-green-700 font-semibold">+{fmtC(day.cashInflow)}</td>
                          <td className="px-4 py-2.5 text-right text-red-700 font-semibold">-{fmtC(day.cashOutflow)}</td>
                          <td className={`px-4 py-2.5 text-right font-bold ${day.netCashFlow >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                            {day.netCashFlow >= 0 ? '+' : ''}{fmtC(day.netCashFlow)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Empty state */}
      {!loading && !cashFlowData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No cash flow statement generated yet</p>
          <p className="text-gray-400 text-sm">Select a date range and click "Generate Report" to view your cash flow statement</p>
        </div>
      )}
    </div>
  );
};

export default CashFlowStatementPage;