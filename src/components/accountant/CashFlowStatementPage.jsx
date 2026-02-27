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
  ArrowUpRight,
  ArrowDownRight,
  Minus,
  ChevronDown,
  ChevronUp,
  Filter,
  FileText
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const CashFlowStatementPage = () => {
  const { token, user } = useAuth();
  const isAdmin = user?.role === 'ROLE_ADMIN';
  const isAccountant = user?.role === 'ROLE_ACCOUNTANT';

  const [loading, setLoading] = useState(false);
  const [cashFlowData, setCashFlowData] = useState(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Date filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [quickFilter, setQuickFilter] = useState('THIS_MONTH');

  // Expandable sections
  const [expandedSections, setExpandedSections] = useState({
    inflows: true,
    outflows: true,
    daily: false,
    insights: true
  });

  useEffect(() => {
    // Set default dates based on quick filter
    applyQuickFilter('THIS_MONTH');
  }, []);

  const applyQuickFilter = (filter) => {
    const now = new Date();
    let start, end;

    switch (filter) {
      case 'TODAY':
        start = end = now.toISOString().split('T')[0];
        break;
      case 'THIS_WEEK':
        const weekStart = new Date(now.setDate(now.getDate() - now.getDay()));
        start = weekStart.toISOString().split('T')[0];
        end = new Date().toISOString().split('T')[0];
        break;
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

  const loadCashFlowStatement = async () => {
    if (!startDate || !endDate) {
      setError('Please select start and end dates');
      return;
    }

    try {
      setLoading(true);
      setError('');
      
      const startDateTime = new Date(startDate).toISOString();
      const endDateTime = new Date(endDate + 'T23:59:59').toISOString();
      
      const data = await orderApiService.getCashFlowStatement(token, startDateTime, endDateTime);
      setCashFlowData(data);
      setSuccess('Cash flow statement loaded successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message || 'Failed to load cash flow statement');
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

  const getTrendIcon = (trend) => {
    if (trend === 'INCREASING') return <ArrowUpRight className="w-4 h-4 text-green-600" />;
    if (trend === 'DECREASING') return <ArrowDownRight className="w-4 h-4 text-red-600" />;
    return <Minus className="w-4 h-4 text-gray-600" />;
  };

  const getTrendColor = (trend) => {
    if (trend === 'INCREASING') return 'text-green-600';
    if (trend === 'DECREASING') return 'text-red-600';
    return 'text-gray-600';
  };

  // FIXED CASH FLOW PDF EXPORT - Better Text Formatting
// Replace the exportToPDF function in CashFlowStatementPage.js

const exportToPDF = () => {
  if (!cashFlowData) return;

  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPosition = 20;

  // Helper for page breaks
  const checkAddPage = (requiredSpace = 30) => {
    if (yPosition > pageHeight - requiredSpace) {
      doc.addPage();
      yPosition = 20;
      return true;
    }
    return false;
  };

  // ==================== HEADER (GREEN) ====================
  doc.setFillColor(34, 139, 34);
  doc.rect(0, 0, pageWidth, 45, 'F');
  
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22);
  doc.setFont(undefined, 'bold');
  doc.text('CASH FLOW STATEMENT', pageWidth / 2, 18, { align: 'center' });
  
  doc.setFontSize(11);
  doc.setFont(undefined, 'normal');
  doc.text(`Period: ${formatDate(cashFlowData.periodStartDate)} to ${formatDate(cashFlowData.periodEndDate)}`, pageWidth / 2, 30, { align: 'center' });
  doc.text(`Generated: ${formatDate(cashFlowData.reportGeneratedAt)} by ${cashFlowData.generatedBy}`, pageWidth / 2, 39, { align: 'center' });

  yPosition = 55;

  // ==================== CASH POSITION SUMMARY ====================
  doc.setFillColor(46, 125, 50);
  doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(13);
  doc.setFont(undefined, 'bold');
  doc.text('CASH POSITION', 16, yPosition + 6);
  
  yPosition += 13;

  doc.setFillColor(232, 245, 233);
  doc.rect(14, yPosition, pageWidth - 28, 20, 'F');
  yPosition += 4;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  
  const cashPositionData = [
    ['Beginning Balance', `${formatCurrency(cashFlowData.beginningCashBalance)} RWF`],
    ['Net Cash Flow', `${cashFlowData.netCashFlow >= 0 ? '+' : ''}${formatCurrency(cashFlowData.netCashFlow)} RWF`],
    ['Ending Balance', `${formatCurrency(cashFlowData.endingCashBalance)} RWF`],
  ];

  cashPositionData.forEach(([label, value]) => {
    doc.setFont(undefined, 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(label + ':', 18, yPosition);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(27, 94, 32);
    doc.text(String(value), 80, yPosition);
    yPosition += 6;
  });

  yPosition += 8;

  // ==================== CASH INFLOWS ====================
  checkAddPage(80);

  doc.setFillColor(200, 230, 201);
  doc.rect(14, yPosition, pageWidth - 28, 8, 'F');
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(27, 94, 32);
  doc.text('CASH INFLOWS', 16, yPosition + 5.5);
  doc.text(`${formatCurrency(cashFlowData.cashInflows.totalCashInflow)} RWF`, pageWidth - 16, yPosition + 5.5, { align: 'right' });
  
  yPosition += 11;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(60, 60, 60);

  const inflowData = [
    ['Custom Orders', `${formatCurrency(cashFlowData.cashInflows.cashFromOrders)} RWF`],
    ['Direct Sales', `${formatCurrency(cashFlowData.cashInflows.cashFromSales)} RWF`],
    ['Online Orders', `${formatCurrency(cashFlowData.cashInflows.cashFromClientOrders)} RWF`],
  ];

  inflowData.forEach(([label, value]) => {
    doc.text(`  ${label}:`, 20, yPosition);
    doc.setFont(undefined, 'bold');
    doc.text(value, 80, yPosition);
    doc.setFont(undefined, 'normal');
    yPosition += 5.5;
  });

  yPosition += 5;

  // Payment Methods
  if (cashFlowData.cashInflows.cashByPaymentMethod && Object.keys(cashFlowData.cashInflows.cashByPaymentMethod).length > 0) {
    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(27, 94, 32);
    doc.text('By Payment Method:', 20, yPosition);
    yPosition += 6;

    doc.setFont(undefined, 'normal');
    doc.setTextColor(60, 60, 60);
    Object.entries(cashFlowData.cashInflows.cashByPaymentMethod).forEach(([method, amount]) => {
      doc.text(`    ${method.replace('_', ' ')}:`, 24, yPosition);
      doc.text(`${formatCurrency(amount)} RWF`, 80, yPosition);
      yPosition += 5;
    });

    yPosition += 3;
  }

  yPosition += 8;

  // ==================== CASH OUTFLOWS ====================
  checkAddPage(80);

  doc.setFillColor(255, 205, 210);
  doc.rect(14, yPosition, pageWidth - 28, 8, 'F');
  doc.setFontSize(12);
  doc.setFont(undefined, 'bold');
  doc.setTextColor(183, 28, 28);
  doc.text('CASH OUTFLOWS', 16, yPosition + 5.5);
  doc.text(`${formatCurrency(cashFlowData.cashOutflows.totalCashOutflow)} RWF`, pageWidth - 16, yPosition + 5.5, { align: 'right' });
  
  yPosition += 11;

  doc.setFontSize(10);
  doc.setFont(undefined, 'normal');
  doc.setTextColor(60, 60, 60);

  const outflowData = [
    ['Operating Expenses', `${formatCurrency(cashFlowData.cashOutflows.totalOperatingExpenses)} RWF`],
    ['Supplier Payments', `${formatCurrency(cashFlowData.cashOutflows.totalSupplierPayments)} RWF`],
    ['Payroll Payments', `${formatCurrency(cashFlowData.cashOutflows.totalPayrollPayments)} RWF (${cashFlowData.cashOutflows.numberOfEmployeesPaid} employees)`],
  ];

  outflowData.forEach(([label, value]) => {
    doc.text(`  ${label}:`, 20, yPosition);
    doc.setFont(undefined, 'bold');
    doc.text(value, 80, yPosition);
    doc.setFont(undefined, 'normal');
    yPosition += 5.5;
  });

  yPosition += 5;

  // Expenses by Category
  if (cashFlowData.cashOutflows.expensesByCategory && Object.keys(cashFlowData.cashOutflows.expensesByCategory).length > 0) {
    doc.setFontSize(9);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(183, 28, 28);
    doc.text('Expenses by Category:', 20, yPosition);
    yPosition += 6;

    doc.setFont(undefined, 'normal');
    doc.setTextColor(60, 60, 60);
    const sortedExpenses = Object.entries(cashFlowData.cashOutflows.expensesByCategory)
      .sort(([, a], [, b]) => b - a);
    
    sortedExpenses.forEach(([category, amount]) => {
      checkAddPage();
      doc.text(`    ${category.replace(/_/g, ' ')}:`, 24, yPosition);
      doc.text(`${formatCurrency(amount)} RWF`, 80, yPosition);
      yPosition += 5;
    });

    yPosition += 3;
  }

  yPosition += 8;

  // ==================== TRENDS ====================
  if (cashFlowData.trends) {
    checkAddPage(60);

    doc.setFillColor(46, 125, 50);
    doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
    doc.setFontSize(13);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('CASH FLOW TRENDS', 16, yPosition + 6);
    
    yPosition += 13;

    doc.setFillColor(232, 245, 233);
    doc.rect(14, yPosition, pageWidth - 28, 16, 'F');
    yPosition += 4;

    doc.setFontSize(10);
    doc.setFont(undefined, 'normal');

    const trendData = [
      ['Average Daily Inflow', `${formatCurrency(cashFlowData.trends.averageDailyInflow)} RWF/day`, `${cashFlowData.trends.inflowGrowthRate > 0 ? '+' : ''}${cashFlowData.trends.inflowGrowthRate.toFixed(1)}% vs previous`],
      ['Average Daily Outflow', `${formatCurrency(cashFlowData.trends.averageDailyOutflow)} RWF/day`, `${cashFlowData.trends.outflowGrowthRate > 0 ? '+' : ''}${cashFlowData.trends.outflowGrowthRate.toFixed(1)}% vs previous`],
    ];

    trendData.forEach(([label, value, trend]) => {
      doc.setTextColor(80, 80, 80);
      doc.text(label + ':', 18, yPosition);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(27, 94, 32);
      doc.text(value, 80, yPosition);
      doc.setFont(undefined, 'normal');
      doc.setFontSize(8);
      doc.setTextColor(100, 100, 100);
      doc.text(trend, 140, yPosition);
      doc.setFontSize(10);
      yPosition += 6;
    });

    yPosition += 8;
  }

  // ==================== INSIGHTS (FIXED TEXT WRAPPING) ====================
  if (cashFlowData.insights && cashFlowData.insights.length > 0) {
    checkAddPage(50);

    doc.setFillColor(46, 125, 50);
    doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
    doc.setFontSize(13);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('KEY INSIGHTS', 16, yPosition + 6);
    
    yPosition += 13;

    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(60, 60, 60);

    cashFlowData.insights.forEach((insight) => {
      checkAddPage(25);
      
      // Clean the insight text - remove emojis
      let cleanInsight = insight.replace(/[✅📊💰⚠️🔴🟢]/g, '').trim();
      
      // Add bullet point
      const insightText = `• ${cleanInsight}`;
      
      // Split text to fit width (pageWidth - 40 for margins)
      const lines = doc.splitTextToSize(insightText, pageWidth - 40);
      
      // Draw each line with proper spacing
      lines.forEach((line, index) => {
        if (yPosition > pageHeight - 20) {
          doc.addPage();
          yPosition = 20;
        }
        
        // Indent continuation lines slightly
        const xPos = index === 0 ? 18 : 22;
        doc.text(line, xPos, yPosition);
        yPosition += 5;
      });
      
      // Add small gap between insights
      yPosition += 2;
    });

    yPosition += 5;
  }

  // ==================== RECOMMENDATIONS (FIXED TEXT WRAPPING) ====================
  if (cashFlowData.recommendations && cashFlowData.recommendations.length > 0) {
    checkAddPage(40);

    doc.setFillColor(255, 243, 204);
    doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
    doc.setFontSize(13);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(180, 83, 9);
    doc.text('RECOMMENDATIONS', 16, yPosition + 6);
    
    yPosition += 13;

    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.setTextColor(60, 60, 60);

    cashFlowData.recommendations.forEach((rec) => {
      checkAddPage(25);
      
      // Clean the recommendation text - remove emojis
      let cleanRec = rec.replace(/[⚠️💡📉📋📝✅🔴]/g, '').trim();
      
      // Add bullet point
      const recText = `• ${cleanRec}`;
      
      // Split text to fit width (pageWidth - 40 for margins)
      const lines = doc.splitTextToSize(recText, pageWidth - 40);
      
      // Draw each line with proper spacing
      lines.forEach((line, index) => {
        if (yPosition > pageHeight - 20) {
          doc.addPage();
          yPosition = 20;
        }
        
        // Indent continuation lines slightly
        const xPos = index === 0 ? 18 : 22;
        doc.text(line, xPos, yPosition);
        yPosition += 5;
      });
      
      // Add small gap between recommendations
      yPosition += 2;
    });

    yPosition += 5;
  }

  // ==================== DAILY CASH FLOW TABLE ====================
  if (cashFlowData.dailyCashFlow && cashFlowData.dailyCashFlow.length > 0) {
    doc.addPage();
    yPosition = 20;

    doc.setFillColor(46, 125, 50);
    doc.rect(14, yPosition, pageWidth - 28, 9, 'F');
    doc.setFontSize(13);
    doc.setFont(undefined, 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('DAILY CASH FLOW', 16, yPosition + 6);
    
    yPosition += 13;

    const dailyTableData = cashFlowData.dailyCashFlow.map(day => [
      formatDate(day.date),
      `+${formatCurrency(day.cashInflow)}`,
      `-${formatCurrency(day.cashOutflow)}`,
      `${day.netCashFlow >= 0 ? '+' : ''}${formatCurrency(day.netCashFlow)}`
    ]);

    autoTable(doc, {
      startY: yPosition,
      head: [['Date', 'Inflow', 'Outflow', 'Net']],
      body: dailyTableData,
      theme: 'striped',
      headStyles: {
        fillColor: [46, 125, 50],
        textColor: 255,
        fontSize: 9,
        fontStyle: 'bold',
        halign: 'center',
        cellPadding: 3
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: 50,
        cellPadding: 2.5
      },
      columnStyles: {
        0: { cellWidth: 50 },
        1: { halign: 'right', cellWidth: 40, textColor: [0, 128, 0] },
        2: { halign: 'right', cellWidth: 40, textColor: [220, 53, 69] },
        3: { halign: 'right', cellWidth: 40, fontStyle: 'bold' }
      },
      margin: { left: 14, right: 14 },
      alternateRowStyles: { fillColor: [250, 250, 250] }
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

  // Save the PDF
  doc.save(`cash-flow-${startDate}-to-${endDate}.pdf`);
};

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Cash Flow Statement</h1>
          <p className="text-sm text-gray-500 mt-1">
            Track all cash movements and analyze your business financial health
          </p>
        </div>
        {cashFlowData && (
          <button
            onClick={exportToPDF}
            className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
          >
            <Download className="w-4 h-4" /> Export PDF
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
          <h2 className="text-lg font-semibold text-gray-900">Select Period</h2>
        </div>

        {/* Quick Filters */}
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Today', value: 'TODAY' },
            { label: 'This Week', value: 'THIS_WEEK' },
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

        {/* Date Range Inputs */}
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
              onClick={loadCashFlowStatement}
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

      {/* Cash Flow Statement */}
      {cashFlowData && (
        <div className="space-y-6">
          {/* Report Header */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-700 rounded-xl shadow-lg p-6 text-white">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-2xl font-bold">Cash Flow Statement</h2>
                <p className="text-primary-100 mt-1">
                  {formatDate(cashFlowData.periodStartDate)} to {formatDate(cashFlowData.periodEndDate)}
                </p>
              </div>
              <Calendar className="w-12 h-12 text-primary-200" />
            </div>
            <div className="text-sm text-primary-100">
              Generated on {formatDate(cashFlowData.reportGeneratedAt)} by {cashFlowData.generatedBy}
            </div>
          </div>

          {/* Cash Position Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <DollarSign className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="text-sm font-medium text-gray-600">Beginning Balance</h3>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(cashFlowData.beginningCashBalance)} RWF
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className={`p-2 rounded-lg ${
                  cashFlowData.netCashFlow >= 0 ? 'bg-green-100' : 'bg-red-100'
                }`}>
                  {cashFlowData.netCashFlow >= 0 ? (
                    <TrendingUp className="w-6 h-6 text-green-600" />
                  ) : (
                    <TrendingDown className="w-6 h-6 text-red-600" />
                  )}
                </div>
                <h3 className="text-sm font-medium text-gray-600">Net Cash Flow</h3>
              </div>
              <p className={`text-2xl font-bold ${
                cashFlowData.netCashFlow >= 0 ? 'text-green-600' : 'text-red-600'
              }`}>
                {cashFlowData.netCashFlow >= 0 ? '+' : ''}
                {formatCurrency(cashFlowData.netCashFlow)} RWF
              </p>
            </div>

            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <DollarSign className="w-6 h-6 text-purple-600" />
                </div>
                <h3 className="text-sm font-medium text-gray-600">Ending Balance</h3>
              </div>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(cashFlowData.endingCashBalance)} RWF
              </p>
            </div>
          </div>

          {/* Cash Inflows */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <button
              onClick={() => toggleSection('inflows')}
              className="w-full px-6 py-4 flex items-center justify-between bg-green-50 hover:bg-green-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <TrendingUp className="w-6 h-6 text-green-600" />
                <h3 className="text-lg font-bold text-gray-900">Cash Inflows</h3>
                <span className="px-3 py-1 bg-green-600 text-white rounded-full text-sm font-semibold">
                  {formatCurrency(cashFlowData.cashInflows.totalCashInflow)} RWF
                </span>
              </div>
              {expandedSections.inflows ? (
                <ChevronUp className="w-5 h-5 text-gray-600" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-600" />
              )}
            </button>

            {expandedSections.inflows && (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Custom Orders</p>
                    <p className="text-xl font-bold text-green-700">
                      {formatCurrency(cashFlowData.cashInflows.cashFromOrders)} RWF
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Direct Sales</p>
                    <p className="text-xl font-bold text-green-700">
                      {formatCurrency(cashFlowData.cashInflows.cashFromSales)} RWF
                    </p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Online Orders</p>
                    <p className="text-xl font-bold text-green-700">
                      {formatCurrency(cashFlowData.cashInflows.cashFromClientOrders)} RWF
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-semibold text-gray-700 mb-3">By Payment Method</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {Object.entries(cashFlowData.cashInflows.cashByPaymentMethod || {}).map(([method, amount]) => (
                      <div key={method} className="bg-gray-50 rounded-lg p-3">
                        <p className="text-xs text-gray-600">{method.replace('_', ' ')}</p>
                        <p className="text-sm font-semibold text-gray-900">
                          {formatCurrency(amount)} RWF
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Cash Outflows */}
          <div className="bg-white rounded-xl shadow-md overflow-hidden">
            <button
              onClick={() => toggleSection('outflows')}
              className="w-full px-6 py-4 flex items-center justify-between bg-red-50 hover:bg-red-100 transition-colors"
            >
              <div className="flex items-center gap-3">
                <TrendingDown className="w-6 h-6 text-red-600" />
                <h3 className="text-lg font-bold text-gray-900">Cash Outflows</h3>
                <span className="px-3 py-1 bg-red-600 text-white rounded-full text-sm font-semibold">
                  {formatCurrency(cashFlowData.cashOutflows.totalCashOutflow)} RWF
                </span>
              </div>
              {expandedSections.outflows ? (
                <ChevronUp className="w-5 h-5 text-gray-600" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-600" />
              )}
            </button>

            {expandedSections.outflows && (
              <div className="p-6 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="bg-red-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Operating Expenses</p>
                    <p className="text-xl font-bold text-red-700">
                      {formatCurrency(cashFlowData.cashOutflows.totalOperatingExpenses)} RWF
                    </p>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Supplier Payments</p>
                    <p className="text-xl font-bold text-red-700">
                      {formatCurrency(cashFlowData.cashOutflows.totalSupplierPayments)} RWF
                    </p>
                  </div>
                  <div className="bg-red-50 rounded-lg p-4">
                    <p className="text-sm text-gray-600 mb-1">Payroll Payments</p>
                    <p className="text-xl font-bold text-red-700">
                      {formatCurrency(cashFlowData.cashOutflows.totalPayrollPayments)} RWF
                    </p>
                    <p className="text-xs text-gray-600 mt-1">
                      {cashFlowData.cashOutflows.numberOfEmployeesPaid} employees paid
                    </p>
                  </div>
                </div>

                {Object.keys(cashFlowData.cashOutflows.expensesByCategory || {}).length > 0 && (
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3">Expenses by Category</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 max-h-64 overflow-y-auto">
                      {Object.entries(cashFlowData.cashOutflows.expensesByCategory || {})
                        .sort(([, a], [, b]) => b - a)
                        .map(([category, amount]) => (
                          <div key={category} className="bg-gray-50 rounded-lg p-3">
                            <p className="text-xs text-gray-600">{category.replace(/_/g, ' ')}</p>
                            <p className="text-sm font-semibold text-gray-900">
                              {formatCurrency(amount)} RWF
                            </p>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Trends & Insights */}
          {cashFlowData.trends && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Trends */}
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Cash Flow Trends</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      {getTrendIcon(cashFlowData.trends.inflowTrend)}
                      <span className="text-sm font-medium text-gray-700">Cash Inflow</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(cashFlowData.trends.averageDailyInflow)} RWF/day
                      </p>
                      <p className={`text-xs font-medium ${getTrendColor(cashFlowData.trends.inflowTrend)}`}>
                        {cashFlowData.trends.inflowGrowthRate > 0 ? '+' : ''}
                        {cashFlowData.trends.inflowGrowthRate.toFixed(1)}% vs previous period
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-2">
                      {getTrendIcon(cashFlowData.trends.outflowTrend)}
                      <span className="text-sm font-medium text-gray-700">Cash Outflow</span>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-gray-900">
                        {formatCurrency(cashFlowData.trends.averageDailyOutflow)} RWF/day
                      </p>
                      <p className={`text-xs font-medium ${getTrendColor(cashFlowData.trends.outflowTrend)}`}>
                        {cashFlowData.trends.outflowGrowthRate > 0 ? '+' : ''}
                        {cashFlowData.trends.outflowGrowthRate.toFixed(1)}% vs previous period
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Insights */}
              <div className="bg-white rounded-xl shadow-md p-6">
                <h3 className="text-lg font-bold text-gray-900 mb-4">Key Insights</h3>
                <div className="space-y-2">
                  {cashFlowData.insights.map((insight, index) => (
                    <div key={index} className="flex items-start gap-2 text-sm text-gray-700">
                      <span className="mt-0.5">{insight.startsWith('') || insight.startsWith('') || insight.startsWith('') ? '' : '•'}</span>
                      <span>{insight}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Recommendations */}
          {cashFlowData.recommendations && cashFlowData.recommendations.length > 0 && (
            <div className="bg-amber-50 border-l-4 border-amber-500 rounded-lg p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-600" />
                Recommendations
              </h3>
              <ul className="space-y-2">
                {cashFlowData.recommendations.map((rec, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                    <span className="mt-0.5">{rec.startsWith('⚠️') || rec.startsWith('💡') || rec.startsWith('📉') || rec.startsWith('📋') || rec.startsWith('📝') || rec.startsWith('✅') ? '' : '•'}</span>
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Daily Cash Flow */}
          {cashFlowData.dailyCashFlow && cashFlowData.dailyCashFlow.length > 0 && (
            <div className="bg-white rounded-xl shadow-md overflow-hidden">
              <button
                onClick={() => toggleSection('daily')}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <Calendar className="w-6 h-6 text-gray-600" />
                  <h3 className="text-lg font-bold text-gray-900">Daily Cash Flow</h3>
                  <span className="text-sm text-gray-500">
                    ({cashFlowData.dailyCashFlow.length} days)
                  </span>
                </div>
                {expandedSections.daily ? (
                  <ChevronUp className="w-5 h-5 text-gray-600" />
                ) : (
                  <ChevronDown className="w-5 h-5 text-gray-600" />
                )}
              </button>

              {expandedSections.daily && (
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Inflow</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Outflow</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Net</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cashFlowData.dailyCashFlow.map((day, index) => (
                          <tr key={index} className="border-b border-gray-100 hover:bg-gray-50">
                            <td className="py-3 px-4 text-sm text-gray-900">
                              {formatDate(day.date)}
                            </td>
                            <td className="py-3 px-4 text-sm text-right text-green-600 font-medium">
                              +{formatCurrency(day.cashInflow)}
                            </td>
                            <td className="py-3 px-4 text-sm text-right text-red-600 font-medium">
                              -{formatCurrency(day.cashOutflow)}
                            </td>
                            <td className={`py-3 px-4 text-sm text-right font-bold ${
                              day.netCashFlow >= 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {day.netCashFlow >= 0 ? '+' : ''}
                              {formatCurrency(day.netCashFlow)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Empty State */}
      {!cashFlowData && !loading && (
        <div className="bg-white rounded-xl shadow-md p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600 mb-4">No cash flow statement generated yet</p>
          <p className="text-sm text-gray-500">
            Select a date range and click "Generate Report" to view your cash flow statement
          </p>
        </div>
      )}
    </div>
  );
};

export default CashFlowStatementPage;