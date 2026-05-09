import React, { useState, useRef } from 'react';
import {
  FileText, Download, Loader, X, BarChart3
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
   PDF STYLES  (mirrors ReceptionistPerformanceReport)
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

  /* ── HEADER ── */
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
  .adm-header-logo {
    display: flex;
    align-items: center;
    justify-content: flex-start;
  }
  .adm-header-logo img {
    height: 64px;
    width: auto;
    object-fit: contain;
  }
  .adm-header-center { text-align: center; flex-shrink: 0; }
  .adm-header-title {
    font-size: 24px;
    font-weight: 700;
    color: #14532d;
    margin: 0 0 4px;
    letter-spacing: -0.5px;
    line-height: 1.2;
    white-space: nowrap;
  }
  .adm-header-subtitle {
    font-size: 11px;
    color: #16a34a;
    text-transform: uppercase;
    letter-spacing: 2px;
    font-weight: 500;
    margin: 0;
  }
  .adm-header-period { text-align: right; flex-shrink: 0; }
  .adm-header-period-label {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .adm-header-period-value {
    font-size: 14px;
    font-weight: 700;
    color: #14532d;
    line-height: 1.4;
  }
  .adm-header-period-sep { font-size: 11px; color: #9ca3af; margin: 1px 0; }
  .adm-header-meta {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5;
    border-radius: 8px;
    overflow: hidden;
  }
  .adm-header-meta-cell {
    padding: 10px 14px;
    border-right: 1px solid #d1fae5;
  }
  .adm-header-meta-cell:last-child { border-right: none; }
  .adm-header-meta-cell .lbl {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .adm-header-meta-cell .val {
    font-size: 12px;
    font-weight: 600;
    color: #14532d;
  }

  /* ── SECTIONS ── */
  .adm-section {
    padding: 22px 48px;
    border-bottom: 1px solid #e5e7eb;
  }
  .adm-section-heading {
    display: flex;
    align-items: center;
    margin: 0 0 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid #16a34a;
  }
  .adm-section-heading h3 {
    font-size: 13px;
    font-weight: 700;
    color: #14532d;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }

  /* ── TABLES ── */
  .adm-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    margin-bottom: 16px;
  }
  .adm-table:last-child { margin-bottom: 0; }
  .adm-table thead tr { background: #166534; }
  .adm-table thead th {
    padding: 9px 12px;
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #fff;
  }
  .adm-table thead th:last-child { text-align: right; }
  .adm-table tbody tr:nth-child(odd)  { background: #f0fdf4; }
  .adm-table tbody tr:nth-child(even) { background: #fff; }
  .adm-table tbody td {
    padding: 8px 12px;
    border-bottom: 1px solid #d1fae5;
    color: #1a1a1a;
    vertical-align: middle;
  }
  .adm-table tbody td:first-child { font-weight: 500; }
  .adm-table tbody td:last-child  { text-align: right; font-weight: 600; color: #166534; }
  .adm-table tfoot td {
    padding: 9px 12px;
    background: #14532d;
    font-weight: 700;
    font-size: 12px;
    color: #fff;
  }
  .adm-table tfoot td:last-child { text-align: right; }

  /* no-right-align override for multi-col tables */
  .adm-table.no-ra tbody td:last-child { text-align: left; color: #1a1a1a; font-weight: 400; }
  .adm-table.no-ra thead th:last-child { text-align: left; }
  .adm-table.no-ra tfoot td:last-child { text-align: left; }

  /* ── TWO-COLUMN GRID ── */
  .adm-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .adm-table-box-title {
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
  .adm-badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 10px;
    font-weight: 700;
  }
  .adm-badge-green  { background: #dcfce7; color: #166534; }
  .adm-badge-yellow { background: #fef9c3; color: #854d0e; }
  .adm-badge-red    { background: #fee2e2; color: #991b1b; }
  .adm-badge-blue   { background: #dbeafe; color: #1e40af; }

  /* ── INSIGHTS / RECOMMENDATIONS ── */
  .adm-insight-box {
    padding: 14px 18px;
    border-radius: 6px;
    border-left: 4px solid #2563eb;
    background: #eff6ff;
    margin-bottom: 10px;
  }
  .adm-insight-box.amber {
    border-left-color: #d97706;
    background: #fffbeb;
  }
  .adm-insight-box-title {
    font-size: 11px;
    font-weight: 700;
    color: #1e3a8a;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    margin-bottom: 8px;
  }
  .adm-insight-box.amber .adm-insight-box-title { color: #78350f; }
  .adm-insight-list { margin: 0; padding-left: 16px; }
  .adm-insight-list li {
    font-size: 11px;
    color: #1e40af;
    margin-bottom: 4px;
    line-height: 1.5;
  }
  .adm-insight-box.amber .adm-insight-list li { color: #92400e; }

  /* ── SIGNATURE + FOOTER BLOCK ── */
  .adm-signature-footer-block {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .adm-signature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    padding: 28px 48px 24px;
    border-top: 1px solid #e5e7eb;
  }
  .adm-signature-box {
    border: 1px solid #d1fae5;
    border-radius: 8px;
    padding: 20px 24px 16px;
    background: #f9fffe;
  }
  .adm-signature-box-title {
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
  .adm-signature-line {
    border: none;
    border-bottom: 1.5px solid #374151;
    width: 100%;
    margin-bottom: 8px;
    height: 28px;
    display: block;
  }
  .adm-signature-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    text-align: center;
  }
  .adm-signature-role {
    font-size: 10px;
    color: #374151;
    font-weight: 600;
    text-align: center;
    margin-top: 6px;
  }
  .adm-signature-date-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
  }
  .adm-signature-date-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    white-space: nowrap;
  }
  .adm-signature-date-line {
    flex: 1;
    border: none;
    border-bottom: 1.5px solid #374151;
    height: 18px;
    display: block;
  }

  /* ── FOOTER ── */
  .adm-footer {
    background: #14532d;
    color: rgba(255,255,255,0.65);
    padding: 14px 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10px;
  }
  .adm-footer strong { color: #fff; }
`;

/* ─────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────── */
const AdminComprehensiveReport = () => {
  const { token, user } = useAuth();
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
  const fmtN    = (v, d = 1) => safeNum(v).toFixed(d);
  const div     = (n, d) => { const nd = safeNum(d); return nd === 0 ? 0 : safeNum(n) / nd; };

  const formatDate = (s) =>
    s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const formatDateTime = (s) =>
    s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';

  /* ── calculation helpers (unchanged logic) ── */
  const calcOrders = (orders, days) => {
    const delivered = orders.filter(o => o.status === 'DELIVERED');
    return {
      totalOrders: orders.length,
      pendingOrders: orders.filter(o => o.status === 'PENDING').length,
      paidOrders: orders.filter(o => o.status === 'PAID').length,
      inProductionOrders: orders.filter(o => o.status === 'IN_PRODUCTION').length,
      finishedOrders: orders.filter(o => o.status === 'FINISHED').length,
      deliveredOrders: delivered.length,
      cancelledOrders: orders.filter(o => o.status === 'CANCELLED').length,
      totalRevenue: delivered.reduce((s, o) => s + safeNum(o.totalAmount), 0),
      avgDailyOrders: div(orders.length, days),
      conversionRate: div(delivered.length * 100, orders.length),
    };
  };

  const calcSales = (sales, days) => ({
    totalSales: sales.length,
    totalQuantity: sales.reduce((s, x) => s + safeNum(x.totalQuantity), 0),
    totalRevenue: sales.reduce((s, x) => s + safeNum(x.totalAmount), 0),
    avgDailySales: div(sales.length, days),
    avgSaleValue: div(sales.reduce((s, x) => s + safeNum(x.totalAmount), 0), sales.length),
  });

  const calcClientOrders = (orders, days) => {
    const delivered = orders.filter(o => o.orderStatus === 'DELIVERED');
    return {
      totalClientOrders: orders.length,
      pendingPayment: orders.filter(o => o.orderStatus === 'PENDING_PAYMENT').length,
      paid: orders.filter(o => o.orderStatus === 'PAID').length,
      preparing: orders.filter(o => o.orderStatus === 'PREPARING').length,
      ready: orders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length,
      delivered: delivered.length,
      cancelled: orders.filter(o => o.orderStatus === 'CANCELLED').length,
      totalRevenue: orders.filter(o => o.paymentStatus === 'PAID').reduce((s, o) => s + safeNum(o.totalAmount), 0),
      avgDailyClientOrders: div(orders.length, days),
      fulfillmentRate: div(delivered.length * 100, orders.length),
    };
  };

  const calcInventory = (stats, coils, pr) => ({
    totalCoils: stats?.totalCoils || 0,
    availableCoils: stats?.availableCoils || 0,
    inUseCoils: stats?.inUseCoils || 0,
    depletedCoils: stats?.depletedCoils || 0,
    totalAvailableMaterial: safeNum(stats?.totalAvailableMaterialLength || 0),
    lowStockCoils: coils.filter(c => { const r = safeNum(c.remainingLength), o = safeNum(c.originalLength); return o > 0 && r / o < 0.2; }).length,
    totalProduction: safeNum(pr.totalSheetsProduced),
    totalMaterialConsumed: safeNum(pr.totalMaterialConsumed),
  });

  const calcProduction = (pr) => ({
    totalProductionRecords: safeNum(pr.totalProductionRecords),
    totalSheetsProduced: safeNum(pr.totalSheetsProduced),
    totalMaterialUsed: safeNum(pr.totalMaterialConsumed),
    avgDailyProduction: safeNum(pr.averageDailyProduction),
    approvedProductions: safeNum(pr.approvedProductions),
    pendingApprovals: safeNum(pr.pendingApprovalSheets),
    correctedProductions: safeNum(pr.correctedProductions),
  });

  const calcEmployees = (emps) => ({
    totalEmployees: emps.length,
    activeEmployees: emps.filter(e => e.employeeStatus === 'ACTIVE').length,
    onLeaveEmployees: emps.filter(e => e.employeeStatus === 'ON_LEAVE').length,
    suspendedEmployees: emps.filter(e => e.employeeStatus === 'SUSPENDED').length,
    terminatedEmployees: emps.filter(e => e.employeeStatus === 'TERMINATED').length,
  });

  const calcAttendance = (att) => {
    const total = att.length;
    const present = att.filter(a => a.status === 'PRESENT').length;
    return {
      totalRecords: total, present,
      late: att.filter(a => a.status === 'LATE').length,
      absent: att.filter(a => a.status === 'ABSENT').length,
      onLeave: att.filter(a => ['ON_LEAVE', 'SICK_LEAVE'].includes(a.status)).length,
      attendanceRate: div(present * 100, total),
    };
  };

  const calcFinancial = (cf, pl, receivables, payables) => ({
    netProfit: safeNum(pl?.netProfit || 0),
    grossProfit: safeNum(pl?.grossProfit || 0),
    totalRevenue: safeNum(pl?.revenue?.totalRevenue || 0),
    totalExpenses: safeNum(pl?.costOfGoodsSold?.totalCOGS || 0) + safeNum(pl?.operatingExpenses?.totalOperatingExpenses || 0),
    endingCashBalance: safeNum(cf?.endingCashBalance || 0),
    netCashFlow: safeNum(cf?.netCashFlow || 0),
    totalReceivables: receivables.reduce((s, r) => s + safeNum(r.totalAmountDue), 0),
    outstandingReceivables: receivables.filter(r => r.status !== 'PAID').reduce((s, r) => s + safeNum(r.balanceDue), 0),
    overdueReceivables: receivables.filter(r => r.status === 'OVERDUE').reduce((s, r) => s + safeNum(r.balanceDue), 0),
    totalPayables: payables.reduce((s, p) => s + safeNum(p.totalAmountDue), 0),
    outstandingPayables: payables.filter(p => p.status !== 'PAID').reduce((s, p) => s + safeNum(p.balanceDue), 0),
    overduePayables: payables.filter(p => p.status === 'OVERDUE').reduce((s, p) => s + safeNum(p.balanceDue), 0),
  });

  const calcTasks = (tasks, overdue) => {
    const completed = tasks.filter(t => t.status === 'COMPLETED');
    const onTime = completed.filter(t => t.actualDays && t.estimatedDays && safeNum(t.actualDays) <= safeNum(t.estimatedDays)).length;
    const morning = completed.filter(t => t.assignedShift === 'MORNING');
    const afternoon = completed.filter(t => t.assignedShift === 'AFTERNOON');
    return {
      totalTasks: tasks.length,
      completedTasks: completed.length,
      inProgressTasks: tasks.filter(t => t.status === 'IN_PROGRESS').length,
      assignedTasks: tasks.filter(t => t.status === 'ASSIGNED').length,
      cancelledTasks: tasks.filter(t => t.status === 'CANCELLED').length,
      overdueTasks: overdue.length,
      productionTasks: tasks.filter(t => t.taskType === 'PRODUCTION').length,
      packingTasks: tasks.filter(t => t.taskType === 'PACKING').length,
      avgPerformance: fmtN(completed.length ? completed.reduce((s, t) => s + safeNum(t.performanceScore), 0) / completed.length : 0),
      avgQuality: fmtN(completed.length ? completed.reduce((s, t) => s + safeNum(t.qualityScore || 100), 0) / completed.length : 0),
      avgCompletionTime: fmtN(completed.length ? completed.reduce((s, t) => s + safeNum(t.actualDays), 0) / completed.length : 0),
      morningShift: { tasks: morning.length, avgPerformance: fmtN(morning.length ? morning.reduce((s, t) => s + safeNum(t.performanceScore), 0) / morning.length : 0) },
      afternoonShift: { tasks: afternoon.length, avgPerformance: fmtN(afternoon.length ? afternoon.reduce((s, t) => s + safeNum(t.performanceScore), 0) / afternoon.length : 0) },
      onTimeTasks: onTime,
      onTimeRate: fmtN(div(onTime * 100, completed.length)),
    };
  };

  const buildInsights = ({ om, sm, cm, invM, prodM, empM, attM, finM, taskM, totalRevenue, totalTransactions, days }) => {
    const i = [];
    i.push(`Total combined revenue of ${fmt(totalRevenue)} RWF was generated across ${totalTransactions} transactions in ${days} days.`);
    i.push(`Average daily revenue: ${fmt(div(totalRevenue, days))} RWF.`);
    i.push(finM.netProfit >= 0
      ? `Net profit stands at ${fmt(finM.netProfit)} RWF — the business is profitable.`
      : `A net loss of ${fmt(Math.abs(finM.netProfit))} RWF was recorded. Immediate review recommended.`);
    if (prodM.totalSheetsProduced > 0) i.push(`${prodM.totalSheetsProduced} sheets produced consuming ${fmt(prodM.totalMaterialUsed, 2)} m of raw material.`);
    if (taskM.totalTasks > 0) { const cr = div(taskM.completedTasks * 100, taskM.totalTasks); i.push(`Task completion rate: ${fmtN(cr)}% (${taskM.completedTasks} of ${taskM.totalTasks} tasks completed).`); }
    if (taskM.avgPerformance >= 85) i.push(`Excellent avg task performance score: ${taskM.avgPerformance}/100.`);
    if (taskM.onTimeRate >= 90) i.push(`Strong on-time delivery: ${taskM.onTimeRate}% of tasks completed on schedule.`);
    if (invM.lowStockCoils > 5) i.push(`${invM.lowStockCoils} coils are below 20% stock level — restocking required.`);
    const ar = attM.attendanceRate;
    if (ar >= 95) i.push(`Excellent employee attendance rate: ${fmtN(ar)}%.`);
    else if (ar < 85) i.push(`Low employee attendance rate: ${fmtN(ar)}% — management attention needed.`);
    i.push(finM.netCashFlow >= 0 ? `Positive net cash flow: ${fmt(finM.netCashFlow)} RWF.` : `Negative net cash flow of ${fmt(Math.abs(finM.netCashFlow))} RWF.`);
    return i;
  };

  const buildRecs = ({ om, invM, prodM, empM, attM, finM, taskM }) => {
    const r = [];
    if (om.cancelledOrders > om.totalOrders * 0.1) r.push('High order cancellation rate detected. Review confirmation workflows and customer communication.');
    if (taskM.overdueTasks > 5) r.push(`${taskM.overdueTasks} overdue tasks require immediate action. Review resource allocation and task scheduling.`);
    if (taskM.avgPerformance < 70) r.push('Below-average task performance. Consider targeted training and workflow optimisation.');
    if (taskM.onTimeRate < 80) r.push(`On-time delivery is ${taskM.onTimeRate}%. Revise capacity planning and scheduling processes.`);
    if (invM.lowStockCoils > 5) r.push('Multiple coils critically low. Trigger procurement cycle to prevent production stoppages.');
    if (finM.overdueReceivables > 0) r.push(`${fmt(finM.overdueReceivables)} RWF in overdue receivables. Escalate collection follow-ups immediately.`);
    if (finM.overduePayables > 0) r.push(`${fmt(finM.overduePayables)} RWF in overdue payables. Prioritise vendor payments to protect supplier relationships.`);
    if (prodM.pendingApprovals > 10) r.push('High pending production approvals backlog. Streamline the approval chain.');
    if (attM.late > attM.totalRecords * 0.1) r.push('Frequent employee lateness pattern detected. Implement punctuality policy and monitoring.');
    if (r.length === 0) r.push('All operational areas are performing within acceptable parameters. Maintain current practices.');
    return r;
  };

  /* ── fetch ── */
  const fetchReport = async () => {
    setLoading(true); setError('');
    try {
      const s = new Date(dateRange.startDate);
      const e = new Date(dateRange.endDate);

      const [
        allOrdersR, allSalesR, allClientOrdersR, allCustomersR,
        attendanceR, invStatsR, allCoilsR, prodReportR,
        allEmployeesR, allSuppliersR, cashFlowR, profitLossR,
        arR, apR, allTasksR, overdueTasksR,
      ] = await Promise.all([
        orderApiService.getAllOrders(token),
        orderApiService.getAllSales(token),
        clientOrderApiService.getAllClientOrders(token),
        orderApiService.getAllCustomers(token),
        attendanceApiService.getAttendanceByDateRange(token, s.toISOString().split('T')[0], e.toISOString().split('T')[0]),
        inventoryApiService.getInventoryStatistics(token),
        inventoryApiService.getAllCoils(token),
        inventoryApiService.getProductionPerformanceReport(token, s.toISOString(), e.toISOString()),
        employeeApiService.getAllEmployees(token),
        inventoryApiService.getAllSuppliers(token),
        orderApiService.getCashFlowStatement(token, s.toISOString(), e.toISOString()),
        orderApiService.getProfitLossStatement(token, s.toISOString(), e.toISOString()),
        orderApiService.getAllAccountsReceivable(token),
        orderApiService.getAllAccountsPayable(token),
        taskApiService.getTasksByDateRange(token, s.toISOString().split('T')[0], e.toISOString().split('T')[0]),
        taskApiService.getOverdueTasks(token),
      ]);

      const safe = (r) => Array.isArray(r) ? r : [];
      const allOrders       = safe(allOrdersR);
      const allSales        = safe(allSalesR);
      const allClientOrders = safe(allClientOrdersR);
      const allCustomers    = safe(allCustomersR);
      const attendance      = safe(attendanceR);
      const allCoils        = safe(allCoilsR);
      const allEmployees    = safe(allEmployeesR);
      const allSuppliers    = safe(allSuppliersR);
      const ar              = safe(arR);
      const ap              = safe(apR);
      const allTasks        = safe(allTasksR);
      const overdueT        = safe(overdueTasksR);
      const prodReport      = prodReportR || {};

      const inPeriod = (arr, field = 'createdAt') =>
        arr.filter(x => { const d = new Date(x[field]); return d >= s && d <= e; });

      const ordersP       = inPeriod(allOrders);
      const salesP        = inPeriod(allSales);
      const clientOrdersP = inPeriod(allClientOrders);
      const customersP    = inPeriod(allCustomers);
      const days          = Math.max(1, Math.ceil((e - s) / 86400000));

      const om    = calcOrders(ordersP, days);
      const sm    = calcSales(salesP, days);
      const cm    = calcClientOrders(clientOrdersP, days);
      const custM = {
        totalNewCustomers:   customersP.length,
        totalCustomers:      allCustomers.length,
        individualCustomers: allCustomers.filter(c => c.customerType === 'INDIVIDUAL').length,
        businessCustomers:   allCustomers.filter(c => c.customerType === 'BUSINESS').length,
      };
      const invM  = calcInventory(invStatsR, allCoils, prodReport);
      const prodM = calcProduction(prodReport);
      const empM  = calcEmployees(allEmployees);
      const attM  = calcAttendance(attendance);
      const supM  = {
        totalSuppliers:  allSuppliers.length,
        activeSuppliers: allSuppliers.filter(s2 => s2.status === 'ACTIVE').length,
      };
      const finM  = calcFinancial(cashFlowR, profitLossR, ar, ap);
      const taskM = calcTasks(allTasks, overdueT);

      const totalRevenue      = safeNum(om.totalRevenue) + safeNum(sm.totalRevenue) + safeNum(cm.totalRevenue);
      const totalTransactions = ordersP.length + salesP.length + clientOrdersP.length;

      setReportData({
        reportGeneratedAt: new Date().toISOString(),
        generatedBy: `${user.firstName} ${user.lastName}`,
        dateRangeStart: s.toISOString(),
        dateRangeEnd:   e.toISOString(),
        days,
        om, sm, cm, custM, invM, prodM, empM, attM, supM, finM, taskM,
        totalRevenue,
        totalTransactions,
        insights:        buildInsights({ om, sm, cm, invM, prodM, empM, attM, finM, taskM, totalRevenue, totalTransactions, days }),
        recommendations: buildRecs({ om, sm, cm, invM, prodM, empM, attM, finM, taskM }),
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
        margin: [0, 0, 0, 0],
        filename: `Admin_Comprehensive_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.adm-section', 'table', '.adm-signature-footer-block'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  /* ── render helpers ── */
  const SectionHead = ({ title }) => (
    <div className="adm-section-heading"><h3>{title}</h3></div>
  );

  const T = ({ title, cols, rows, foot, noRA }) => (
    <div>
      {title && <div className="adm-table-box-title">{title}</div>}
      <table className={`adm-table${noRA ? ' no-ra' : ''}`}>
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
    <div className="adm-grid-2">
      <T {...left} />
      <T {...right} />
    </div>
  );

  let n = 0;
  const N = () => { n++; return n; };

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
                : <><BarChart3 className="w-5 h-5" /><span>Generate Report</span></>}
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
        <div ref={reportRef} className="adm-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* ── HEADER ── */}
          <div className="adm-header">
            <div className="adm-header-top">
              <div className="adm-header-logo">
                <img src="/logo.png" alt="Madras Materials Logo" crossOrigin="anonymous" />
              </div>
              <div className="adm-header-center">
                <div className="adm-header-title">Admin Comprehensive Report</div>
                <div className="adm-header-subtitle">Finance · Operations · HR · Inventory · Tasks</div>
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
                { lbl: 'Period Start', val: formatDate(reportData.dateRangeStart) },
                { lbl: 'Period End',   val: formatDate(reportData.dateRangeEnd) },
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

          {/* ── 1. EXECUTIVE SUMMARY ── */}
          <div className="adm-section">
            <SectionHead title={`${N()}. Executive Summary`} />
            <Grid2
              left={{
                title: 'Revenue & Profitability',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Revenue (All Channels)', `${fmt(reportData.totalRevenue)} RWF`],
                  ['Net Profit',                   `${fmt(reportData.finM.netProfit)} RWF`],
                  ['Gross Profit',                 `${fmt(reportData.finM.grossProfit)} RWF`],
                  ['Ending Cash Balance',          `${fmt(reportData.finM.endingCashBalance)} RWF`],
                  ['Net Cash Flow',                `${fmt(reportData.finM.netCashFlow)} RWF`],
                ],
              }}
              right={{
                title: 'Transaction Overview',
                cols: ['Source', 'Count'],
                rows: [
                  ['Total Transactions',   reportData.totalTransactions],
                  ['Custom Orders',        reportData.om.totalOrders],
                  ['Walk-in Sales',        reportData.sm.totalSales],
                  ['Online Client Orders', reportData.cm.totalClientOrders],
                ],
                foot: ['All Sources', reportData.totalTransactions],
              }}
            />
          </div>

          {/* ── 2. FINANCIAL OVERVIEW ── */}
          <div className="adm-section">
            <SectionHead title={`${N()}. Financial Overview`} />
            <Grid2
              left={{
                title: 'Profit & Loss',
                cols: ['Item', 'Amount (RWF)'],
                rows: [
                  ['Total Revenue',   fmt(reportData.finM.totalRevenue)],
                  ['Total Expenses',  fmt(reportData.finM.totalExpenses)],
                  ['Gross Profit',    fmt(reportData.finM.grossProfit)],
                  ['Net Profit',      fmt(reportData.finM.netProfit)],
                ],
              }}
              right={{
                title: 'Receivables & Payables',
                cols: ['Item', 'Amount (RWF)'],
                rows: [
                  ['Outstanding Receivables', fmt(reportData.finM.outstandingReceivables)],
                  ['Overdue Receivables',     fmt(reportData.finM.overdueReceivables)],
                  ['Outstanding Payables',    fmt(reportData.finM.outstandingPayables)],
                  ['Overdue Payables',        fmt(reportData.finM.overduePayables)],
                ],
              }}
            />
          </div>

          {/* ── 3. CUSTOM ORDERS ── */}
          <div className="adm-section">
            <SectionHead title={`${N()}. Custom Orders Performance`} />
            <Grid2
              left={{
                title: 'Order Pipeline',
                cols: ['Status', 'Count'],
                rows: [
                  ['Pending',       reportData.om.pendingOrders],
                  ['Paid',          reportData.om.paidOrders],
                  ['In Production', reportData.om.inProductionOrders],
                  ['Finished',      reportData.om.finishedOrders],
                  ['Delivered',     reportData.om.deliveredOrders],
                  ['Cancelled',     reportData.om.cancelledOrders],
                ],
                foot: ['Conversion Rate', `${fmtN(reportData.om.conversionRate)}%`],
              }}
              right={{
                title: 'Revenue & KPIs',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Orders',     reportData.om.totalOrders],
                  ['Order Revenue',    `${fmt(reportData.om.totalRevenue)} RWF`],
                  ['Avg Daily Orders', fmtN(reportData.om.avgDailyOrders)],
                  ['Conversion Rate',  `${fmtN(reportData.om.conversionRate)}%`],
                ],
              }}
            />
          </div>

          {/* ── 4. WALK-IN SALES ── */}
          <div className="adm-section">
            <SectionHead title={`${N()}. Walk-in Sales Performance`} />
            <Grid2
              left={{
                title: 'Sales Summary',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Sales',     reportData.sm.totalSales],
                  ['Sheets Sold',     reportData.sm.totalQuantity],
                  ['Sales Revenue',   `${fmt(reportData.sm.totalRevenue)} RWF`],
                  ['Avg Sale Value',  `${fmt(reportData.sm.avgSaleValue)} RWF`],
                  ['Avg Daily Sales', fmtN(reportData.sm.avgDailySales)],
                ],
              }}
              right={{
                title: 'Online Client Orders',
                cols: ['Status', 'Count'],
                rows: [
                  ['Pending Payment',   reportData.cm.pendingPayment],
                  ['Paid',             reportData.cm.paid],
                  ['Preparing',        reportData.cm.preparing],
                  ['Ready for Pickup', reportData.cm.ready],
                  ['Delivered',        reportData.cm.delivered],
                  ['Cancelled',        reportData.cm.cancelled],
                ],
                foot: ['Fulfillment Rate', `${fmtN(reportData.cm.fulfillmentRate)}%`],
              }}
            />
          </div>

          {/* ── 5. INVENTORY & PRODUCTION ── */}
          <div className="adm-section">
            <SectionHead title={`${N()}. Inventory & Production`} />
            <Grid2
              left={{
                title: 'Coil Inventory',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Coils',             reportData.invM.totalCoils],
                  ['Available Coils',         reportData.invM.availableCoils],
                  ['In Use',                  reportData.invM.inUseCoils],
                  ['Depleted',                reportData.invM.depletedCoils],
                  ['Low Stock Items (<20%)',  reportData.invM.lowStockCoils],
                  ['Total Material Available', `${fmt(reportData.invM.totalAvailableMaterial, 2)} m`],
                ],
              }}
              right={{
                title: 'Production Performance',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Production Records',  reportData.prodM.totalProductionRecords],
                  ['Sheets Produced',     reportData.prodM.totalSheetsProduced],
                  ['Material Consumed',   `${fmt(reportData.prodM.totalMaterialUsed, 2)} m`],
                  ['Avg Daily Output',    fmtN(reportData.prodM.avgDailyProduction)],
                  ['Approved',            reportData.prodM.approvedProductions],
                  ['Pending Approvals',   reportData.prodM.pendingApprovals],
                  ['Corrected',           reportData.prodM.correctedProductions],
                ],
              }}
            />
          </div>

          {/* ── 6. HUMAN RESOURCES ── */}
          <div className="adm-section">
            <SectionHead title={`${N()}. Human Resources`} />
            <Grid2
              left={{
                title: 'Employee Status',
                cols: ['Status', 'Count'],
                rows: [
                  ['Active',      reportData.empM.activeEmployees],
                  ['On Leave',    reportData.empM.onLeaveEmployees],
                  ['Suspended',   reportData.empM.suspendedEmployees],
                  ['Terminated',  reportData.empM.terminatedEmployees],
                ],
                foot: ['Total Employees', reportData.empM.totalEmployees],
              }}
              right={{
                title: 'Attendance Summary',
                cols: ['Category', 'Count'],
                rows: [
                  ['Present',          reportData.attM.present],
                  ['Late',             reportData.attM.late],
                  ['Absent',           reportData.attM.absent],
                  ['On Leave / Sick',  reportData.attM.onLeave],
                ],
                foot: ['Attendance Rate', `${fmtN(reportData.attM.attendanceRate)}%`],
              }}
            />
          </div>

          {/* ── 7. TASK MANAGEMENT ── */}
          <div className="adm-section">
            <SectionHead title={`${N()}. Task Management & Performance`} />
            <Grid2
              left={{
                title: 'Task Status',
                cols: ['Status', 'Count'],
                rows: [
                  ['Completed',   reportData.taskM.completedTasks],
                  ['In Progress', reportData.taskM.inProgressTasks],
                  ['Assigned',    reportData.taskM.assignedTasks],
                  ['Cancelled',   reportData.taskM.cancelledTasks],
                  ['Overdue',     reportData.taskM.overdueTasks],
                ],
                foot: ['Total Tasks', reportData.taskM.totalTasks],
              }}
              right={{
                title: 'Performance Metrics',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Avg Performance Score', `${reportData.taskM.avgPerformance} / 100`],
                  ['Avg Quality Score',     `${reportData.taskM.avgQuality} / 100`],
                  ['On-Time Rate',          `${reportData.taskM.onTimeRate}%`],
                  ['On-Time Tasks',         reportData.taskM.onTimeTasks],
                  ['Production Tasks',      reportData.taskM.productionTasks],
                  ['Packing Tasks',         reportData.taskM.packingTasks],
                ],
              }}
            />
            <div style={{ marginTop: 12 }}>
              <T
                title="Shift Performance"
                noRA
                cols={['Shift', 'Tasks Completed', 'Avg Performance Score']}
                rows={[
                  ['Morning Shift',   reportData.taskM.morningShift.tasks,   `${reportData.taskM.morningShift.avgPerformance} / 100`],
                  ['Afternoon Shift', reportData.taskM.afternoonShift.tasks, `${reportData.taskM.afternoonShift.avgPerformance} / 100`],
                ]}
              />
            </div>
          </div>

          {/* ── 8. CUSTOMERS & SUPPLIERS ── */}
          <div className="adm-section">
            <SectionHead title={`${N()}. Customers & Suppliers`} />
            <Grid2
              left={{
                title: 'Customer Overview',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Customers',          reportData.custM.totalCustomers],
                  ['New Customers (Period)',    reportData.custM.totalNewCustomers],
                  ['Individual Customers',     reportData.custM.individualCustomers],
                  ['Business Customers',       reportData.custM.businessCustomers],
                ],
              }}
              right={{
                title: 'Supplier Overview',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Suppliers',    reportData.supM.totalSuppliers],
                  ['Active Suppliers',   reportData.supM.activeSuppliers],
                  ['Inactive Suppliers', reportData.supM.totalSuppliers - reportData.supM.activeSuppliers],
                ],
              }}
            />
          </div>

          {/* ── 10. RECOMMENDATIONS ── */}
          {reportData.recommendations?.length > 0 && (
            <div className="adm-section">
              <SectionHead title={`${N()}. Strategic Recommendations`} />
              <div className="adm-insight-box amber">
                <div className="adm-insight-box-title">Recommendations</div>
                <ul className="adm-insight-list">
                  {reportData.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </div>
          )}

          {/* ── SIGNATURE + FOOTER (never split) ── */}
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
      ); })()}

      {/* Empty state */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-2">No report generated yet</p>
          <p className="text-gray-400 text-sm">Select a date range and click "Generate Report" to view your comprehensive business analysis</p>
        </div>
      )}
    </div>
  );
};

export default AdminComprehensiveReport;