import React, { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Minus, DollarSign, Loader, Download, Calendar, FileText, AlertCircle } from 'lucide-react';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { useAuth } from '../../context/AuthContext';
import orderApiService from '../../services/orderApiService';

const ProfitLossStatementPage = () => {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [statement, setStatement] = useState(null);

  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1);
    return date.toISOString().split('T')[0];
  });

  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  useEffect(() => {
    fetchStatement();
  }, []);

  const fetchStatement = async () => {
    setLoading(true);
    setError(null);

    try {
      const startDateTime = startDate ? `${startDate}T00:00:00` : null;
      const endDateTime = endDate ? `${endDate}T23:59:59` : null;

      const data = await orderApiService.getProfitLossStatement(
        token,
        startDateTime,
        endDateTime
      );

      setStatement(data);
    } catch (err) {
      console.error('Error fetching P&L statement:', err);
      setError(err.message || 'Failed to load Profit & Loss statement');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    if (amount === null || amount === undefined) return '0.00';
    return new Intl.NumberFormat('en-RW', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount);
  };

  const formatPercent = (value) => {
    if (value === null || value === undefined) return '0.0%';
    return `${value.toFixed(1)}%`;
  };

  const getTrendIcon = (trend) => {
    if (trend === 'INCREASING') return <TrendingUp className="h-4 w-4 text-green-500" />;
    if (trend === 'DECREASING') return <TrendingDown className="h-4 w-4 text-red-500" />;
    return <Minus className="h-4 w-4 text-gray-400" />;
  };

  const exportToPDF = () => {
    if (!statement) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let yPos = 20;

    // Header
    doc.setFontSize(18);
    doc.setFont(undefined, 'bold');
    doc.text('PROFIT & LOSS STATEMENT', pageWidth / 2, yPos, { align: 'center' });
    
    yPos += 10;
    doc.setFontSize(11);
    doc.setFont(undefined, 'normal');
    const periodText = `Period: ${new Date(statement.periodStartDate).toLocaleDateString()} - ${new Date(statement.periodEndDate).toLocaleDateString()}`;
    doc.text(periodText, pageWidth / 2, yPos, { align: 'center' });
    
    yPos += 5;
    doc.setFontSize(9);
    doc.text(`Generated: ${new Date(statement.reportGeneratedAt).toLocaleString()}`, pageWidth / 2, yPos, { align: 'center' });
    doc.text(`By: ${statement.generatedBy}`, pageWidth / 2, yPos + 4, { align: 'center' });

    yPos += 15;

    // ==================== REVENUE SECTION ====================
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('REVENUE', 14, yPos);
    yPos += 7;

    autoTable(doc, {
      startY: yPos,
      head: [['Revenue Source', 'Amount (RWF)', 'Count', '%']],
      body: [
        [
          'Custom Orders',
          formatCurrency(statement.revenue.customOrderRevenue),
          statement.revenue.customOrderCount.toString(),
          formatPercent(statement.revenue.customOrderPercentage)
        ],
        [
          'Direct Sales',
          formatCurrency(statement.revenue.directSalesRevenue),
          statement.revenue.directSalesCount.toString(),
          formatPercent(statement.revenue.directSalesPercentage)
        ],
        [
          'Online Orders',
          formatCurrency(statement.revenue.onlineOrderRevenue),
          statement.revenue.onlineOrderCount.toString(),
          formatPercent(statement.revenue.onlineOrderPercentage)
        ]
      ],
      foot: [[
        { content: 'TOTAL REVENUE', styles: { fontStyle: 'bold' } },
        { content: formatCurrency(statement.revenue.totalRevenue), styles: { fontStyle: 'bold' } },
        { content: (statement.revenue.customOrderCount + statement.revenue.directSalesCount + statement.revenue.onlineOrderCount).toString(), styles: { fontStyle: 'bold' } },
        { content: '100.0%', styles: { fontStyle: 'bold' } }
      ]],
      theme: 'grid',
      headStyles: { fillColor: [34, 139, 34] },
      footStyles: { fillColor: [200, 200, 200], fontStyle: 'bold' },
      margin: { left: 14, right: 14 }
    });

    yPos = doc.lastAutoTable.finalY + 10;

    // ==================== COST OF GOODS SOLD ====================
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('COST OF GOODS SOLD (COGS)', 14, yPos);
    yPos += 7;

    autoTable(doc, {
      startY: yPos,
      head: [['Cost Item', 'Amount (RWF)', '%']],
      body: [
        ['Raw Materials', formatCurrency(statement.costOfGoodsSold.rawMaterialCosts), formatPercent(statement.costOfGoodsSold.rawMaterialPercentage)],
        ['Direct Labor', formatCurrency(statement.costOfGoodsSold.directLaborCosts), formatPercent(statement.costOfGoodsSold.directLaborPercentage)],
        ['Production Supplies', formatCurrency(statement.costOfGoodsSold.productionSupplies), '-'],
        ['Machinery Maintenance', formatCurrency(statement.costOfGoodsSold.machineryMaintenance), '-'],
        ['Electricity', formatCurrency(statement.costOfGoodsSold.electricity), '-'],
        ['Water', formatCurrency(statement.costOfGoodsSold.water), '-']
      ],
      foot: [[
        { content: 'TOTAL COGS', styles: { fontStyle: 'bold' } },
        { content: formatCurrency(statement.costOfGoodsSold.totalCOGS), styles: { fontStyle: 'bold' } },
        { content: '100.0%', styles: { fontStyle: 'bold' } }
      ]],
      theme: 'grid',
      headStyles: { fillColor: [220, 53, 69] },
      footStyles: { fillColor: [200, 200, 200], fontStyle: 'bold' },
      margin: { left: 14, right: 14 }
    });

    yPos = doc.lastAutoTable.finalY + 10;

    // ==================== GROSS PROFIT ====================
    doc.setFillColor(240, 248, 255);
    doc.rect(14, yPos - 3, pageWidth - 28, 10, 'F');
    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('GROSS PROFIT', 16, yPos + 3);
    doc.text(formatCurrency(statement.grossProfit) + ' RWF', pageWidth - 16, yPos + 3, { align: 'right' });
    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    doc.text(`Margin: ${formatPercent(statement.grossProfitMargin)}`, pageWidth - 16, yPos + 7, { align: 'right' });

    yPos += 15;

    // Check if we need a new page
    if (yPos > 250) {
      doc.addPage();
      yPos = 20;
    }

    // ==================== OPERATING EXPENSES ====================
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('OPERATING EXPENSES', 14, yPos);
    yPos += 7;

    const opEx = statement.operatingExpenses;
    autoTable(doc, {
      startY: yPos,
      head: [['Expense Category', 'Amount (RWF)']],
      body: [
        [{ content: 'Personnel Expenses', styles: { fontStyle: 'bold' } }, ''],
        ['  Salaries & Wages', formatCurrency(opEx.salariesAndWages)],
        ['  Employee Benefits', formatCurrency(opEx.employeeBenefits)],
        ['  Training', formatCurrency(opEx.training)],
        [{ content: 'Administrative Expenses', styles: { fontStyle: 'bold' } }, ''],
        ['  Rent', formatCurrency(opEx.rent)],
        ['  Office Supplies', formatCurrency(opEx.officeSupplies)],
        ['  Internet & Phone', formatCurrency(opEx.internetAndPhone)],
        ['  Legal & Licenses', formatCurrency(opEx.legalAndLicenses)],
        ['  Insurance', formatCurrency(opEx.insurance)],
        ['  Accounting Fees', formatCurrency(opEx.accountingFees)],
        [{ content: 'Selling & Marketing', styles: { fontStyle: 'bold' } }, ''],
        ['  Marketing', formatCurrency(opEx.marketing)],
        ['  Fuel & Transport', formatCurrency(opEx.fuelAndTransport)],
        [{ content: 'Other Operating Expenses', styles: { fontStyle: 'bold' } }, ''],
        ['  Equipment Purchase', formatCurrency(opEx.equipmentPurchase)],
        ['  Equipment Repair', formatCurrency(opEx.equipmentRepair)],
        ['  Building Maintenance', formatCurrency(opEx.buildingMaintenance)],
        ['  Taxes', formatCurrency(opEx.taxes)],
        ['  Bank Charges', formatCurrency(opEx.bankCharges)],
        ['  Miscellaneous', formatCurrency(opEx.miscellaneous)],
        ['  Emergency', formatCurrency(opEx.emergency)]
      ],
      foot: [[
        { content: 'TOTAL OPERATING EXPENSES', styles: { fontStyle: 'bold' } },
        { content: formatCurrency(opEx.totalOperatingExpenses), styles: { fontStyle: 'bold' } }
      ]],
      theme: 'grid',
      headStyles: { fillColor: [255, 193, 7] },
      footStyles: { fillColor: [200, 200, 200], fontStyle: 'bold' },
      margin: { left: 14, right: 14 }
    });

    yPos = doc.lastAutoTable.finalY + 10;

    // ==================== NET PROFIT ====================
    const profitColor = statement.netProfit >= 0 ? [34, 139, 34] : [220, 53, 69];
    doc.setFillColor(...profitColor);
    doc.rect(14, yPos - 3, pageWidth - 28, 12, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.setFont(undefined, 'bold');
    doc.text('NET PROFIT', 16, yPos + 4);
    doc.text(formatCurrency(statement.netProfit) + ' RWF', pageWidth - 16, yPos + 4, { align: 'right' });
    doc.setFontSize(9);
    doc.text(`Margin: ${formatPercent(statement.netProfitMargin)}`, pageWidth - 16, yPos + 8, { align: 'right' });
    doc.setTextColor(0, 0, 0);

    yPos += 17;

    // ==================== INSIGHTS & RECOMMENDATIONS ====================
    if (yPos > 240) {
      doc.addPage();
      yPos = 20;
    }

    doc.setFontSize(11);
    doc.setFont(undefined, 'bold');
    doc.text('KEY INSIGHTS', 14, yPos);
    yPos += 6;

    doc.setFontSize(9);
    doc.setFont(undefined, 'normal');
    statement.insights.forEach((insight, idx) => {
      // Clean the text by removing special characters that don't render properly
      const cleanInsight = insight.replace(/[^\x20-\x7E]/g, '');
      const lines = doc.splitTextToSize(cleanInsight, pageWidth - 28);
      lines.forEach((line, lineIdx) => {
        if (lineIdx === 0) {
          doc.text('- ' + line, 16, yPos);
        } else {
          doc.text('  ' + line, 16, yPos);
        }
        yPos += 5;
      });
    });

    yPos += 5;
    doc.setFont(undefined, 'bold');
    doc.text('RECOMMENDATIONS', 14, yPos);
    yPos += 6;

    doc.setFont(undefined, 'normal');
    statement.recommendations.forEach((rec, idx) => {
      // Clean the text by removing special characters that don't render properly
      const cleanRec = rec.replace(/[^\x20-\x7E]/g, '');
      const lines = doc.splitTextToSize(cleanRec, pageWidth - 28);
      lines.forEach((line, lineIdx) => {
        if (lineIdx === 0) {
          doc.text('- ' + line, 16, yPos);
        } else {
          doc.text('  ' + line, 16, yPos);
        }
        yPos += 5;
      });
    });

    // Save PDF
    const fileName = `Profit_Loss_Statement_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
  };

  if (loading && !statement) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="h-8 w-8 animate-spin text-blue-500" />
        <span className="ml-3 text-gray-600">Generating Profit & Loss Statement...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded">
          <div className="flex items-center">
            <AlertCircle className="h-5 w-5 text-red-500 mr-2" />
            <p className="text-red-700">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  if (!statement) return null;

  const { revenue, costOfGoodsSold, operatingExpenses, trends, comparison } = statement;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 flex items-center">
              Profit & Loss Statement
            </h1>
            <p className="text-gray-600 mt-1">
              Financial performance report
            </p>
          </div>
          <button
            onClick={exportToPDF}
            className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            <Download className="h-5 w-5 mr-2" />
            Export PDF
          </button>
        </div>

        {/* Date Range Filter */}
        <div className="bg-white rounded-lg shadow p-4 flex items-center gap-4">
          <Calendar className="h-5 w-5 text-gray-400" />
          <div className="flex items-center gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
            <button
              onClick={fetchStatement}
              disabled={loading}
              className="mt-6 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 disabled:bg-gray-400"
            >
              {loading ? 'Loading...' : 'Generate Report'}
            </button>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Total Revenue</span>
            <DollarSign className="h-5 w-5 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(revenue.totalRevenue)} RWF</p>
          <div className="flex items-center mt-2 text-sm">
            {getTrendIcon(trends.revenueTrend)}
            <span className="ml-1 text-gray-500">{formatPercent(trends.revenueGrowthRate)} vs prev period</span>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Gross Profit</span>
            <DollarSign className="h-5 w-5 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(statement.grossProfit)} RWF</p>
          <p className="text-sm text-gray-500 mt-2">Margin: {formatPercent(statement.grossProfitMargin)}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Operating Expenses</span>
            <DollarSign className="h-5 w-5 text-yellow-500" />
          </div>
          <p className="text-2xl font-bold text-gray-900">{formatCurrency(operatingExpenses.totalOperatingExpenses)} RWF</p>
          <div className="flex items-center mt-2 text-sm">
            {getTrendIcon(trends.expenseTrend)}
            <span className="ml-1 text-gray-500">{formatPercent(trends.expenseGrowthRate)} vs prev period</span>
          </div>
        </div>

        <div className={`bg-white rounded-lg shadow p-6 ${statement.netProfit >= 0 ? 'border-l-4 border-green-500' : 'border-l-4 border-red-500'}`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-gray-600 text-sm">Net Profit</span>
            <DollarSign className={`h-5 w-5 ${statement.netProfit >= 0 ? 'text-green-500' : 'text-red-500'}`} />
          </div>
          <p className={`text-2xl font-bold ${statement.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
            {formatCurrency(statement.netProfit)} RWF
          </p>
          <p className="text-sm text-gray-500 mt-2">Margin: {formatPercent(statement.netProfitMargin)}</p>
        </div>
      </div>

      {/* Revenue Breakdown */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Revenue Breakdown</h2>
        </div>
        <div className="p-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Source</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount (RWF)</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Count</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">% of Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Custom Orders</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(revenue.customOrderRevenue)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">{revenue.customOrderCount}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">{formatPercent(revenue.customOrderPercentage)}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Direct Sales</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(revenue.directSalesRevenue)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">{revenue.directSalesCount}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">{formatPercent(revenue.directSalesPercentage)}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Online Orders</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(revenue.onlineOrderRevenue)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">{revenue.onlineOrderCount}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">{formatPercent(revenue.onlineOrderPercentage)}</td>
              </tr>
              <tr className="bg-gray-50 font-semibold">
                <td className="px-4 py-3 text-sm text-gray-900">TOTAL REVENUE</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(revenue.totalRevenue)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{revenue.customOrderCount + revenue.directSalesCount + revenue.onlineOrderCount}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">100.0%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* COGS Breakdown */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Cost of Goods Sold (COGS)</h2>
        </div>
        <div className="p-6">
          <table className="min-w-full divide-y divide-gray-200">
            <thead>
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cost Item</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Amount (RWF)</th>
                <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">% of COGS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Raw Materials</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(costOfGoodsSold.rawMaterialCosts)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">{formatPercent(costOfGoodsSold.rawMaterialPercentage)}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Direct Labor ({costOfGoodsSold.numberOfProductionWorkers} workers)</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(costOfGoodsSold.directLaborCosts)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">{formatPercent(costOfGoodsSold.directLaborPercentage)}</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Production Supplies</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(costOfGoodsSold.productionSupplies)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">-</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Machinery Maintenance</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(costOfGoodsSold.machineryMaintenance)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">-</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Electricity</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(costOfGoodsSold.electricity)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">-</td>
              </tr>
              <tr>
                <td className="px-4 py-3 text-sm text-gray-900">Water</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(costOfGoodsSold.water)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-600">-</td>
              </tr>
              <tr className="bg-red-50 font-semibold">
                <td className="px-4 py-3 text-sm text-gray-900">TOTAL COGS</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">{formatCurrency(costOfGoodsSold.totalCOGS)}</td>
                <td className="px-4 py-3 text-sm text-right text-gray-900">100.0%</td>
              </tr>
            </tbody>
          </table>

          {/* Gross Profit Highlight */}
          <div className="mt-6 bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-lg font-semibold text-gray-900">Gross Profit</span>
              <span className="text-2xl font-bold text-blue-600">{formatCurrency(statement.grossProfit)} RWF</span>
            </div>
            <p className="text-sm text-gray-600 mt-1">Gross Profit Margin: {formatPercent(statement.grossProfitMargin)}</p>
          </div>
        </div>
      </div>

      {/* Operating Expenses */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Operating Expenses</h2>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {/* Personnel Expenses */}
            {(operatingExpenses.salariesAndWages > 0 || operatingExpenses.employeeBenefits > 0 || operatingExpenses.training > 0) && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Personnel Expenses</h3>
                <div className="pl-4 space-y-1">
                  {operatingExpenses.salariesAndWages > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Salaries & Wages</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.salariesAndWages)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.employeeBenefits > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Employee Benefits</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.employeeBenefits)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.training > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Training</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.training)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.totalPersonnelExpenses > 0 && (
                    <div className="flex justify-between text-sm font-semibold border-t pt-1">
                      <span className="text-gray-700">Subtotal Personnel</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.totalPersonnelExpenses)} RWF</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Administrative Expenses */}
            {(operatingExpenses.rent > 0 || operatingExpenses.officeSupplies > 0 || 
              operatingExpenses.internetAndPhone > 0 || operatingExpenses.legalAndLicenses > 0 || 
              operatingExpenses.insurance > 0 || operatingExpenses.accountingFees > 0) && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Administrative Expenses</h3>
                <div className="pl-4 space-y-1">
                  {operatingExpenses.rent > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Rent</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.rent)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.officeSupplies > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Office Supplies</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.officeSupplies)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.internetAndPhone > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Internet & Phone</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.internetAndPhone)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.legalAndLicenses > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Legal & Licenses</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.legalAndLicenses)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.insurance > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Insurance</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.insurance)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.accountingFees > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Accounting Fees</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.accountingFees)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.totalAdministrativeExpenses > 0 && (
                    <div className="flex justify-between text-sm font-semibold border-t pt-1">
                      <span className="text-gray-700">Subtotal Administrative</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.totalAdministrativeExpenses)} RWF</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Selling & Marketing */}
            {(operatingExpenses.marketing > 0 || operatingExpenses.fuelAndTransport > 0) && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Selling & Marketing</h3>
                <div className="pl-4 space-y-1">
                  {operatingExpenses.marketing > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Marketing</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.marketing)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.fuelAndTransport > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Fuel & Transport</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.fuelAndTransport)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.totalSellingExpenses > 0 && (
                    <div className="flex justify-between text-sm font-semibold border-t pt-1">
                      <span className="text-gray-700">Subtotal Selling</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.totalSellingExpenses)} RWF</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Other Expenses */}
            {(operatingExpenses.equipmentPurchase > 0 || operatingExpenses.equipmentRepair > 0 || 
              operatingExpenses.buildingMaintenance > 0 || operatingExpenses.taxes > 0 || 
              operatingExpenses.bankCharges > 0 || operatingExpenses.miscellaneous > 0 || 
              operatingExpenses.emergency > 0) && (
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-2">Other Operating Expenses</h3>
                <div className="pl-4 space-y-1">
                  {operatingExpenses.equipmentPurchase > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Equipment Purchase</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.equipmentPurchase)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.equipmentRepair > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Equipment Repair</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.equipmentRepair)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.buildingMaintenance > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Building Maintenance</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.buildingMaintenance)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.taxes > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Taxes</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.taxes)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.bankCharges > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Bank Charges</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.bankCharges)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.miscellaneous > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Miscellaneous</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.miscellaneous)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.emergency > 0 && (
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Emergency</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.emergency)} RWF</span>
                    </div>
                  )}
                  {operatingExpenses.totalOtherExpenses > 0 && (
                    <div className="flex justify-between text-sm font-semibold border-t pt-1">
                      <span className="text-gray-700">Subtotal Other</span>
                      <span className="text-gray-900">{formatCurrency(operatingExpenses.totalOtherExpenses)} RWF</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Show expensesByCategory if available (like Cash Flow does) */}
            {operatingExpenses.expensesByCategory && Object.keys(operatingExpenses.expensesByCategory).length > 0 && (
              <div className="mt-6">
                <h3 className="text-sm font-semibold text-gray-700 mb-3">All Expenses by Category</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {Object.entries(operatingExpenses.expensesByCategory)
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

            {/* Total Operating Expenses */}
            <div className="bg-yellow-50 p-4 rounded-lg">
              <div className="flex items-center justify-between">
                <span className="text-lg font-semibold text-gray-900">Total Operating Expenses</span>
                <span className="text-2xl font-bold text-yellow-600">{formatCurrency(operatingExpenses.totalOperatingExpenses)} RWF</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Net Profit */}
      <div className={`rounded-lg shadow mb-8 ${statement.netProfit >= 0 ? 'bg-green-50' : 'bg-red-50'}`}>
        <div className="px-6 py-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">NET PROFIT</h2>
              <p className="text-sm text-gray-600 mt-1">After all expenses</p>
            </div>
            <div className="text-right">
              <p className={`text-4xl font-bold ${statement.netProfit >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {formatCurrency(statement.netProfit)} RWF
              </p>
              <p className="text-lg text-gray-700 mt-1">Margin: {formatPercent(statement.netProfitMargin)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Insights & Recommendations */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Key Insights</h2>
          </div>
          <div className="p-6">
            <ul className="space-y-3">
              {statement.insights.map((insight, idx) => (
                <li key={idx} className="flex items-start">
                  <span className="text-blue-500 mr-2">•</span>
                  <span className="text-sm text-gray-700">{insight}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Recommendations</h2>
          </div>
          <div className="p-6">
            <ul className="space-y-3">
              {statement.recommendations.map((rec, idx) => (
                <li key={idx} className="flex items-start">
                  <span className="text-green-500 mr-2">•</span>
                  <span className="text-sm text-gray-700">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfitLossStatementPage;