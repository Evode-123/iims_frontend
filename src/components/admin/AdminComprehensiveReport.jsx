import React, { useState, useRef } from 'react';
import { 
  FileText, Download, TrendingUp, AlertCircle, 
  Package, Loader, X, ShoppingCart, Users, Calendar,
  DollarSign, Clock, CheckCircle, Activity, BarChart3,
  ShoppingBag, UserCheck, Building, Briefcase, Award,
  Target, TrendingDown, Zap, Box, PhoneCall, Truck,
  Settings, Shield, PieChart, LayersIcon, ClipboardList
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import clientOrderApiService from '../../services/clientOrderApiService';
import attendanceApiService from '../../services/attendanceApiService';
import inventoryApiService from '../../services/inventoryApiService';
import employeeApiService from '../../services/employeeApiService';
import payrollApiService from '../../services/payrollApiService';
import taskApiService from '../../services/taskApiService';
import html2pdf from 'html2pdf.js';

const AdminComprehensiveReport = () => {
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

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      const startDateTime = new Date(dateRange.startDate);
      const endDateTime = new Date(dateRange.endDate);

      // Fetch all data in parallel
      const [
        allOrdersResponse,
        allSalesResponse,
        allClientOrdersResponse,
        allCustomersResponse,
        attendanceDataResponse,
        inventoryStatsResponse,
        allCoilsResponse,
        productionReportResponse,
        allEmployeesResponse,
        allSuppliersResponse,
        cashFlowResponse,
        profitLossResponse,
        accountsReceivableResponse,
        accountsPayableResponse,
        allTasksResponse,
        overdueTasksResponse,
      ] = await Promise.all([
        orderApiService.getAllOrders(token),
        orderApiService.getAllSales(token),
        clientOrderApiService.getAllClientOrders(token),
        orderApiService.getAllCustomers(token),
        attendanceApiService.getAttendanceByDateRange(
          token,
          startDateTime.toISOString().split('T')[0],
          endDateTime.toISOString().split('T')[0]
        ),
        inventoryApiService.getInventoryStatistics(token),
        inventoryApiService.getAllCoils(token),
        inventoryApiService.getProductionPerformanceReport(token, startDateTime.toISOString(), endDateTime.toISOString()),
        employeeApiService.getAllEmployees(token),
        inventoryApiService.getAllSuppliers(token),
        orderApiService.getCashFlowStatement(token, startDateTime.toISOString(), endDateTime.toISOString()),
        orderApiService.getProfitLossStatement(token, startDateTime.toISOString(), endDateTime.toISOString()),
        orderApiService.getAllAccountsReceivable(token),
        orderApiService.getAllAccountsPayable(token),
        taskApiService.getTasksByDateRange(token, startDateTime.toISOString().split('T')[0], endDateTime.toISOString().split('T')[0]),
        taskApiService.getOverdueTasks(token),
      ]);

      // Safely convert to arrays
      const allOrders = Array.isArray(allOrdersResponse) ? allOrdersResponse : [];
      const allSales = Array.isArray(allSalesResponse) ? allSalesResponse : [];
      const allClientOrders = Array.isArray(allClientOrdersResponse) ? allClientOrdersResponse : [];
      const allCustomers = Array.isArray(allCustomersResponse) ? allCustomersResponse : [];
      const attendanceData = Array.isArray(attendanceDataResponse) ? attendanceDataResponse : [];
      const allCoils = Array.isArray(allCoilsResponse) ? allCoilsResponse : [];
      const allEmployees = Array.isArray(allEmployeesResponse) ? allEmployeesResponse : [];
      const allSuppliers = Array.isArray(allSuppliersResponse) ? allSuppliersResponse : [];
      const accountsReceivable = Array.isArray(accountsReceivableResponse) ? accountsReceivableResponse : [];
      const accountsPayable = Array.isArray(accountsPayableResponse) ? accountsPayableResponse : [];
      const allTasks = Array.isArray(allTasksResponse) ? allTasksResponse : [];
      const overdueTasks = Array.isArray(overdueTasksResponse) ? overdueTasksResponse : [];

      // Production report data comes pre-calculated from the API
      const productionReport = productionReportResponse || {};

      // Filter data by period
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

      // Calculate all metrics
      const orderMetrics = calculateOrderMetrics(ordersInPeriod, daysBetween);
      const salesMetrics = calculateSalesMetrics(salesInPeriod, daysBetween);
      const clientOrderMetrics = calculateClientOrderMetrics(clientOrdersInPeriod, daysBetween);
      const customerMetrics = calculateCustomerMetrics(customersInPeriod, allCustomers);
      const inventoryMetrics = calculateInventoryMetrics(inventoryStatsResponse, allCoils, productionReport);
      const productionMetrics = calculateProductionMetrics(productionReport, daysBetween);
      const employeeMetrics = calculateEmployeeMetrics(allEmployees);
      const attendanceMetrics = calculateAttendanceMetrics(attendanceData, daysBetween);
      const supplierMetrics = calculateSupplierMetrics(allSuppliers);
      const financialMetrics = calculateFinancialMetrics(cashFlowResponse, profitLossResponse, accountsReceivable, accountsPayable);
      const taskMetrics = calculateTaskMetrics(allTasks, overdueTasks);

      const totalRevenue = safeNum(orderMetrics.totalRevenue) + safeNum(salesMetrics.totalRevenue) + safeNum(clientOrderMetrics.totalRevenue);
      const totalTransactions = ordersInPeriod.length + salesInPeriod.length + clientOrdersInPeriod.length;

      const insights = generateInsights({
        orderMetrics, salesMetrics, clientOrderMetrics, customerMetrics,
        inventoryMetrics, productionMetrics, employeeMetrics, attendanceMetrics,
        supplierMetrics, financialMetrics, taskMetrics, totalRevenue, totalTransactions, daysBetween
      });

      const recommendations = generateRecommendations({
        orderMetrics, salesMetrics, clientOrderMetrics, inventoryMetrics,
        productionMetrics, employeeMetrics, attendanceMetrics, financialMetrics, taskMetrics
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
        inventoryMetrics,
        productionMetrics,
        employeeMetrics,
        attendanceMetrics,
        supplierMetrics,
        financialMetrics,
        taskMetrics,
        totalRevenue,
        totalTransactions,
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
    const totalOrders = orders.length;
    const pendingOrders = orders.filter(o => o.status === 'PENDING').length;
    const paidOrders = orders.filter(o => o.status === 'PAID').length;
    const inProductionOrders = orders.filter(o => o.status === 'IN_PRODUCTION').length;
    const finishedOrders = orders.filter(o => o.status === 'FINISHED').length;
    const deliveredOrders = orders.filter(o => o.status === 'DELIVERED').length;
    const cancelledOrders = orders.filter(o => o.status === 'CANCELLED').length;

    const totalRevenue = orders
      .filter(o => o.status === 'DELIVERED')
      .reduce((sum, o) => sum + safeNum(o.totalAmount), 0);

    const avgDailyOrders = safeDivide(totalOrders, days);
    const conversionRate = safeDivide(deliveredOrders * 100, totalOrders);

    return {
      totalOrders, pendingOrders, paidOrders, inProductionOrders,
      finishedOrders, deliveredOrders, cancelledOrders,
      totalRevenue, avgDailyOrders, conversionRate
    };
  };

  const calculateSalesMetrics = (sales, days) => {
    const totalSales = sales.length;
    const totalQuantity = sales.reduce((sum, s) => sum + safeNum(s.totalQuantity), 0);
    const totalRevenue = sales.reduce((sum, s) => sum + safeNum(s.totalAmount), 0);
    const avgDailySales = safeDivide(totalSales, days);
    const avgSaleValue = safeDivide(totalRevenue, totalSales);

    return {
      totalSales, totalQuantity, totalRevenue,
      avgDailySales, avgSaleValue
    };
  };

  const calculateClientOrderMetrics = (clientOrders, days) => {
    const totalClientOrders = clientOrders.length;
    const pendingPayment = clientOrders.filter(o => o.orderStatus === 'PENDING_PAYMENT').length;
    const paid = clientOrders.filter(o => o.orderStatus === 'PAID').length;
    const preparing = clientOrders.filter(o => o.orderStatus === 'PREPARING').length;
    const ready = clientOrders.filter(o => o.orderStatus === 'READY_FOR_PICKUP').length;
    const delivered = clientOrders.filter(o => o.orderStatus === 'DELIVERED').length;
    const cancelled = clientOrders.filter(o => o.orderStatus === 'CANCELLED').length;

    const totalRevenue = clientOrders
      .filter(o => o.paymentStatus === 'PAID')
      .reduce((sum, o) => sum + safeNum(o.totalAmount), 0);

    const avgDailyClientOrders = safeDivide(totalClientOrders, days);
    const fulfillmentRate = safeDivide(delivered * 100, totalClientOrders);

    return {
      totalClientOrders, pendingPayment, paid, preparing,
      ready, delivered, cancelled, totalRevenue,
      avgDailyClientOrders, fulfillmentRate
    };
  };

  const calculateCustomerMetrics = (newCustomers, allCustomers) => {
    const totalNewCustomers = newCustomers.length;
    const totalCustomers = allCustomers.length;
    const individual = allCustomers.filter(c => c.customerType === 'INDIVIDUAL').length;
    const business = allCustomers.filter(c => c.customerType === 'BUSINESS').length;

    return { totalNewCustomers, totalCustomers, individualCustomers: individual, businessCustomers: business };
  };

  const calculateInventoryMetrics = (stats, coils, productionReport) => {
    const totalCoils = stats?.totalCoils || 0;
    const availableCoils = stats?.availableCoils || 0;
    const inUseCoils = stats?.inUseCoils || 0;
    const depletedCoils = stats?.depletedCoils || 0;
    const totalAvailableMaterial = safeNum(stats?.totalAvailableMaterialLength || 0);

    const lowStockCoils = coils.filter(c => {
      const remaining = safeNum(c.remainingLength);
      const original = safeNum(c.originalLength);
      return original > 0 && (remaining / original) < 0.2;
    }).length;

    // Use production report data instead of calculating from raw production array
    const totalProduction = safeNum(productionReport.totalSheetsProduced);
    const totalMaterialConsumed = safeNum(productionReport.totalMaterialConsumed);

    return {
      totalCoils, availableCoils, inUseCoils, depletedCoils,
      totalAvailableMaterial, lowStockCoils,
      totalProduction, totalMaterialConsumed
    };
  };

  const calculateProductionMetrics = (productionReport, days) => {
    // Use pre-calculated data from the API
    const totalProductionRecords = safeNum(productionReport.totalProductionRecords);
    const totalSheetsProduced = safeNum(productionReport.totalSheetsProduced);
    const totalMaterialUsed = safeNum(productionReport.totalMaterialConsumed);
    const avgDailyProduction = safeNum(productionReport.averageDailyProduction);
    const approvedProductions = safeNum(productionReport.approvedProductions);
    const pendingApprovals = safeNum(productionReport.pendingApprovalSheets);
    const correctedProductions = safeNum(productionReport.correctedProductions);

    return {
      totalProductionRecords, 
      totalSheetsProduced, 
      totalMaterialUsed,
      avgDailyProduction, 
      approvedProductions, 
      pendingApprovals, 
      correctedProductions
    };
  };

  const calculateEmployeeMetrics = (employees) => {
    const totalEmployees = employees.length;
    const activeEmployees = employees.filter(e => e.employeeStatus === 'ACTIVE').length;
    const onLeaveEmployees = employees.filter(e => e.employeeStatus === 'ON_LEAVE').length;
    const suspendedEmployees = employees.filter(e => e.employeeStatus === 'SUSPENDED').length;
    const terminatedEmployees = employees.filter(e => e.employeeStatus === 'TERMINATED').length;

    const departments = {};
    employees.forEach(e => {
      if (e.department) {
        departments[e.department] = (departments[e.department] || 0) + 1;
      }
    });

    return {
      totalEmployees, activeEmployees, onLeaveEmployees,
      suspendedEmployees, terminatedEmployees, departments
    };
  };

  const calculateAttendanceMetrics = (attendance, days) => {
    const totalRecords = attendance.length;
    const present = attendance.filter(a => a.status === 'PRESENT').length;
    const late = attendance.filter(a => a.status === 'LATE').length;
    const absent = attendance.filter(a => a.status === 'ABSENT').length;
    const onLeave = attendance.filter(a => a.status === 'ON_LEAVE' || a.status === 'SICK_LEAVE').length;
    const attendanceRate = safeDivide(present * 100, totalRecords);

    return { totalRecords, present, late, absent, onLeave, attendanceRate };
  };

  const calculateTaskMetrics = (tasks, overdue) => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'COMPLETED');
    const inProgressTasks = tasks.filter(t => t.status === 'IN_PROGRESS').length;
    const assignedTasks = tasks.filter(t => t.status === 'ASSIGNED').length;
    const cancelledTasks = tasks.filter(t => t.status === 'CANCELLED').length;
    const overdueTasks = overdue.length;

    const productionTasks = tasks.filter(t => t.taskType === 'PRODUCTION').length;
    const packingTasks = tasks.filter(t => t.taskType === 'PACKING').length;

    const avgPerformance = completedTasks.length > 0
      ? completedTasks.reduce((sum, t) => sum + safeNum(t.performanceScore), 0) / completedTasks.length
      : 0;

    const avgQuality = completedTasks.length > 0
      ? completedTasks.reduce((sum, t) => sum + safeNum(t.qualityScore || 100), 0) / completedTasks.length
      : 0;

    const avgCompletionTime = completedTasks.length > 0
      ? completedTasks.reduce((sum, t) => sum + safeNum(t.actualDays), 0) / completedTasks.length
      : 0;

    const morningTasks = completedTasks.filter(t => t.assignedShift === 'MORNING');
    const afternoonTasks = completedTasks.filter(t => t.assignedShift === 'AFTERNOON');

    const morningPerf = morningTasks.length > 0
      ? morningTasks.reduce((sum, t) => sum + safeNum(t.performanceScore), 0) / morningTasks.length
      : 0;

    const afternoonPerf = afternoonTasks.length > 0
      ? afternoonTasks.reduce((sum, t) => sum + safeNum(t.performanceScore), 0) / afternoonTasks.length
      : 0;

    const onTimeTasks = completedTasks.filter(t => {
      if (!t.actualDays || !t.estimatedDays) return false;
      return safeNum(t.actualDays) <= safeNum(t.estimatedDays);
    }).length;

    const onTimeRate = safeDivide(onTimeTasks * 100, completedTasks.length);

    return {
      totalTasks,
      completedTasks: completedTasks.length,
      inProgressTasks,
      assignedTasks,
      cancelledTasks,
      overdueTasks,
      productionTasks,
      packingTasks,
      avgPerformance: formatNum(avgPerformance, 1),
      avgQuality: formatNum(avgQuality, 1),
      avgCompletionTime: formatNum(avgCompletionTime, 1),
      morningShift: {
        tasks: morningTasks.length,
        avgPerformance: formatNum(morningPerf, 1)
      },
      afternoonShift: {
        tasks: afternoonTasks.length,
        avgPerformance: formatNum(afternoonPerf, 1)
      },
      onTimeTasks,
      onTimeRate: formatNum(onTimeRate, 1)
    };
  };

  const calculateSupplierMetrics = (suppliers) => {
    const totalSuppliers = suppliers.length;
    const activeSuppliers = suppliers.filter(s => s.status === 'ACTIVE').length;

    const materialTypes = {};
    suppliers.forEach(s => {
      if (s.materialType) {
        materialTypes[s.materialType] = (materialTypes[s.materialType] || 0) + 1;
      }
    });

    return { totalSuppliers, activeSuppliers, materialTypes };
  };

  const calculateFinancialMetrics = (cashFlow, profitLoss, receivables, payables) => {
    const netProfit = safeNum(profitLoss?.netProfit || 0);
    const grossProfit = safeNum(profitLoss?.grossProfit || 0);
    const totalRevenue = safeNum(profitLoss?.revenue?.totalRevenue || 0);
    const totalExpenses = safeNum(profitLoss?.costOfGoodsSold?.totalCOGS || 0) + 
                         safeNum(profitLoss?.operatingExpenses?.totalOperatingExpenses || 0);

    const endingCashBalance = safeNum(cashFlow?.endingCashBalance || 0);
    const netCashFlow = safeNum(cashFlow?.netCashFlow || 0);

    const totalReceivables = receivables.reduce((sum, r) => sum + safeNum(r.totalAmountDue), 0);
    const outstandingReceivables = receivables
      .filter(r => r.status !== 'PAID')
      .reduce((sum, r) => sum + safeNum(r.balanceDue), 0);
    const overdueReceivables = receivables
      .filter(r => r.status === 'OVERDUE')
      .reduce((sum, r) => sum + safeNum(r.balanceDue), 0);

    const totalPayables = payables.reduce((sum, p) => sum + safeNum(p.totalAmountDue), 0);
    const outstandingPayables = payables
      .filter(p => p.status !== 'PAID')
      .reduce((sum, p) => sum + safeNum(p.balanceDue), 0);
    const overduePayables = payables
      .filter(p => p.status === 'OVERDUE')
      .reduce((sum, p) => sum + safeNum(p.balanceDue), 0);

    return {
      netProfit, grossProfit, totalRevenue, totalExpenses,
      endingCashBalance, netCashFlow,
      totalReceivables, outstandingReceivables, overdueReceivables,
      totalPayables, outstandingPayables, overduePayables
    };
  };

  const generateInsights = (data) => {
    const insights = [];
    
    // Revenue insights
    const totalRev = data.totalRevenue;
    const avgDaily = safeDivide(totalRev, data.daysBetween);
    insights.push(`Total Revenue: ${formatCurrency(totalRev)} RWF from ${data.totalTransactions} transactions`);
    insights.push(`Average Daily Revenue: ${formatCurrency(avgDaily)} RWF`);

    // Profitability
    if (data.financialMetrics.netProfit > 0) {
      insights.push(`Net Profit: ${formatCurrency(data.financialMetrics.netProfit)} RWF (Profitable)`);
    } else {
      insights.push(`Net Loss: ${formatCurrency(Math.abs(data.financialMetrics.netProfit))} RWF (Action Required)`);
    }

    // Production efficiency
    if (data.productionMetrics.totalSheetsProduced > 0) {
      insights.push(`Produced ${data.productionMetrics.totalSheetsProduced} sheets using ${formatNum(data.productionMetrics.totalMaterialUsed, 2)}m of material`);
    }

    // Task management
    if (data.taskMetrics.totalTasks > 0) {
      const completionRate = safeDivide(data.taskMetrics.completedTasks * 100, data.taskMetrics.totalTasks);
      insights.push(`Task completion rate: ${formatNum(completionRate, 1)}% (${data.taskMetrics.completedTasks}/${data.taskMetrics.totalTasks} tasks)`);
      
      if (data.taskMetrics.avgPerformance >= 85) {
        insights.push(`✓ Excellent task performance: ${data.taskMetrics.avgPerformance}/100 average`);
      }
      
      if (data.taskMetrics.onTimeRate >= 90) {
        insights.push(`✓ Strong on-time delivery: ${data.taskMetrics.onTimeRate}% of tasks completed on schedule`);
      }
    }

    // Inventory status
    if (data.inventoryMetrics.lowStockCoils > 5) {
      insights.push(`⚠️ ${data.inventoryMetrics.lowStockCoils} coils have low stock levels`);
    }

    // Employee performance
    const attendanceRate = data.attendanceMetrics.attendanceRate;
    if (attendanceRate >= 95) {
      insights.push(`✓ Excellent attendance rate: ${formatNum(attendanceRate)}%`);
    } else if (attendanceRate < 85) {
      insights.push(`⚠️ Low attendance rate: ${formatNum(attendanceRate)}%`);
    }

    // Cash flow
    if (data.financialMetrics.netCashFlow > 0) {
      insights.push(`Positive cash flow: ${formatCurrency(data.financialMetrics.netCashFlow)} RWF`);
    } else {
      insights.push(`⚠️ Negative cash flow: ${formatCurrency(Math.abs(data.financialMetrics.netCashFlow))} RWF`);
    }

    return insights;
  };

  const generateRecommendations = (data) => {
    const recommendations = [];

    // Order management
    if (data.orderMetrics.cancelledOrders > data.orderMetrics.totalOrders * 0.1) {
      recommendations.push('High order cancellation rate. Review order confirmation and customer communication processes');
    }

    // Task management
    if (data.taskMetrics.overdueTasks > 5) {
      recommendations.push(`${data.taskMetrics.overdueTasks} overdue tasks detected. Review task assignment and resource allocation`);
    }

    if (data.taskMetrics.avgPerformance < 70) {
      recommendations.push('Low average task performance. Consider additional training or workflow optimization');
    }

    if (data.taskMetrics.onTimeRate < 80) {
      recommendations.push(`On-time task delivery rate is ${data.taskMetrics.onTimeRate}%. Review scheduling and capacity planning`);
    }

    // Inventory
    if (data.inventoryMetrics.lowStockCoils > 5) {
      recommendations.push('Multiple coils at low stock levels. Schedule supplier orders to prevent production delays');
    }

    // Financial
    if (data.financialMetrics.overdueReceivables > 0) {
      recommendations.push(`${formatCurrency(data.financialMetrics.overdueReceivables)} RWF in overdue receivables. Implement stricter collection policies`);
    }

    if (data.financialMetrics.overduePayables > 0) {
      recommendations.push(`${formatCurrency(data.financialMetrics.overduePayables)} RWF in overdue payables. Prioritize vendor payments to maintain good relationships`);
    }

    // Production
    if (data.productionMetrics.pendingApprovals > 10) {
      recommendations.push('High number of pending production approvals. Streamline the approval process');
    }

    // Employee
    if (data.attendanceMetrics.late > data.attendanceMetrics.totalRecords * 0.1) {
      recommendations.push('Frequent employee lateness detected. Consider implementing time management policies');
    }

    if (recommendations.length === 0) {
      recommendations.push('All systems operating efficiently. Continue current practices');
    }

    return recommendations;
  };

  const generatePDF = async () => {
    if (!reportData || !reportRef.current) return;
    setGenerating(true);
    try {
      const opt = {
        margin: [8, 8, 8, 8],
        filename: `Admin_Comprehensive_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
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
          <h1 className="text-3xl font-bold text-gray-800">Admin Comprehensive Report</h1>
          <p className="text-gray-600 mt-1">Complete business overview across all departments and operations</p>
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
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-2 rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 flex items-center justify-center gap-2 font-medium"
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
                  <Loader className="w-5 h-5 animate-spin" />
                ) : (
                  <Download className="w-5 h-5" />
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
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-8 print:p-6">
            <div className="flex justify-between items-start">
              <div>
                <h2 className="text-3xl font-bold mb-2">MADRAS MATERIALS INDUSTRIES</h2>
                <h3 className="text-xl font-semibold mb-2">Comprehensive Business Report</h3>
                <p className="text-blue-100 text-lg">
                  {formatDate(reportData.dateRangeStart)} - {formatDate(reportData.dateRangeEnd)}
                </p>
                <p className="text-blue-100 text-sm mt-2">
                  Generated by: {reportData.generatedBy} | {formatDateTime(reportData.reportGeneratedAt)}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-blue-100">Report Period</p>
                <p className="text-2xl font-bold">{reportData.daysBetween} Days</p>
              </div>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="p-8 bg-gradient-to-br from-blue-50 to-indigo-50 print:p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-blue-600" />
              Executive Summary
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Total Revenue</p>
                <p className="text-2xl font-bold text-gray-800">{formatCurrency(reportData.totalRevenue)} RWF</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Net Profit</p>
                <p className={`text-2xl font-bold ${reportData.financialMetrics.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {formatCurrency(reportData.financialMetrics.netProfit)} RWF
                </p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Cash Position</p>
                <p className="text-2xl font-bold text-gray-800">{formatCurrency(reportData.financialMetrics.endingCashBalance)} RWF</p>
              </div>
              <div className="bg-white p-4 rounded-lg shadow-sm">
                <p className="text-sm text-gray-600 mb-1">Total Transactions</p>
                <p className="text-2xl font-bold text-gray-800">{reportData.totalTransactions}</p>
              </div>
            </div>
          </div>

          {/* Financial Overview */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <DollarSign className="w-6 h-6 text-green-600" />
              Financial Overview
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Revenue', value: formatCurrency(reportData.financialMetrics.totalRevenue), cls: 'blue' },
                { label: 'Total Expenses', value: formatCurrency(reportData.financialMetrics.totalExpenses), cls: 'red' },
                { label: 'Gross Profit', value: formatCurrency(reportData.financialMetrics.grossProfit), cls: 'green' },
                { label: 'Net Profit', value: formatCurrency(reportData.financialMetrics.netProfit), cls: reportData.financialMetrics.netProfit >= 0 ? 'green' : 'red' },
                { label: 'Cash Balance', value: formatCurrency(reportData.financialMetrics.endingCashBalance), cls: 'purple' },
                { label: 'Net Cash Flow', value: formatCurrency(reportData.financialMetrics.netCashFlow), cls: reportData.financialMetrics.netCashFlow >= 0 ? 'green' : 'red' },
                { label: 'Outstanding A/R', value: formatCurrency(reportData.financialMetrics.outstandingReceivables), cls: 'orange' },
                { label: 'Outstanding A/P', value: formatCurrency(reportData.financialMetrics.outstandingPayables), cls: 'orange' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-xl font-bold text-${cls}-700`}>{value} RWF</p>
                </div>
              ))}
            </div>
          </div>

          {/* Sales & Orders Overview */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <ShoppingCart className="w-6 h-6 text-blue-600" />
              Sales & Orders Overview
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              {[
                { label: 'Custom Orders', value: reportData.orderMetrics.totalOrders, cls: 'blue' },
                { label: 'Walk-in Sales', value: reportData.salesMetrics.totalSales, cls: 'green' },
                { label: 'Online Orders', value: reportData.clientOrderMetrics.totalClientOrders, cls: 'purple' },
                { label: 'Sheets Sold', value: reportData.salesMetrics.totalQuantity, cls: 'indigo' },
                { label: 'Delivered Orders', value: reportData.orderMetrics.deliveredOrders, cls: 'emerald' },
                { label: 'Cancelled Orders', value: reportData.orderMetrics.cancelledOrders, cls: 'red' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Inventory & Production */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Package className="w-6 h-6 text-purple-600" />
              Inventory & Production
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              {[
                { label: 'Total Coils', value: reportData.inventoryMetrics.totalCoils, cls: 'blue' },
                { label: 'Available Coils', value: reportData.inventoryMetrics.availableCoils, cls: 'green' },
                { label: 'In Use', value: reportData.inventoryMetrics.inUseCoils, cls: 'yellow' },
                { label: 'Depleted', value: reportData.inventoryMetrics.depletedCoils, cls: 'red' },
                { label: 'Low Stock Items', value: reportData.inventoryMetrics.lowStockCoils, cls: 'orange' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Sheets Produced', value: reportData.productionMetrics.totalSheetsProduced, cls: 'indigo' },
                { label: 'Material Used', value: `${formatNum(reportData.productionMetrics.totalMaterialUsed, 2)}m`, cls: 'purple' },
                { label: 'Approved Productions', value: reportData.productionMetrics.approvedProductions, cls: 'green' },
                { label: 'Pending Approvals', value: reportData.productionMetrics.pendingApprovals, cls: 'yellow' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Human Resources */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Users className="w-6 h-6 text-indigo-600" />
              Human Resources
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              {[
                { label: 'Total Employees', value: reportData.employeeMetrics.totalEmployees, cls: 'indigo' },
                { label: 'Active', value: reportData.employeeMetrics.activeEmployees, cls: 'green' },
                { label: 'On Leave', value: reportData.employeeMetrics.onLeaveEmployees, cls: 'yellow' },
                { label: 'Suspended', value: reportData.employeeMetrics.suspendedEmployees, cls: 'orange' },
                { label: 'Terminated', value: reportData.employeeMetrics.terminatedEmployees, cls: 'red' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: 'Attendance Records', value: reportData.attendanceMetrics.totalRecords, cls: 'blue' },
                { label: 'Present', value: reportData.attendanceMetrics.present, cls: 'green' },
                { label: 'Late', value: reportData.attendanceMetrics.late, cls: 'yellow' },
                { label: 'Absent', value: reportData.attendanceMetrics.absent, cls: 'red' },
                { label: 'Attendance Rate', value: `${formatNum(reportData.attendanceMetrics.attendanceRate)}%`, cls: 'purple' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Task Management */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <ClipboardList className="w-6 h-6 text-green-600" />
              Task Management & Performance
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-4">
              {[
                { label: 'Total Tasks', value: reportData.taskMetrics.totalTasks, cls: 'blue' },
                { label: 'Completed', value: reportData.taskMetrics.completedTasks, cls: 'green' },
                { label: 'In Progress', value: reportData.taskMetrics.inProgressTasks, cls: 'yellow' },
                { label: 'Assigned', value: reportData.taskMetrics.assignedTasks, cls: 'indigo' },
                { label: 'Overdue', value: reportData.taskMetrics.overdueTasks, cls: 'red' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { label: 'Avg Performance', value: `${reportData.taskMetrics.avgPerformance}/100`, cls: 'purple' },
                { label: 'Avg Quality', value: `${reportData.taskMetrics.avgQuality}/100`, cls: 'teal' },
                { label: 'On-Time Rate', value: `${reportData.taskMetrics.onTimeRate}%`, cls: 'emerald' },
                { label: 'Production Tasks', value: reportData.taskMetrics.productionTasks, cls: 'blue' },
                { label: 'Packing Tasks', value: reportData.taskMetrics.packingTasks, cls: 'green' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Customer & Supplier Relations */}
          <div className="p-8 print:p-6 border-t border-gray-200">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <UserCheck className="w-6 h-6 text-teal-600" />
              Customer & Supplier Relations
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Customers', value: reportData.customerMetrics.totalCustomers, cls: 'teal' },
                { label: 'New Customers', value: reportData.customerMetrics.totalNewCustomers, cls: 'green' },
                { label: 'Total Suppliers', value: reportData.supplierMetrics.totalSuppliers, cls: 'blue' },
                { label: 'Active Suppliers', value: reportData.supplierMetrics.activeSuppliers, cls: 'emerald' },
              ].map(({ label, value, cls }) => (
                <div key={label} className={`metric-card bg-gradient-to-br from-${cls}-50 to-${cls}-100 p-4 rounded-lg`}>
                  <p className="text-sm text-gray-600 mb-1">{label}</p>
                  <p className={`text-2xl font-bold text-${cls}-700`}>{value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Key Insights */}
          <div className="p-8 print:p-6 border-t border-gray-200 bg-blue-50">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Activity className="w-6 h-6 text-blue-600" />
              Key Business Insights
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

          {/* Strategic Recommendations */}
          <div className="p-8 print:p-6 border-t border-gray-200 bg-yellow-50">
            <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
              <AlertCircle className="w-6 h-6 text-yellow-600" />
              Strategic Recommendations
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
              This comprehensive report was automatically generated by the Integrated Inventory Management System
            </p>
            <p className="text-gray-500 text-xs mt-1">
              For questions or detailed analysis, please contact the system administrator
            </p>
            <p className="text-gray-400 text-xs mt-2">
              Report ID: ADMIN-{new Date().getTime()} | Confidential - For Internal Use Only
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
            Select a date range and click "Generate Report" to view your comprehensive business analysis
          </p>
        </div>
      )}
    </div>
  );
};

export default AdminComprehensiveReport;