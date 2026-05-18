import React, { useState, useRef } from 'react';
import {
  FileText, Download, Loader, X, BarChart3, ChevronDown, AlertCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import clientOrderApiService from '../../services/clientOrderApiService';
import attendanceApiService from '../../services/attendanceApiService';
import inventoryApiService from '../../services/inventoryApiService';
import employeeApiService from '../../services/employeeApiService';
import taskApiService from '../../services/taskApiService';
import html2pdf from 'html2pdf.js';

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

  /* Footer — clean subtle total row, no heavy green */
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
  /* Total amount cell in footer stands out */
  .adm-table tfoot td.adm-total-amount {
    color: #166534;
    font-size: 12.5px;
    letter-spacing: 0.2px;
  }

  /* no-right-align variant — inherits center from above, no overrides needed */
  .adm-table.no-ra tbody td:last-child  { color: #1a1a1a; font-weight: 400; }

  .adm-grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .adm-table-box-title {
    font-size: 10px; font-weight: 700; text-transform: uppercase;
    letter-spacing: 1px; color: #166534; margin-bottom: 6px;
    padding-bottom: 5px; border-bottom: 1px solid #bbf7d0;
  }

  .adm-badge { display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 10px; font-weight: 700; }
  .adm-badge-green  { background: #dcfce7; color: #166534; }
  .adm-badge-yellow { background: #fef9c3; color: #854d0e; }
  .adm-badge-red    { background: #fee2e2; color: #991b1b; }
  .adm-badge-blue   { background: #dbeafe; color: #1e40af; }

  .adm-insight-box { padding: 14px 18px; border-radius: 6px; border-left: 4px solid #2563eb; background: #eff6ff; margin-bottom: 10px; }
  .adm-insight-box.amber { border-left-color: #d97706; background: #fffbeb; }
  .adm-insight-box-title { font-size: 11px; font-weight: 700; color: #1e3a8a; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 8px; }
  .adm-insight-box.amber .adm-insight-box-title { color: #78350f; }
  .adm-insight-list { margin: 0; padding-left: 16px; }
  .adm-insight-list li { font-size: 11px; color: #1e40af; margin-bottom: 4px; line-height: 1.5; }
  .adm-insight-box.amber .adm-insight-list li { color: #92400e; }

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
   REPORT TYPE OPTIONS
───────────────────────────────────────────── */
const REPORT_TYPES = [
  { value: 'attendance', label: 'Attendance Report' },
  { value: 'inventory', label: 'Inventory Report' },
  { value: 'orders',    label: 'Orders Report' },
  { value: 'sales',     label: 'Sales Report' },
  { value: 'online',    label: 'Online Orders Report' },
];

const REPORT_SUBTITLES = {
  attendance: 'Employee Attendance & HR Overview',
  inventory:  'Inventory Entries & Production Overview',
  orders:     'Custom Orders Performance',
  sales:      'Walk-in Sales Performance',
  online:     'Online Client Orders Overview',
};

/* ─────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────── */
const AdminComprehensiveReport = () => {
  const { token, user } = useAuth();
  const [reportData, setReportData]   = useState(null);
  const [loading, setLoading]         = useState(false);
  const [error, setError]             = useState('');
  const [generating, setGenerating]   = useState(false);
  const [reportType, setReportType]   = useState('');
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const reportRef = useRef(null);

  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    endDate:   new Date().toISOString().slice(0, 16),
  });

  const [dateError, setDateError] = useState('');

  /* ── date validation ── */
  const validateDates = (start, end) => {
    const now = new Date();
    const s   = new Date(start);
    const e   = new Date(end);
    if (s > now) return 'Start date cannot be in the future.';
    if (e > now) return 'End date cannot be in the future.';
    if (s >= e)  return 'Start date must be before end date.';
    const diffDays = (e - s) / (1000 * 60 * 60 * 24);
    if (diffDays > 730) return 'Date range cannot exceed 2 years.';
    return '';
  };

  const handleStartDateChange = (val) => {
    const newRange = { ...dateRange, startDate: val };
    setDateRange(newRange);
    setDateError(validateDates(val, newRange.endDate));
  };

  const handleEndDateChange = (val) => {
    const newRange = { ...dateRange, endDate: val };
    setDateRange(newRange);
    setDateError(validateDates(newRange.startDate, val));
  };

  /* ── helpers ── */
  const safeNum  = (v) => { const n = parseFloat(v); return isNaN(n) || !isFinite(n) ? 0 : n; };
  const fmt      = (v, d = 2) => safeNum(v).toFixed(d);
  const fmtN     = (v, d = 1) => safeNum(v).toFixed(d);
  const div      = (n, d) => { const nd = safeNum(d); return nd === 0 ? 0 : safeNum(n) / nd; };

  const formatDate = (s) =>
    s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const formatDateTime = (s) =>
    s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';

  /* ── calc helpers ── */
  const calcOrders = (orders, days) => {
    const delivered = orders.filter(o => o.status === 'DELIVERED');
    return {
      totalOrders:        orders.length,
      pendingOrders:      orders.filter(o => o.status === 'PENDING').length,
      paidOrders:         orders.filter(o => o.status === 'PAID').length,
      inProductionOrders: orders.filter(o => o.status === 'IN_PRODUCTION').length,
      finishedOrders:     orders.filter(o => o.status === 'FINISHED').length,
      deliveredOrders:    delivered.length,
      cancelledOrders:    orders.filter(o => o.status === 'CANCELLED').length,
      totalRevenue:       delivered.reduce((s, o) => s + safeNum(o.totalAmount), 0),
      avgDailyOrders:     div(orders.length, days),
      conversionRate:     div(delivered.length * 100, orders.length),
    };
  };

  const calcSales = (sales, days) => ({
    totalSales:     sales.length,
    totalQuantity:  sales.reduce((s, x) => s + safeNum(x.totalQuantity), 0),
    totalRevenue:   sales.reduce((s, x) => s + safeNum(x.totalAmount), 0),
    avgDailySales:  div(sales.length, days),
    avgSaleValue:   div(sales.reduce((s, x) => s + safeNum(x.totalAmount), 0), sales.length),
  });

  const calcClientOrders = (orders, days) => {
    const delivered = orders.filter(o => o.orderStatus === 'DELIVERED');
    return {
      totalClientOrders:    orders.length,
      pendingPayment:       orders.filter(o => o.orderStatus === 'PENDING_PAYMENT').length,
      paid:                 orders.filter(o => o.orderStatus === 'PAID').length,
      preparing:            orders.filter(o => o.orderStatus === 'PREPARING').length,
      ready:                orders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length,
      delivered:            delivered.length,
      cancelled:            orders.filter(o => o.orderStatus === 'CANCELLED').length,
      totalRevenue:         orders.filter(o => o.paymentStatus === 'PAID').reduce((s, o) => s + safeNum(o.totalAmount), 0),
      avgDailyClientOrders: div(orders.length, days),
      fulfillmentRate:      div(delivered.length * 100, orders.length),
    };
  };

  const calcEmployees = (emps) => ({
    totalEmployees:      emps.length,
    activeEmployees:     emps.filter(e => e.employeeStatus === 'ACTIVE').length,
    onLeaveEmployees:    emps.filter(e => e.employeeStatus === 'ON_LEAVE').length,
    suspendedEmployees:  emps.filter(e => e.employeeStatus === 'SUSPENDED').length,
    terminatedEmployees: emps.filter(e => e.employeeStatus === 'TERMINATED').length,
  });

  const calcAttendance = (att) => {
    const total   = att.length;
    const present = att.filter(a => a.status === 'PRESENT').length;
    return {
      totalRecords:   total, present,
      late:           att.filter(a => a.status === 'LATE').length,
      absent:         att.filter(a => a.status === 'ABSENT').length,
      onLeave:        att.filter(a => ['ON_LEAVE', 'SICK_LEAVE'].includes(a.status)).length,
      attendanceRate: div(present * 100, total),
    };
  };

  const calcInventory = (stats, coils, pr) => ({
    totalCoils:             stats?.totalCoils || 0,
    availableCoils:         stats?.availableCoils || 0,
    inUseCoils:             stats?.inUseCoils || 0,
    depletedCoils:          stats?.depletedCoils || 0,
    totalAvailableMaterial: safeNum(stats?.totalAvailableMaterialLength || 0),
    lowStockCoils:          coils.filter(c => { const r = safeNum(c.remainingLength), o = safeNum(c.originalLength); return o > 0 && r / o < 0.2; }).length,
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
    if (!reportType) {
      setError('Please select a report type before generating.');
      return;
    }
    const dateValidationError = validateDates(dateRange.startDate, dateRange.endDate);
    if (dateValidationError) {
      setError(dateValidationError);
      return;
    }

    setLoading(true); setError('');
    try {
      const s    = new Date(dateRange.startDate);
      const e    = new Date(dateRange.endDate);
      const days = Math.max(1, Math.ceil((e - s) / 86400000));
      const safe = (r) => Array.isArray(r) ? r : [];

      const inPeriod = (arr, field = 'createdAt') =>
        arr.filter(x => { const d = new Date(x[field]); return d >= s && d <= e; });

      let data = {
        reportGeneratedAt: new Date().toISOString(),
        generatedBy:       `${user.firstName} ${user.lastName}`,
        dateRangeStart:    s.toISOString(),
        dateRangeEnd:      e.toISOString(),
        days,
        reportType,
      };

      if (reportType === 'attendance') {
        const [attendanceR, allEmployeesR] = await Promise.all([
          attendanceApiService.getAttendanceByDateRange(token, s.toISOString().split('T')[0], e.toISOString().split('T')[0]),
          employeeApiService.getAllEmployees(token),
        ]);
        const attendance   = safe(attendanceR);
        const allEmployees = safe(allEmployeesR);
        data.attM              = calcAttendance(attendance);
        data.empM              = calcEmployees(allEmployees);
        data.attendanceRecords = attendance;
      }

      if (reportType === 'inventory') {
        const [invStatsR, allCoilsR, prodReportR] = await Promise.all([
          inventoryApiService.getInventoryStatistics(token),
          inventoryApiService.getAllCoils(token),
          inventoryApiService.getProductionPerformanceReport(token, s.toISOString(), e.toISOString()),
        ]);
        const allCoils   = safe(allCoilsR);
        const prodReport = prodReportR || {};
        data.invM              = calcInventory(invStatsR, allCoils, prodReport);
        data.prodM             = calcProduction(prodReport);
        data.allCoils          = allCoils;
        data.productionsInPeriod = prodReport.topProductions || [];
      }

      if (reportType === 'orders') {
        const allOrdersR = await orderApiService.getAllOrders(token);
        const allOrders  = safe(allOrdersR);
        const ordersP    = inPeriod(allOrders);
        data.om            = calcOrders(ordersP, days);
        data.ordersInPeriod = ordersP;
      }

      if (reportType === 'sales') {
        const allSalesR = await orderApiService.getAllSales(token);
        const allSales  = safe(allSalesR);
        const salesP    = inPeriod(allSales);
        data.sm           = calcSales(salesP, days);
        data.salesInPeriod = salesP;
      }

      if (reportType === 'online') {
        const allClientOrdersR = await clientOrderApiService.getAllClientOrders(token);
        const allClientOrders  = safe(allClientOrdersR);
        const clientOrdersP    = inPeriod(allClientOrders);
        data.cm                   = calcClientOrders(clientOrdersP, days);
        data.clientOrdersInPeriod = clientOrdersP;
      }

      setReportData(data);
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
        margin:     [0, 0, 0, 0],
        filename:   `Admin_${label.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.pdf`,
        image:      { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF:      { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak:  { mode: ['css', 'legacy'], avoid: ['.adm-section', 'table', '.adm-signature-footer-block'] },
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
   * T — Table component
   * Automatically prepends a "#" row-number column to every table.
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
              {foot.map((c, i) => (
                <td
                  key={i}
                  className={typeof c === 'string' && c.startsWith('RWF') ? 'adm-total-amount' : ''}
                >
                  {c}
                </td>
              ))}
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

  /* ── report title ── */
  const getReportTitle = () =>
    REPORT_TYPES.find(r => r.value === reportType)?.label || 'Report';

  /* ── section counter ── */
  let n = 0;
  const N = () => { n++; return n; };

  /* ── render report content based on type ── */
  const renderReportContent = () => {
    if (!reportData) return null;
    n = 0;

    switch (reportData.reportType) {

      /* ══ ATTENDANCE ══ */
      case 'attendance': {
        const { attM, empM } = reportData;
        return (
          <>
            <div className="adm-section">
              <SectionHead title={`${N()}. Attendance Records in Period`} />
              <T
                noRA
                cols={['Date', 'Employee', 'Status', 'Shift']}
                rows={
                  (reportData.attendanceRecords || []).slice(0, 50).map(a => [
                    a.attendanceDate || '—',
                    a.employee?.fullName || a.employeeName || '—',
                    a.status || '—',
                    a.shift  || '—',
                  ])
                }
                foot={['Total Records', '', '', reportData.attM.totalRecords]}
              />
            </div>
          </>
        );
      }

      /* ══ INVENTORY ══ */
      case 'inventory': {
        const { invM, prodM } = reportData;
        return (
          <>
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
          </>
        );
      }

      /* ══ ORDERS ══ */
      case 'orders': {
        return (
          <>
            <div className="adm-section">
              <SectionHead title={`${N()}. Orders Detail in Period`} />
              <T
                noRA
                cols={['Order No.', 'Customer', 'Status', 'Total Amount (RWF)', 'Date']}
                rows={
                  (reportData.ordersInPeriod || []).slice(0, 50).map(o => [
                    o.orderNumber  || '—',
                    o.customerName || '—',
                    o.status       || '—',
                    fmt(o.totalAmount),
                    o.orderDate ? new Date(o.orderDate).toLocaleDateString() : '—',
                  ])
                }
                foot={[
                  'Total Orders in Period',
                  (reportData.ordersInPeriod || []).length,
                  '',
                  `RWF ${fmt((reportData.ordersInPeriod || []).reduce((s, o) => s + safeNum(o.totalAmount), 0))}`,
                  '',
                ]}
              />
            </div>
          </>
        );
      }

      /* ══ SALES ══ */
      case 'sales': {
        return (
          <>
            <div className="adm-section">
              <SectionHead title={`${N()}. Sales Detail in Period`} />
              <T
                noRA
                cols={['Sale No.', 'Customer', 'Qty Sold', 'Total Amount (RWF)', 'Date']}
                rows={
                  (reportData.salesInPeriod || []).slice(0, 50).map(s => [
                    s.saleNumber   || '—',
                    s.customerName || '—',
                    s.totalQuantity || '—',
                    fmt(s.totalAmount),
                    s.saleDate ? new Date(s.saleDate).toLocaleDateString() : '—',
                  ])
                }
                foot={[
                  'Total Sales in Period',
                  (reportData.salesInPeriod || []).length,
                  '',
                  `RWF ${fmt((reportData.salesInPeriod || []).reduce((s, x) => s + safeNum(x.totalAmount), 0))}`,
                  '',
                ]}
              />
            </div>
          </>
        );
      }

      /* ══ ONLINE ORDERS ══ */
      case 'online': {
        return (
          <>
            <div className="adm-section">
              <SectionHead title={`${N()}. Online Orders Detail in Period`} />
              <T
                noRA
                cols={['Order No.', 'Client', 'Qty', 'Total Amount (RWF)', 'Status', 'Date']}
                rows={
                  (reportData.clientOrdersInPeriod || []).slice(0, 50).map(o => [
                    o.orderNumber  || '—',
                    o.clientName   || '—',
                    o.quantity     || '—',
                    fmt(o.totalAmount),
                    o.orderStatus  || '—',
                    o.orderDate ? new Date(o.orderDate).toLocaleDateString() : '—',
                  ])
                }
                foot={[
                  'Total Online Orders in Period',
                  (reportData.clientOrdersInPeriod || []).length,
                  '',
                  `RWF ${fmt((reportData.clientOrdersInPeriod || []).reduce((s, o) => s + safeNum(o.totalAmount), 0))}`,
                  '',
                  '',
                ]}
              />
            </div>
          </>
        );
      }

      default:
        return null;
    }
  };

  /* ── max datetime = now ── */
  const nowISO = new Date().toISOString().slice(0, 16);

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
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">

          {/* Report Type Dropdown */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Report Type <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <button
                type="button"
                onClick={() => setDropdownOpen(v => !v)}
                disabled={loading}
                className={`w-full px-4 py-2 border rounded-lg bg-white text-left flex items-center justify-between focus:ring-2 focus:ring-green-500 outline-none disabled:opacity-50 ${
                  !reportType ? 'border-gray-300 text-gray-400' : 'border-gray-300 text-gray-800'
                }`}
              >
                <span className="text-sm">
                  {reportType
                    ? REPORT_TYPES.find(r => r.value === reportType)?.label
                    : 'Select Report Type'}
                </span>
                <ChevronDown className={`w-4 h-4 text-gray-500 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>
              {dropdownOpen && (
                <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
                  {REPORT_TYPES.map(rt => (
                    <button
                      key={rt.value}
                      type="button"
                      onClick={() => { setReportType(rt.value); setDropdownOpen(false); setReportData(null); }}
                      className={`w-full text-left px-4 py-2.5 text-sm hover:bg-green-50 transition-colors ${reportType === rt.value ? 'bg-green-50 text-green-800 font-medium' : 'text-gray-700'}`}
                    >
                      {rt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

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
      {reportData && (
        <div ref={reportRef} className="adm-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* HEADER */}
          <div className="adm-header">
            <div className="adm-header-top">
              <div className="adm-header-logo">
                <img src="/logo.png" alt="Madras Materials Logo" crossOrigin="anonymous" />
              </div>
              <div className="adm-header-center">
                <div className="adm-header-title">{getReportTitle()}</div>
                <div className="adm-header-subtitle">{REPORT_SUBTITLES[reportData.reportType]}</div>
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
                { lbl: 'Period Start',   val: formatDate(reportData.dateRangeStart) },
                { lbl: 'Period End',     val: formatDate(reportData.dateRangeEnd) },
                { lbl: 'Generated By',   val: reportData.generatedBy },
                { lbl: 'Generated At',   val: formatDateTime(reportData.reportGeneratedAt) },
              ].map((c, i) => (
                <div key={i} className="adm-header-meta-cell">
                  <div className="lbl">{c.lbl}</div>
                  <div className="val">{c.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* REPORT BODY */}
          {renderReportContent()}

          {/* SIGNATURE + FOOTER */}
          <div className="adm-signature-footer-block">
            <div className="adm-signature-grid">
              <div className="adm-signature-box">
                <div className="adm-signature-box-title">Prepared By</div>
                <span className="adm-signature-line" />
                <div className="adm-signature-label">Signature</div>
                <div className="adm-signature-role">Administrator</div>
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
      )}

      {/* Empty state */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No report generated yet</p>
          <p className="text-gray-400 text-sm">
            {!reportType
              ? 'First select a report type, then choose your date range and click "Generate"'
              : 'Select a date range and click "Generate" to view your report'}
          </p>
        </div>
      )}
    </div>
  );
};

export default AdminComprehensiveReport;