import React, { useState, useRef } from 'react';
import {
  FileText, Download, AlertCircle, CheckCircle,
  ChevronDown, Loader, X, BarChart3, TrendingUp, TrendingDown,
  DollarSign, CreditCard, AlertTriangle, Calendar
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import html2pdf from 'html2pdf.js';

/* ─────────────────────────────────────────────
   PDF STYLES  (mirrors admin report style)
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

  /* ── Header ── */
  .fin-header { background: #fff; padding: 36px 48px 28px; border-bottom: 3px solid #16a34a; }
  .fin-header-top {
    display: grid; grid-template-columns: 1fr auto 1fr;
    align-items: center; gap: 24px; margin-bottom: 20px;
  }
  .fin-header-logo { display: flex; align-items: center; justify-content: flex-start; }
  .fin-header-logo img { height: 64px; width: auto; object-fit: contain; }
  .fin-header-center { text-align: center; flex-shrink: 0; }
  .fin-header-title {
    font-size: 24px; font-weight: 700; color: #14532d;
    margin: 0 0 4px; letter-spacing: -0.5px; line-height: 1.2; white-space: nowrap;
  }
  .fin-header-subtitle {
    font-size: 11px; color: #16a34a; text-transform: uppercase;
    letter-spacing: 2px; font-weight: 500; margin: 0;
  }
  .fin-header-period { text-align: right; flex-shrink: 0; }
  .fin-header-period-label { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 3px; }
  .fin-header-period-value { font-size: 14px; font-weight: 700; color: #14532d; line-height: 1.4; }
  .fin-header-period-sep { font-size: 11px; color: #9ca3af; margin: 1px 0; }
  .fin-header-meta {
    display: grid; grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5; border-radius: 8px; overflow: hidden;
  }
  .fin-header-meta-cell { padding: 10px 14px; border-right: 1px solid #d1fae5; }
  .fin-header-meta-cell:last-child { border-right: none; }
  .fin-header-meta-cell .lbl { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 3px; }
  .fin-header-meta-cell .val { font-size: 12px; font-weight: 600; color: #14532d; }

  /* ── Sections ── */
  .fin-section { padding: 22px 48px; border-bottom: 1px solid #e5e7eb; }
  .fin-section-heading {
    display: flex; align-items: center;
    margin: 0 0 14px; padding-bottom: 8px; border-bottom: 2px solid #16a34a;
  }
  .fin-section-heading h3 {
    font-size: 13px; font-weight: 700; color: #14532d;
    margin: 0; text-transform: uppercase; letter-spacing: 0.8px;
  }

  /* ── Tables ── */
  .fin-table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-bottom: 16px; }
  .fin-table:last-child { margin-bottom: 0; }
  .fin-table thead tr { background: #166534; }
  .fin-table thead th {
    padding: 7px 10px; text-align: center; font-size: 10px;
    font-weight: 600; text-transform: uppercase; letter-spacing: 1px; color: #fff;
  }
  .fin-table thead th:first-of-type { text-align: left; }
  .fin-table thead th.fin-num-col {
    width: 36px; text-align: center; padding: 7px 6px;
    color: rgba(255,255,255,0.65); font-size: 9px; letter-spacing: 0.5px;
  }
  .fin-table tbody tr:nth-child(odd)  { background: #f0fdf4; }
  .fin-table tbody tr:nth-child(even) { background: #fff; }
  .fin-table tbody td {
    padding: 4px 10px; border-bottom: 1px solid #d1fae5;
    color: #1a1a1a; vertical-align: middle; text-align: center; line-height: 1.35;
  }
  .fin-table tbody td:first-child { font-weight: 500; text-align: left; }
  .fin-table tbody td.fin-num-col {
    text-align: center; font-size: 10px; color: #9ca3af;
    font-weight: 500; padding: 4px 4px; width: 36px;
    border-right: 1px solid #e9f5ee;
  }
  .fin-table tfoot tr { border-top: 2px solid #16a34a; }
  .fin-table tfoot td {
    padding: 5px 10px; background: #f0fdf4;
    font-weight: 700; font-size: 11.5px; color: #14532d;
    border-bottom: none; text-align: center;
  }
  .fin-table tfoot td:first-child { text-align: left; }
  .fin-table tfoot td.fin-num-col {
    background: #f0fdf4; border-right: 1px solid #d1fae5; text-align: center;
  }
  .fin-table tfoot td.fin-total-amount { color: #166534; font-size: 12.5px; letter-spacing: 0.2px; }
  .fin-table.no-ra tbody td:last-child { color: #1a1a1a; font-weight: 400; }
  .fin-table.no-ra tbody td { text-align: center; }
  .fin-table.no-ra tbody td:first-child { text-align: left; }
  .fin-table.red-ra tbody td:last-child { color: #991b1b; }

  /* ── Layout ── */
  .fin-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .fin-table-box-title {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1px; color: #166534; margin-bottom: 6px;
    padding-bottom: 5px; border-bottom: 1px solid #bbf7d0;
  }

  /* ── Insight / compliance boxes ── */
  .fin-insight-box {
    padding: 14px 18px; border-radius: 6px;
    border-left: 4px solid #2563eb; background: #eff6ff; margin-bottom: 10px;
  }
  .fin-insight-box.amber { border-left-color: #d97706; background: #fffbeb; }
  .fin-insight-box.green { border-left-color: #16a34a; background: #f0fdf4; }
  .fin-insight-box.red   { border-left-color: #dc2626; background: #fff5f5; }
  .fin-insight-box-title {
    font-size: 11px; font-weight: 700; color: #1e3a8a;
    text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px;
  }
  .fin-insight-box.amber .fin-insight-box-title { color: #78350f; }
  .fin-insight-box.green .fin-insight-box-title { color: #14532d; }
  .fin-insight-box.red   .fin-insight-box-title { color: #991b1b; }
  .fin-insight-list { margin: 0; padding-left: 16px; }
  .fin-insight-list li { font-size: 11px; color: #1e40af; margin-bottom: 4px; line-height: 1.5; }
  .fin-insight-box.amber .fin-insight-list li { color: #92400e; }
  .fin-insight-box.green .fin-insight-list li { color: #166534; }
  .fin-insight-box.red   .fin-insight-list li { color: #991b1b; }

  /* ── Summary KPI row ── */
  .fin-kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 16px; }
  .fin-kpi-card {
    border: 1px solid #d1fae5; border-radius: 8px; padding: 14px 16px;
    background: #f0fdf4; text-align: center;
  }
  .fin-kpi-card .kpi-label { font-size: 9px; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 4px; }
  .fin-kpi-card .kpi-value { font-size: 18px; font-weight: 700; color: #14532d; line-height: 1.2; }
  .fin-kpi-card .kpi-sub   { font-size: 10px; color: #6b7280; margin-top: 2px; }
  .fin-kpi-card.red   { background: #fff5f5; border-color: #fecaca; }
  .fin-kpi-card.red   .kpi-value { color: #991b1b; }
  .fin-kpi-card.amber { background: #fffbeb; border-color: #fde68a; }
  .fin-kpi-card.amber .kpi-value { color: #92400e; }
  .fin-kpi-card.blue  { background: #eff6ff; border-color: #bfdbfe; }
  .fin-kpi-card.blue  .kpi-value { color: #1e40af; }

  /* ── Badge ── */
  .fin-badge { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: 700; }
  .fin-badge-green  { background: #dcfce7; color: #166534; }
  .fin-badge-yellow { background: #fef9c3; color: #854d0e; }
  .fin-badge-red    { background: #fee2e2; color: #991b1b; }
  .fin-badge-blue   { background: #dbeafe; color: #1e40af; }

  /* ── Signature / footer ── */
  .fin-signature-footer-block { page-break-inside: avoid; break-inside: avoid; }
  .fin-signature-grid {
    display: grid; grid-template-columns: 1fr 1fr;
    gap: 32px; padding: 28px 48px 24px; border-top: 1px solid #e5e7eb;
  }
  .fin-signature-box {
    border: 1px solid #d1fae5; border-radius: 8px;
    padding: 20px 24px 16px; background: #f9fffe;
  }
  .fin-signature-box-title {
    font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1.5px; color: #14532d; text-align: center;
    margin-bottom: 28px; padding-bottom: 8px; border-bottom: 1px solid #bbf7d0;
  }
  .fin-signature-line {
    border: none; border-bottom: 1.5px solid #374151;
    width: 100%; margin-bottom: 8px; height: 28px; display: block;
  }
  .fin-signature-label { font-size: 10px; color: #6b7280; font-weight: 500; text-align: center; }
  .fin-signature-role  { font-size: 10px; color: #374151; font-weight: 600; text-align: center; margin-top: 6px; }
  .fin-signature-date-row { display: flex; align-items: center; gap: 8px; margin-top: 14px; }
  .fin-signature-date-label { font-size: 10px; color: #6b7280; font-weight: 500; white-space: nowrap; }
  .fin-signature-date-line  { flex: 1; border: none; border-bottom: 1.5px solid #374151; height: 18px; display: block; }
`;

/* ─────────────────────────────────────────────
   REPORT TYPE OPTIONS
───────────────────────────────────────────── */
const REPORT_TYPES = [
  { value: 'expense',          label: 'Expense Report' },
  { value: 'account_balances', label: 'Account Balances Report' },
];

/* ─────────────────────────────────────────────
   HELPER – STATUS BADGE HTML
───────────────────────────────────────────── */
const statusBadgeHtml = (status) => {
  const map = {
    PAID:         'fin-badge-green',
    PENDING:      'fin-badge-yellow',
    OVERDUE:      'fin-badge-red',
    PARTIAL:      'fin-badge-blue',
    PARTIAL_PAID: 'fin-badge-blue',
  };
  const cls = map[status] || 'fin-badge-yellow';
  return `<span class="fin-badge ${cls}">${status}</span>`;
};

/* ─────────────────────────────────────────────
   MAIN COMPONENT
───────────────────────────────────────────── */
const FinancialReportPage = () => {
  const { token, user } = useAuth();
  const [loading,      setLoading]      = useState(false);
  const [reportData,   setReportData]   = useState(null);
  const [error,        setError]        = useState('');
  const [generating,   setGenerating]   = useState(false);
  const [reportType,   setReportType]   = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dateError,    setDateError]    = useState('');
  const reportRef = useRef(null);

  const nowISO = new Date().toISOString().slice(0, 16);
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    endDate:   new Date().toISOString().slice(0, 16),
  });

  /* ── date validation ── */
  const validateDates = (start, end) => {
    const now = new Date(), s = new Date(start), e = new Date(end);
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

  /* ── number / date helpers ── */
  const safeNum  = (v) => { const n = parseFloat(v); return isNaN(n) || !isFinite(n) ? 0 : n; };
  const fmtC     = (v) => new Intl.NumberFormat('en-RW', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(safeNum(v));
  const fmtDate  = (s) => s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const fmtDateS = (s) => s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
  const fmtDT    = (s) => s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';

  /* ── AR / AP aggregations ── */
  const buildARStats = (allAR) => ({
    totalOutstanding: allAR.filter(r => r.status !== 'PAID').reduce((s, r) => s + safeNum(r.balanceDue), 0),
    totalOverdue:     allAR.filter(r => r.status === 'OVERDUE').reduce((s, r) => s + safeNum(r.balanceDue), 0),
    totalAll:         allAR.reduce((s, r) => s + safeNum(r.totalAmountDue), 0),
    totalCollected:   allAR.reduce((s, r) => s + safeNum(r.amountPaid), 0),
    pendingCount:     allAR.filter(r => ['PENDING', 'PARTIAL'].includes(r.status)).length,
    overdueCount:     allAR.filter(r => r.status === 'OVERDUE').length,
    paidCount:        allAR.filter(r => r.status === 'PAID').length,
    totalCount:       allAR.length,
  });

  const buildAPStats = (allAP) => ({
    totalOutstanding: allAP.filter(p => p.status !== 'PAID').reduce((s, p) => s + safeNum(p.balanceDue), 0),
    totalOverdue:     allAP.filter(p => p.status === 'OVERDUE').reduce((s, p) => s + safeNum(p.balanceDue), 0),
    totalAll:         allAP.reduce((s, p) => s + safeNum(p.totalAmountDue), 0),
    totalPaid:        allAP.reduce((s, p) => s + safeNum(p.amountPaid), 0),
    pendingCount:     allAP.filter(p => ['PENDING', 'PARTIAL_PAID'].includes(p.status)).length,
    overdueCount:     allAP.filter(p => p.status === 'OVERDUE').length,
    paidCount:        allAP.filter(p => p.status === 'PAID').length,
    totalCount:       allAP.length,
  });

  /* ── fetch report data ── */
  const fetchReport = async () => {
    if (!reportType) { setError('Please select a report type before generating.'); return; }
    const dvErr = validateDates(dateRange.startDate, dateRange.endDate);
    if (dvErr) { setError(dvErr); return; }

    setLoading(true); setError('');
    try {
      const s = new Date(dateRange.startDate);
      const e = new Date(dateRange.endDate);

      if (reportType === 'expense') {
        // ── EXPENSE REPORT: fetch only expense data ──────────────────────
        // getExpenses must exist on orderApiService (or a dedicated expenseApiService)
        const expensesRaw = await orderApiService.getExpenses(
          token,
          s.toISOString(),
          e.toISOString()
        );

        // Normalise: backend may return an array or a wrapper object
        const expenses = Array.isArray(expensesRaw)
          ? expensesRaw
          : (expensesRaw?.expenses ?? expensesRaw?.content ?? []);

        setReportData({
          reportType,
          reportGeneratedAt: new Date().toISOString(),
          generatedBy:       `${user.firstName} ${user.lastName}`,
          dateRangeStart:    s.toISOString(),
          dateRangeEnd:      e.toISOString(),
          expenses,           // ← real expense rows
        });

      } else {
        // ── ACCOUNT BALANCES REPORT: fetch AR + AP ───────────────────────
        const [arR, apR] = await Promise.all([
          orderApiService.getAllAccountsReceivable(token),
          orderApiService.getAllAccountsPayable(token),
        ]);

        const safe    = (r) => (Array.isArray(r) ? r : []);
        const allAR   = safe(arR);
        const allAP   = safe(apR);
        const inRange = (arr) => arr.filter(x => {
          const d = new Date(x.createdAt);
          return d >= s && d <= e;
        });

        setReportData({
          reportType,
          reportGeneratedAt: new Date().toISOString(),
          generatedBy:       `${user.firstName} ${user.lastName}`,
          dateRangeStart:    s.toISOString(),
          dateRangeEnd:      e.toISOString(),
          receivables:       inRange(allAR),
          payables:          inRange(allAP),
          allReceivables:    allAR,
          allPayables:       allAP,
          arStats:           buildARStats(allAR),
          apStats:           buildAPStats(allAP),
        });
      }
    } catch (err) {
      setError('Failed to generate report: ' + (err.message || 'Unknown error'));
    } finally { setLoading(false); }
  };

  /* ── PDF export ── */
  const generatePDF = async () => {
    if (!reportData || !reportRef.current) return;
    setGenerating(true);
    try {
      const label = REPORT_TYPES.find(r => r.value === reportType)?.label || 'Report';
      await html2pdf().set({
        margin:      [0, 0, 0, 0],
        filename:    `Financial_${label.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`,
        image:       { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF:       { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak:   { mode: ['css', 'legacy'], avoid: ['.fin-section', 'table', '.fin-signature-footer-block'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  /* ── render helpers ── */
  const SectionHead = ({ title }) => (
    <div className="fin-section-heading"><h3>{title}</h3></div>
  );

  const T = ({ title, cols = [], rows = [], foot, noRA, redRA }) => (
    <div>
      {title && <div className="fin-table-box-title">{title}</div>}
      <table className={[
        'fin-table',
        noRA  ? 'no-ra'  : '',
        redRA ? 'red-ra' : '',
      ].filter(Boolean).join(' ')}>
        <thead>
          <tr>
            <th className="fin-num-col">#</th>
            {cols.map((c, i) => <th key={i}>{c}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td className="fin-num-col" />
              <td colSpan={cols.length} style={{ textAlign: 'center', color: '#6b7280', padding: '16px' }}>
                No records found in this period
              </td>
            </tr>
          ) : (
            rows.map((row, ri) => (
              <tr key={ri}>
                <td className="fin-num-col">{ri + 1}</td>
                {(Array.isArray(row) ? row : []).map((cell, ci) => (
                  <td key={ci} dangerouslySetInnerHTML={typeof cell === 'string' && cell.startsWith('<span') ? { __html: cell } : undefined}>
                    {typeof cell === 'string' && cell.startsWith('<span') ? undefined : cell}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
        {foot && (
          <tfoot>
            <tr>
              <td className="fin-num-col" />
              {foot.map((c, i) => (
                <td key={i} className={typeof c === 'string' && c.includes('RWF') ? 'fin-total-amount' : ''}>
                  {c}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );

  /* ── section counter ── */
  let n = 0;
  const N = () => { ++n; return n; };

  /* ── derived totals ── */
  const arStats  = reportData?.arStats  || {};
  const apStats  = reportData?.apStats  || {};

  /* ── REPORT BODY ── */
  const renderReportContent = () => {
    if (!reportData) return null;
    n = 0;
    const d = reportData;

    /* ════════════════════════════════════════════
       EXPENSE REPORT  — uses d.expenses (real data)
    ════════════════════════════════════════════ */
    if (d.reportType === 'expense') {
      const expenses = d.expenses || [];

      // Group by category for summary
      const byCategory = expenses.reduce((acc, exp) => {
        const cat = exp.category || 'UNCATEGORIZED';
        if (!acc[cat]) acc[cat] = 0;
        acc[cat] += safeNum(exp.amount);
        return acc;
      }, {});

      const totalExpenses = expenses.reduce((s, e) => s + safeNum(e.amount), 0);

      return (
        <>
          {/* ── Detailed Expense Ledger ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Expense in Selected Period`} />
            <T
              noRA
              cols={[
                'Expense #',
                'Date',
                'Category',
                'Description',
                'Supplier',
                'Payment Method',
                'Amount (RWF)',
              ]}
              rows={
                expenses
                  .slice()
                  .sort((a, b) => new Date(b.expenseDate || b.createdAt) - new Date(a.expenseDate || a.createdAt))
                  .map(exp => [
                    exp.expenseNumber || '—',
                    fmtDateS(exp.expenseDate || exp.createdAt),
                    (exp.category || '—').replace(/_/g, ' '),
                    exp.description || '—',
                    exp.supplierName || '—',
                    (exp.paymentMethod || '—').replace(/_/g, ' '),
                    `${fmtC(exp.amount)} RWF`,
                  ])
              }
              foot={[
                '', '', '', '', '', 'Total',
                `${fmtC(totalExpenses)} RWF`,
              ]}
            />
          </div>
        </>
      );
    }

    /* ════════════════════════════════════════════
       ACCOUNT BALANCES REPORT
    ════════════════════════════════════════════ */
    if (d.reportType === 'account_balances') {
      const periodAR = d.receivables || [];
      const periodAP = d.payables    || [];

      const arPeriodTotalDue  = periodAR.reduce((s, r) => s + safeNum(r.totalAmountDue), 0);
      const arPeriodTotalPaid = periodAR.reduce((s, r) => s + safeNum(r.amountPaid), 0);
      const arPeriodTotalBal  = periodAR.reduce((s, r) => s + safeNum(r.balanceDue), 0);

      const apPeriodTotalDue  = periodAP.reduce((s, p) => s + safeNum(p.totalAmountDue), 0);
      const apPeriodTotalPaid = periodAP.reduce((s, p) => s + safeNum(p.amountPaid), 0);
      const apPeriodTotalBal  = periodAP.reduce((s, p) => s + safeNum(p.balanceDue), 0);

      return (
        <>
          {/* ── Accounts Receivable in Period ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Accounts Receivable in Selected Period`} />
            <T
              noRA
              cols={['Account #', 'Customer', 'Total Due (RWF)', 'Amount Paid (RWF)', 'Balance Due (RWF)', 'Due Date', 'Status']}
              rows={
                periodAR
                  .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                  .map(r => [
                    r.accountNumber || '—',
                    r.customerName  || '—',
                    `${fmtC(r.totalAmountDue)} RWF`,
                    `${fmtC(r.amountPaid)} RWF`,
                    `${fmtC(r.balanceDue)} RWF`,
                    fmtDateS(r.dueDate),
                    statusBadgeHtml(r.status),
                  ])
              }
              foot={[
                'Total', '',
                `${fmtC(arPeriodTotalDue)} RWF`,
                `${fmtC(arPeriodTotalPaid)} RWF`,
                `${fmtC(arPeriodTotalBal)} RWF`,
                '', '',
              ]}
            />
          </div>

          {/* ── Accounts Payable in Period ── */}
          <div className="fin-section">
            <SectionHead title={`${N()}. Accounts Payable in Selected Period`} />
            <T
              noRA
              cols={['Account #', 'Vendor', 'Total Due (RWF)', 'Amount Paid (RWF)', 'Balance Due (RWF)', 'Due Date', 'Status']}
              rows={
                periodAP
                  .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                  .map(p => [
                    p.accountNumber || '—',
                    p.vendorName    || '—',
                    `${fmtC(p.totalAmountDue)} RWF`,
                    `${fmtC(p.amountPaid)} RWF`,
                    `${fmtC(p.balanceDue)} RWF`,
                    fmtDateS(p.dueDate),
                    statusBadgeHtml(p.status),
                  ])
              }
              foot={[
                'Total', '',
                `${fmtC(apPeriodTotalDue)} RWF`,
                `${fmtC(apPeriodTotalPaid)} RWF`,
                `${fmtC(apPeriodTotalBal)} RWF`,
                '', '',
              ]}
            />
          </div>
        </>
      );
    }

    return null;
  };

  /* ═══════════════════════════════════════════════════
     UI RENDER
  ═══════════════════════════════════════════════════ */
  return (
    <div className="space-y-6">
      <style>{PRINT_STYLE}</style>

      {/* Error banner */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start justify-between gap-2">
          <div className="flex items-start gap-2">
            <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
            <span className="flex-1 break-words">{error}</span>
          </div>
          <button onClick={() => setError('')}><X className="w-5 h-5" /></button>
        </div>
      )}

      {/* ── Controls Panel ── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-green-600" />
          Report Configuration
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

          {/* Report Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Type <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen(v => !v)}
                disabled={loading}
                className={`w-full px-4 py-2 border rounded-lg bg-white text-left flex items-center justify-between
                  focus:ring-2 focus:ring-green-500 outline-none disabled:opacity-50
                  ${!reportType ? 'border-gray-300 text-gray-400' : 'border-gray-300 text-gray-800'}`}
              >
                <span className="text-sm truncate">
                  {reportType ? REPORT_TYPES.find(r => r.value === reportType)?.label : 'Select Report Type'}
                </span>
                <ChevronDown className={`w-4 h-4 text-gray-500 flex-shrink-0 ml-2 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {dropdownOpen && (
                <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                  {REPORT_TYPES.map(rt => (
                    <button
                      key={rt.value}
                      type="button"
                      onClick={() => { setReportType(rt.value); setDropdownOpen(false); setReportData(null); }}
                      className={`w-full text-left px-4 py-3 text-sm hover:bg-green-50 transition-colors border-b border-gray-100 last:border-0
                        ${reportType === rt.value ? 'bg-green-50 text-green-800 font-medium' : 'text-gray-700'}`}
                    >
                      <div className="font-medium">{rt.label}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Start Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Start Date
            </label>
            <input
              type="datetime-local"
              value={dateRange.startDate}
              max={nowISO}
              disabled={loading}
              onChange={e => handleStartDateChange(e.target.value)}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm
                ${dateError ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
            />
          </div>

          {/* End Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> End Date
            </label>
            <input
              type="datetime-local"
              value={dateRange.endDate}
              max={nowISO}
              disabled={loading}
              onChange={e => handleEndDateChange(e.target.value)}
              className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-green-500 outline-none text-sm
                ${dateError ? 'border-red-400 bg-red-50' : 'border-gray-300'}`}
            />
          </div>

          {/* Action buttons */}
          <div className="flex items-end gap-2">
            <button
              onClick={fetchReport}
              disabled={loading || !!dateError}
              className="flex-1 bg-green-700 hover:bg-green-800 text-white px-6 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium text-sm shadow-sm"
            >
              {loading
                ? <><Loader className="w-5 h-5 animate-spin" /><span>Generating…</span></>
                : <><BarChart3 className="w-5 h-5" /><span>Generate</span></>}
            </button>
            {reportData && (
              <button
                onClick={generatePDF}
                disabled={generating}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg disabled:opacity-50 transition-all flex items-center justify-center gap-2 font-medium text-sm shadow-sm"
                title="Export as PDF"
              >
                {generating ? <Loader className="w-5 h-5 animate-spin" /> : <><Download className="w-5 h-5" /><span>PDF</span></>}
              </button>
            )}
          </div>
        </div>

        {dateError && (
          <div className="mt-3 flex items-center gap-2 text-red-600 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span>{dateError}</span>
          </div>
        )}
      </div>

      {/* ══════════════════ PDF DOCUMENT ══════════════════ */}
      {reportData && (
        <div ref={reportRef} className="fin-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* HEADER */}
          <div className="fin-header">
            <div className="fin-header-top">
              <div className="fin-header-logo">
                <img src="/logo.png" alt="Company Logo" crossOrigin="anonymous" />
              </div>
              <div className="fin-header-center">
                <div className="fin-header-title">
                  {REPORT_TYPES.find(r => r.value === reportData.reportType)?.label || 'Financial Report'}
                </div>
              </div>
              <div className="fin-header-period">
                <div className="fin-header-period-label">Report Period</div>
                <div className="fin-header-period-value">{fmtDate(reportData.dateRangeStart)}</div>
                <div className="fin-header-period-sep">—</div>
                <div className="fin-header-period-value">{fmtDate(reportData.dateRangeEnd)}</div>
              </div>
            </div>
            <div className="fin-header-meta">
              {[
                { lbl: 'Period Start', val: fmtDate(reportData.dateRangeStart) },
                { lbl: 'Period End',   val: fmtDate(reportData.dateRangeEnd) },
                { lbl: 'Generated By', val: reportData.generatedBy },
                { lbl: 'Generated At', val: fmtDT(reportData.reportGeneratedAt) },
              ].map((c, i) => (
                <div key={i} className="fin-header-meta-cell">
                  <div className="lbl">{c.lbl}</div>
                  <div className="val">{c.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* REPORT BODY */}
          {renderReportContent()}

          {/* SIGNATURE + FOOTER */}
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
      )}

      {/* Empty state */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No report generated yet</p>
          <p className="text-gray-400 text-sm">
            {!reportType
              ? 'Select a report type, choose your date range, then click "Generate"'
              : 'Choose your date range and click "Generate" to view the report'}
          </p>
        </div>
      )}
    </div>
  );
};

export default FinancialReportPage;