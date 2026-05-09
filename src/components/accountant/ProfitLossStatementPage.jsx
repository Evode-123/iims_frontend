import React, { useState, useEffect, useRef } from 'react';
import {
  FileText, Download, Loader, X, CheckCircle,
  Filter, ChevronDown, ChevronUp, TrendingUp, TrendingDown,
  DollarSign, Minus, AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import html2pdf from 'html2pdf.js';

/* ─────────────────────────────────────────────
   PDF STYLES — mirrors Cash Flow Statement
───────────────────────────────────────────── */
const PRINT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .pl-pdf * { box-sizing: border-box; }
  .pl-pdf {
    font-family: 'Inter', Arial, sans-serif;
    font-size: 12px;
    color: #1a1a1a;
    background: #fff;
  }

  /* ── HEADER ── */
  .pl-header {
    background: #fff;
    padding: 36px 48px 28px;
    border-bottom: 3px solid #16a34a;
  }
  .pl-header-top {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 24px;
    margin-bottom: 20px;
  }
  .pl-header-logo { display: flex; align-items: center; justify-content: flex-start; }
  .pl-header-logo img { height: 64px; width: auto; object-fit: contain; }
  .pl-header-center { text-align: center; flex-shrink: 0; }
  .pl-header-title {
    font-size: 24px; font-weight: 700; color: #14532d;
    margin: 0 0 4px; letter-spacing: -0.5px; line-height: 1.2; white-space: nowrap;
  }
  .pl-header-subtitle {
    font-size: 11px; color: #16a34a; text-transform: uppercase;
    letter-spacing: 2px; font-weight: 500; margin: 0;
  }
  .pl-header-period { text-align: right; flex-shrink: 0; }
  .pl-header-period-label { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 3px; }
  .pl-header-period-value { font-size: 14px; font-weight: 700; color: #14532d; line-height: 1.4; }
  .pl-header-period-sep { font-size: 11px; color: #9ca3af; margin: 1px 0; }
  .pl-header-meta {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5; border-radius: 8px; overflow: hidden;
  }
  .pl-header-meta-cell { padding: 10px 14px; border-right: 1px solid #d1fae5; }
  .pl-header-meta-cell:last-child { border-right: none; }
  .pl-header-meta-cell .lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 3px; }
  .pl-header-meta-cell .val { font-size: 12px; font-weight: 600; color: #14532d; }

  /* ── SECTIONS ── */
  .pl-section { padding: 22px 48px; border-bottom: 1px solid #e5e7eb; }
  .pl-section-heading {
    display: flex; align-items: center; margin: 0 0 14px;
    padding-bottom: 8px; border-bottom: 2px solid #16a34a;
  }
  .pl-section-heading h3 {
    font-size: 13px; font-weight: 700; color: #14532d;
    margin: 0; text-transform: uppercase; letter-spacing: 0.8px;
  }

  /* ── TABLES ── */
  .pl-table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
  .pl-table:last-child { margin-bottom: 0; }
  .pl-table thead tr { background: #166534; }
  .pl-table thead th {
    padding: 9px 12px; text-align: left;
    font-size: 10px; font-weight: 600;
    text-transform: uppercase; letter-spacing: 1px; color: #fff;
  }
  .pl-table thead th:last-child { text-align: right; }
  .pl-table tbody tr:nth-child(odd)  { background: #f0fdf4; }
  .pl-table tbody tr:nth-child(even) { background: #fff; }
  .pl-table tbody td { padding: 8px 12px; border-bottom: 1px solid #d1fae5; color: #1a1a1a; vertical-align: middle; }
  .pl-table tbody td:first-child { font-weight: 500; }
  .pl-table tbody td:last-child  { text-align: right; font-weight: 600; color: #166534; }
  .pl-table tfoot td { padding: 9px 12px; background: #14532d; font-weight: 700; font-size: 12px; color: #fff; }
  .pl-table tfoot td:last-child { text-align: right; }
  .pl-table.no-ra tbody td:last-child { text-align: left; color: #1a1a1a; font-weight: 400; }
  .pl-table.no-ra thead th:last-child { text-align: left; }
  .pl-table.red-last tbody td:last-child { color: #991b1b; }
  .pl-table.net-pos tfoot td { background: #15803d; }
  .pl-table.net-neg tfoot td { background: #991b1b; }

  /* ── TWO-COLUMN GRID ── */
  .pl-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .pl-table-box-title {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1px; color: #166534; margin-bottom: 6px;
    padding-bottom: 5px; border-bottom: 1px solid #bbf7d0;
  }

  /* ── HIGHLIGHT BAND ── */
  .pl-highlight-band {
    display: flex; align-items: center; justify-content: space-between;
    padding: 12px 16px; border-radius: 6px; margin: 10px 0;
  }
  .pl-highlight-band.blue { background: #eff6ff; border-left: 4px solid #2563eb; }
  .pl-highlight-band.green { background: #f0fdf4; border-left: 4px solid #16a34a; }
  .pl-highlight-band.red { background: #fef2f2; border-left: 4px solid #dc2626; }
  .pl-highlight-band .hb-label { font-size: 13px; font-weight: 700; color: #1a1a1a; }
  .pl-highlight-band .hb-value { font-size: 16px; font-weight: 700; }
  .pl-highlight-band.blue .hb-value { color: #1e40af; }
  .pl-highlight-band.green .hb-value { color: #166534; }
  .pl-highlight-band.red .hb-value { color: #991b1b; }
  .pl-highlight-band .hb-sub { font-size: 10px; color: #6b7280; margin-top: 2px; }

  /* ── INSIGHT BOXES ── */
  .pl-insight-box {
    padding: 14px 18px; border-radius: 6px;
    border-left: 4px solid #2563eb; background: #eff6ff; margin-bottom: 10px;
  }
  .pl-insight-box.amber { border-left-color: #d97706; background: #fffbeb; }
  .pl-insight-box-title {
    font-size: 11px; font-weight: 700; color: #1e3a8a;
    text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;
  }
  .pl-insight-box.amber .pl-insight-box-title { color: #78350f; }
  .pl-insight-list { margin: 0; padding-left: 16px; }
  .pl-insight-list li { font-size: 11px; color: #1e40af; margin-bottom: 4px; line-height: 1.5; }
  .pl-insight-box.amber .pl-insight-list li { color: #92400e; }

  /* ── SIGNATURE + FOOTER ── */
  .pl-signature-footer-block { page-break-inside: avoid; break-inside: avoid; }
  .pl-signature-grid {
    display: grid; grid-template-columns: 1fr 1fr; gap: 32px;
    padding: 28px 48px 24px; border-top: 1px solid #e5e7eb;
  }
  .pl-signature-box {
    border: 1px solid #d1fae5; border-radius: 8px;
    padding: 20px 24px 16px; background: #f9fffe;
  }
  .pl-signature-box-title {
    font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1.5px; color: #14532d; text-align: center;
    margin-bottom: 28px; padding-bottom: 8px; border-bottom: 1px solid #bbf7d0;
  }
  .pl-signature-line {
    border: none; border-bottom: 1.5px solid #374151;
    width: 100%; margin-bottom: 8px; height: 28px; display: block;
  }
  .pl-signature-label { font-size: 10px; color: #6b7280; font-weight: 500; text-align: center; }
  .pl-signature-role { font-size: 10px; color: #374151; font-weight: 600; text-align: center; margin-top: 6px; }
  .pl-signature-date-row { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
  .pl-signature-date-label { font-size: 10px; color: #6b7280; font-weight: 500; white-space: nowrap; }
  .pl-signature-date-line { flex: 1; border: none; border-bottom: 1.5px solid #374151; height: 18px; display: block; }

  /* ── FOOTER ── */
  .pl-footer {
    background: #14532d; color: rgba(255,255,255,0.65);
    padding: 14px 48px; display: flex; align-items: center; justify-content: space-between; font-size: 10px;
  }
  .pl-footer strong { color: #fff; }
`;

const ProfitLossStatementPage = () => {
  const { token, user } = useAuth();

  const [loading,    setLoading]    = useState(false);
  const [statement,  setStatement]  = useState(null);
  const [error,      setError]      = useState('');
  const [success,    setSuccess]    = useState('');
  const [generating, setGenerating] = useState(false);
  const reportRef = useRef(null);

  const [startDate,   setStartDate]   = useState('');
  const [endDate,     setEndDate]     = useState('');
  const [quickFilter, setQuickFilter] = useState('THIS_MONTH');

  const [expanded, setExpanded] = useState({ revenue: true, cogs: true, opex: true, net: true });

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
  const safeNum  = (v) => { const n = parseFloat(v); return isNaN(n) || !isFinite(n) ? 0 : n; };
  const fmtC     = (v) => new Intl.NumberFormat('en-RW', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeNum(v));
  const fmtPct   = (v) => `${safeNum(v).toFixed(1)}%`;
  const fmtDate  = (s) => s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const fmtDT    = (s) => s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';
  const clean    = (s) => (s || '').replace(/[✅📊💰⚠️💡📉📋📝✓✗🔴🟢]/g, '').trim();

  /* ── fetch ── */
  const loadStatement = async () => {
    if (!startDate || !endDate) { setError('Please select start and end dates'); return; }
    setLoading(true); setError('');
    try {
      const data = await orderApiService.getProfitLossStatement(
        token,
        `${startDate}T00:00:00`,
        `${endDate}T23:59:59`
      );
      setStatement(data);
      setSuccess('Profit & Loss statement loaded successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to load Profit & Loss statement');
    } finally { setLoading(false); }
  };

  /* ── PDF export ── */
  const generatePDF = async () => {
    if (!statement || !reportRef.current) return;
    setGenerating(true);
    try {
      await html2pdf().set({
        margin: [0, 0, 0, 0],
        filename: `Profit_Loss_Statement_${startDate}_to_${endDate}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.pl-section', 'table', '.pl-signature-footer-block'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  const toggle = (k) => setExpanded(p => ({ ...p, [k]: !p[k] }));

  /* ── render helpers ── */
  const SectionHead = ({ title }) => (
    <div className="pl-section-heading"><h3>{title}</h3></div>
  );

  const T = ({ title, cols = [], rows = [], foot, noRA, redLast, netPos, netNeg }) => (
    <div>
      {title && <div className="pl-table-box-title">{title}</div>}
      <table className={`pl-table${noRA ? ' no-ra' : ''}${redLast ? ' red-last' : ''}${netPos ? ' net-pos' : ''}${netNeg ? ' net-neg' : ''}`}>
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
    <div className="pl-grid-2"><T {...left} /><T {...right} /></div>
  );

  const HighlightBand = ({ label, value, sub, color = 'blue' }) => (
    <div className={`pl-highlight-band ${color}`}>
      <div>
        <div className="hb-label">{label}</div>
        {sub && <div className="hb-sub">{sub}</div>}
      </div>
      <div className="hb-value">{value}</div>
    </div>
  );

  let n = 0;
  const N = () => { n++; return n; };

  const s = statement;

  /* ── screen trend icon ── */
  const TrendIcon = ({ trend }) => {
    if (trend === 'INCREASING') return <TrendingUp className="w-4 h-4 text-green-500" />;
    if (trend === 'DECREASING') return <TrendingDown className="w-4 h-4 text-red-500" />;
    return <Minus className="w-4 h-4 text-gray-400" />;
  };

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
            {statement && (
              <button onClick={generatePDF} disabled={generating}
                className="bg-green-600 hover:bg-green-700 text-white px-6 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium">
                {generating ? <Loader className="w-5 h-5 animate-spin" /> : <><Download className="w-5 h-5" /><span>PDF</span></>}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ══════════ PDF DOCUMENT ══════════ */}
      {statement && (() => { n = 0; const { revenue, costOfGoodsSold: cogs, operatingExpenses: opex, trends, insights, recommendations } = s; return (
        <div ref={reportRef} className="pl-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* ── HEADER ── */}
          <div className="pl-header">
            <div className="pl-header-top">
              <div className="pl-header-logo">
                <img src="/logo.png" alt="Madras Materials Logo" crossOrigin="anonymous" />
              </div>
              <div className="pl-header-center">
                <div className="pl-header-title">Profit &amp; Loss Statement</div>
                <div className="pl-header-subtitle">Revenue · COGS · Expenses · Net Profit</div>
              </div>
              <div className="pl-header-period">
                <div className="pl-header-period-label">Report Period</div>
                <div className="pl-header-period-value">{fmtDate(s.periodStartDate)}</div>
                <div className="pl-header-period-sep">—</div>
                <div className="pl-header-period-value">{fmtDate(s.periodEndDate)}</div>
              </div>
            </div>
            <div className="pl-header-meta">
              {[
                { lbl: 'Period Start', val: fmtDate(s.periodStartDate) },
                { lbl: 'Period End',   val: fmtDate(s.periodEndDate) },
                { lbl: 'Generated By', val: s.generatedBy },
                { lbl: 'Generated At', val: fmtDT(s.reportGeneratedAt) },
              ].map((c, i) => (
                <div key={i} className="pl-header-meta-cell">
                  <div className="lbl">{c.lbl}</div>
                  <div className="val">{c.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── 1. P&L SUMMARY ── */}
          <div className="pl-section">
            <SectionHead title={`${N()}. Profit & Loss Summary`} />
            <Grid2
              left={{
                title: 'Income Statement Overview',
                cols: ['Line Item', 'Amount (RWF)'],
                rows: [
                  ['Total Revenue',             `+${fmtC(revenue?.totalRevenue)}`],
                  ['Cost of Goods Sold (COGS)', `-${fmtC(cogs?.totalCOGS)}`],
                  ['Gross Profit',              `${fmtC(s.grossProfit)} (${fmtPct(s.grossProfitMargin)})`],
                  ['Total Operating Expenses',  `-${fmtC(opex?.totalOperatingExpenses)}`],
                ],
                foot: ['Net Profit / (Loss)', `${fmtC(s.netProfit)} RWF`],
                netPos: s.netProfit >= 0,
                netNeg: s.netProfit < 0,
              }}
              right={{
                title: 'Key Margins',
                cols: ['Metric', 'Value'],
                noRA: true,
                rows: [
                  ['Total Revenue',        `${fmtC(revenue?.totalRevenue)} RWF`],
                  ['Gross Profit Margin',  fmtPct(s.grossProfitMargin)],
                  ['Net Profit Margin',    fmtPct(s.netProfitMargin)],
                  ['COGS % of Revenue',    fmtPct((safeNum(cogs?.totalCOGS) / safeNum(revenue?.totalRevenue)) * 100)],
                  ['OpEx % of Revenue',   fmtPct((safeNum(opex?.totalOperatingExpenses) / safeNum(revenue?.totalRevenue)) * 100)],
                ],
              }}
            />
          </div>

          {/* ── 2. REVENUE ── */}
          <div className="pl-section">
            <SectionHead title={`${N()}. Revenue`} />
            <Grid2
              left={{
                title: 'Revenue by Source',
                cols: ['Source', 'Amount (RWF)'],
                rows: [
                  ['Custom Orders', fmtC(revenue?.customOrderRevenue)],
                  ['Direct Sales',  fmtC(revenue?.directSalesRevenue)],
                  ['Online Orders', fmtC(revenue?.onlineOrderRevenue)],
                ],
                foot: ['Total Revenue', `${fmtC(revenue?.totalRevenue)} RWF`],
              }}
              right={{
                title: 'Revenue by Count & Share',
                cols: ['Source', 'Orders', '% Share'],
                noRA: true,
                rows: [
                  ['Custom Orders', (revenue?.customOrderCount || 0).toString(), fmtPct(revenue?.customOrderPercentage)],
                  ['Direct Sales',  (revenue?.directSalesCount  || 0).toString(), fmtPct(revenue?.directSalesPercentage)],
                  ['Online Orders', (revenue?.onlineOrderCount  || 0).toString(), fmtPct(revenue?.onlineOrderPercentage)],
                ],
                foot: ['Total Orders', ((revenue?.customOrderCount || 0) + (revenue?.directSalesCount || 0) + (revenue?.onlineOrderCount || 0)).toString(), '100.0%'],
              }}
            />
          </div>

          {/* ── 3. COST OF GOODS SOLD ── */}
          <div className="pl-section">
            <SectionHead title={`${N()}. Cost of Goods Sold (COGS)`} />
            <Grid2
              left={{
                title: 'COGS Breakdown',
                cols: ['Cost Item', 'Amount (RWF)'],
                redLast: true,
                rows: [
                  ['Raw Materials',            fmtC(cogs?.rawMaterialCosts)],
                  [`Direct Labor (${cogs?.numberOfProductionWorkers || 0} workers)`, fmtC(cogs?.directLaborCosts)],
                  ['Production Supplies',       fmtC(cogs?.productionSupplies)],
                  ['Machinery Maintenance',     fmtC(cogs?.machineryMaintenance)],
                  ['Electricity',               fmtC(cogs?.electricity)],
                  ['Water',                     fmtC(cogs?.water)],
                ],
                foot: ['Total COGS', `${fmtC(cogs?.totalCOGS)} RWF`],
              }}
              right={{
                title: 'COGS vs Revenue',
                cols: ['Category', 'Amount (RWF)'],
                rows: [
                  ['Total Revenue',      fmtC(revenue?.totalRevenue)],
                  ['Total COGS',         fmtC(cogs?.totalCOGS)],
                  ['Raw Material %',     `${fmtPct(cogs?.rawMaterialPercentage)} of COGS`],
                  ['Direct Labor %',     `${fmtPct(cogs?.directLaborPercentage)} of COGS`],
                ],
                foot: ['Gross Profit', `${fmtC(s.grossProfit)} RWF`],
              }}
            />
          </div>

          {/* ── 7. RECOMMENDATIONS ── */}
          {recommendations?.length > 0 && (
            <div className="pl-section">
              <SectionHead title={`${N()}. Recommendations`} />
              <div className="pl-insight-box amber">
                <div className="pl-insight-box-title">Recommendations</div>
                <ul className="pl-insight-list">
                  {recommendations.map((r, i) => <li key={i}>{clean(r)}</li>)}
                </ul>
              </div>
            </div>
          )}

          {/* ── SIGNATURE + FOOTER ── */}
          <div className="pl-signature-footer-block">
            <div className="pl-signature-grid">
              <div className="pl-signature-box">
                <div className="pl-signature-box-title">Prepared By</div>
                <span className="pl-signature-line" />
                <div className="pl-signature-label">Signature</div>
                <div className="pl-signature-role">Accountant</div>
                <div className="pl-signature-date-row">
                  <span className="pl-signature-date-label">Date:</span>
                  <span className="pl-signature-date-line" />
                </div>
              </div>
              <div className="pl-signature-box">
                <div className="pl-signature-box-title">Approved By</div>
                <span className="pl-signature-line" />
                <div className="pl-signature-label">Signature</div>
                <div className="pl-signature-role">Director of Finance</div>
                <div className="pl-signature-date-row">
                  <span className="pl-signature-date-label">Date:</span>
                  <span className="pl-signature-date-line" />
                </div>
              </div>
            </div>
          </div>

        </div>
      ); })()}

      {/* ══════════ ON-SCREEN PANELS ══════════ */}
      {statement && (() => {
        const { revenue, costOfGoodsSold: cogs, operatingExpenses: opex } = statement;
        return (
          <div className="space-y-4">

            {/* Revenue panel */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <button onClick={() => toggle('revenue')}
                className="w-full px-6 py-4 flex items-center justify-between bg-green-50 hover:bg-green-100 transition-colors">
                <div className="flex items-center gap-3">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  <span className="text-base font-semibold text-gray-800">Revenue</span>
                  <span className="px-3 py-0.5 bg-green-600 text-white rounded-full text-xs font-semibold">
                    {fmtC(revenue?.totalRevenue)} RWF
                  </span>
                </div>
                {expanded.revenue ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
              </button>
              {expanded.revenue && (
                <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { label: 'Custom Orders', val: revenue?.customOrderRevenue, count: revenue?.customOrderCount, pct: revenue?.customOrderPercentage },
                    { label: 'Direct Sales',  val: revenue?.directSalesRevenue,  count: revenue?.directSalesCount,  pct: revenue?.directSalesPercentage  },
                    { label: 'Online Orders', val: revenue?.onlineOrderRevenue,  count: revenue?.onlineOrderCount,  pct: revenue?.onlineOrderPercentage  },
                  ].map((item, i) => (
                    <div key={i} className="bg-green-50 rounded-lg p-4 border border-green-100">
                      <p className="text-xs text-gray-500 mb-1">{item.label}</p>
                      <p className="text-xl font-bold text-green-700">{fmtC(item.val)} RWF</p>
                      <p className="text-xs text-gray-400 mt-1">{item.count} orders · {fmtPct(item.pct)}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* COGS panel */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
              <button onClick={() => toggle('cogs')}
                className="w-full px-6 py-4 flex items-center justify-between bg-orange-50 hover:bg-orange-100 transition-colors">
                <div className="flex items-center gap-3">
                  <TrendingDown className="w-5 h-5 text-orange-600" />
                  <span className="text-base font-semibold text-gray-800">Cost of Goods Sold</span>
                  <span className="px-3 py-0.5 bg-orange-600 text-white rounded-full text-xs font-semibold">
                    {fmtC(cogs?.totalCOGS)} RWF
                  </span>
                </div>
                {expanded.cogs ? <ChevronUp className="w-5 h-5 text-gray-500" /> : <ChevronDown className="w-5 h-5 text-gray-500" />}
              </button>
              {expanded.cogs && (
                <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
                  {[
                    { label: 'Raw Materials',        val: cogs?.rawMaterialCosts },
                    { label: `Direct Labor (${cogs?.numberOfProductionWorkers || 0} workers)`, val: cogs?.directLaborCosts },
                    { label: 'Production Supplies',   val: cogs?.productionSupplies },
                    { label: 'Machinery Maintenance', val: cogs?.machineryMaintenance },
                    { label: 'Electricity',           val: cogs?.electricity },
                    { label: 'Water',                 val: cogs?.water },
                  ].map((item, i) => (
                    <div key={i} className="bg-orange-50 rounded-lg p-4 border border-orange-100">
                      <p className="text-xs text-gray-500 mb-1">{item.label}</p>
                      <p className="text-xl font-bold text-orange-700">{fmtC(item.val)} RWF</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Gross Profit highlight */}
            <div className="bg-blue-50 border border-blue-200 rounded-xl px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <DollarSign className="w-5 h-5 text-blue-600" />
                <span className="text-base font-semibold text-gray-800">Gross Profit</span>
                <span className="text-xs text-gray-500">Margin: {fmtPct(statement.grossProfitMargin)}</span>
              </div>
              <span className="text-xl font-bold text-blue-700">{fmtC(statement.grossProfit)} RWF</span>
            </div>

            {/* Net Profit highlight */}
            <div className={`border rounded-xl px-6 py-5 flex items-center justify-between ${
              statement.netProfit >= 0
                ? 'bg-green-50 border-green-300'
                : 'bg-red-50 border-red-300'
            }`}>
              <div className="flex items-center gap-3">
                <DollarSign className={`w-6 h-6 ${statement.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`} />
                <div>
                  <span className="text-lg font-bold text-gray-900">Net Profit</span>
                  <p className="text-xs text-gray-500">Margin: {fmtPct(statement.netProfitMargin)}</p>
                </div>
              </div>
              <span className={`text-2xl font-bold ${statement.netProfit >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                {statement.netProfit >= 0 ? '+' : ''}{fmtC(statement.netProfit)} RWF
              </span>
            </div>

          </div>
        );
      })()}

      {/* Empty state */}
      {!loading && !statement && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No P&amp;L statement generated yet</p>
          <p className="text-gray-400 text-sm">Select a date range and click "Generate Report" to view your Profit &amp; Loss statement</p>
        </div>
      )}
    </div>
  );
};

export default ProfitLossStatementPage;