import React, { useState, useRef } from 'react';
import { FileText, Download, Loader, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import taskApiService from '../../services/taskApiService';
import html2pdf from 'html2pdf.js';

/* ─────────────────────────────────────────────
   PDF STYLES  (mirrors InventoryReportContent)
───────────────────────────────────────────── */
const PRINT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .prod-pdf * { box-sizing: border-box; }
  .prod-pdf {
    font-family: 'Inter', Arial, sans-serif;
    font-size: 12px;
    color: #1a1a1a;
    background: #fff;
  }

  /* ── HEADER ── */
  .prod-header {
    background: #fff;
    padding: 36px 48px 28px;
    border-bottom: 3px solid #16a34a;
  }
  .prod-header-top {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 24px;
    margin-bottom: 20px;
  }
  .prod-header-logo {
    display: flex;
    align-items: center;
    justify-content: flex-start;
  }
  .prod-header-logo img {
    height: 64px;
    width: auto;
    object-fit: contain;
  }
  .prod-header-center { text-align: center; flex-shrink: 0; }
  .prod-header-title {
    font-size: 24px;
    font-weight: 700;
    color: #14532d;
    margin: 0 0 4px;
    letter-spacing: -0.5px;
    line-height: 1.2;
    white-space: nowrap;
  }
  .prod-header-subtitle {
    font-size: 11px;
    color: #16a34a;
    text-transform: uppercase;
    letter-spacing: 2px;
    font-weight: 500;
    margin: 0;
  }
  .prod-header-period { text-align: right; flex-shrink: 0; }
  .prod-header-period-label {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .prod-header-period-value {
    font-size: 14px;
    font-weight: 700;
    color: #14532d;
    line-height: 1.4;
  }
  .prod-header-period-sep { font-size: 11px; color: #9ca3af; margin: 1px 0; }
  .prod-header-meta {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5;
    border-radius: 8px;
    overflow: hidden;
  }
  .prod-header-meta-cell {
    padding: 10px 14px;
    border-right: 1px solid #d1fae5;
  }
  .prod-header-meta-cell:last-child { border-right: none; }
  .prod-header-meta-cell .lbl {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .prod-header-meta-cell .val {
    font-size: 12px;
    font-weight: 600;
    color: #14532d;
  }

  /* ── SECTIONS ── */
  .prod-section {
    padding: 22px 48px;
    border-bottom: 1px solid #e5e7eb;
  }
  .prod-section-heading {
    display: flex;
    align-items: center;
    margin: 0 0 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid #16a34a;
  }
  .prod-section-heading h3 {
    font-size: 13px;
    font-weight: 700;
    color: #14532d;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }

  /* ── TABLES ── */
  .prod-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    margin-bottom: 16px;
  }
  .prod-table:last-child { margin-bottom: 0; }
  .prod-table thead tr { background: #166534; }
  .prod-table thead th {
    padding: 9px 12px;
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #fff;
  }
  .prod-table thead th:last-child { text-align: right; }
  .prod-table tbody tr:nth-child(odd)  { background: #f0fdf4; }
  .prod-table tbody tr:nth-child(even) { background: #fff; }
  .prod-table tbody td {
    padding: 8px 12px;
    border-bottom: 1px solid #d1fae5;
    color: #1a1a1a;
    vertical-align: middle;
  }
  .prod-table tbody td:first-child { font-weight: 500; }
  .prod-table tbody td:last-child  { text-align: right; font-weight: 600; color: #166534; }
  .prod-table tfoot td {
    padding: 9px 12px;
    background: #14532d;
    font-weight: 700;
    font-size: 12px;
    color: #fff;
  }
  .prod-table tfoot td:last-child { text-align: right; }

  /* last-child override for multi-col tables */
  .prod-table.no-right-align tbody td:last-child { text-align: left; color: #1a1a1a; font-weight: 400; }
  .prod-table.no-right-align thead th:last-child { text-align: left; }

  /* ── TWO-COLUMN GRID ── */
  .prod-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .prod-grid-3 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr;
    gap: 16px;
  }
  .prod-grid-4 {
    display: grid;
    grid-template-columns: 1fr 1fr 1fr 1fr;
    gap: 12px;
  }
  .prod-table-box-title {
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
  .prod-badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 10px;
    font-weight: 700;
  }
  .prod-badge-green  { background: #dcfce7; color: #166534; }
  .prod-badge-yellow { background: #fef9c3; color: #854d0e; }
  .prod-badge-red    { background: #fee2e2; color: #991b1b; }
  .prod-badge-blue   { background: #dbeafe; color: #1e40af; }
  .prod-badge-orange { background: #ffedd5; color: #9a3412; }

  /* ── INSIGHTS / RECOMMENDATIONS ── */
  .prod-insight-box {
    padding: 14px 18px;
    border-radius: 6px;
    border-left: 4px solid #2563eb;
    background: #eff6ff;
    margin-bottom: 10px;
  }
  .prod-insight-box.amber {
    border-left-color: #d97706;
    background: #fffbeb;
  }
  .prod-insight-box-title {
    font-size: 11px;
    font-weight: 700;
    color: #1e3a8a;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    margin-bottom: 8px;
  }
  .prod-insight-box.amber .prod-insight-box-title { color: #78350f; }
  .prod-insight-list { margin: 0; padding-left: 16px; }
  .prod-insight-list li {
    font-size: 11px;
    color: #1e40af;
    margin-bottom: 4px;
    line-height: 1.5;
  }
  .prod-insight-box.amber .prod-insight-list li { color: #92400e; }

  /* ── SIGNATURE + FOOTER BLOCK ── */
  .prod-signature-footer-block {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .prod-signature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    padding: 28px 48px 24px;
    border-top: 1px solid #e5e7eb;
  }
  .prod-signature-box {
    border: 1px solid #d1fae5;
    border-radius: 8px;
    padding: 20px 24px 16px;
    background: #f9fffe;
  }
  .prod-signature-box-title {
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
  .prod-signature-line {
    border: none;
    border-bottom: 1.5px solid #374151;
    width: 100%;
    margin-bottom: 8px;
    height: 28px;
    display: block;
  }
  .prod-signature-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    text-align: center;
  }
  .prod-signature-role {
    font-size: 10px;
    color: #374151;
    font-weight: 600;
    text-align: center;
    margin-top: 6px;
  }
  .prod-signature-date-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
  }
  .prod-signature-date-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    white-space: nowrap;
  }
  .prod-signature-date-line {
    flex: 1;
    border: none;
    border-bottom: 1.5px solid #374151;
    height: 18px;
    display: block;
  }

  /* ── FOOTER ── */
  .prod-footer {
    background: #14532d;
    color: rgba(255,255,255,0.65);
    padding: 14px 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10px;
  }
  .prod-footer strong { color: #fff; }
`;

/* ─────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────── */
const ProductionPerformanceReport = () => {
  const { token } = useAuth();
  const [reportData, setReportData]   = useState(null);
  const [taskData,   setTaskData]     = useState(null);
  const [loading,    setLoading]      = useState(false);
  const [error,      setError]        = useState('');
  const [generating, setGenerating]   = useState(false);
  const reportRef = useRef(null);

  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    endDate:   new Date().toISOString().slice(0, 16),
  });

  /* ── helpers ── */
  const fmt  = (v, d = 2) => { const n = parseFloat(v); return isNaN(n) ? '0' : n.toFixed(d); };
  const fmtM = (v) => `${fmt(v, 2)} m`;

  const formatDate = (s) =>
    s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const formatDateShort = (s) =>
    s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
  const formatDateTime = (s) =>
    s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';

  const getGrade = (score) => {
    if (score >= 90) return 'A+';
    if (score >= 80) return 'A';
    if (score >= 70) return 'B';
    if (score >= 60) return 'C';
    return 'D';
  };

  const gradeBadge = (score) => {
    const g = getGrade(score);
    const cls = g === 'A+' || g === 'A' ? 'green' : g === 'B' ? 'blue' : g === 'C' ? 'yellow' : 'red';
    return <span className={`prod-badge prod-badge-${cls}`}>{g}</span>;
  };

  const statusBadge = (wasCorrected) =>
    wasCorrected
      ? <span className="prod-badge prod-badge-yellow">Corrected</span>
      : <span className="prod-badge prod-badge-green">Approved</span>;

  /* ── fetch ── */
  const fetchReport = async () => {
    setLoading(true); setError('');
    try {
      const report = await inventoryApiService.getProductionPerformanceReport(
        token,
        new Date(dateRange.startDate).toISOString(),
        new Date(dateRange.endDate).toISOString()
      );
      setReportData(report);

      try {
        const startDate = new Date(dateRange.startDate).toISOString().split('T')[0];
        const endDate   = new Date(dateRange.endDate).toISOString().split('T')[0];
        const allTasks  = await taskApiService.getTasksByDateRange(token, startDate, endDate);
        const overdueTasks = await taskApiService.getOverdueTasks(token);

        const completed   = allTasks.filter(t => t.status === 'COMPLETED');
        const inProgress  = allTasks.filter(t => t.status === 'IN_PROGRESS');
        const morning     = completed.filter(t => t.assignedShift === 'MORNING');
        const afternoon   = completed.filter(t => t.assignedShift === 'AFTERNOON');
        const onTime      = completed.filter(t => t.actualDays && t.estimatedDays && t.actualDays <= t.estimatedDays);
        const late        = completed.filter(t => t.actualDays && t.estimatedDays && t.actualDays > t.estimatedDays);

        const avg = (arr, key, fallback = 0) =>
          arr.length > 0 ? arr.reduce((s, t) => s + (t[key] || fallback), 0) / arr.length : 0;

        setTaskData({
          totalTasks:        allTasks.length,
          completedTasks:    completed.length,
          inProgressTasks:   inProgress.length,
          assignedTasks:     allTasks.filter(t => t.status === 'ASSIGNED').length,
          cancelledTasks:    allTasks.filter(t => t.status === 'CANCELLED').length,
          overdueTasks:      overdueTasks.length,
          productionTasks:   allTasks.filter(t => t.taskType === 'PRODUCTION').length,
          packingTasks:      allTasks.filter(t => t.taskType === 'PACKING').length,
          avgPerformance:    Math.round(avg(completed, 'performanceScore') * 10) / 10,
          avgQuality:        Math.round(avg(completed, 'qualityScore', 100) * 10) / 10,
          avgCompletionTime: Math.round(avg(completed, 'actualDays') * 10) / 10,
          morningShift:   { tasks: morning.length,   avgPerf: Math.round(avg(morning,   'performanceScore') * 10) / 10 },
          afternoonShift: { tasks: afternoon.length,  avgPerf: Math.round(avg(afternoon, 'performanceScore') * 10) / 10 },
          onTimeTasks:  onTime.length,
          lateTasks:    late.length,
          onTimeRate:   completed.length > 0 ? Math.round((onTime.length / completed.length) * 1000) / 10 : 0,
          topTasks:     [...completed].sort((a, b) => (b.performanceScore || 0) - (a.performanceScore || 0)).slice(0, 10),
        });
      } catch (taskErr) {
        console.warn('Task fetch failed:', taskErr);
        setTaskData(null);
      }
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
        filename: `Production_Performance_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.prod-section', 'table', '.prod-signature-footer-block'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  /* ── render sub-components ── */
  const SectionHead = ({ title }) => (
    <div className="prod-section-heading"><h3>{title}</h3></div>
  );

  const T = ({ title, cols, rows, foot, noRightAlign }) => (
    <div>
      {title && <div className="prod-table-box-title">{title}</div>}
      <table className={`prod-table${noRightAlign ? ' no-right-align' : ''}`}>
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
    <div className="prod-grid-2">
      <T {...left} />
      <T {...right} />
    </div>
  );

  /* section counter */
  let n = 0;
  const N = () => { n++; return n; };

  const completionRate = taskData && taskData.totalTasks > 0
    ? Math.round((taskData.completedTasks / taskData.totalTasks) * 100)
    : 0;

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

      {/* Controls */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Report Configuration</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input type="datetime-local" value={dateRange.startDate} disabled={loading}
              onChange={e => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input type="datetime-local" value={dateRange.endDate} disabled={loading}
              onChange={e => setDateRange({ ...dateRange, endDate: e.target.value })}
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
        <div ref={reportRef} className="prod-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* ── HEADER ── */}
          <div className="prod-header">
            <div className="prod-header-top">
              <div className="prod-header-logo">
                <img src="/logo.png" alt="Madras Material Logo" crossOrigin="anonymous" />
              </div>
              <div className="prod-header-center">
                <div className="prod-header-title">Production Performance Report</div>
                <div className="prod-header-subtitle">Tasks · Output · Shifts · Quality · Capacity</div>
              </div>
              <div className="prod-header-period">
                <div className="prod-header-period-label">Report Period</div>
                <div className="prod-header-period-value">{formatDate(reportData.dateRangeStart)}</div>
                <div className="prod-header-period-sep">—</div>
                <div className="prod-header-period-value">{formatDate(reportData.dateRangeEnd)}</div>
              </div>
            </div>
            <div className="prod-header-meta">
              {[
                { lbl: 'Period Start', val: formatDate(reportData.dateRangeStart) },
                { lbl: 'Period End',   val: formatDate(reportData.dateRangeEnd) },
                { lbl: 'Generated By', val: reportData.generatedBy },
                { lbl: 'Generated At', val: formatDateTime(reportData.reportGeneratedAt) },
              ].map((c, i) => (
                <div key={i} className="prod-header-meta-cell">
                  <div className="lbl">{c.lbl}</div>
                  <div className="val">{c.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── 1. PRODUCTION VOLUME OVERVIEW ── */}
          <div className="prod-section">
            <SectionHead title={`${N()}. Production Volume Overview`} />
            <Grid2
              left={{
                title: 'Output Summary',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Production Records',    reportData.totalProductionRecords],
                  ['Total Sheets Produced', reportData.totalSheetsProduced?.toLocaleString()],
                  ['Material Consumed',     fmtM(reportData.totalMaterialConsumed)],
                  ['Coils Consumed',        reportData.coilsConsumed],
                ],
              }}
              right={{
                title: 'Daily Averages',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Avg Daily Production', `${fmt(reportData.averageDailyProduction, 1)} sheets`],
                  ['Avg Daily Material',   fmtM(reportData.averageDailyMaterialUsage)],
                  ['Efficiency',           `${fmt(reportData.sheetsPerMeter, 3)} sh/m`],
                  ['Available Material',   fmtM(reportData.currentAvailableMaterial)],
                ],
              }}
            />
          </div>

          {/* ── 2. QUALITY & APPROVAL METRICS ── */}
          <div className="prod-section">
            <SectionHead title={`${N()}. Quality & Approval Metrics`} />
            <Grid2
              left={{
                title: 'Approval Breakdown',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Approved Productions',  reportData.approvedProductions],
                  ['Corrected Productions', reportData.correctedProductions],
                  ['Pending Approval',      reportData.pendingApprovalSheets],
                ],
                foot: ['Approval Rate', `${fmt(reportData.approvalRate, 1)}%`],
              }}
              right={{
                title: 'Capacity',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Max Sheets Possible', reportData.maxSheetsPossible?.toLocaleString()],
                  ['Available Coils',     reportData.numberOfAvailableCoils],
                  ['Correction Rate',     `${fmt(reportData.correctionRate, 1)}%`],
                ],
              }}
            />
          </div>

          {/* ── 3. TASK MANAGEMENT OVERVIEW (conditional) ── */}
          {taskData && (
            <div className="prod-section">
              <SectionHead title={`${N()}. Task Management Overview`} />
              <Grid2
                left={{
                  title: 'Task Status',
                  cols: ['Status', 'Count'],
                  rows: [
                    ['Total Tasks',    taskData.totalTasks],
                    ['Completed',      taskData.completedTasks],
                    ['In Progress',    taskData.inProgressTasks],
                    ['Assigned',       taskData.assignedTasks],
                    ['Cancelled',      taskData.cancelledTasks],
                    ['Overdue',        taskData.overdueTasks],
                  ],
                  foot: ['Completion Rate', `${completionRate}%`],
                }}
                right={{
                  title: 'Performance Scores',
                  cols: ['Metric', 'Value'],
                  rows: [
                    ['Avg Performance Score', `${taskData.avgPerformance} / 100`],
                    ['Avg Quality Score',     `${taskData.avgQuality} / 100`],
                    ['On-Time Rate',          `${taskData.onTimeRate}%`],
                    ['On-Time Tasks',         `${taskData.onTimeTasks} of ${taskData.completedTasks}`],
                    ['Late Tasks',            taskData.lateTasks],
                    ['Avg Completion Time',   `${taskData.avgCompletionTime} days`],
                  ],
                }}
              />
            </div>
          )}

          {/* ── 4. TASK TYPE DISTRIBUTION (conditional) ── */}
          {taskData && (
            <div className="prod-section">
              <SectionHead title={`${N()}. Task Type & Shift Distribution`} />
              <Grid2
                left={{
                  title: 'Task Types',
                  cols: ['Type', 'Count', '% of Total'],
                  rows: [
                    ['Production Tasks', taskData.productionTasks,
                      taskData.totalTasks > 0 ? `${Math.round((taskData.productionTasks / taskData.totalTasks) * 100)}%` : '0%'],
                    ['Packing Tasks', taskData.packingTasks,
                      taskData.totalTasks > 0 ? `${Math.round((taskData.packingTasks / taskData.totalTasks) * 100)}%` : '0%'],
                  ],
                  foot: ['Total', taskData.totalTasks, '100%'],
                }}
                right={{
                  title: 'Shift Performance',
                  cols: ['Shift', 'Tasks Done', 'Avg Score', 'Grade'],
                  rows: [
                    ['Morning (6 AM–2 PM)',    taskData.morningShift.tasks,   `${taskData.morningShift.avgPerf}/100`,   getGrade(taskData.morningShift.avgPerf)],
                    ['Afternoon (2 PM–10 PM)', taskData.afternoonShift.tasks, `${taskData.afternoonShift.avgPerf}/100`, getGrade(taskData.afternoonShift.avgPerf)],
                  ],
                }}
              />
            </div>
          )}

          {/* ── 5. TOP PERFORMING TASKS (conditional) ── */}
          {taskData?.topTasks?.length > 0 && (
            <div className="prod-section">
              <SectionHead title={`${N()}. Top Performing Tasks`} />
              <T
                noRightAlign
                cols={['Task #', 'Type', 'Shift', 'Performance', 'Quality', 'Days (Act/Est)', 'Qty (Done/Assigned)']}
                rows={taskData.topTasks.map(t => [
                  t.taskNumber,
                  t.taskType,
                  t.assignedShift,
                  <span key="p" className="prod-badge prod-badge-green">{t.performanceScore}/100</span>,
                  `${t.qualityScore}/100`,
                  `${t.actualDays}/${t.estimatedDays}`,
                  `${t.quantityCompleted}/${t.quantityAssigned}`,
                ])}
              />
            </div>
          )}

          {/* ── 6. TOP 10 PRODUCTIONS ── */}
          {reportData.topProductions?.length > 0 && (
            <div className="prod-section">
              <SectionHead title={`${N()}. Top 10 Productions`} />
              <T
                noRightAlign
                cols={['Production #', 'Sheets', 'Material Used', 'Date', 'Produced By', 'Status']}
                rows={reportData.topProductions.map(p => [
                  p.productionNumber,
                  p.sheetsProduced?.toLocaleString(),
                  fmtM(p.materialUsed),
                  formatDateShort(p.productionDate),
                  p.producedBy,
                  statusBadge(p.wasCorrected),
                ])}
              />
            </div>
          )}

          {/* ── 7. PRODUCER PERFORMANCE ── */}
          {reportData.producerPerformance?.length > 0 && (
            <div className="prod-section">
              <SectionHead title={`${N()}. Producer Performance`} />
              <T
                cols={['Producer Name', 'Records', 'Total Sheets', 'Corrections', 'Avg / Production']}
                rows={reportData.producerPerformance.map(p => [
                  p.producerName,
                  p.totalProductionRecords,
                  p.totalSheetsProduced?.toLocaleString(),
                  p.correctionsReceived,
                  `${p.averageSheetsPerProduction} sheets`,
                ])}
                foot={[
                  'TOTALS',
                  reportData.producerPerformance.reduce((a, p) => a + p.totalProductionRecords, 0),
                  reportData.producerPerformance.reduce((a, p) => a + p.totalSheetsProduced, 0).toLocaleString(),
                  reportData.producerPerformance.reduce((a, p) => a + p.correctionsReceived, 0),
                  '—',
                ]}
              />
            </div>
          )}

          {/* ── 8. DAILY PRODUCTION BREAKDOWN ── */}
          {reportData.dailyProductionSummary?.length > 0 && (
            <div className="prod-section">
              <SectionHead title={`${N()}. Daily Production Breakdown`} />
              <T
                cols={['Date', 'Sheets Produced']}
                rows={reportData.dailyProductionSummary.map(d => [
                  formatDateShort(d.date),
                  d.sheetsProduced?.toLocaleString(),
                ])}
                foot={[
                  'TOTAL',
                  reportData.dailyProductionSummary.reduce((a, d) => a + (d.sheetsProduced || 0), 0).toLocaleString(),
                ]}
              />
            </div>
          )}

          {/* ── RECOMMENDATIONS (conditional) ── */}
          {reportData.recommendations?.length > 0 && (
            <div className="prod-section">
              <SectionHead title={`${N()}. Recommendations`} />
              <div className="prod-insight-box amber">
                <div className="prod-insight-box-title">Recommendations</div>
                <ul className="prod-insight-list">
                  {reportData.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </div>
          )}

          {/* ── SIGNATURE + FOOTER (never split) ── */}
          <div className="prod-signature-footer-block">

            <div className="prod-signature-grid">
              {/* Prepared By */}
              <div className="prod-signature-box">
                <div className="prod-signature-box-title">Prepared By</div>
                <span className="prod-signature-line" />
                <div className="prod-signature-label">Signature</div>
                <div className="prod-signature-role">Production Manager</div>
                <div className="prod-signature-date-row">
                  <span className="prod-signature-date-label">Date:</span>
                  <span className="prod-signature-date-line" />
                </div>
              </div>

              {/* Approved By */}
              <div className="prod-signature-box">
                <div className="prod-signature-box-title">Approved By</div>
                <span className="prod-signature-line" />
                <div className="prod-signature-label">Signature</div>
                <div className="prod-signature-role">Director of Operations</div>
                <div className="prod-signature-date-row">
                  <span className="prod-signature-date-label">Date:</span>
                  <span className="prod-signature-date-line" />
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
          <p className="text-gray-400 text-sm">Select a date range and click "Generate Report" to view your production performance analysis</p>
        </div>
      )}
    </div>
  );
};

export default ProductionPerformanceReport;