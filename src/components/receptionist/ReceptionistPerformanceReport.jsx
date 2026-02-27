import React, { useState, useRef } from 'react';
import { 
  FileText, Download, TrendingUp, AlertCircle, 
  Package, Loader, X, ShoppingCart, Users, Calendar,
  DollarSign, Clock, CheckCircle, Activity, BarChart3,
  ShoppingBag, UserCheck, MapPin, CreditCard
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import clientOrderApiService from '../../services/clientOrderApiService';
import attendanceApiService from '../../services/attendanceApiService';
import html2pdf from 'html2pdf.js';

const ReceptionistPerformanceReport = () => {
  const { token, user } = useAuth();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  
  const reportRef = useRef(null);
  
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    endDate: new Date().toISOString().slice(0, 16)
  });

  // ─── Safe number helpers ───────────────────────────────────────────────────
  const safeNum = (value) => {
    const n = parseFloat(value);
    return isNaN(n) || !isFinite(n) ? 0 : n;
  };

  const formatCurrency = (amount) => {
    const n = safeNum(amount);
    return n.toFixed(2);
  };

  const formatNum = (value, decimals = 1) => {
    return safeNum(value).toFixed(decimals);
  };

  const safeDivide = (numerator, denominator) => {
    const n = safeNum(numerator);
    const d = safeNum(denominator);
    return d === 0 ? 0 : n / d;
  };
  // ──────────────────────────────────────────────────────────────────────────

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const startDateTime = new Date(dateRange.startDate);
      const endDateTime = new Date(dateRange.endDate);

      const allOrdersResponse       = await orderApiService.getAllOrders(token);
      const allSalesResponse        = await orderApiService.getAllSales(token);
      const allClientOrdersResponse = await clientOrderApiService.getAllClientOrders(token);
      const allCustomersResponse    = await orderApiService.getAllCustomers(token);
      const attendanceDataResponse  = await attendanceApiService.getAttendanceByDateRange(
        token,
        startDateTime.toISOString().split('T')[0],
        endDateTime.toISOString().split('T')[0]
      );

      const allOrders       = Array.isArray(allOrdersResponse)       ? allOrdersResponse       : [];
      const allSales        = Array.isArray(allSalesResponse)        ? allSalesResponse        : [];
      const allClientOrders = Array.isArray(allClientOrdersResponse) ? allClientOrdersResponse : [];
      const allCustomers    = Array.isArray(allCustomersResponse)    ? allCustomersResponse    : [];
      const attendanceData  = Array.isArray(attendanceDataResponse)  ? attendanceDataResponse  : [];

      const ordersInPeriod = allOrders.filter(order => {
        const d = new Date(order.createdAt);
        return d >= startDateTime && d <= endDateTime;
      });
      const salesInPeriod = allSales.filter(sale => {
        const d = new Date(sale.createdAt);
        return d >= startDateTime && d <= endDateTime;
      });
      const clientOrdersInPeriod = allClientOrders.filter(order => {
        const d = new Date(order.createdAt);
        return d >= startDateTime && d <= endDateTime;
      });
      const customersInPeriod = allCustomers.filter(customer => {
        const d = new Date(customer.createdAt);
        return d >= startDateTime && d <= endDateTime;
      });

      const daysBetween = Math.max(
        1,
        Math.ceil((endDateTime - startDateTime) / (1000 * 60 * 60 * 24))
      );

      const orderMetrics       = calculateOrderMetrics(ordersInPeriod, daysBetween);
      const salesMetrics       = calculateSalesMetrics(salesInPeriod, daysBetween);
      const clientOrderMetrics = calculateClientOrderMetrics(clientOrdersInPeriod, daysBetween);
      const customerMetrics    = calculateCustomerMetrics(customersInPeriod, allCustomers);
      const attendanceMetrics  = calculateAttendanceMetrics(attendanceData, daysBetween);

      const totalRevenue      = safeNum(orderMetrics.totalRevenue) + safeNum(salesMetrics.totalRevenue) + safeNum(clientOrderMetrics.totalRevenue);
      const totalTransactions = ordersInPeriod.length + salesInPeriod.length + clientOrdersInPeriod.length;
      const avgDailyRevenue   = safeDivide(totalRevenue, daysBetween);
      const avgTransactionValue = safeDivide(totalRevenue, totalTransactions);

      const insights = generateInsights({
        orderMetrics, salesMetrics, clientOrderMetrics,
        customerMetrics, attendanceMetrics,
        totalRevenue, totalTransactions,
        avgDailyRevenue, daysBetween
      });

      const recommendations = generateRecommendations({
        orderMetrics, salesMetrics, clientOrderMetrics,
        customerMetrics, attendanceMetrics
      });

      setReportData({
        reportGeneratedAt: new Date().toISOString(),
        generatedBy: `${user.firstName} ${user.lastName}`,
        dateRangeStart: startDateTime.toISOString(),
        dateRangeEnd: endDateTime.toISOString(),
        daysBetween,
        orderMetrics,
        salesMetrics,
        clientOrderMetrics,
        customerMetrics,
        attendanceMetrics,
        totalRevenue,
        totalTransactions,
        avgDailyRevenue,
        avgTransactionValue,
        insights,
        recommendations
      });

    } catch (err) {
      console.error('Report generation error:', err);
      setError('Failed to generate report: ' + (err.message || 'Unknown error'));
    } finally {
      setLoading(false);
    }
  };

  const calculateOrderMetrics = (orders, days) => {
    const totalOrders     = orders.length;
    const pendingOrders   = orders.filter(o => o.status === 'PENDING').length;
    const paidOrders      = orders.filter(o => o.status === 'PAID').length;
    const deliveredOrders = orders.filter(o => o.status === 'DELIVERED').length;
    const cancelledOrders = orders.filter(o => o.status === 'CANCELLED').length;

    const totalRevenue = orders
      .filter(o => o.status === 'DELIVERED')
      .reduce((sum, o) => sum + safeNum(o.totalAmount), 0);

    const avgDailyOrders = safeDivide(totalOrders, days);
    const conversionRate = safeDivide(deliveredOrders * 100, totalOrders);

    const paymentMethods = {
      CASH:          orders.filter(o => o.initialPaymentMethod === 'CASH').length,
      MOMO:          orders.filter(o => o.initialPaymentMethod === 'MOMO').length,
      BANK_TRANSFER: orders.filter(o => o.initialPaymentMethod === 'BANK_TRANSFER').length,
      CHEQUE:        orders.filter(o => o.initialPaymentMethod === 'CHEQUE').length
    };

    const paymentTypes = {
      FULL_PAYMENT:    orders.filter(o => o.paymentType === 'FULL_PAYMENT').length,
      PARTIAL_PAYMENT: orders.filter(o => o.paymentType === 'PARTIAL_PAYMENT').length,
      CREDIT:          orders.filter(o => o.paymentType === 'CREDIT').length
    };

    const customerOrderCounts = {};
    orders.forEach(order => {
      const key = order.customerId;
      if (key) {
        if (!customerOrderCounts[key]) {
          customerOrderCounts[key] = {
            customerId: order.customerId,
            customerName: order.customerName || 'Unknown',
            orderCount: 0,
            totalAmount: 0
          };
        }
        customerOrderCounts[key].orderCount++;
        customerOrderCounts[key].totalAmount += safeNum(order.totalAmount);
      }
    });

    const topCustomersByOrders = Object.values(customerOrderCounts)
      .sort((a, b) => b.orderCount - a.orderCount)
      .slice(0, 10);

    return {
      totalOrders, pendingOrders, paidOrders, deliveredOrders, cancelledOrders,
      totalRevenue, avgDailyOrders, conversionRate,
      paymentMethods, paymentTypes, topCustomersByOrders
    };
  };

  const calculateSalesMetrics = (sales, days) => {
    const totalSales    = sales.length;
    const totalQuantity = sales.reduce((sum, s) => sum + safeNum(s.totalQuantity), 0);
    const totalRevenue  = sales.reduce((sum, s) => sum + safeNum(s.totalAmount), 0);
    const avgDailySales = safeDivide(totalSales, days);
    const avgSaleValue  = safeDivide(totalRevenue, totalSales);

    const paymentMethods = {
      CASH:          sales.filter(s => s.initialPaymentMethod === 'CASH').length,
      MOMO:          sales.filter(s => s.initialPaymentMethod === 'MOMO').length,
      BANK_TRANSFER: sales.filter(s => s.initialPaymentMethod === 'BANK_TRANSFER').length,
      CHEQUE:        sales.filter(s => s.initialPaymentMethod === 'CHEQUE').length
    };

    const paymentTypes = {
      FULL_PAYMENT:    sales.filter(s => s.paymentType === 'FULL_PAYMENT').length,
      PARTIAL_PAYMENT: sales.filter(s => s.paymentType === 'PARTIAL_PAYMENT').length,
      CREDIT:          sales.filter(s => s.paymentType === 'CREDIT').length
    };

    const customerSaleCounts = {};
    sales.forEach(sale => {
      const key = sale.customerId;
      if (key) {
        if (!customerSaleCounts[key]) {
          customerSaleCounts[key] = {
            customerId: sale.customerId,
            customerName: sale.customerName || 'Unknown',
            saleCount: 0,
            totalAmount: 0,
            totalQuantity: 0
          };
        }
        customerSaleCounts[key].saleCount++;
        customerSaleCounts[key].totalAmount  += safeNum(sale.totalAmount);
        customerSaleCounts[key].totalQuantity += safeNum(sale.totalQuantity);
      }
    });

    const topCustomersBySales = Object.values(customerSaleCounts)
      .sort((a, b) => b.totalAmount - a.totalAmount)
      .slice(0, 10);

    return {
      totalSales, totalQuantity, totalRevenue,
      avgDailySales, avgSaleValue,
      paymentMethods, paymentTypes, topCustomersBySales
    };
  };

  const calculateClientOrderMetrics = (clientOrders, days) => {
    const totalClientOrders = clientOrders.length;
    const pendingPayment    = clientOrders.filter(o => o.orderStatus === 'PENDING_PAYMENT').length;
    const paid              = clientOrders.filter(o => o.orderStatus === 'PAID').length;
    const preparing         = clientOrders.filter(o => o.orderStatus === 'PREPARING').length;
    const ready             = clientOrders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length;
    const delivered         = clientOrders.filter(o => o.orderStatus === 'DELIVERED').length;
    const cancelled         = clientOrders.filter(o => o.orderStatus === 'CANCELLED').length;

    const totalRevenue = clientOrders
      .filter(o => o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + safeNum(o.totalAmount), 0);

    const avgDailyClientOrders = safeDivide(totalClientOrders, days);
    const fulfillmentRate      = safeDivide(delivered * 100, totalClientOrders);

    const paymentMethods = {
      MOMO:          clientOrders.filter(o => o.paymentMethod === 'MOMO').length,
      CASH:          clientOrders.filter(o => o.paymentMethod === 'CASH').length,
      BANK_TRANSFER: clientOrders.filter(o => o.paymentMethod === 'BANK_TRANSFER').length,
      CHEQUE:        clientOrders.filter(o => o.paymentMethod === 'CHEQUE').length
    };

    return {
      totalClientOrders, pendingPayment, paid, preparing,
      ready, delivered, cancelled, totalRevenue,
      avgDailyClientOrders, fulfillmentRate, paymentMethods
    };
  };

  const calculateCustomerMetrics = (newCustomers, allCustomers) => {
    const totalNewCustomers = newCustomers.length;
    const totalCustomers    = allCustomers.length;
    const individual        = allCustomers.filter(c => c.customerType === 'INDIVIDUAL').length;
    const business          = allCustomers.filter(c => c.customerType === 'BUSINESS').length;

    return { totalNewCustomers, totalCustomers, individualCustomers: individual, businessCustomers: business };
  };

  const calculateAttendanceMetrics = (attendance, days) => {
    const totalRecords = attendance.length;
    const present      = attendance.filter(a => a.status === 'PRESENT').length;
    const late         = attendance.filter(a => a.status === 'LATE').length;
    const absent       = attendance.filter(a => a.status === 'ABSENT').length;
    const onLeave      = attendance.filter(a => a.status === 'ON_LEAVE' || a.status === 'SICK_LEAVE').length;

    const avgDailyRecords = safeDivide(totalRecords, days);
    const attendanceRate  = safeDivide(present * 100, totalRecords);

    return { totalRecords, present, late, absent, onLeave, avgDailyRecords, attendanceRate };
  };

  const generateInsights = (data) => {
    const insights = [];
    insights.push(`Total Revenue: ${formatCurrency(data.totalRevenue)} RWF from ${data.totalTransactions} transactions`);
    insights.push(`Average Daily Revenue: ${formatCurrency(data.avgDailyRevenue)} RWF over ${data.daysBetween} days`);
    insights.push(`Average Transaction Value: ${formatCurrency(safeDivide(data.totalRevenue, data.totalTransactions))} RWF`);

    if (data.orderMetrics.totalOrders > 0)
      insights.push(`Processed ${data.orderMetrics.totalOrders} custom orders (${formatNum(data.orderMetrics.conversionRate)}% delivery rate)`);
    if (data.salesMetrics.totalSales > 0)
      insights.push(`Processed ${data.salesMetrics.totalSales} walk-in sales (${data.salesMetrics.totalQuantity} sheets sold)`);
    if (data.clientOrderMetrics.totalClientOrders > 0)
      insights.push(`${data.clientOrderMetrics.totalClientOrders} online orders (${formatNum(data.clientOrderMetrics.fulfillmentRate)}% fulfillment rate)`);
    if (data.customerMetrics.totalNewCustomers > 0)
      insights.push(`${data.customerMetrics.totalNewCustomers} new customers registered`);
    if (data.attendanceMetrics.totalRecords > 0)
      insights.push(`${formatNum(data.attendanceMetrics.attendanceRate)}% employee attendance rate`);

    return insights;
  };

  const generateRecommendations = (data) => {
    const recommendations = [];

    if (data.orderMetrics.cancelledOrders > data.orderMetrics.totalOrders * 0.1)
      recommendations.push('High order cancellation rate detected. Review order confirmation process');
    if (data.orderMetrics.pendingOrders > data.orderMetrics.totalOrders * 0.2)
      recommendations.push('Many pending orders. Follow up with customers for payment confirmation');
    if (data.salesMetrics.avgSaleValue < 50000)
      recommendations.push('Average sale value is low. Consider upselling opportunities');
    if (data.clientOrderMetrics.cancelled > data.clientOrderMetrics.totalClientOrders * 0.15)
      recommendations.push('High online order cancellation. Review pricing and stock availability display');
    if (data.attendanceMetrics.late > data.attendanceMetrics.totalRecords * 0.1)
      recommendations.push('Employee lateness is frequent. Consider implementing stricter time management');
    if (data.attendanceMetrics.absent > data.attendanceMetrics.totalRecords * 0.05)
      recommendations.push('High employee absence rate. Review and address attendance issues');

    if (recommendations.length === 0)
      recommendations.push('Performance is excellent! Keep up the great work');

    return recommendations;
  };

  const generatePDF = async () => {
    if (!reportData || !reportRef.current) return;
    setGenerating(true);
    try {
      const opt = {
        margin: [8, 8, 8, 8],
        filename: `Receptionist_Performance_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true, logging: false, letterRendering: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait', compress: true },
        pagebreak: { mode: ['avoid-all', 'css', 'legacy'], avoid: ['.pdf-keep-together', '.metric-card', 'h3'] }
      };
      await html2pdf().set(opt).from(reportRef.current).save();
    } catch (err) {
      setError('Failed to generate PDF: ' + (err.message || 'Unknown error'));
    } finally {
      setGenerating(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Report</h1>
          <p className="text-gray-600 mt-1">Comprehensive analysis of orders, sales, customers, and attendance</p>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start justify-between gap-2">
          <span className="break-words flex-1">{error}</span>
          <button onClick={() => setError('')} className="flex-shrink-0 touch-manipulation">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Controls */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Start Date</label>
            <input
              type="datetime-local"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">End Date</label>
            <input
              type="datetime-local"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={fetchReport}
              disabled={loading}
              className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-2 rounded-lg hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 font-medium"
            >
              {loading ? (
                <><Loader className="w-5 h-5 animate-spin" /><span>Loading...</span></>
              ) : (
                <><BarChart3 className="w-5 h-5" /><span>Generate</span></>
              )}
            </button>
            {reportData && (
              <button
                onClick={generatePDF}
                disabled={generating}
                className="bg-gradient-to-r from-green-600 to-emerald-600 text-white px-6 py-2 rounded-lg hover:from-green-700 hover:to-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 font-medium"
              >
                {generating ? (
                  <><Loader className="w-5 h-5 animate-spin" /><span>Generating...</span></>
                ) : (
                  <><Download className="w-5 h-5" /><span>Download</span></>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Report Content */}
      {reportData && (
        <div ref={reportRef} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden print:shadow-none print:border-0">

          {/* Report Header */}
          <div className="bg-gradient-to-r from-green-600 to-green-600 text-white p-8 print:p-6">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-3xl font-bold mb-2">Report</h2>
                <p className="text-green-100 text-lg">
                  {formatDate(reportData.dateRangeStart)} - {formatDate(reportData.dateRangeEnd)}
                </p>
                <p className="text-green-100 text-sm mt-2">
                  Generated by: {reportData.generatedBy} | {formatDateTime(reportData.reportGeneratedAt)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-green-100">Report Period</p>
                <p className="text-2xl font-bold">{reportData.daysBetween} Days</p>
              </div>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="p-8 bg-gradient-to-br from-blue-50 to-indigo-50 print:p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-green-600" />
              Executive Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
                <p className="text-2xl font-bold text-gray-800">{formatCurrency(reportData.totalRevenue)} RWF</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Total Transactions</p>
                <p className="text-2xl font-bold text-gray-800">{reportData.totalTransactions}</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Avg Daily Revenue</p>
                <p className="text-2xl font-bold text-gray-800">{formatCurrency(reportData.avgDailyRevenue)} RWF</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Avg Transaction</p>
                <p className="text-2xl font-bold text-gray-800">{formatCurrency(reportData.avgTransactionValue)} RWF</p>
              </div>
            </div>
          </div>

          {/* Custom Orders Section */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
              Custom Orders Performance
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
              {[
                { label: 'Total Orders',  value: reportData.orderMetrics.totalOrders,     cls: 'blue' },
                { label: 'Pending',       value: reportData.orderMetrics.pendingOrders,   cls: 'yellow' },
                { label: 'Paid',          value: reportData.orderMetrics.paidOrders,      cls: 'purple' },
                { label: 'Delivered',     value: reportData.orderMetrics.deliveredOrders, cls: 'green' },
                { label: 'Cancelled',     value: reportData.orderMetrics.cancelledOrders, cls: 'red' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-semibold text-gray-700 mb-3">Payment Methods</p>
                <div className="space-y-2">
                  {[
                    ['Cash', reportData.orderMetrics.paymentMethods.CASH],
                    ['MoMo', reportData.orderMetrics.paymentMethods.MOMO],
                    ['Bank Transfer', reportData.orderMetrics.paymentMethods.BANK_TRANSFER],
                    ['Cheque', reportData.orderMetrics.paymentMethods.CHEQUE],
                  ].map(([name, val]) => (
                    <div key={name} className="flex justify-between">
                      <span className="text-gray-600">{name}:</span>
                      <span className="font-semibold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-semibold text-gray-700 mb-3">Payment Types</p>
                <div className="space-y-2">
                  {[
                    ['Full Payment', reportData.orderMetrics.paymentTypes.FULL_PAYMENT],
                    ['Partial Payment', reportData.orderMetrics.paymentTypes.PARTIAL_PAYMENT],
                    ['Credit', reportData.orderMetrics.paymentTypes.CREDIT],
                  ].map(([name, val]) => (
                    <div key={name} className="flex justify-between">
                      <span className="text-gray-600">{name}:</span>
                      <span className="font-semibold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Order Revenue</p>
                <p className="text-xl font-bold text-blue-700">{formatCurrency(reportData.orderMetrics.totalRevenue)} RWF</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Conversion Rate</p>
                <p className="text-xl font-bold text-blue-700">{formatNum(reportData.orderMetrics.conversionRate)}%</p>
              </div>
            </div>
          </div>

          {/* Walk-in Sales Section */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-green-600" />
              Walk-in Sales Performance
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Total Sales',   value: reportData.salesMetrics.totalSales,               cls: 'green',   lg: false },
                { label: 'Sheets Sold',   value: reportData.salesMetrics.totalQuantity,             cls: 'emerald', lg: false },
                { label: 'Sales Revenue', value: `${formatCurrency(reportData.salesMetrics.totalRevenue)} RWF`, cls: 'teal', lg: true },
                { label: 'Avg Sale Value',value: `${formatCurrency(reportData.salesMetrics.avgSaleValue)} RWF`,  cls: 'cyan', lg: true },
              ].map(({ label, value, cls, lg }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`${lg ? 'text-xl' : 'text-2xl'} font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-semibold text-gray-700 mb-3">Payment Methods</p>
                <div className="space-y-2">
                  {[
                    ['Cash', reportData.salesMetrics.paymentMethods.CASH],
                    ['MoMo', reportData.salesMetrics.paymentMethods.MOMO],
                    ['Bank Transfer', reportData.salesMetrics.paymentMethods.BANK_TRANSFER],
                    ['Cheque', reportData.salesMetrics.paymentMethods.CHEQUE],
                  ].map(([name, val]) => (
                    <div key={name} className="flex justify-between">
                      <span className="text-gray-600">{name}:</span>
                      <span className="font-semibold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-gray-50 p-4 rounded-lg">
                <p className="text-sm font-semibold text-gray-700 mb-3">Payment Types</p>
                <div className="space-y-2">
                  {[
                    ['Full Payment', reportData.salesMetrics.paymentTypes.FULL_PAYMENT],
                    ['Partial Payment', reportData.salesMetrics.paymentTypes.PARTIAL_PAYMENT],
                    ['Credit', reportData.salesMetrics.paymentTypes.CREDIT],
                  ].map(([name, val]) => (
                    <div key={name} className="flex justify-between">
                      <span className="text-gray-600">{name}:</span>
                      <span className="font-semibold">{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Online Orders Section */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Package className="w-6 h-6 text-purple-600" />
              Online Orders Performance
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4 mb-6">
              {[
                { label: 'Total Orders', value: reportData.clientOrderMetrics.totalClientOrders, cls: 'purple' },
                { label: 'Pending',      value: reportData.clientOrderMetrics.pendingPayment,    cls: 'yellow' },
                { label: 'Paid',         value: reportData.clientOrderMetrics.paid,              cls: 'blue' },
                { label: 'Preparing',    value: reportData.clientOrderMetrics.preparing,         cls: 'orange' },
                { label: 'Delivered',    value: reportData.clientOrderMetrics.delivered,         cls: 'green' },
                { label: 'Cancelled',    value: reportData.clientOrderMetrics.cancelled,         cls: 'red' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Online Revenue</p>
                <p className="text-xl font-bold text-purple-700">{formatCurrency(reportData.clientOrderMetrics.totalRevenue)} RWF</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg">
                <p className="text-sm text-gray-600 mb-1">Fulfillment Rate</p>
                <p className="text-xl font-bold text-purple-700">{formatNum(reportData.clientOrderMetrics.fulfillmentRate)}%</p>
              </div>
            </div>
          </div>

          {/* Customer Management Section */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-indigo-600" />
              Customer Management
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'New Customers',   value: reportData.customerMetrics.totalNewCustomers,    cls: 'indigo' },
                { label: 'Total Customers', value: reportData.customerMetrics.totalCustomers,       cls: 'blue' },
                { label: 'Individual',      value: reportData.customerMetrics.individualCustomers,  cls: 'teal' },
                { label: 'Business',        value: reportData.customerMetrics.businessCustomers,    cls: 'purple' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Attendance Management Section */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Calendar className="w-6 h-6 text-orange-600" />
              Attendance Management
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              {[
                { label: 'Total Records', value: reportData.attendanceMetrics.totalRecords, cls: 'orange' },
                { label: 'Present',       value: reportData.attendanceMetrics.present,      cls: 'green' },
                { label: 'Late',          value: reportData.attendanceMetrics.late,         cls: 'yellow' },
                { label: 'Absent',        value: reportData.attendanceMetrics.absent,       cls: 'red' },
                { label: 'On Leave',      value: reportData.attendanceMetrics.onLeave,      cls: 'blue' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="bg-orange-50 p-4 rounded-lg">
              <p className="text-sm text-gray-600 mb-1">Overall Attendance Rate</p>
              <p className="text-xl font-bold text-orange-700">{formatNum(reportData.attendanceMetrics.attendanceRate)}%</p>
            </div>
          </div>

          {/* Top Customers by Orders */}
          {reportData.orderMetrics.topCustomersByOrders?.length > 0 && (
            <div className="p-8 print:p-6 border-t border-gray-200">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <UserCheck className="w-6 h-6 text-blue-600" />
                Top 10 Customers by Orders
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Rank', 'Customer Name', 'Order Count', 'Total Amount'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {reportData.orderMetrics.topCustomersByOrders.map((customer, index) => (
                      <tr key={customer.customerId}>
                        <td className="px-4 py-3 text-sm text-gray-700">{index + 1}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{customer.customerName}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{customer.orderCount}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{formatCurrency(customer.totalAmount)} RWF</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Top Customers by Sales */}
          {reportData.salesMetrics.topCustomersBySales?.length > 0 && (
            <div className="p-8 print:p-6 border-t border-gray-200">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <UserCheck className="w-6 h-6 text-green-600" />
                Top 10 Customers by Sales
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      {['Rank', 'Customer Name', 'Sale Count', 'Sheets Sold', 'Total Amount'].map(h => (
                        <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-600 uppercase">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {reportData.salesMetrics.topCustomersBySales.map((customer, index) => (
                      <tr key={customer.customerId}>
                        <td className="px-4 py-3 text-sm text-gray-700">{index + 1}</td>
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{customer.customerName}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{customer.saleCount}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{customer.totalQuantity}</td>
                        <td className="px-4 py-3 text-sm text-gray-700">{formatCurrency(customer.totalAmount)} RWF</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Key Insights */}
          <div className="p-8 print:p-6 border-t border-gray-200 bg-blue-50">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Activity className="w-6 h-6 text-blue-600" />
              Key Insights
            </h3>
            <div className="space-y-3">
              {reportData.insights.map((insight, index) => (
                <div key={index} className="flex items-start gap-3 bg-white p-4 rounded-lg">
                  <CheckCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <p className="text-gray-700">{insight}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Recommendations */}
          <div className="p-8 print:p-6 border-t border-gray-200 bg-yellow-50">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <AlertCircle className="w-6 h-6 text-yellow-600" />
              Recommendations
            </h3>
            <div className="space-y-3">
              {reportData.recommendations.map((rec, index) => (
                <div key={index} className="flex items-start gap-3 bg-white p-4 rounded-lg">
                  <TrendingUp className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                  <p className="text-gray-700">{rec}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 bg-gray-50 border-t border-gray-200 text-center print:p-4">
            <p className="text-gray-600 text-sm">
              This report was automatically generated by the Inventory Management System
            </p>
            <p className="text-gray-500 text-xs mt-1">
              For questions or concerns, please contact the system administrator
            </p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-4">No report generated yet</p>
          <p className="text-gray-400 text-sm">
            Select a date range and click "Generate Report" to view your performance analysis
          </p>
        </div>
      )}
    </div>
  );
};

export default ReceptionistPerformanceReport;