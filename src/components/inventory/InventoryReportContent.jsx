import React, { useState, useRef } from 'react';
import { FileText, Download, Loader, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import html2pdf from 'html2pdf.js';

/* ─────────────────────────────────────────────
   PDF STYLES
───────────────────────────────────────────── */
const PRINT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .inv-pdf * { box-sizing: border-box; }
  .inv-pdf {
    font-family: 'Inter', Arial, sans-serif;
    font-size: 12px;
    color: #1a1a1a;
    background: #fff;
  }

  /* ── HEADER — white bg, green text ── */
  .inv-header {
    background: #fff;
    padding: 36px 48px 28px;
    border-bottom: 3px solid #16a34a;
  }
  .inv-header-top {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 24px;
    margin-bottom: 20px;
  }
  .inv-header-logo {
    display: flex;
    align-items: center;
    justify-content: flex-start;
  }
  .inv-header-logo img {
    height: 64px;
    width: auto;
    object-fit: contain;
  }
  .inv-header-center {
    text-align: center;
    flex-shrink: 0;
  }
  .inv-header-title {
    font-size: 26px;
    font-weight: 700;
    color: #14532d;
    margin: 0 0 4px;
    letter-spacing: -0.5px;
    line-height: 1.2;
    white-space: nowrap;
  }
  .inv-header-subtitle {
    font-size: 11px;
    color: #16a34a;
    text-transform: uppercase;
    letter-spacing: 2px;
    font-weight: 500;
    margin: 0;
  }
  .inv-header-period {
    text-align: right;
    flex-shrink: 0;
  }
  .inv-header-period-label {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .inv-header-period-value {
    font-size: 14px;
    font-weight: 700;
    color: #14532d;
    line-height: 1.4;
  }
  .inv-header-period-sep {
    font-size: 11px;
    color: #9ca3af;
    margin: 1px 0;
  }
  .inv-header-meta {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5;
    border-radius: 8px;
    overflow: hidden;
  }
  .inv-header-meta-cell {
    padding: 10px 14px;
    border-right: 1px solid #d1fae5;
  }
  .inv-header-meta-cell:last-child { border-right: none; }
  .inv-header-meta-cell .lbl {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .inv-header-meta-cell .val {
    font-size: 12px;
    font-weight: 600;
    color: #14532d;
  }

  /* ── SECTIONS ── */
  .inv-section {
    padding: 22px 48px;
    border-bottom: 1px solid #e5e7eb;
  }
  .inv-section-heading {
    display: flex;
    align-items: center;
    margin: 0 0 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid #16a34a;
  }
  .inv-section-heading h3 {
    font-size: 13px;
    font-weight: 700;
    color: #14532d;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }

  /* ── TABLES ── */
  .inv-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    margin-bottom: 16px;
  }
  .inv-table:last-child { margin-bottom: 0; }
  .inv-table thead tr { background: #166534; }
  .inv-table thead th {
    padding: 9px 12px;
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #fff;
  }
  .inv-table thead th:last-child { text-align: right; }
  .inv-table tbody tr:nth-child(odd)  { background: #f0fdf4; }
  .inv-table tbody tr:nth-child(even) { background: #fff; }
  .inv-table tbody td {
    padding: 8px 12px;
    border-bottom: 1px solid #d1fae5;
    color: #1a1a1a;
    vertical-align: middle;
  }
  .inv-table tbody td:first-child { font-weight: 500; }
  .inv-table tbody td:last-child  { text-align: right; font-weight: 600; color: #166534; }
  .inv-table tfoot td {
    padding: 9px 12px;
    background: #14532d;
    font-weight: 700;
    font-size: 12px;
    color: #fff;
  }
  .inv-table tfoot td:last-child { text-align: right; }

  /* ── TWO-COLUMN GRID ── */
  .inv-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .inv-table-box-title {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #166534;
    margin-bottom: 6px;
    padding-bottom: 5px;
    border-bottom: 1px solid #bbf7d0;
  }

  /* ── BADGE PILLS ── */
  .inv-badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 10px;
    font-weight: 700;
  }
  .inv-badge-red    { background: #fee2e2; color: #991b1b; }
  .inv-badge-orange { background: #ffedd5; color: #9a3412; }
  .inv-badge-green  { background: #dcfce7; color: #166534; }

  /* ── ALERTS — bottom, card style ── */
  .inv-alerts-section {
    padding: 22px 48px 20px;
  }
  .inv-alerts-heading {
    margin: 0 0 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid #dc2626;
  }
  .inv-alerts-heading h3 {
    font-size: 13px;
    font-weight: 700;
    color: #991b1b;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }
  .inv-alerts-list { display: flex; flex-direction: column; gap: 8px; }
  .inv-alert-card {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    padding: 12px 16px;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-left: 4px solid #dc2626;
    border-radius: 0 6px 6px 0;
  }
  .inv-alert-dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #dc2626;
    flex-shrink: 0;
    margin-top: 3px;
  }
  .inv-alert-text { font-size: 12px; color: #7f1d1d; line-height: 1.5; }
  .inv-no-alerts {
    padding: 12px 16px;
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-left: 4px solid #16a34a;
    border-radius: 0 6px 6px 0;
    font-size: 12px;
    color: #166534;
  }

  /* ── SIGNATURE + FOOTER BLOCK — never split across pages ── */
  .inv-signature-footer-block {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .inv-signature-section {
    padding: 28px 48px 32px;
    border-top: 1px solid #e5e7eb;
  }
  .inv-signature-heading {
    margin: 0 0 20px;
    padding-bottom: 8px;
    border-bottom: 2px solid #16a34a;
  }
  .inv-signature-heading h3 {
    font-size: 13px;
    font-weight: 700;
    color: #14532d;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }
  .inv-signature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    padding: 28px 48px 24px;
    border-top: 1px solid #e5e7eb;
  }
  .inv-signature-box {
    border: 1px solid #d1fae5;
    border-radius: 8px;
    padding: 20px 24px 16px;
    background: #f9fffe;
  }
  .inv-signature-box-title {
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
  .inv-signature-line-wrap {
    margin-top: 8px;
  }
  .inv-signature-line {
    border: none;
    border-bottom: 1.5px solid #374151;
    width: 100%;
    margin-bottom: 8px;
    height: 28px;
    display: block;
  }
  .inv-signature-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    text-align: center;
  }
  .inv-signature-role {
    font-size: 10px;
    color: #374151;
    font-weight: 600;
    text-align: center;
    margin-top: 6px;
  }
  .inv-signature-date-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
  }
  .inv-signature-date-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    white-space: nowrap;
  }
  .inv-signature-date-line {
    flex: 1;
    border: none;
    border-bottom: 1.5px solid #374151;
    height: 18px;
    display: block;
  }

  /* ── FOOTER ── */
  .inv-footer {
    background: #14532d;
    color: rgba(255,255,255,0.65);
    padding: 14px 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10px;
  }
  .inv-footer strong { color: #fff; }
`;

const InventoryReportContent = () => {
  const { token } = useAuth();
  const [reportData, setReportData] = useState(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [generating, setGenerating] = useState(false);
  const reportRef = useRef(null);

  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    endDate:   new Date().toISOString().slice(0, 16),
  });

  /* ── helpers ── */
  const safeNum = (v) => { const n = parseFloat(v); return isNaN(n) || !isFinite(n) ? 0 : n; };
  const fmt     = (v, d = 2) => safeNum(v).toFixed(d);
  const fmtM    = (v) => `${fmt(safeNum(v), 2)} m`;

  const formatDate = (s) =>
    s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const formatDateTime = (s) =>
    s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';

  const pctBadge = (v) => {
    const n = safeNum(v);
    const cls = n < 10 ? 'red' : n < 20 ? 'orange' : 'green';
    return <span className={`inv-badge inv-badge-${cls}`}>{n.toFixed(1)}%</span>;
  };

  /* ── fetch ── */
  const fetchReport = async () => {
    setLoading(true); setError('');
    try {
      const data = await inventoryApiService.getInventoryReport(
        token,
        new Date(dateRange.startDate).toISOString(),
        new Date(dateRange.endDate).toISOString()
      );
      setReportData(data);
    } catch (err) {
      setError('Failed to generate report: ' + err.message);
    } finally { setLoading(false); }
  };

  /* ── PDF export ── */
  const generatePDF = async () => {
    if (!reportData || !reportRef.current) return;
    setGenerating(true);
    try {
      await html2pdf().set({
        margin: [0, 0, 0, 0],
        filename: `Inventory_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.inv-section', 'table'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  /* ── render helpers ── */
  const SectionHead = ({ title }) => (
    <div className="inv-section-heading"><h3>{title}</h3></div>
  );

  const T = ({ title, cols, rows, foot }) => (
    <div>
      {title && <div className="inv-table-box-title">{title}</div>}
      <table className="inv-table">
        <thead><tr>{cols.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>{row.map((cell, ci) => <td key={ci}>{cell}</td>)}</tr>
          ))}
        </tbody>
        {foot && <tfoot><tr>{foot.map((c, i) => <td key={i}>{c}</td>)}</tr></tfoot>}
      </table>
    </div>
  );

  const Grid2 = ({ left, right }) => (
    <div className="inv-grid-2">
      <T {...left} />
      <T {...right} />
    </div>
  );

  /* visibility flags */
  const hasRecentEntries = reportData?.recentStockEntries?.length > 0;
  const hasLowStock      = reportData?.lowStockItems?.length > 0;
  const hasOverStock     = reportData?.overStockItems?.length > 0;
  const hasSuppliers     = reportData?.topSuppliers?.length > 0;

  /* auto-increment section numbers, skipping hidden ones */
  let n = 0;
  const N = () => { n++; return n; };

  /* ─── RENDER ─── */
  return (
    <div className="space-y-6">
      <style>{PRINT_STYLE}</style>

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
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input type="datetime-local" value={dateRange.startDate} disabled={loading}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input type="datetime-local" value={dateRange.endDate} disabled={loading}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
          </div>
          <div className="flex items-end gap-2">
            <button onClick={fetchReport} disabled={loading}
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
        <div ref={reportRef} className="inv-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* ── HEADER ── */}
          <div className="inv-header">
            {/* 3-column grid: logo | title (centered) | period */}
            <div className="inv-header-top">

              {/* LEFT — Logo from public/logo.png */}
              <div className="inv-header-logo">
                <img
                  src="/logo.png"
                  alt="Madras Material Logo"
                  crossOrigin="anonymous"
                />
              </div>

              {/* CENTER — Title */}
              <div className="inv-header-center">
                <div className="inv-header-title">Inventory Management Report</div>
                <div className="inv-header-subtitle">Stock · Coils · Production · Suppliers</div>
              </div>

              {/* RIGHT — Period */}
              <div className="inv-header-period">
                <div className="inv-header-period-label">Report Period</div>
                <div className="inv-header-period-value">{formatDate(reportData.dateRangeStart)}</div>
                <div className="inv-header-period-sep">—</div>
                <div className="inv-header-period-value">{formatDate(reportData.dateRangeEnd)}</div>
              </div>

            </div>

            {/* Meta grid */}
            <div className="inv-header-meta">
              {[
                { lbl: 'Period Start',   val: formatDate(reportData.dateRangeStart) },
                { lbl: 'Period End',     val: formatDate(reportData.dateRangeEnd) },
                { lbl: 'Generated By',   val: reportData.generatedBy },
                { lbl: 'Generated At',   val: formatDateTime(reportData.reportGeneratedAt) },
              ].map((cell, i) => (
                <div key={i} className="inv-header-meta-cell">
                  <div className="lbl">{cell.lbl}</div>
                  <div className="val">{cell.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── 1. COIL STOCK OVERVIEW ── */}
          <div className="inv-section">
            <SectionHead title={`${N()}. Coil Stock Overview`} />
            <Grid2
              left={{
                title: 'Coil Status Breakdown',
                cols: ['Status', 'Count'],
                rows: [
                  ['Total Coils in System', reportData.totalCoils],
                  ['Available',             reportData.availableCoils],
                  ['In Use',                reportData.inUseCoils],
                  ['Depleted',              reportData.depletedCoils],
                ],
                foot: ['Total Available Material', fmtM(reportData.totalAvailableMaterialLength)],
              }}
              right={{
                title: 'Stock Entry Activity (Period)',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Stock Entries Created',  reportData.stockEntriesInPeriod],
                  ['Total Coils Received',   reportData.totalCoilsReceivedInPeriod],
                  ['Avg Coils per Entry',
                    reportData.stockEntriesInPeriod > 0
                      ? (safeNum(reportData.totalCoilsReceivedInPeriod) / safeNum(reportData.stockEntriesInPeriod)).toFixed(1)
                      : '0'],
                  ['Available Stock (m)',    fmtM(reportData.totalAvailableMaterialLength)],
                ],
              }}
            />
          </div>

          {/* ── 2. RECENT STOCK ENTRIES — hidden if empty ── */}
          {hasRecentEntries && (
            <div className="inv-section">
              <SectionHead title={`${N()}. Recent Stock Entries`} />
              <T
                cols={['Entry Number', 'Supplier', 'Delivery Date', 'Coils', 'Driver', 'Plate No.']}
                rows={reportData.recentStockEntries.map(e => [
                  e.entryNumber,
                  e.supplierName,
                  formatDate(e.deliveryDate),
                  e.numberOfCoils,
                  e.driverName || 'N/A',
                  e.carPlateNo  || 'N/A',
                ])}
              />
            </div>
          )}

          {/* ── 3. MATERIAL CONSUMPTION & PRODUCTION ── */}
          <div className="inv-section">
            <SectionHead title={`${N()}. Material Consumption & Production`} />
            <Grid2
              left={{
                title: 'Consumption Metrics',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Material Consumed (m)',   fmtM(reportData.totalMaterialConsumedInPeriod)],
                  ['Avg Daily Consumption (m)',     fmtM(reportData.averageDailyConsumption)],
                  ['Production Records in Period',  reportData.productionRecordsInPeriod],
                ],
              }}
              right={{
                title: 'Finished Goods',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Finished Sheets (Period)', reportData.totalFinishedProductsInPeriod],
                  ['Approved Productions',     reportData.approvedProductionsInPeriod],
                  ['Pending Approvals',        reportData.pendingApprovals],
                ],
              }}
            />
          </div>

          {/* ── LOW STOCK — hidden if empty ── */}
          {hasLowStock && (
            <div className="inv-section">
              <SectionHead title={`${N()}. Low Stock Coils (< 20% Remaining)`} />
              <T
                cols={['Coil Number', 'Specification', 'Remaining (m)', 'Original (m)', '% Left']}
                rows={reportData.lowStockItems.map(item => [
                  item.coilNumber,
                  `${item.color} – ${item.type} (${item.width} cm, BG${item.bg})`,
                  fmt(item.remainingLength, 2),
                  fmt(item.originalLength,  2),
                  pctBadge(item.percentageRemaining),
                ])}
              />
            </div>
          )}

          {/* ── OVER-STOCK — hidden if empty ── */}
          {hasOverStock && (
            <div className="inv-section">
              <SectionHead title={`${N()}. Over-Stock Items (> 5 Coils Same Spec)`} />
              <T
                cols={['Type', 'Color', 'Width (cm)', 'BG', 'Qty', 'Total Length (m)', 'Note']}
                rows={reportData.overStockItems.map(item => [
                  item.type,
                  item.color,
                  item.width,
                  item.bg,
                  `${item.quantity} coils`,
                  fmt(item.totalLength, 2),
                  item.reason,
                ])}
              />
            </div>
          )}

          {/* ── SUPPLIER PERFORMANCE — hidden if empty ── */}
          {hasSuppliers && (
            <div className="inv-section">
              <SectionHead title={`${N()}. Supplier Performance`} />
              <T
                cols={['Supplier Name', 'Deliveries (Period)', 'Total Coils Supplied', 'Last Delivery Date']}
                rows={reportData.topSuppliers.map(s => [
                  s.supplierName,
                  s.deliveriesInPeriod,
                  `${s.totalCoilsSupplied} coils`,
                  formatDate(s.lastDeliveryDate),
                ])}
                foot={[
                  'TOTALS',
                  reportData.topSuppliers.reduce((a, s) => a + s.deliveriesInPeriod, 0),
                  `${reportData.topSuppliers.reduce((a, s) => a + s.totalCoilsSupplied, 0)} coils`,
                  '—',
                ]}
              />
            </div>
          )}

          {/* ── ALERTS — bottom, card list (no table) ── */}
          <div className="inv-alerts-section">
            <div className="inv-alerts-heading">
              <h3>{N()}. Active Alerts</h3>
            </div>
            {reportData.alerts?.length > 0 ? (
              <div className="inv-alerts-list">
                {reportData.alerts.map((alert, i) => (
                  <div key={i} className="inv-alert-card">
                    <div className="inv-alert-dot" />
                    <span className="inv-alert-text">{alert}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="inv-no-alerts">
                ✓ No active alerts — all inventory metrics are within normal parameters.
              </div>
            )}
          </div>

          {/* ── PREPARED BY / APPROVED BY + FOOTER (same page, no break) ── */}
          <div className="inv-signature-footer-block">

            {/* Signature boxes — no heading */}
            <div className="inv-signature-grid">

              {/* Prepared By */}
              <div className="inv-signature-box">
                <div className="inv-signature-box-title">Prepared By</div>
                <div className="inv-signature-line-wrap">
                  <span className="inv-signature-line" />
                  <div className="inv-signature-label">Signature</div>
                  <div className="inv-signature-role">Stock Manager</div>
                </div>
                <div className="inv-signature-date-row">
                  <span className="inv-signature-date-label">Date:</span>
                  <span className="inv-signature-date-line" />
                </div>
              </div>

              {/* Approved By */}
              <div className="inv-signature-box">
                <div className="inv-signature-box-title">Approved By</div>
                <div className="inv-signature-line-wrap">
                  <span className="inv-signature-line" />
                  <div className="inv-signature-label">Signature</div>
                  <div className="inv-signature-role">Director of Operations</div>
                </div>
                <div className="inv-signature-date-row">
                  <span className="inv-signature-date-label">Date:</span>
                  <span className="inv-signature-date-line" />
                </div>
              </div>

            </div>
          </div>

        </div>
      ); })()}

      {/* Empty state */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No report generated yet</p>
          <p className="text-gray-400 text-sm">Select a date range and click "Generate Report" to view your inventory analysis</p>
        </div>
      )}
    </div>
  );
};

export default InventoryReportContent;