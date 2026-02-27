import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  FileText,
  Filter,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Activity,
  CreditCard,
  Users,
  Package,
  Briefcase,
  PieChart
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const FinancialReportPage = () => {
  const { token, user } = useAuth();
  const isAdmin = user?.role === 'ROLE_ADMIN';
  const isAccountant = user?.role === 'ROLE_ACCOUNTANT';

  const [loading, setLoading] = useState(false);
  const [reportData, setReportData] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [quickFilter, setQuickFilter] = useState('THIS_MONTH');

  // Expandable sections
  const [expandedSections, setExpandedSections] = useState({
    summary: true,
    cashFlow: true,
    profitLoss: true,
    receivables: true,
    payables: true,
    compliance: true
  });

  useEffect(() => {
    applyQuickFilter('THIS_MONTH');
  }, []);

  const applyQuickFilter = (filter) => {
    const now = new Date();
    let start, end;

    switch (filter) {
      case 'THIS_MONTH':
        start = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
        end = new Date().toISOString().split('T')[0];
        break;
      case 'LAST_MONTH':
        const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        start = lastMonth.toISOString().split('T')[0];
        end = new Date(now.getFullYear(), now.getMonth(), 0).toISOString().split('T')[0];
        break;
      case 'THIS_QUARTER':
        const quarter = Math.floor(now.getMonth() / 3);
        start = new Date(now.getFullYear(), quarter * 3, 1).toISOString().split('T')[0];
        end = new Date().toISOString().split('T')[0];
        break;
      case 'THIS_YEAR':
        start = new Date(now.getFullYear(), 0, 1).toISOString().split('T')[0];
        end = new Date().toISOString().split('T')[0];
        break;
      default:
        return;
    }

    setStartDate(start);
    setEndDate(end);
    setQuickFilter(filter);
  };

  const loadFinancialReport = async () => {
    if (!startDate || !endDate) {
      setError('Please select start and end dates');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const startDateTime = new Date(startDate).toISOString();
      const endDateTime = new Date(endDate + 'T23:59:59').toISOString();
      
      // Load all financial data in parallel
      const [cashFlowData, profitLossData, receivablesData, payablesData] = await Promise.all([
        orderApiService.getCashFlowStatement(token, startDateTime, endDateTime),
        orderApiService.getProfitLossStatement(token, startDateTime, endDateTime),
        orderApiService.getAllAccountsReceivable(token),
        orderApiService.getAllAccountsPayable(token)
      ]);

      // Filter receivables and payables by date range
      const filteredReceivables = receivablesData.filter(ar => {
        const createdAt = new Date(ar.createdAt);
        return createdAt >= new Date(startDate) && createdAt <= new Date(endDate + 'T23:59:59');
      });

      const filteredPayables = payablesData.filter(ap => {
        const createdAt = new Date(ap.createdAt);
        return createdAt >= new Date(startDate) && createdAt <= new Date(endDate + 'T23:59:59');
      });

      setReportData({
        cashFlow: cashFlowData,
        profitLoss: profitLossData,
        receivables: filteredReceivables,
        payables: filteredPayables,
        allReceivables: receivablesData,
        allPayables: payablesData,
        generatedAt: new Date().toISOString(),
        periodStart: startDate,
        periodEnd: endDate
      });

      setSuccess('Financial report loaded successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to load financial report');
    } finally {
      setLoading(false);
    }
  };

  const toggleSection = (section) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-RW', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getStatusColor = (status) => {
    const colors = {
      PAID: 'text-green-600 bg-green-50',
      PENDING: 'text-yellow-600 bg-yellow-50',
      PARTIAL_PAID: 'text-blue-600 bg-blue-50',
      OVERDUE: 'text-red-600 bg-red-50'
    };
    return colors[status] || 'text-gray-600 bg-gray-50';
  };


// SPACIOUS PDF Export - Maximum Readability with Green Theme
// Replace the exportComprehensivePDF function with this comfortable version

