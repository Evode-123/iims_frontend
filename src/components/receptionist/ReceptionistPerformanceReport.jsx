import React, { useState, useRef } from 'react';
import { FileText, Download, Loader, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import clientOrderApiService from '../../services/clientOrderApiService';
import attendanceApiService from '../../services/attendanceApiService';
import html2pdf from 'html2pdf.js';

/* ─────────────────────────────────────────────
   PDF STYLES  (mirrors InventoryReportContent)
───────────────────────────────────────────── */
const PRINT_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');

  .rec-pdf * { box-sizing: border-box; }
  .rec-pdf {
    font-family: 'Inter', Arial, sans-serif;
    font-size: 12px;
    color: #1a1a1a;
    background: #fff;
  }

  /* ── HEADER ── */
  .rec-header {
    background: #fff;
    padding: 36px 48px 28px;
    border-bottom: 3px solid #16a34a;
  }
  .rec-header-top {
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 24px;
    margin-bottom: 20px;
  }
  .rec-header-logo {
    display: flex;
    align-items: center;
    justify-content: flex-start;
  }
  .rec-header-logo img {
    height: 64px;
    width: auto;
    object-fit: contain;
  }
  .rec-header-center { text-align: center; flex-shrink: 0; }
  .rec-header-title {
    font-size: 24px;
    font-weight: 700;
    color: #14532d;
    margin: 0 0 4px;
    letter-spacing: -0.5px;
    line-height: 1.2;
    white-space: nowrap;
  }
  .rec-header-subtitle {
    font-size: 11px;
    color: #16a34a;
    text-transform: uppercase;
    letter-spacing: 2px;
    font-weight: 500;
    margin: 0;
  }
  .rec-header-period { text-align: right; flex-shrink: 0; }
  .rec-header-period-label {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .rec-header-period-value {
    font-size: 14px;
    font-weight: 700;
    color: #14532d;
    line-height: 1.4;
  }
  .rec-header-period-sep { font-size: 11px; color: #9ca3af; margin: 1px 0; }
  .rec-header-meta {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    border: 1px solid #d1fae5;
    border-radius: 8px;
    overflow: hidden;
  }
  .rec-header-meta-cell {
    padding: 10px 14px;
    border-right: 1px solid #d1fae5;
  }
  .rec-header-meta-cell:last-child { border-right: none; }
  .rec-header-meta-cell .lbl {
    font-size: 9px;
    text-transform: uppercase;
    letter-spacing: 1.5px;
    color: #6b7280;
    margin-bottom: 3px;
  }
  .rec-header-meta-cell .val {
    font-size: 12px;
    font-weight: 600;
    color: #14532d;
  }

  /* ── SECTIONS ── */
  .rec-section {
    padding: 22px 48px;
    border-bottom: 1px solid #e5e7eb;
  }
  .rec-section-heading {
    display: flex;
    align-items: center;
    margin: 0 0 14px;
    padding-bottom: 8px;
    border-bottom: 2px solid #16a34a;
  }
  .rec-section-heading h3 {
    font-size: 13px;
    font-weight: 700;
    color: #14532d;
    margin: 0;
    text-transform: uppercase;
    letter-spacing: 0.8px;
  }

  /* ── TABLES ── */
  .rec-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 12px;
    margin-bottom: 16px;
  }
  .rec-table:last-child { margin-bottom: 0; }
  .rec-table thead tr { background: #166534; }
  .rec-table thead th {
    padding: 9px 12px;
    text-align: left;
    font-size: 10px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 1px;
    color: #fff;
  }
  .rec-table thead th:last-child { text-align: right; }
  .rec-table tbody tr:nth-child(odd)  { background: #f0fdf4; }
  .rec-table tbody tr:nth-child(even) { background: #fff; }
  .rec-table tbody td {
    padding: 8px 12px;
    border-bottom: 1px solid #d1fae5;
    color: #1a1a1a;
    vertical-align: middle;
  }
  .rec-table tbody td:first-child { font-weight: 500; }
  .rec-table tbody td:last-child  { text-align: right; font-weight: 600; color: #166534; }
  .rec-table tfoot td {
    padding: 9px 12px;
    background: #14532d;
    font-weight: 700;
    font-size: 12px;
    color: #fff;
  }
  .rec-table tfoot td:last-child { text-align: right; }

  /* no-right-align override for multi-col tables */
  .rec-table.no-ra tbody td:last-child { text-align: left; color: #1a1a1a; font-weight: 400; }
  .rec-table.no-ra thead th:last-child { text-align: left; }
  .rec-table.no-ra tfoot td:last-child { text-align: left; }

  /* ── TWO-COLUMN GRID ── */
  .rec-grid-2 {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
  }
  .rec-table-box-title {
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
  .rec-badge {
    display: inline-block;
    padding: 2px 8px;
    border-radius: 9999px;
    font-size: 10px;
    font-weight: 700;
  }
  .rec-badge-green  { background: #dcfce7; color: #166534; }
  .rec-badge-yellow { background: #fef9c3; color: #854d0e; }
  .rec-badge-red    { background: #fee2e2; color: #991b1b; }
  .rec-badge-blue   { background: #dbeafe; color: #1e40af; }
  .rec-badge-orange { background: #ffedd5; color: #9a3412; }
  .rec-badge-purple { background: #ede9fe; color: #5b21b6; }

  /* ── INSIGHTS / RECOMMENDATIONS ── */
  .rec-insight-box {
    padding: 14px 18px;
    border-radius: 6px;
    border-left: 4px solid #2563eb;
    background: #eff6ff;
    margin-bottom: 10px;
  }
  .rec-insight-box.amber {
    border-left-color: #d97706;
    background: #fffbeb;
  }
  .rec-insight-box-title {
    font-size: 11px;
    font-weight: 700;
    color: #1e3a8a;
    text-transform: uppercase;
    letter-spacing: 0.8px;
    margin-bottom: 8px;
  }
  .rec-insight-box.amber .rec-insight-box-title { color: #78350f; }
  .rec-insight-list { margin: 0; padding-left: 16px; }
  .rec-insight-list li {
    font-size: 11px;
    color: #1e40af;
    margin-bottom: 4px;
    line-height: 1.5;
  }
  .rec-insight-box.amber .rec-insight-list li { color: #92400e; }

  /* ── SIGNATURE + FOOTER BLOCK ── */
  .rec-signature-footer-block {
    page-break-inside: avoid;
    break-inside: avoid;
  }
  .rec-signature-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 32px;
    padding: 28px 48px 24px;
    border-top: 1px solid #e5e7eb;
  }
  .rec-signature-box {
    border: 1px solid #d1fae5;
    border-radius: 8px;
    padding: 20px 24px 16px;
    background: #f9fffe;
  }
  .rec-signature-box-title {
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
  .rec-signature-line {
    border: none;
    border-bottom: 1.5px solid #374151;
    width: 100%;
    margin-bottom: 8px;
    height: 28px;
    display: block;
  }
  .rec-signature-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    text-align: center;
  }
  .rec-signature-role {
    font-size: 10px;
    color: #374151;
    font-weight: 600;
    text-align: center;
    margin-top: 6px;
  }
  .rec-signature-date-row {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-top: 14px;
  }
  .rec-signature-date-label {
    font-size: 10px;
    color: #6b7280;
    font-weight: 500;
    white-space: nowrap;
  }
  .rec-signature-date-line {
    flex: 1;
    border: none;
    border-bottom: 1.5px solid #374151;
    height: 18px;
    display: block;
  }

  /* ── FOOTER ── */
  .rec-footer {
    background: #14532d;
    color: rgba(255,255,255,0.65);
    padding: 14px 48px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    font-size: 10px;
  }
  .rec-footer strong { color: #fff; }
`;

/* ─────────────────────────────────────────────
   COMPONENT
───────────────────────────────────────────── */
const ReceptionistPerformanceReport = () => {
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
  const fmtC    = (v) => safeNum(v).toFixed(2);
  const fmtN    = (v, d = 1) => safeNum(v).toFixed(d);
  const safeDiv = (a, b) => { const d = safeNum(b); return d === 0 ? 0 : safeNum(a) / d; };

  const formatDate = (s) =>
    s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : 'N/A';
  const formatDateShort = (s) =>
    s ? new Date(s).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) : 'N/A';
  const formatDateTime = (s) =>
    s ? new Date(s).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'N/A';

  /* ── calculations ── */
  const calcOrderMetrics = (orders, days) => {
    const totalOrders     = orders.length;
    const pendingOrders   = orders.filter(o => o.status === 'PENDING').length;
    const paidOrders      = orders.filter(o => o.status === 'PAID').length;
    const deliveredOrders = orders.filter(o => o.status === 'DELIVERED').length;
    const cancelledOrders = orders.filter(o => o.status === 'CANCELLED').length;
    const totalRevenue    = orders.filter(o => o.status === 'DELIVERED').reduce((s, o) => s + safeNum(o.totalAmount), 0);
    const conversionRate  = safeDiv(deliveredOrders * 100, totalOrders);
    const avgDailyOrders  = safeDiv(totalOrders, days);

    const paymentMethods = {
      CASH: orders.filter(o => o.initialPaymentMethod === 'CASH').length,
      MOMO: orders.filter(o => o.initialPaymentMethod === 'MOMO').length,
      BANK_TRANSFER: orders.filter(o => o.initialPaymentMethod === 'BANK_TRANSFER').length,
      CHEQUE: orders.filter(o => o.initialPaymentMethod === 'CHEQUE').length,
    };
    const paymentTypes = {
      FULL_PAYMENT:    orders.filter(o => o.paymentType === 'FULL_PAYMENT').length,
      PARTIAL_PAYMENT: orders.filter(o => o.paymentType === 'PARTIAL_PAYMENT').length,
      CREDIT:          orders.filter(o => o.paymentType === 'CREDIT').length,
    };

    const map = {};
    orders.forEach(o => {
      if (!o.customerId) return;
      if (!map[o.customerId]) map[o.customerId] = { customerId: o.customerId, customerName: o.customerName || 'Unknown', orderCount: 0, totalAmount: 0 };
      map[o.customerId].orderCount++;
      map[o.customerId].totalAmount += safeNum(o.totalAmount);
    });
    const topCustomersByOrders = Object.values(map).sort((a, b) => b.orderCount - a.orderCount).slice(0, 10);

    return { totalOrders, pendingOrders, paidOrders, deliveredOrders, cancelledOrders, totalRevenue, conversionRate, avgDailyOrders, paymentMethods, paymentTypes, topCustomersByOrders };
  };

  const calcSalesMetrics = (sales, days) => {
    const totalSales    = sales.length;
    const totalQuantity = sales.reduce((s, x) => s + safeNum(x.totalQuantity), 0);
    const totalRevenue  = sales.reduce((s, x) => s + safeNum(x.totalAmount), 0);
    const avgSaleValue  = safeDiv(totalRevenue, totalSales);
    const avgDailySales = safeDiv(totalSales, days);

    const paymentMethods = {
      CASH: sales.filter(s => s.initialPaymentMethod === 'CASH').length,
      MOMO: sales.filter(s => s.initialPaymentMethod === 'MOMO').length,
      BANK_TRANSFER: sales.filter(s => s.initialPaymentMethod === 'BANK_TRANSFER').length,
      CHEQUE: sales.filter(s => s.initialPaymentMethod === 'CHEQUE').length,
    };
    const paymentTypes = {
      FULL_PAYMENT:    sales.filter(s => s.paymentType === 'FULL_PAYMENT').length,
      PARTIAL_PAYMENT: sales.filter(s => s.paymentType === 'PARTIAL_PAYMENT').length,
      CREDIT:          sales.filter(s => s.paymentType === 'CREDIT').length,
    };

    const map = {};
    sales.forEach(s => {
      if (!s.customerId) return;
      if (!map[s.customerId]) map[s.customerId] = { customerId: s.customerId, customerName: s.customerName || 'Unknown', saleCount: 0, totalAmount: 0, totalQuantity: 0 };
      map[s.customerId].saleCount++;
      map[s.customerId].totalAmount   += safeNum(s.totalAmount);
      map[s.customerId].totalQuantity += safeNum(s.totalQuantity);
    });
    const topCustomersBySales = Object.values(map).sort((a, b) => b.totalAmount - a.totalAmount).slice(0, 10);

    return { totalSales, totalQuantity, totalRevenue, avgSaleValue, avgDailySales, paymentMethods, paymentTypes, topCustomersBySales };
  };

  const calcClientOrderMetrics = (orders, days) => {
    const totalClientOrders    = orders.length;
    const pendingPayment       = orders.filter(o => o.orderStatus === 'PENDING_PAYMENT').length;
    const paid                 = orders.filter(o => o.orderStatus === 'PAID').length;
    const preparing            = orders.filter(o => o.orderStatus === 'PREPARING').length;
    const ready                = orders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length;
    const delivered            = orders.filter(o => o.orderStatus === 'DELIVERED').length;
    const cancelled            = orders.filter(o => o.orderStatus === 'CANCELLED').length;
    const totalRevenue         = orders.filter(o => o.paymentStatus === 'PAID').reduce((s, o) => s + safeNum(o.totalAmount), 0);
    const fulfillmentRate      = safeDiv(delivered * 100, totalClientOrders);
    const avgDailyClientOrders = safeDiv(totalClientOrders, days);
    const paymentMethods = {
      MOMO: orders.filter(o => o.paymentMethod === 'MOMO').length,
      CASH: orders.filter(o => o.paymentMethod === 'CASH').length,
      BANK_TRANSFER: orders.filter(o => o.paymentMethod === 'BANK_TRANSFER').length,
      CHEQUE: orders.filter(o => o.paymentMethod === 'CHEQUE').length,
    };
    return { totalClientOrders, pendingPayment, paid, preparing, ready, delivered, cancelled, totalRevenue, fulfillmentRate, avgDailyClientOrders, paymentMethods };
  };

  const calcCustomerMetrics = (newC, allC) => ({
    totalNewCustomers:   newC.length,
    totalCustomers:      allC.length,
    individualCustomers: allC.filter(c => c.customerType === 'INDIVIDUAL').length,
    businessCustomers:   allC.filter(c => c.customerType === 'BUSINESS').length,
  });

  const calcAttendanceMetrics = (att, days) => {
    const totalRecords   = att.length;
    const present        = att.filter(a => a.status === 'PRESENT').length;
    const late           = att.filter(a => a.status === 'LATE').length;
    const absent         = att.filter(a => a.status === 'ABSENT').length;
    const onLeave        = att.filter(a => a.status === 'ON_LEAVE' || a.status === 'SICK_LEAVE').length;
    const attendanceRate = safeDiv(present * 100, totalRecords);
    return { totalRecords, present, late, absent, onLeave, attendanceRate };
  };

  const generateInsights = (d) => {
    const ins = [];
    ins.push(`Total Revenue: ${fmtC(d.totalRevenue)} RWF from ${d.totalTransactions} transactions`);
    ins.push(`Average Daily Revenue: ${fmtC(d.avgDailyRevenue)} RWF over ${d.daysBetween} days`);
    ins.push(`Average Transaction Value: ${fmtC(safeDiv(d.totalRevenue, d.totalTransactions))} RWF`);
    if (d.om.totalOrders > 0)         ins.push(`Processed ${d.om.totalOrders} custom orders (${fmtN(d.om.conversionRate)}% delivery rate)`);
    if (d.sm.totalSales > 0)          ins.push(`Processed ${d.sm.totalSales} walk-in sales (${d.sm.totalQuantity} sheets sold)`);
    if (d.co.totalClientOrders > 0)   ins.push(`${d.co.totalClientOrders} online orders (${fmtN(d.co.fulfillmentRate)}% fulfillment rate)`);
    if (d.cm.totalNewCustomers > 0)   ins.push(`${d.cm.totalNewCustomers} new customers registered`);
    if (d.att.totalRecords > 0)       ins.push(`${fmtN(d.att.attendanceRate)}% employee attendance rate`);
    return ins;
  };

  const generateRecommendations = (d) => {
    const rec = [];
    if (d.om.cancelledOrders  > d.om.totalOrders         * 0.10) rec.push('High order cancellation rate detected. Review order confirmation process.');
    if (d.om.pendingOrders    > d.om.totalOrders          * 0.20) rec.push('Many pending orders. Follow up with customers for payment confirmation.');
    if (d.sm.avgSaleValue     < 50000)                            rec.push('Average sale value is low. Consider upselling opportunities.');
    if (d.co.cancelled        > d.co.totalClientOrders    * 0.15) rec.push('High online order cancellation. Review pricing and stock availability display.');
    if (d.att.late            > d.att.totalRecords         * 0.10) rec.push('Employee lateness is frequent. Consider implementing stricter time management.');
    if (d.att.absent          > d.att.totalRecords         * 0.05) rec.push('High employee absence rate. Review and address attendance issues.');
    if (rec.length === 0)                                          rec.push('Performance is excellent! Keep up the great work.');
    return rec;
  };

  /* ── fetch ── */
  const fetchReport = async () => {
    setLoading(true); setError('');
    try {
      const startDT = new Date(dateRange.startDate);
      const endDT   = new Date(dateRange.endDate);

      const [allOrdersRes, allSalesRes, allClientOrdersRes, allCustomersRes, attendanceRes] = await Promise.all([
        orderApiService.getAllOrders(token),
        orderApiService.getAllSales(token),
        clientOrderApiService.getAllClientOrders(token),
        orderApiService.getAllCustomers(token),
        attendanceApiService.getAttendanceByDateRange(token, startDT.toISOString().split('T')[0], endDT.toISOString().split('T')[0]),
      ]);

      const allOrders       = Array.isArray(allOrdersRes)       ? allOrdersRes       : [];
      const allSales        = Array.isArray(allSalesRes)        ? allSalesRes        : [];
      const allClientOrders = Array.isArray(allClientOrdersRes) ? allClientOrdersRes : [];
      const allCustomers    = Array.isArray(allCustomersRes)    ? allCustomersRes    : [];
      const attendance      = Array.isArray(attendanceRes)      ? attendanceRes      : [];

      const inPeriod = (arr) => arr.filter(x => { const d = new Date(x.createdAt); return d >= startDT && d <= endDT; });
      const ordersInP       = inPeriod(allOrders);
      const salesInP        = inPeriod(allSales);
      const clientOrdersInP = inPeriod(allClientOrders);
      const customersInP    = inPeriod(allCustomers);

      const days = Math.max(1, Math.ceil((endDT - startDT) / (1000 * 60 * 60 * 24)));

      const om  = calcOrderMetrics(ordersInP, days);
      const sm  = calcSalesMetrics(salesInP, days);
      const co  = calcClientOrderMetrics(clientOrdersInP, days);
      const cm  = calcCustomerMetrics(customersInP, allCustomers);
      const att = calcAttendanceMetrics(attendance, days);

      const totalRevenue      = safeNum(om.totalRevenue) + safeNum(sm.totalRevenue) + safeNum(co.totalRevenue);
      const totalTransactions = ordersInP.length + salesInP.length + clientOrdersInP.length;
      const avgDailyRevenue   = safeDiv(totalRevenue, days);

      setReportData({
        reportGeneratedAt: new Date().toISOString(),
        generatedBy: `${user.firstName} ${user.lastName}`,
        dateRangeStart: startDT.toISOString(),
        dateRangeEnd:   endDT.toISOString(),
        daysBetween: days,
        om, sm, co, cm, att,
        totalRevenue, totalTransactions, avgDailyRevenue,
        avgTransactionValue: safeDiv(totalRevenue, totalTransactions),
        insights:        generateInsights({ totalRevenue, totalTransactions, avgDailyRevenue, daysBetween: days, om, sm, co, cm, att }),
        recommendations: generateRecommendations({ om, sm, co, att }),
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
        filename: `Receptionist_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['css', 'legacy'], avoid: ['.rec-section', 'table', '.rec-signature-footer-block'] },
      }).from(reportRef.current).save();
    } catch (err) {
      setError('PDF export failed: ' + (err.message || 'Unknown error'));
    } finally { setGenerating(false); }
  };

  /* ── render helpers ── */
  const SectionHead = ({ title }) => (
    <div className="rec-section-heading"><h3>{title}</h3></div>
  );

  const T = ({ title, cols, rows, foot, noRA }) => (
    <div>
      {title && <div className="rec-table-box-title">{title}</div>}
      <table className={`rec-table${noRA ? ' no-ra' : ''}`}>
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
    <div className="rec-grid-2">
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
        <div ref={reportRef} className="rec-pdf bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">

          {/* ── HEADER ── */}
          <div className="rec-header">
            <div className="rec-header-top">
              <div className="rec-header-logo">
                <img src="/logo.png" alt="Madras Material Logo" crossOrigin="anonymous" />
              </div>
              <div className="rec-header-center">
                <div className="rec-header-title">Receptionist Performance Report</div>
                <div className="rec-header-subtitle">Orders · Sales · Customers · Attendance</div>
              </div>
              <div className="rec-header-period">
                <div className="rec-header-period-label">Report Period</div>
                <div className="rec-header-period-value">{formatDate(reportData.dateRangeStart)}</div>
                <div className="rec-header-period-sep">—</div>
                <div className="rec-header-period-value">{formatDate(reportData.dateRangeEnd)}</div>
              </div>
            </div>
            <div className="rec-header-meta">
              {[
                { lbl: 'Period Start', val: formatDate(reportData.dateRangeStart) },
                { lbl: 'Period End',   val: formatDate(reportData.dateRangeEnd) },
                { lbl: 'Generated By', val: reportData.generatedBy },
                { lbl: 'Generated At', val: formatDateTime(reportData.reportGeneratedAt) },
              ].map((c, i) => (
                <div key={i} className="rec-header-meta-cell">
                  <div className="lbl">{c.lbl}</div>
                  <div className="val">{c.val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* ── 1. EXECUTIVE SUMMARY ── */}
          <div className="rec-section">
            <SectionHead title={`${N()}. Executive Summary`} />
            <Grid2
              left={{
                title: 'Revenue Overview',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Revenue',         `${fmtC(reportData.totalRevenue)} RWF`],
                  ['Avg Daily Revenue',      `${fmtC(reportData.avgDailyRevenue)} RWF`],
                  ['Avg Transaction Value',  `${fmtC(reportData.avgTransactionValue)} RWF`],
                  ['Report Period (Days)',   reportData.daysBetween],
                ],
              }}
              right={{
                title: 'Transaction Overview',
                cols: ['Source', 'Count'],
                rows: [
                  ['Total Transactions',  reportData.totalTransactions],
                  ['Custom Orders',       reportData.om.totalOrders],
                  ['Walk-in Sales',       reportData.sm.totalSales],
                  ['Online Orders',       reportData.co.totalClientOrders],
                ],
                foot: ['All Sources', reportData.totalTransactions],
              }}
            />
          </div>

          {/* ── 2. CUSTOM ORDERS ── */}
          <div className="rec-section">
            <SectionHead title={`${N()}. Custom Orders Performance`} />
            <Grid2
              left={{
                title: 'Order Status Breakdown',
                cols: ['Status', 'Count'],
                rows: [
                  ['Total Orders',    reportData.om.totalOrders],
                  ['Pending',         reportData.om.pendingOrders],
                  ['Paid',            reportData.om.paidOrders],
                  ['Delivered',       reportData.om.deliveredOrders],
                  ['Cancelled',       reportData.om.cancelledOrders],
                ],
                foot: ['Conversion Rate', `${fmtN(reportData.om.conversionRate)}%`],
              }}
              right={{
                title: 'Revenue & Payments',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Order Revenue',    `${fmtC(reportData.om.totalRevenue)} RWF`],
                  ['Cash',             reportData.om.paymentMethods.CASH],
                  ['MoMo',             reportData.om.paymentMethods.MOMO],
                  ['Bank Transfer',    reportData.om.paymentMethods.BANK_TRANSFER],
                  ['Cheque',           reportData.om.paymentMethods.CHEQUE],
                ],
              }}
            />
            <div style={{ marginTop: 12 }}>
              <T
                title="Payment Types"
                cols={['Payment Type', 'Count']}
                rows={[
                  ['Full Payment',    reportData.om.paymentTypes.FULL_PAYMENT],
                  ['Partial Payment', reportData.om.paymentTypes.PARTIAL_PAYMENT],
                  ['Credit',         reportData.om.paymentTypes.CREDIT],
                ]}
              />
            </div>
          </div>

          {/* ── 3. WALK-IN SALES ── */}
          <div className="rec-section">
            <SectionHead title={`${N()}. Walk-in Sales Performance`} />
            <Grid2
              left={{
                title: 'Sales Summary',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Total Sales',       reportData.sm.totalSales],
                  ['Sheets Sold',       reportData.sm.totalQuantity],
                  ['Sales Revenue',     `${fmtC(reportData.sm.totalRevenue)} RWF`],
                  ['Avg Sale Value',    `${fmtC(reportData.sm.avgSaleValue)} RWF`],
                  ['Avg Daily Sales',   fmtN(reportData.sm.avgDailySales)],
                ],
              }}
              right={{
                title: 'Payment Breakdown',
                cols: ['Method / Type', 'Count'],
                rows: [
                  ['Cash',             reportData.sm.paymentMethods.CASH],
                  ['MoMo',             reportData.sm.paymentMethods.MOMO],
                  ['Bank Transfer',    reportData.sm.paymentMethods.BANK_TRANSFER],
                  ['Cheque',           reportData.sm.paymentMethods.CHEQUE],
                  ['Full Payment',     reportData.sm.paymentTypes.FULL_PAYMENT],
                  ['Partial Payment',  reportData.sm.paymentTypes.PARTIAL_PAYMENT],
                  ['Credit',           reportData.sm.paymentTypes.CREDIT],
                ],
              }}
            />
          </div>

          {/* ── 4. ONLINE ORDERS ── */}
          <div className="rec-section">
            <SectionHead title={`${N()}. Online Orders Performance`} />
            <Grid2
              left={{
                title: 'Order Status Breakdown',
                cols: ['Status', 'Count'],
                rows: [
                  ['Total Online Orders', reportData.co.totalClientOrders],
                  ['Pending Payment',     reportData.co.pendingPayment],
                  ['Paid',               reportData.co.paid],
                  ['Preparing',          reportData.co.preparing],
                  ['Ready for Pickup',   reportData.co.ready],
                  ['Delivered',          reportData.co.delivered],
                  ['Cancelled',          reportData.co.cancelled],
                ],
                foot: ['Fulfillment Rate', `${fmtN(reportData.co.fulfillmentRate)}%`],
              }}
              right={{
                title: 'Revenue & Payments',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Online Revenue',  `${fmtC(reportData.co.totalRevenue)} RWF`],
                  ['MoMo',           reportData.co.paymentMethods.MOMO],
                  ['Cash',           reportData.co.paymentMethods.CASH],
                  ['Bank Transfer',  reportData.co.paymentMethods.BANK_TRANSFER],
                  ['Cheque',         reportData.co.paymentMethods.CHEQUE],
                ],
              }}
            />
          </div>

          {/* ── 5. CUSTOMER MANAGEMENT ── */}
          <div className="rec-section">
            <SectionHead title={`${N()}. Customer Management`} />
            <Grid2
              left={{
                title: 'Customer Overview',
                cols: ['Metric', 'Value'],
                rows: [
                  ['New Customers (Period)', reportData.cm.totalNewCustomers],
                  ['Total Customers',        reportData.cm.totalCustomers],
                  ['Individual Customers',   reportData.cm.individualCustomers],
                  ['Business Customers',     reportData.cm.businessCustomers],
                ],
              }}
              right={{
                title: 'Customer Type Split',
                cols: ['Type', 'Count', '% of Total'],
                rows: [
                  ['Individual', reportData.cm.individualCustomers,
                    reportData.cm.totalCustomers > 0
                      ? `${Math.round((reportData.cm.individualCustomers / reportData.cm.totalCustomers) * 100)}%` : '0%'],
                  ['Business', reportData.cm.businessCustomers,
                    reportData.cm.totalCustomers > 0
                      ? `${Math.round((reportData.cm.businessCustomers / reportData.cm.totalCustomers) * 100)}%` : '0%'],
                ],
                foot: ['Total', reportData.cm.totalCustomers, '100%'],
              }}
            />
          </div>

          {/* ── 6. ATTENDANCE MANAGEMENT ── */}
          <div className="rec-section">
            <SectionHead title={`${N()}. Attendance Management`} />
            <Grid2
              left={{
                title: 'Attendance Breakdown',
                cols: ['Status', 'Count'],
                rows: [
                  ['Total Records', reportData.att.totalRecords],
                  ['Present',       reportData.att.present],
                  ['Late',          reportData.att.late],
                  ['Absent',        reportData.att.absent],
                  ['On Leave',      reportData.att.onLeave],
                ],
                foot: ['Attendance Rate', `${fmtN(reportData.att.attendanceRate)}%`],
              }}
              right={{
                title: 'Attendance Rate Analysis',
                cols: ['Metric', 'Value'],
                rows: [
                  ['Present Rate',    `${fmtN(safeDiv(reportData.att.present * 100, reportData.att.totalRecords))}%`],
                  ['Late Rate',       `${fmtN(safeDiv(reportData.att.late * 100, reportData.att.totalRecords))}%`],
                  ['Absent Rate',     `${fmtN(safeDiv(reportData.att.absent * 100, reportData.att.totalRecords))}%`],
                  ['On Leave Rate',   `${fmtN(safeDiv(reportData.att.onLeave * 100, reportData.att.totalRecords))}%`],
                ],
              }}
            />
          </div>

          {/* ── 7. TOP CUSTOMERS BY ORDERS ── */}
          {reportData.om.topCustomersByOrders?.length > 0 && (
            <div className="rec-section">
              <SectionHead title={`${N()}. Top Customers by Orders`} />
              <T
                noRA
                cols={['Rank', 'Customer Name', 'Order Count', 'Total Amount (RWF)']}
                rows={reportData.om.topCustomersByOrders.map((c, i) => [
                  i + 1,
                  c.customerName,
                  c.orderCount,
                  fmtC(c.totalAmount),
                ])}
                foot={[
                  'TOTALS', '—',
                  reportData.om.topCustomersByOrders.reduce((a, c) => a + c.orderCount, 0),
                  fmtC(reportData.om.topCustomersByOrders.reduce((a, c) => a + c.totalAmount, 0)),
                ]}
              />
            </div>
          )}

          {/* ── 8. TOP CUSTOMERS BY SALES ── */}
          {reportData.sm.topCustomersBySales?.length > 0 && (
            <div className="rec-section">
              <SectionHead title={`${N()}. Top Customers by Walk-in Sales`} />
              <T
                noRA
                cols={['Rank', 'Customer Name', 'Sale Count', 'Sheets Sold', 'Total Amount (RWF)']}
                rows={reportData.sm.topCustomersBySales.map((c, i) => [
                  i + 1,
                  c.customerName,
                  c.saleCount,
                  c.totalQuantity,
                  fmtC(c.totalAmount),
                ])}
                foot={[
                  'TOTALS', '—',
                  reportData.sm.topCustomersBySales.reduce((a, c) => a + c.saleCount, 0),
                  reportData.sm.topCustomersBySales.reduce((a, c) => a + c.totalQuantity, 0),
                  fmtC(reportData.sm.topCustomersBySales.reduce((a, c) => a + c.totalAmount, 0)),
                ]}
              />
            </div>
          )}

          {/* ── RECOMMENDATIONS ── */}
          {reportData.recommendations?.length > 0 && (
            <div className="rec-section">
              <SectionHead title={`${N()}. Recommendations`} />
              <div className="rec-insight-box amber">
                <div className="rec-insight-box-title">Recommendations</div>
                <ul className="rec-insight-list">
                  {reportData.recommendations.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              </div>
            </div>
          )}

          {/* ── SIGNATURE + FOOTER (never split) ── */}
          <div className="rec-signature-footer-block">

            <div className="rec-signature-grid">
              <div className="rec-signature-box">
                <div className="rec-signature-box-title">Prepared By</div>
                <span className="rec-signature-line" />
                <div className="rec-signature-label">Signature</div>
                <div className="rec-signature-role">Receptionist</div>
                <div className="rec-signature-date-row">
                  <span className="rec-signature-date-label">Date:</span>
                  <span className="rec-signature-date-line" />
                </div>
              </div>

              <div className="rec-signature-box">
                <div className="rec-signature-box-title">Approved By</div>
                <span className="rec-signature-line" />
                <div className="rec-signature-label">Signature</div>
                <div className="rec-signature-role">Director of Operations</div>
                <div className="rec-signature-date-row">
                  <span className="rec-signature-date-label">Date:</span>
                  <span className="rec-signature-date-line" />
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
          <p className="text-gray-400 text-sm">Select a date range and click "Generate Report" to view your performance analysis</p>
        </div>
      )}
    </div>
  );
};

export default ReceptionistPerformanceReport;