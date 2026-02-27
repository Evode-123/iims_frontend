import React, { useState, useEffect } from 'react';
import { 
  DollarSign, Calendar, CheckCircle, XCircle, AlertCircle, Users, TrendingUp,
  Plus, Eye, X, Loader, Search, CreditCard, Download, Filter, 
  Calendar as CalendarIcon, User, Building, Clock, FileText, Zap
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import payrollApiService from '../../services/payrollApiService';

const PayrollManagement = () => {
  const { token } = useAuth();
  
  // State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [processing, setProcessing] = useState(false);

  // Data
  const [payrolls, setPayrolls] = useState([]);
  const [filteredPayrolls, setFilteredPayrolls] = useState([]);
  const [selectedPayroll, setSelectedPayroll] = useState(null);

  // Period selection
  const currentDate = new Date();
  const [selectedYear, setSelectedYear] = useState(currentDate.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(currentDate.getMonth() + 1);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [showFilters, setShowFilters] = useState(false);

  // Modals
  const [showGenerateModal, setShowGenerateModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showBulkPaymentModal, setShowBulkPaymentModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Generate form
  const [generateMode, setGenerateMode] = useState('ALL');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');

  // Payment form
  const [paymentMethod, setPaymentMethod] = useState('BANK_TRANSFER');
  const [paymentNotes, setPaymentNotes] = useState('');

  // Bulk selection - ENHANCED
  const [bulkSelection, setBulkSelection] = useState([]);
  const [bulkPaymentMethod, setBulkPaymentMethod] = useState('BANK_TRANSFER');
  const [bulkPaymentNotes, setBulkPaymentNotes] = useState('');
  const [quickSelectMode, setQuickSelectMode] = useState('');

  // Statistics
  const [statistics, setStatistics] = useState({
    totalEmployees: 0,
    totalGross: 0,
    totalNet: 0,
    totalDeductions: 0,
    totalPenalties: 0,
    totalBonuses: 0,
    paidCount: 0,
    pendingCount: 0,
    paidAmount: 0,
    pendingAmount: 0
  });

  useEffect(() => {
    fetchPayrolls();
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    applyFilters();
  }, [searchTerm, statusFilter, departmentFilter, payrolls]);

  useEffect(() => {
    calculateStatistics();
  }, [filteredPayrolls]);

  const fetchPayrolls = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await payrollApiService.getPayrollsForMonth(token, selectedYear, selectedMonth);
      setPayrolls(data);
      setFilteredPayrolls(data);
    } catch (err) {
      setError('Failed to fetch payrolls: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...payrolls];

    if (searchTerm) {
      const search = searchTerm.toLowerCase();
      result = result.filter(p =>
        p.employee.firstName?.toLowerCase().includes(search) ||
        p.employee.lastName?.toLowerCase().includes(search) ||
        p.employee.employeeNumber?.toLowerCase().includes(search) ||
        p.payrollNumber?.toLowerCase().includes(search)
      );
    }

    if (statusFilter !== 'ALL') {
      result = result.filter(p => 
        statusFilter === 'PAID' ? (p.paymentStatus === 'PAID') : (p.paymentStatus === 'PENDING')
      );
    }

    if (departmentFilter !== 'ALL') {
      result = result.filter(p => p.employee.department === departmentFilter);
    }

    setFilteredPayrolls(result);
  };

  const calculateStatistics = () => {
    const paidPayrolls = filteredPayrolls.filter(p => p.paymentStatus === 'PAID');
    const pendingPayrolls = filteredPayrolls.filter(p => p.paymentStatus === 'PENDING');

    const stats = {
      totalEmployees: filteredPayrolls.length,
      totalGross: filteredPayrolls.reduce((sum, p) => sum + parseFloat(p.grossSalary || 0), 0),
      totalNet: filteredPayrolls.reduce((sum, p) => sum + parseFloat(p.finalPayableAmount || 0), 0),
      totalDeductions: filteredPayrolls.reduce((sum, p) => sum + parseFloat(p.totalDeductions || 0), 0),
      totalPenalties: filteredPayrolls.reduce((sum, p) => sum + parseFloat(p.totalPenalties || 0), 0),
      totalBonuses: filteredPayrolls.reduce((sum, p) => sum + parseFloat(p.performanceBonus || 0), 0),
      paidCount: paidPayrolls.length,
      pendingCount: pendingPayrolls.length,
      paidAmount: paidPayrolls.reduce((sum, p) => sum + parseFloat(p.finalPayableAmount || 0), 0),
      pendingAmount: pendingPayrolls.reduce((sum, p) => sum + parseFloat(p.finalPayableAmount || 0), 0)
    };
    setStatistics(stats);
  };

  const handleGeneratePayroll = async () => {
    setError('');
    setSuccess('');
    setProcessing(true);

    try {
      if (generateMode === 'ALL') {
        await payrollApiService.generatePayrollForAllEmployees(token, selectedYear, selectedMonth);
        setSuccess('✓ Payroll generated for all active employees!');
      } else {
        if (!selectedEmployeeId) {
          throw new Error('Please enter an employee ID');
        }
        await payrollApiService.generatePayrollForEmployee(token, parseInt(selectedEmployeeId), selectedYear, selectedMonth);
        setSuccess('✓ Payroll generated successfully!');
      }
      
      setShowGenerateModal(false);
      setGenerateMode('ALL');
      setSelectedEmployeeId('');
      fetchPayrolls();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleProcessPayment = async () => {
    setError('');
    setSuccess('');
    setProcessing(true);

    try {
      await payrollApiService.processPayment(token, selectedPayroll.id, paymentMethod, paymentNotes);
      setSuccess('✓ Payment processed successfully!');
      setShowPaymentModal(false);
      setSelectedPayroll(null);
      setPaymentMethod('BANK_TRANSFER');
      setPaymentNotes('');
      fetchPayrolls();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // ENHANCED: Simplified bulk payment handler
  const handleBulkPayment = async () => {
    if (bulkSelection.length === 0) {
      setError('Please select at least one payroll');
      return;
    }

    setError('');
    setSuccess('');
    setProcessing(true);

    try {
      await payrollApiService.processBulkPayment(token, bulkSelection, bulkPaymentMethod, bulkPaymentNotes);
      setSuccess(`✓ Successfully processed payment for ${bulkSelection.length} employee(s)!`);
      setShowBulkPaymentModal(false);
      setBulkSelection([]);
      setBulkPaymentMethod('BANK_TRANSFER');
      setBulkPaymentNotes('');
      fetchPayrolls();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // ENHANCED: Quick bulk payment without modal
  const handleQuickBulkPayment = async (paymentMethod) => {
    const pendingPayrolls = filteredPayrolls.filter(p => p.paymentStatus === 'PENDING');
    
    if (pendingPayrolls.length === 0) {
      setError('No pending payrolls to process');
      return;
    }

    const confirmed = window.confirm(
      `Process payment for ${pendingPayrolls.length} employee(s) via ${paymentMethod.replace('_', ' ')}?\n\n` +
      `Total Amount: ${formatCurrency(pendingPayrolls.reduce((sum, p) => sum + parseFloat(p.finalPayableAmount || 0), 0))} RWF`
    );

    if (!confirmed) return;

    setProcessing(true);
    setError('');
    setSuccess('');

    try {
      const payrollIds = pendingPayrolls.map(p => p.id);
      await payrollApiService.processBulkPayment(token, payrollIds, paymentMethod);
      setSuccess(`✓ Successfully processed payment for ${payrollIds.length} employee(s)!`);
      fetchPayrolls();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // ENHANCED: Quick select by department
  const handleQuickSelectByDepartment = (department) => {
    const pendingInDept = filteredPayrolls
      .filter(p => p.paymentStatus === 'PENDING' && p.employee.department === department)
      .map(p => p.id);
    setBulkSelection(pendingInDept);
    setQuickSelectMode(department);
  };

  const toggleBulkSelection = (payrollId) => {
    setBulkSelection(prev =>
      prev.includes(payrollId)
        ? prev.filter(id => id !== payrollId)
        : [...prev, payrollId]
    );
  };

  const selectAllPending = () => {
    const pendingIds = filteredPayrolls
      .filter(p => p.paymentStatus === 'PENDING')
      .map(p => p.id);
    setBulkSelection(pendingIds);
    setQuickSelectMode('ALL');
  };

  const clearSelection = () => {
    setBulkSelection([]);
    setQuickSelectMode('');
  };

  const openPaymentModal = (payroll) => {
    setSelectedPayroll(payroll);
    setPaymentMethod('BANK_TRANSFER');
    setPaymentNotes('');
    setShowPaymentModal(true);
  };

  const openDetailsModal = (payroll) => {
    setSelectedPayroll(payroll);
    setShowDetailsModal(true);
  };

  const getStatusColor = (paymentStatus) => {
    return paymentStatus === 'PAID'
      ? 'bg-green-100 text-green-800 border-green-200'
      : 'bg-yellow-100 text-yellow-800 border-yellow-200';
  };

  const formatCurrency = (amount) => {
    return parseFloat(amount || 0).toLocaleString();
  };

  const getMonthName = (month) => {
    const months = ['January', 'February', 'March', 'April', 'May', 'June',
                   'July', 'August', 'September', 'October', 'November', 'December'];
    return months[month - 1];
  };

  const getDepartmentName = (dept) => {
    return dept?.replace(/_/g, ' ') || 'N/A';
  };

  // Get unique departments from current payrolls
  const getUniqueDepartments = () => {
    const depts = new Set(filteredPayrolls
      .filter(p => p.paymentStatus === 'PENDING')
      .map(p => p.employee.department));
    return Array.from(depts);
  };

  // Calculate selected amount
  const getSelectedAmount = () => {
    return filteredPayrolls
      .filter(p => bulkSelection.includes(p.id))
      .reduce((sum, p) => sum + parseFloat(p.finalPayableAmount || 0), 0);
  };

  if (loading && payrolls.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-12 h-12 text-green-600 animate-spin" />
      </div>
    );
  }

  const pendingPayrolls = filteredPayrolls.filter(p => p.paymentStatus === 'PENDING');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Payroll Management</h1>
          <p className="text-gray-600 mt-1">Generate and process employee payroll</p>
        </div>
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={() => setShowGenerateModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 shadow-md transition-colors"
          >
            <Plus className="w-5 h-5" />
            Generate Payroll
          </button>
        </div>
      </div>

      {/* Messages */}
      {success && (
        <div className="p-4 bg-green-50 border-2 border-green-200 text-green-700 rounded-lg flex items-start gap-3 animate-fade-in">
          <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{success}</span>
          <button onClick={() => setSuccess('')} className="hover:bg-green-100 rounded p-1">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border-2 border-red-200 text-red-700 rounded-lg flex items-start gap-3 animate-fade-in">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} className="hover:bg-red-100 rounded p-1">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Period Selector */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-gray-500" />
            <label className="text-sm font-medium text-gray-700">Pay Period:</label>
          </div>
          
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map(month => (
              <option key={month} value={month}>
                {getMonthName(month)}
              </option>
            ))}
          </select>

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
          >
            {Array.from({ length: 5 }, (_, i) => currentDate.getFullYear() - i).map(year => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>

          <button
            onClick={() => {
              setSelectedYear(currentDate.getFullYear());
              setSelectedMonth(currentDate.getMonth() + 1);
            }}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Current Month
          </button>
        </div>
      </div>

      {/* Enhanced Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600">Total Employees</p>
              <p className="text-2xl font-bold text-gray-800">{statistics.totalEmployees}</p>
              <p className="text-xs text-gray-500 mt-1">
                {statistics.paidCount} paid • {statistics.pendingCount} pending
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600">Paid</p>
              <p className="text-xl font-bold text-gray-800">{formatCurrency(statistics.paidAmount)}</p>
              <p className="text-xs text-gray-500 mt-1">RWF • {statistics.paidCount} employees</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-yellow-100 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-xl font-bold text-gray-800">{formatCurrency(statistics.pendingAmount)}</p>
              <p className="text-xs text-gray-500 mt-1">RWF • {statistics.pendingCount} employees</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-gray-600">Total Payable</p>
              <p className="text-xl font-bold text-gray-800">{formatCurrency(statistics.totalNet)}</p>
              <p className="text-xs text-gray-500 mt-1">RWF • Net amount</p>
            </div>
          </div>
        </div>
      </div>

      {/* ENHANCED: Quick Bulk Payment Actions */}
      {pendingPayrolls.length > 0 && (
        <div className="bg-gradient-to-r from-blue-50 to-green-50 rounded-xl shadow-sm border-2 border-blue-200 p-6">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h3 className="font-bold text-gray-800 text-lg">Quick Bulk Payment</h3>
                <p className="text-sm text-gray-600">
                  {pendingPayrolls.length} pending • {formatCurrency(statistics.pendingAmount)} RWF total
                </p>
              </div>
            </div>

            <div className="flex gap-3 flex-wrap">
              <button
                onClick={() => handleQuickBulkPayment('BANK_TRANSFER')}
                disabled={processing}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-md"
              >
                <CreditCard className="w-4 h-4" />
                Pay All via Bank
              </button>
              
              <button
                onClick={() => handleQuickBulkPayment('MOBILE_MONEY')}
                disabled={processing}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors shadow-md"
              >
                <CreditCard className="w-4 h-4" />
                Pay All via Mobile Money
              </button>

              <button
                onClick={() => setShowBulkPaymentModal(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gray-700 text-white rounded-lg hover:bg-gray-800 transition-colors shadow-md"
              >
                <Filter className="w-4 h-4" />
                Custom Selection
              </button>
            </div>
          </div>

          {/* Department Quick Select */}
          {getUniqueDepartments().length > 1 && (
            <div className="mt-4 pt-4 border-t border-blue-200">
              <p className="text-sm font-medium text-gray-700 mb-2">Pay by Department:</p>
              <div className="flex gap-2 flex-wrap">
                {getUniqueDepartments().map(dept => {
                  const deptPending = pendingPayrolls.filter(p => p.employee.department === dept);
                  const deptAmount = deptPending.reduce((sum, p) => sum + parseFloat(p.finalPayableAmount || 0), 0);
                  
                  return (
                    <button
                      key={dept}
                      onClick={() => {
                        const ids = deptPending.map(p => p.id);
                        setBulkSelection(ids);
                        setShowBulkPaymentModal(true);
                      }}
                      className="px-3 py-1.5 bg-white border-2 border-blue-300 text-gray-700 rounded-lg hover:bg-blue-50 text-sm transition-colors"
                    >
                      <Building className="w-3 h-3 inline mr-1" />
                      {getDepartmentName(dept)} ({deptPending.length})
                      <span className="text-xs text-gray-500 ml-1">
                        • {formatCurrency(deptAmount)} RWF
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Selection Summary Bar */}
      {bulkSelection.length > 0 && (
        <div className="bg-blue-600 text-white rounded-xl shadow-lg p-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <CheckCircle className="w-6 h-6" />
            <div>
              <p className="font-bold">{bulkSelection.length} employees selected</p>
              <p className="text-sm text-blue-100">
                Total: {formatCurrency(getSelectedAmount())} RWF
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowBulkPaymentModal(true)}
              className="px-4 py-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50 font-medium transition-colors"
            >
              Process Payment
            </button>
            <button
              onClick={clearSelection}
              className="px-4 py-2 bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-4 flex items-center justify-between border-b border-gray-200">
          <h3 className="font-semibold text-gray-800">Filters</h3>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
          >
            <Filter className="w-4 h-4" />
            {showFilters ? 'Hide' : 'Show'} Filters
          </button>
        </div>
        
        {showFilters && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
            >
              <option value="ALL">All Status</option>
              <option value="PAID">Paid</option>
              <option value="PENDING">Pending</option>
            </select>

            <select
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 outline-none"
            >
              <option value="ALL">All Departments</option>
              <option value="PRODUCTION">Production</option>
              <option value="STOCK_MANAGEMENT">Stock Management</option>
              <option value="ACCOUNTING">Accounting</option>
              <option value="ADMINISTRATION">Administration</option>
              <option value="MAINTENANCE">Maintenance</option>
              <option value="SECURITY">Security</option>
            </select>
          </div>
        )}
      </div>

      {/* Payroll Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={bulkSelection.length === pendingPayrolls.length && pendingPayrolls.length > 0}
                    onChange={(e) => {
                      if (e.target.checked) {
                        selectAllPending();
                      } else {
                        clearSelection();
                      }
                    }}
                    className="w-4 h-4 text-green-600 rounded focus:ring-2 focus:ring-green-500"
                  />
                </th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Employee</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Department</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Gross Salary</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Deductions</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Net Payable</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredPayrolls.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <FileText className="w-12 h-12 text-gray-300" />
                      <p className="text-gray-500">No payroll records found for {getMonthName(selectedMonth)} {selectedYear}</p>
                      <button
                        onClick={() => setShowGenerateModal(true)}
                        className="mt-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                      >
                        Generate Payroll
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredPayrolls.map((payroll) => (
                  <tr 
                    key={payroll.id} 
                    className={`hover:bg-gray-50 transition-colors ${
                      bulkSelection.includes(payroll.id) ? 'bg-blue-50' : ''
                    }`}
                  >
                    <td className="px-4 py-3">
                      {payroll.paymentStatus === 'PENDING' && (
                        <input
                          type="checkbox"
                          checked={bulkSelection.includes(payroll.id)}
                          onChange={() => toggleBulkSelection(payroll.id)}
                          className="w-4 h-4 text-green-600 rounded focus:ring-2 focus:ring-green-500"
                        />
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <div className="font-medium text-gray-800">
                          {payroll.employee.firstName} {payroll.employee.lastName}
                        </div>
                        <div className="text-sm text-gray-500">{payroll.employee.employeeNumber}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600">
                        {getDepartmentName(payroll.employee.department)}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-gray-800">
                        {formatCurrency(payroll.grossSalary)} RWF
                      </div>
                      {parseFloat(payroll.performanceBonus || 0) > 0 && (
                        <div className="text-xs text-green-600">
                          +{formatCurrency(payroll.performanceBonus)} bonus
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-red-600">
                        -{formatCurrency(payroll.totalDeductions || 0)} RWF
                      </div>
                      {parseFloat(payroll.totalPenalties || 0) > 0 && (
                        <div className="text-xs text-red-700">
                          -{formatCurrency(payroll.totalPenalties)} penalties
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-green-600">
                        {formatCurrency(payroll.finalPayableAmount)} RWF
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${getStatusColor(payroll.paymentStatus)}`}>
                        {payroll.paymentStatus}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openDetailsModal(payroll)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {payroll.paymentStatus === 'PENDING' && (
                          <button
                            onClick={() => openPaymentModal(payroll)}
                            className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm transition-colors"
                          >
                            Pay
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Generate Modal */}
      {showGenerateModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h2 className="text-2xl font-bold text-gray-800">Generate Payroll</h2>
              <button 
                onClick={() => setShowGenerateModal(false)}
                className="hover:bg-gray-100 rounded-lg p-1 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Generate For</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                    <input
                      type="radio"
                      value="ALL"
                      checked={generateMode === 'ALL'}
                      onChange={(e) => setGenerateMode(e.target.value)}
                      className="w-4 h-4 text-green-600"
                    />
                    <div>
                      <div className="font-medium">All Active Employees</div>
                      <div className="text-xs text-gray-500">Generate payroll for all active employees</div>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                    <input
                      type="radio"
                      value="SINGLE"
                      checked={generateMode === 'SINGLE'}
                      onChange={(e) => setGenerateMode(e.target.value)}
                      className="w-4 h-4 text-green-600"
                    />
                    <div>
                      <div className="font-medium">Single Employee</div>
                      <div className="text-xs text-gray-500">Generate for a specific employee</div>
                    </div>
                  </label>
                </div>
              </div>

              {generateMode === 'SINGLE' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Employee ID</label>
                  <input
                    type="number"
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    placeholder="Enter Employee ID"
                    className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  />
                </div>
              )}
            </div>

            <div className="flex gap-3 p-6 border-t">
              <button
                onClick={() => setShowGenerateModal(false)}
                className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleGeneratePayroll}
                disabled={processing}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
              >
                {processing ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader className="w-4 h-4 animate-spin" />
                    Generating...
                  </span>
                ) : (
                  'Generate'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPaymentModal && selectedPayroll && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-lg w-full">
            <div className="p-6 border-b flex items-center justify-between">
              <h2 className="text-2xl font-bold">Process Payment</h2>
              <button 
                onClick={() => setShowPaymentModal(false)}
                className="hover:bg-gray-100 rounded-lg p-1 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <User className="w-5 h-5 text-blue-600 mt-0.5" />
                  <div className="flex-1">
                    <p className="font-semibold text-gray-800">
                      {selectedPayroll.employee.firstName} {selectedPayroll.employee.lastName}
                    </p>
                    <p className="text-sm text-gray-600">{selectedPayroll.employee.employeeNumber}</p>
                    <p className="text-sm text-gray-600">{getDepartmentName(selectedPayroll.employee.department)}</p>
                  </div>
                </div>
                <div className="mt-3 pt-3 border-t border-blue-200">
                  <p className="text-sm text-gray-600">Amount to Pay</p>
                  <p className="text-2xl font-bold text-green-600">
                    {formatCurrency(selectedPayroll.finalPayableAmount)} RWF
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                >
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CASH">Cash</option>
                  <option value="MOBILE_MONEY">Mobile Money</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Notes <span className="text-gray-400">(Optional)</span>
                </label>
                <textarea
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  placeholder="Add any notes about this payment..."
                  rows="3"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t">
              <button
                onClick={() => setShowPaymentModal(false)}
                className="flex-1 px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleProcessPayment}
                disabled={processing}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
              >
                {processing ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader className="w-4 h-4 animate-spin" />
                    Processing...
                  </span>
                ) : (
                  'Process Payment'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ENHANCED Bulk Payment Modal */}
      {showBulkPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b flex items-center justify-between z-10">
              <h2 className="text-2xl font-bold">Bulk Payment</h2>
              <button 
                onClick={() => setShowBulkPaymentModal(false)}
                className="hover:bg-gray-100 rounded-lg p-1 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Summary Card */}
              <div className="bg-gradient-to-r from-blue-50 to-green-50 border-2 border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Selected Employees</p>
                    <p className="text-3xl font-bold text-gray-800">{bulkSelection.length}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Total Amount</p>
                    <p className="text-3xl font-bold text-green-600">
                      {formatCurrency(getSelectedAmount())} RWF
                    </p>
                  </div>
                </div>
              </div>

              {/* Quick Selection Tools */}
              <div className="border-2 border-gray-200 rounded-lg p-4">
                <p className="text-sm font-medium text-gray-700 mb-3">Quick Selection</p>
                <div className="flex gap-2 flex-wrap">
                  <button
                    onClick={selectAllPending}
                    className="px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm transition-colors"
                  >
                    Select All Pending
                  </button>
                  <button
                    onClick={clearSelection}
                    className="px-3 py-1.5 bg-gray-600 text-white rounded-lg hover:bg-gray-700 text-sm transition-colors"
                  >
                    Clear Selection
                  </button>
                  {getUniqueDepartments().map(dept => (
                    <button
                      key={dept}
                      onClick={() => handleQuickSelectByDepartment(dept)}
                      className="px-3 py-1.5 bg-white border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 text-sm transition-colors"
                    >
                      {getDepartmentName(dept)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Selected Employees List */}
              <div className="border-2 border-gray-200 rounded-lg max-h-64 overflow-y-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 sticky top-0">
                    <tr>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Employee</th>
                      <th className="px-4 py-2 text-left text-xs font-semibold text-gray-600">Department</th>
                      <th className="px-4 py-2 text-right text-xs font-semibold text-gray-600">Amount</th>
                      <th className="px-4 py-2"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {filteredPayrolls
                      .filter(p => bulkSelection.includes(p.id))
                      .map(payroll => (
                        <tr key={payroll.id} className="hover:bg-gray-50">
                          <td className="px-4 py-2">
                            <div className="text-sm font-medium text-gray-800">
                              {payroll.employee.firstName} {payroll.employee.lastName}
                            </div>
                            <div className="text-xs text-gray-500">
                              {payroll.employee.employeeNumber}
                            </div>
                          </td>
                          <td className="px-4 py-2 text-sm text-gray-600">
                            {getDepartmentName(payroll.employee.department)}
                          </td>
                          <td className="px-4 py-2 text-sm font-semibold text-right text-green-600">
                            {formatCurrency(payroll.finalPayableAmount)} RWF
                          </td>
                          <td className="px-4 py-2">
                            <button
                              onClick={() => toggleBulkSelection(payroll.id)}
                              className="text-red-600 hover:bg-red-50 p-1 rounded transition-colors"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Payment Method</label>
                <select
                  value={bulkPaymentMethod}
                  onChange={(e) => setBulkPaymentMethod(e.target.value)}
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                >
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CASH">Cash</option>
                  <option value="MOBILE_MONEY">Mobile Money</option>
                  <option value="CHEQUE">Cheque</option>
                </select>
              </div>

              {/* Bulk Payment Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Payment Notes <span className="text-gray-400">(Optional)</span>
                </label>
                <textarea
                  value={bulkPaymentNotes}
                  onChange={(e) => setBulkPaymentNotes(e.target.value)}
                  placeholder="Add notes for this bulk payment..."
                  rows="3"
                  className="w-full px-4 py-2 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none resize-none"
                />
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t bg-gray-50">
              <button
                onClick={() => setShowBulkPaymentModal(false)}
                className="flex-1 px-6 py-3 border-2 border-gray-300 bg-white rounded-lg hover:bg-gray-50 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleBulkPayment}
                disabled={processing || bulkSelection.length === 0}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors"
              >
                {processing ? (
                  <span className="flex items-center justify-center gap-2">
                    <Loader className="w-4 h-4 animate-spin" />
                    Processing...
                  </span>
                ) : (
                  `Process ${bulkSelection.length} Payment(s)`
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Details Modal - ENHANCED */}
      {showDetailsModal && selectedPayroll && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white p-6 border-b flex items-center justify-between z-10">
              <div>
                <h2 className="text-2xl font-bold">Payroll Details</h2>
                <p className="text-sm text-gray-500 mt-1">{selectedPayroll.payrollNumber}</p>
              </div>
              <button 
                onClick={() => setShowDetailsModal(false)}
                className="hover:bg-gray-100 rounded-lg p-1 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Employee Info */}
              <div className="bg-gradient-to-r from-green-50 to-blue-50 border-2 border-green-200 rounded-lg p-6">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-2xl font-bold text-gray-800">
                      {selectedPayroll.employee.firstName} {selectedPayroll.employee.lastName}
                    </h3>
                    <p className="text-gray-600 mt-1">{selectedPayroll.employee.employeeNumber}</p>
                    <p className="text-gray-600">{getDepartmentName(selectedPayroll.employee.department)}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-600">Pay Period</p>
                    <p className="text-lg font-bold text-gray-800">
                      {getMonthName(selectedPayroll.payPeriodMonth)} {selectedPayroll.payPeriodYear}
                    </p>
                  </div>
                </div>
              </div>

              {/* Attendance Summary */}
              <div>
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <CalendarIcon className="w-5 h-5" />
                  Attendance Summary
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-4">
                    <p className="text-xs text-gray-600 mb-1">Working Days</p>
                    <p className="text-3xl font-bold text-blue-600">{selectedPayroll.totalWorkingDays}</p>
                  </div>
                  <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
                    <p className="text-xs text-gray-600 mb-1">Present</p>
                    <p className="text-3xl font-bold text-green-600">{selectedPayroll.daysPresent}</p>
                  </div>
                  <div className="bg-yellow-50 border-2 border-yellow-200 rounded-lg p-4">
                    <p className="text-xs text-gray-600 mb-1">Late</p>
                    <p className="text-3xl font-bold text-yellow-600">{selectedPayroll.daysLate}</p>
                  </div>
                  <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4">
                    <p className="text-xs text-gray-600 mb-1">Absent</p>
                    <p className="text-3xl font-bold text-red-600">{selectedPayroll.daysAbsent}</p>
                  </div>
                  <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
                    <p className="text-xs text-gray-600 mb-1">On Leave</p>
                    <p className="text-3xl font-bold text-purple-600">{selectedPayroll.daysOnLeave || 0}</p>
                  </div>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div>
                <h3 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <DollarSign className="w-5 h-5" />
                  Financial Breakdown
                </h3>
                <div className="border-2 border-gray-200 rounded-lg overflow-hidden">
                  <div className="bg-gray-50 px-4 py-3 border-b-2 border-gray-200">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-gray-700">Gross Salary</span>
                      <span className="text-xl font-bold text-gray-800">
                        {formatCurrency(selectedPayroll.grossSalary)} RWF
                      </span>
                    </div>
                  </div>

                  {/* Deductions */}
                  <div className="px-4 py-2 bg-red-50">
                    <div className="flex justify-between text-sm text-red-700 py-1">
                      <span className="pl-4">Tax (10%)</span>
                      <span>-{formatCurrency(selectedPayroll.taxDeduction)} RWF</span>
                    </div>
                    <div className="flex justify-between text-sm text-red-700 py-1">
                      <span className="pl-4">Insurance (5%)</span>
                      <span>-{formatCurrency(selectedPayroll.insuranceDeduction)} RWF</span>
                    </div>
                    <div className="flex justify-between font-medium text-red-800 py-2 border-t border-red-200 mt-1">
                      <span>Total Deductions</span>
                      <span>-{formatCurrency(selectedPayroll.totalDeductions)} RWF</span>
                    </div>
                  </div>

                  {/* Net Salary */}
                  <div className="px-4 py-3 bg-blue-50 border-y-2 border-gray-200">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-gray-700">Net Salary (after deductions)</span>
                      <span className="text-lg font-bold text-blue-600">
                        {formatCurrency(selectedPayroll.netSalary)} RWF
                      </span>
                    </div>
                  </div>

                  {/* Adjustments */}
                  <div className="px-4 py-2">
                    {parseFloat(selectedPayroll.performanceBonus || 0) > 0 && (
                      <div className="flex justify-between text-green-600 py-2">
                        <span>+ Performance Bonus</span>
                        <span className="font-semibold">+{formatCurrency(selectedPayroll.performanceBonus)} RWF</span>
                      </div>
                    )}

                    {parseFloat(selectedPayroll.latePenalty || 0) > 0 && (
                      <div className="flex justify-between text-red-600 text-sm py-1">
                        <span>- Late Penalty ({selectedPayroll.daysLate} days)</span>
                        <span>-{formatCurrency(selectedPayroll.latePenalty)} RWF</span>
                      </div>
                    )}

                    {parseFloat(selectedPayroll.absentPenalty || 0) > 0 && (
                      <div className="flex justify-between text-red-600 text-sm py-1">
                        <span>- Absent Penalty ({selectedPayroll.daysAbsent} days)</span>
                        <span>-{formatCurrency(selectedPayroll.absentPenalty)} RWF</span>
                      </div>
                    )}
                  </div>

                  {/* Final Amount */}
                  <div className="bg-green-50 px-4 py-4 border-t-2 border-gray-200">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-lg text-gray-800">Final Payable Amount</span>
                      <span className="text-3xl font-bold text-green-600">
                        {formatCurrency(selectedPayroll.finalPayableAmount)} RWF
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Payment Information */}
              {selectedPayroll.paymentStatus === 'PAID' && (
                <div className="bg-green-50 border-2 border-green-200 rounded-lg p-4">
                  <h3 className="font-semibold text-green-800 mb-3 flex items-center gap-2">
                    <CheckCircle className="w-5 h-5" />
                    Payment Completed
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    {selectedPayroll.paymentDate && (
                      <div>
                        <span className="text-gray-600">Date:</span>
                        <span className="ml-2 font-medium text-gray-800">
                          {new Date(selectedPayroll.paymentDate).toLocaleDateString()}
                        </span>
                      </div>
                    )}
                    {selectedPayroll.paymentMethod && (
                      <div>
                        <span className="text-gray-600">Method:</span>
                        <span className="ml-2 font-medium text-gray-800">
                          {selectedPayroll.paymentMethod.replace(/_/g, ' ')}
                        </span>
                      </div>
                    )}
                    {selectedPayroll.paymentNotes && (
                      <div className="col-span-2">
                        <span className="text-gray-600">Notes:</span>
                        <p className="mt-1 text-gray-800">{selectedPayroll.paymentNotes}</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Audit Info */}
              {(selectedPayroll.generatedBy || selectedPayroll.processedBy) && (
                <div className="border-t-2 pt-4">
                  <h3 className="text-sm font-semibold text-gray-600 mb-2">Audit Trail</h3>
                  <div className="text-xs text-gray-500 space-y-1">
                    {selectedPayroll.generatedBy && (
                      <p>Generated by: {selectedPayroll.generatedBy.firstName} {selectedPayroll.generatedBy.lastName}</p>
                    )}
                    {selectedPayroll.processedBy && (
                      <p>Processed by: {selectedPayroll.processedBy.firstName} {selectedPayroll.processedBy.lastName}</p>
                    )}
                    {selectedPayroll.createdAt && (
                      <p>Created: {new Date(selectedPayroll.createdAt).toLocaleString()}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Action Button */}
            <div className="sticky bottom-0 bg-white p-6 border-t">
              {selectedPayroll.paymentStatus === 'PENDING' ? (
                <button
                  onClick={() => {
                    setShowDetailsModal(false);
                    openPaymentModal(selectedPayroll);
                  }}
                  className="w-full px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-colors"
                >
                  Process Payment
                </button>
              ) : (
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="w-full px-6 py-3 border-2 border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PayrollManagement;