const exportComprehensivePDF = () => {
  if (!reportData) return;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPosition = 20;

  // Page break with comfortable margins
  const checkAddPage = (requiredSpace = 30) => {
    if (yPosition > pageHeight - requiredSpace) {
      doc.addPage();
      yPosition = 20;
      return true;
    }
    return false;
  };

  // ==================== HEADER ====================
  doc.setFillColor(34, 139, 34);  // Forest Green
  doc.rect(0, 0, pageWidth, 45, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont(undefined, 'bold');
  doc.text('COMPREHENSIVE FINANCIAL REPORT', pageWidth / 2, 18, { align: 'center' });
  
  doc.setFontSize(11);
  doc.setFont(undefined, 'normal');
  doc.text(`Period: ${formatDate(reportData.periodStart)} to ${formatDate(reportData.periodEnd)}`, pageWidth / 2, 30, { align: 'center' });
  doc.text(`Generated: ${formatDate(reportData.generatedAt)} by ${user?.firstName} ${user?.lastName}`, pageWidth / 2, 39, { align: 'center' });

  yPosition = 55;

  // ==================== EXECUTIVE SUMMARY ====================
  doc.setFillColor(46, 125, 50);
  doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text('EXECUTIVE SUMMARY', 16, yPosition + 6);
  
  yPosition += 13;
  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');

  const summaryData = [
    ['Net Profit', `${reportData.profitLoss.netProfit >= 0 ? '+' : ''}${formatCurrency(reportData.profitLoss.netProfit)} RWF`, reportData.profitLoss.netProfit >= 0 ? '✓' : '✗'],
    ['Total Revenue', `${formatCurrency(reportData.profitLoss.revenue.totalRevenue)} RWF`, ''],
    ['Total Expenses', `${formatCurrency(reportData.profitLoss.costOfGoodsSold.totalCOGS + reportData.profitLoss.operatingExpenses.totalOperatingExpenses)} RWF`, ''],
    ['Cash Position', `${formatCurrency(reportData.cashFlow.endingCashBalance)} RWF`, ''],
    ['Outstanding Receivables', `${formatCurrency(reportData.allReceivables.filter(ar => ar.status !== 'PAID').reduce((sum, ar) => sum + ar.balanceDue, 0))} RWF`, ''],
    ['Outstanding Payables', `${formatCurrency(reportData.allPayables.filter(ap => ap.status !== 'PAID').reduce((sum, ap) => sum + ap.balanceDue, 0))} RWF`, '']
  ];

  summaryData.forEach(([label, value, indicator]) => {
    doc.setTextColor(80, 80, 80);
    doc.text(label + ':', 16, yPosition);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text(value, 80, yPosition);
    if (indicator) {
      doc.setTextColor(indicator === '✓' ? 34 : 220, indicator === '✓' ? 139 : 53, indicator === '✓' ? 34 : 69);
      doc.text(indicator, 160, yPosition);
    }
    doc.setFont(undefined, 'normal');
    yPosition += 6;
  });

  yPosition += 8;

  // ==================== PROFIT & LOSS ====================
  checkAddPage(130);
  
  doc.setFillColor(46, 125, 50);
  doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text('PROFIT & LOSS STATEMENT', 16, yPosition + 6);
  
  yPosition += 13;
  doc.setFontSize(10);

  // Revenue
  doc.setFillColor(200, 230, 201);
  doc.rect(14, yPosition, pageWidth - 28, 8, 'F');
  doc.setTextColor(27, 94, 32);
  doc.setFont(undefined, 'bold');
  doc.text('REVENUE', 16, yPosition + 5.5);
  doc.text(`${formatCurrency(reportData.profitLoss.revenue.totalRevenue)} RWF`, pageWidth - 16, yPosition + 5.5, { align: 'right' });
  
  yPosition += 11;
  doc.setFont(undefined, 'normal');
  doc.setTextColor(60, 60, 60);

  const revenueBreakdown = [
    ['Custom Orders', formatCurrency(reportData.profitLoss.revenue.customOrderRevenue)],
    ['Direct Sales', formatCurrency(reportData.profitLoss.revenue.directSalesRevenue)],
    ['Online Orders', formatCurrency(reportData.profitLoss.revenue.onlineOrderRevenue)]
  ];

  revenueBreakdown.forEach(([label, value]) => {
    doc.text(`  ${label}:`, 20, yPosition);
    doc.text(`${value} RWF`, 80, yPosition);
    yPosition += 5.5;
  });

  yPosition += 5;

  // COGS
  doc.setFillColor(255, 205, 210);
  doc.rect(14, yPosition, pageWidth - 28, 8, 'F');
  doc.setFont(undefined, 'bold');
  doc.setTextColor(183, 28, 28);
  doc.text('COST OF GOODS SOLD', 16, yPosition + 5.5);
  doc.text(`${formatCurrency(reportData.profitLoss.costOfGoodsSold.totalCOGS)} RWF`, pageWidth - 16, yPosition + 5.5, { align: 'right' });
  
  yPosition += 11;
  doc.setFont(undefined, 'normal');
  doc.setTextColor(60, 60, 60);

  const cogsBreakdown = [
    ['Raw Materials', formatCurrency(reportData.profitLoss.costOfGoodsSold.rawMaterialCosts)],
    ['Direct Labor', formatCurrency(reportData.profitLoss.costOfGoodsSold.directLaborCosts)],
    ['Production Overhead', formatCurrency(reportData.profitLoss.costOfGoodsSold.productionSupplies)]
  ];

  cogsBreakdown.forEach(([label, value]) => {
    doc.text(`  ${label}:`, 20, yPosition);
    doc.text(`${value} RWF`, 80, yPosition);
    yPosition += 5.5;
  });

  yPosition += 5;

  // Gross Profit
  doc.setFillColor(reportData.profitLoss.grossProfit >= 0 ? 165 : 240, reportData.profitLoss.grossProfit >= 0 ? 214 : 240, reportData.profitLoss.grossProfit >= 0 ? 167 : 240);
  doc.rect(14, yPosition, pageWidth - 28, 8, 'F');
  doc.setFont(undefined, 'bold');
  doc.setTextColor(reportData.profitLoss.grossProfit >= 0 ? 27 : 100, reportData.profitLoss.grossProfit >= 0 ? 94 : 100, reportData.profitLoss.grossProfit >= 0 ? 32 : 100);
  doc.text('GROSS PROFIT', 16, yPosition + 5.5);
  doc.text(`${formatCurrency(reportData.profitLoss.grossProfit)} RWF (${reportData.profitLoss.grossProfitMargin.toFixed(1)}%)`, pageWidth - 16, yPosition + 5.5, { align: 'right' });
  
  yPosition += 12;

  // Operating Expenses
  doc.setFillColor(255, 205, 210);
  doc.rect(14, yPosition, pageWidth - 28, 8, 'F');
  doc.setFont(undefined, 'bold');
  doc.setTextColor(183, 28, 28);
  doc.text('OPERATING EXPENSES', 16, yPosition + 5.5);
  doc.text(`${formatCurrency(reportData.profitLoss.operatingExpenses.totalOperatingExpenses)} RWF`, pageWidth - 16, yPosition + 5.5, { align: 'right' });
  
  yPosition += 11;
  doc.setFont(undefined, 'normal');
  doc.setTextColor(60, 60, 60);

  const opexBreakdown = [
    ['Personnel', formatCurrency(reportData.profitLoss.operatingExpenses.totalPersonnelExpenses)],
    ['Administrative', formatCurrency(reportData.profitLoss.operatingExpenses.totalAdministrativeExpenses)],
    ['Selling & Marketing', formatCurrency(reportData.profitLoss.operatingExpenses.totalSellingExpenses)],
    ['Other', formatCurrency(reportData.profitLoss.operatingExpenses.totalOtherExpenses)]
  ];

  opexBreakdown.forEach(([label, value]) => {
    doc.text(`  ${label}:`, 20, yPosition);
    doc.text(`${value} RWF`, 80, yPosition);
    yPosition += 5.5;
  });

  yPosition += 5;

  // Net Profit
  doc.setFillColor(
    reportData.profitLoss.netProfit >= 0 ? 129 : 255,
    reportData.profitLoss.netProfit >= 0 ? 199 : 205,
    reportData.profitLoss.netProfit >= 0 ? 132 : 210
  );
  doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
  doc.setFontSize(11);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(
    reportData.profitLoss.netProfit >= 0 ? 27 : 183,
    reportData.profitLoss.netProfit >= 0 ? 94 : 28,
    reportData.profitLoss.netProfit >= 0 ? 32 : 28
  );
  doc.text('NET PROFIT', 16, yPosition + 6);
  doc.text(`${reportData.profitLoss.netProfit >= 0 ? '+' : ''}${formatCurrency(reportData.profitLoss.netProfit)} RWF (${reportData.profitLoss.netProfitMargin.toFixed(1)}%)`, pageWidth - 16, yPosition + 6, { align: 'right' });

  yPosition += 14;

  // ==================== CASH FLOW ====================
  checkAddPage(100);

  doc.setFillColor(46, 125, 50);
  doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('CASH FLOW STATEMENT', 16, yPosition + 6);
  
  yPosition += 13;
  doc.setFontSize(10);

  const cashFlowData = [
    ['Beginning Cash Balance', formatCurrency(reportData.cashFlow.beginningCashBalance), true],
    ['', '', false],
    ['Cash Inflows', '', true, 'green'],
    ['  Custom Orders', formatCurrency(reportData.cashFlow.cashInflows.cashFromOrders), false],
    ['  Direct Sales', formatCurrency(reportData.cashFlow.cashInflows.cashFromSales), false],
    ['  Online Orders', formatCurrency(reportData.cashFlow.cashInflows.cashFromClientOrders), false],
    ['Total Cash Inflows', formatCurrency(reportData.cashFlow.cashInflows.totalCashInflow), true, 'green'],
    ['', '', false],
    ['Cash Outflows', '', true, 'red'],
    ['  Operating Expenses', formatCurrency(reportData.cashFlow.cashOutflows.totalOperatingExpenses), false],
    ['  Supplier Payments', formatCurrency(reportData.cashFlow.cashOutflows.totalSupplierPayments), false],
    ['  Payroll', formatCurrency(reportData.cashFlow.cashOutflows.totalPayrollPayments), false],
    ['Total Cash Outflows', formatCurrency(reportData.cashFlow.cashOutflows.totalCashOutflow), true, 'red'],
    ['', '', false],
    ['Net Cash Flow', `${reportData.cashFlow.netCashFlow >= 0 ? '+' : ''}${formatCurrency(reportData.cashFlow.netCashFlow)}`, true, reportData.cashFlow.netCashFlow >= 0 ? 'green' : 'red'],
    ['', '', false],
    ['Ending Cash Balance', formatCurrency(reportData.cashFlow.endingCashBalance), true, 'green']
  ];

  cashFlowData.forEach(([label, value, isBold, color]) => {
    if (label === '') {
      yPosition += 3;
      return;
    }

    doc.setFont(undefined, isBold ? 'bold' : 'normal');
    
    if (color === 'green') {
      doc.setTextColor(27, 94, 32);
    } else if (color === 'red') {
      doc.setTextColor(183, 28, 28);
    } else if (isBold) {
      doc.setTextColor(0, 0, 0);
    } else {
      doc.setTextColor(60, 60, 60);
    }

    doc.text(label + (value ? ':' : ''), 16, yPosition);
    if (value) {
      doc.text(`${value} RWF`, 100, yPosition);
    }
    yPosition += 5.5;
  });

  yPosition += 8;

  // ==================== ACCOUNTS RECEIVABLE ====================
  checkAddPage(90);

  doc.setFillColor(46, 125, 50);
  doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('ACCOUNTS RECEIVABLE', 16, yPosition + 6);
  
  yPosition += 13;

  const totalReceivables = reportData.allReceivables.reduce((sum, ar) => sum + ar.totalAmountDue, 0);
  const totalOutstanding = reportData.allReceivables.filter(ar => ar.status !== 'PAID').reduce((sum, ar) => sum + ar.balanceDue, 0);
  const totalOverdue = reportData.allReceivables.filter(ar => ar.status === 'OVERDUE').reduce((sum, ar) => sum + ar.balanceDue, 0);

  doc.setFillColor(232, 245, 233);
  doc.rect(14, yPosition, pageWidth - 28, 26, 'F');
  yPosition += 4;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');

  const arSummary = [
    ['Total Receivables', formatCurrency(totalReceivables)],
    ['Outstanding', formatCurrency(totalOutstanding)],
    ['Overdue', formatCurrency(totalOverdue)],
    ['Collection Rate', `${((totalReceivables - totalOutstanding) / totalReceivables * 100).toFixed(1)}%`]
  ];

  arSummary.forEach(([label, value]) => {
    doc.setTextColor(80, 80, 80);
    doc.text(label + ':', 20, yPosition);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(27, 94, 32);
    doc.text(value, 80, yPosition);
    doc.setFont(undefined, 'normal');
    yPosition += 6;
  });

  yPosition += 6;

  // AR Table
  if (reportData.allReceivables.filter(ar => ar.status !== 'PAID').length > 0) {
    // Check if we need a new page for the table
    if (yPosition > pageHeight - 90) {
      doc.addPage();
      yPosition = 20;
    }

    const arTableData = reportData.allReceivables
      .filter(ar => ar.status !== 'PAID')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10)
      .map(ar => [
        ar.accountNumber,
        ar.customerName,
        formatCurrency(ar.balanceDue),
        formatDate(ar.dueDate),
        ar.status,
        ar.daysOverdue || 0
      ]);

    autoTable(doc, {
      startY: yPosition,
      head: [['Account #', 'Customer', 'Balance', 'Due Date', 'Status', 'Days Overdue']],
      body: arTableData,
      theme: 'striped',
      headStyles: { fillColor: [46, 125, 50], fontSize: 9, fontStyle: 'bold', cellPadding: 3 },
      bodyStyles: { fontSize: 8.5, cellPadding: 2.5 },
      margin: { left: 14, right: 14 },
      alternateRowStyles: { fillColor: [250, 250, 250] }
    });

    yPosition = doc.lastAutoTable.finalY + 10;
  }

  // ==================== ACCOUNTS PAYABLE ====================
  checkAddPage(90);

  doc.setFillColor(46, 125, 50);
  doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('ACCOUNTS PAYABLE', 16, yPosition + 6);
  
  yPosition += 13;

  const totalPayables = reportData.allPayables.reduce((sum, ap) => sum + ap.totalAmountDue, 0);
  const totalOutstandingPayables = reportData.allPayables.filter(ap => ap.status !== 'PAID').reduce((sum, ap) => sum + ap.balanceDue, 0);
  const totalOverduePayables = reportData.allPayables.filter(ap => ap.status === 'OVERDUE').reduce((sum, ap) => sum + ap.balanceDue, 0);

  doc.setFillColor(232, 245, 233);
  doc.rect(14, yPosition, pageWidth - 28, 26, 'F');
  yPosition += 4;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');

  const apSummary = [
    ['Total Payables', formatCurrency(totalPayables)],
    ['Outstanding', formatCurrency(totalOutstandingPayables)],
    ['Overdue', formatCurrency(totalOverduePayables)],
    ['Payment Rate', `${((totalPayables - totalOutstandingPayables) / totalPayables * 100).toFixed(1)}%`]
  ];

  apSummary.forEach(([label, value]) => {
    doc.setTextColor(80, 80, 80);
    doc.text(label + ':', 20, yPosition);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(183, 28, 28);
    doc.text(value, 80, yPosition);
    doc.setFont(undefined, 'normal');
    yPosition += 6;
  });

  yPosition += 6;

  // AP Table
  if (reportData.allPayables.filter(ap => ap.status !== 'PAID').length > 0) {
    if (yPosition > pageHeight - 90) {
      doc.addPage();
      yPosition = 20;
    }

    const apTableData = reportData.allPayables
      .filter(ap => ap.status !== 'PAID')
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10)
      .map(ap => [
        ap.accountNumber,
        ap.vendorName,
        formatCurrency(ap.balanceDue),
        formatDate(ap.dueDate),
        ap.status,
        ap.daysOverdue || 0
      ]);

    autoTable(doc, {
      startY: yPosition,
      head: [['Account #', 'Vendor', 'Balance', 'Due Date', 'Status', 'Days Overdue']],
      body: apTableData,
      theme: 'striped',
      headStyles: { fillColor: [46, 125, 50], fontSize: 9, fontStyle: 'bold', cellPadding: 3 },
      bodyStyles: { fontSize: 8.5, cellPadding: 2.5 },
      margin: { left: 14, right: 14 },
      alternateRowStyles: { fillColor: [250, 250, 250] }
    });

    yPosition = doc.lastAutoTable.finalY + 10;
  }

  // ==================== COMPLIANCE & RECOMMENDATIONS ====================
  checkAddPage(60);

  doc.setFillColor(46, 125, 50);
  doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(255, 255, 255);
  doc.text('COMPLIANCE & RECOMMENDATIONS', 16, yPosition + 6);
  
  yPosition += 13;
  doc.setFontSize(9);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(60, 60, 60);

  // Key Insights
  if (reportData.profitLoss.insights && reportData.profitLoss.insights.length > 0) {
    doc.setFont(undefined, 'bold');
    doc.setTextColor(27, 94, 32);
    doc.text('Key Financial Insights:', 16, yPosition);
    yPosition += 7;
    doc.setFont(undefined, 'normal');
    doc.setTextColor(60, 60, 60);

    reportData.profitLoss.insights.slice(0, 5).forEach(insight => {
      const cleanInsight = insight.replace(/[✅📊💰⚠️]/g, '').trim();
      const lines = doc.splitTextToSize(`• ${cleanInsight}`, pageWidth - 32);
      lines.forEach(line => {
        checkAddPage();
        doc.text(line, 20, yPosition);
        yPosition += 4.5;
      });
      yPosition += 2;
    });

    yPosition += 4;
  }

  // Recommendations
  if (reportData.profitLoss.recommendations && reportData.profitLoss.recommendations.length > 0) {
    checkAddPage(40);

    doc.setFont(undefined, 'bold');
    doc.setTextColor(27, 94, 32);
    doc.text('Financial Recommendations:', 16, yPosition);
    yPosition += 7;
    doc.setFont(undefined, 'normal');
    doc.setTextColor(60, 60, 60);

    reportData.profitLoss.recommendations.slice(0, 5).forEach(rec => {
      const cleanRec = rec.replace(/[⚠️💡📉📋📝✅]/g, '').trim();
      const lines = doc.splitTextToSize(`• ${cleanRec}`, pageWidth - 32);
      lines.forEach(line => {
        checkAddPage();
        doc.text(line, 20, yPosition);
        yPosition += 4.5;
      });
      yPosition += 2;
    });
  }

  // Footer on last page
  doc.setFontSize(8);
  doc.setTextColor(150);
  doc.text(
    `This report is auto-generated for compliance and audit purposes`,
    pageWidth / 2,
    pageHeight - 15,
    { align: 'center' }
  );
  doc.text(
    `Confidential - For Internal Use Only`,
    pageWidth / 2,
    pageHeight - 10,
    { align: 'center' }
  );

  // Save PDF
  doc.save(`financial-report-${startDate}-to-${endDate}.pdf`);
};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Automated Financial Reporting</h1>
          <p className="text-sm text-gray-500 mt-1">
            Comprehensive financial overview for compliance and audit purposes
          </p>
        </div>
        {reportData && (
          <button
            onClick={exportComprehensivePDF}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
          >
            <Download className="w-4 h-4" /> Export Complete Report
          </button>
        )}
      </div>

      {/* Messages */}
      {error && (
        <div className="bg-red-50 border-l-4 border-red-500 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
            <p className="text-red-800">{error}</p>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <CheckCircle className="w-5 h-5 text-green-600 mt-0.5 flex-shrink-0" />
            <p className="text-green-800">{success}</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-md p-6 space-y-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-gray-600" />
          <h2 className="text-lg font-semibold text-gray-900">Select Reporting Period</h2>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'This Month', value: 'THIS_MONTH' },
            { label: 'Last Month', value: 'LAST_MONTH' },
            { label: 'This Quarter', value: 'THIS_QUARTER' },
            { label: 'This Year', value: 'THIS_YEAR' }
          ].map(filter => (
            <button
              key={filter.value}
              onClick={() => applyQuickFilter(filter.value)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                quickFilter === filter.value
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date *
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setQuickFilter('CUSTOM');
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date *
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setQuickFilter('CUSTOM');
              }}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={loadFinancialReport}
              disabled={loading || !startDate || !endDate}
              className="w-full px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:bg-gray-400 font-semibold flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4" />
                  Generate Report
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Report Content */}
      {reportData && (
        <div className="space-y-6">
          {/* Executive Summary */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold">Executive Summary</h2>
                <p className="text-primary-100 mt-1">
                  {formatDate(reportData.periodStart)} to {formatDate(reportData.periodEnd)}
                </p>
              </div>
              <Activity className="w-12 h-12 text-primary-200" />
            </div>
          </div>

          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Net Profit */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className={`p-2 rounded-lg ${
                  reportData.profitLoss.netProfit >= 0 ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {reportData.profitLoss.netProfit >= 0 ? (
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  ) : (
                    <TrendingDown className="w-6 h-6 text-red-600" />
                  )}
                </div>
                <h3 className="text-sm font-medium text-gray-600">Net Profit</h3>
              </div>
              <p className={`text-2xl font-bold ${
                reportData.profitLoss.netProfit >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {reportData.profitLoss.netProfit >= 0 ? '+' : ''}
                {formatCurrency(reportData.profitLoss.netProfit)} RWF
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Margin: {reportData.profitLoss.netProfitMargin.toFixed(1)}%
              </p>
            </div>

            {/* Total Revenue */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-sm font-medium text-gray-600">Total Revenue</h3>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(reportData.profitLoss.revenue.totalRevenue)} RWF
              </p>
              <p className="text-sm text-gray-500 mt-1">
                From {reportData.profitLoss.revenue.customOrderCount + 
                      reportData.profitLoss.revenue.directSalesCount + 
                      reportData.profitLoss.revenue.onlineOrderCount} transactions
              </p>
            </div>

            {/* Cash Position */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <CreditCard className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="text-sm font-medium text-gray-600">Cash Position</h3>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(reportData.cashFlow.endingCashBalance)} RWF
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {reportData.cashFlow.netCashFlow >= 0 ? '+' : ''}
                {formatCurrency(reportData.cashFlow.netCashFlow)} RWF this period
              </p>
            </div>

            {/* Accounts Receivable */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-amber-100 rounded-lg">
                  <Users className="w-6 h-6 text-amber-600" />
                </div>
                <h3 className="text-sm font-medium text-gray-600">Outstanding Receivables</h3>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  reportData.allReceivables
                    .filter(ar => ar.status !== 'PAID')
                    .reduce((sum, ar) => sum + ar.balanceDue, 0)
                )} RWF
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {reportData.allReceivables.filter(ar => ar.status === 'OVERDUE').length} overdue accounts
              </p>
            </div>

            {/* Accounts Payable */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-orange-100 rounded-lg">
                  <Briefcase className="w-6 h-6 text-orange-600" />
                </div>
                <h3 className="text-sm font-medium text-gray-600">Outstanding Payables</h3>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(
                  reportData.allPayables
                    .filter(ap => ap.status !== 'PAID')
                    .reduce((sum, ap) => sum + ap.balanceDue, 0)
                )} RWF
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {reportData.allPayables.filter(ap => ap.status === 'OVERDUE').length} overdue payments
              </p>
            </div>

            {/* Gross Profit Margin */}
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-indigo-100 rounded-lg">
                  <PieChart className="w-6 h-6 text-indigo-600" />
                </div>
                <h3 className="text-sm font-medium text-gray-600">Gross Profit Margin</h3>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {reportData.profitLoss.grossProfitMargin.toFixed(1)}%
              </p>
              <p className="text-sm text-gray-500 mt-1">
                {formatCurrency(reportData.profitLoss.grossProfit)} RWF gross profit
              </p>
            </div>
          </div>

          {/* Detailed Sections - Collapsible */}
          
          {/* Profit & Loss Detail */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <button
              onClick={() => toggleSection('profitLoss')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <FileText className="w-6 h-6 text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">Profit & Loss Statement</h3>
              </div>
              {expandedSections.profitLoss ? (
                <ChevronUp className="w-5 h-5 text-gray-600" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-600" />
              )}
            </button>

            {expandedSections.profitLoss && (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Revenue</p>
                    <p className="text-xl font-bold text-green-700">
                      {formatCurrency(reportData.profitLoss.revenue.totalRevenue)} RWF
                    </p>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Total Costs</p>
                    <p className="text-xl font-bold text-red-700">
                      {formatCurrency(
                        reportData.profitLoss.costOfGoodsSold.totalCOGS +
                        reportData.profitLoss.operatingExpenses.totalOperatingExpenses
                      )} RWF
                    </p>
                  </div>
                  <div className={`${
                    reportData.profitLoss.netProfit >= 0 ? 'bg-green-50' : 'bg-red-50'
                  } rounded-lg p-4`}>
                    <p className="text-sm text-gray-600 mb-1">Net Profit</p>
                    <p className={`text-xl font-bold ${
                      reportData.profitLoss.netProfit >= 0 ? 'text-green-700' : 'text-red-700'
                    }`}>
                      {formatCurrency(reportData.profitLoss.netProfit)} RWF
                    </p>
                  </div>
                </div>

                {/* Revenue Breakdown */}
                <div className="border-t pt-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">Revenue Sources</h4>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600">Custom Orders</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(reportData.profitLoss.revenue.customOrderRevenue)} RWF
                      </p>
                      <p className="text-xs text-gray-500">
                        {reportData.profitLoss.revenue.customOrderPercentage.toFixed(1)}%
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600">Direct Sales</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(reportData.profitLoss.revenue.directSalesRevenue)} RWF
                      </p>
                      <p className="text-xs text-gray-500">
                        {reportData.profitLoss.revenue.directSalesPercentage.toFixed(1)}%
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-lg p-3">
                      <p className="text-xs text-gray-600">Online Orders</p>
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(reportData.profitLoss.revenue.onlineOrderRevenue)} RWF
                      </p>
                      <p className="text-xs text-gray-500">
                        {reportData.profitLoss.revenue.onlineOrderPercentage.toFixed(1)}%
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Cash Flow Detail */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <button
              onClick={() => toggleSection('cashFlow')}
              className="w-full px-6 py-4 flex items-center justify-between bg-gray-50 hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Activity className="w-6 h-6 text-gray-600" />
                <h3 className="text-lg font-bold text-gray-900">Cash Flow Summary</h3>
              </div>
              {expandedSections.cashFlow ? (
                <ChevronUp className="w-5 h-5 text-gray-600" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-600" />
              )}
            </button>

            {expandedSections.cashFlow && (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Total Cash Inflow</p>
                    <p className="text-xl font-bold text-green-700">
                      +{formatCurrency(reportData.cashFlow.cashInflows.totalCashInflow)} RWF
                    </p>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Total Cash Outflow</p>
                    <p className="text-xl font-bold text-red-700">
                      -{formatCurrency(reportData.cashFlow.cashOutflows.totalCashOutflow)} RWF
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Compliance Notes */}
          <div className="bg-amber-50 border-l-4 border-amber-500 rounded-lg p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600" />
              Compliance & Audit Notes
            </h3>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>All financial transactions are recorded and auditable</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>Revenue recognition follows accrual accounting principles</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>Expense tracking categorized per accounting standards</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>Cash flow statement follows direct method</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle className="w-4 h-4 text-green-600 mt-0.5 flex-shrink-0" />
                <span>All receivables and payables are tracked with aging analysis</span>
              </li>
            </ul>
          </div>

          {/* Insights & Recommendations */}
          {reportData.profitLoss.insights && reportData.profitLoss.insights.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Key Insights</h3>
                <div className="space-y-2">
                  {reportData.profitLoss.insights.slice(0, 5).map((insight, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="mt-0.5">{insight.startsWith('✅') || insight.startsWith('📊') || insight.startsWith('💰') ? '' : '•'}</span>
                      <span>{insight}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Recommendations</h3>
                <div className="space-y-2">
                  {reportData.profitLoss.recommendations.slice(0, 5).map((rec, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="mt-0.5">{rec.startsWith('⚠️') || rec.startsWith('💡') ? '' : '•'}</span>
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!reportData && !loading && (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">No financial report generated yet</p>
          <p className="text-sm text-gray-500">
            Select a reporting period and click "Generate Report" to view comprehensive financial data
          </p>
        </div>
      )}
    </div>
  );
};

export default FinancialReportPage;