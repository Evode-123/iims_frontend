import React, { useState, useEffect } from 'react';
import {
  Calendar, Clock, CheckCircle, XCircle, AlertCircle, Users, TrendingUp,
  Plus, Edit, Trash2, X, Loader, Search, Filter, Download, FileText,
  UserCheck, UserX, Coffee, Moon, Sun, Activity, BarChart3, ChevronDown,
  ChevronUp, Eye, ClipboardCheck, UserPlus, CalendarDays, Briefcase,
  LogIn, CalendarClock
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import employeeApiService from '../../services/employeeApiService';
import attendanceApiService from '../../services/attendanceApiService';

/* ─── Shared modal components ─── */
const ModalShell = ({ title, subtitle, onClose, disabled, children, footer }) => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}>
    <div style={{ position: 'absolute', inset: 0 }} onClick={!disabled ? onClose : undefined} />
    <div style={{ position: 'relative', width: '100%', maxWidth: '460px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', backgroundColor: '#fff', borderRadius: '1rem', boxShadow: '0 25px 60px rgba(0,0,0,0.25)', overflow: 'hidden' }}
      onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
        <div>
          <p className="font-bold text-sm text-gray-800">{title}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
        <button onClick={onClose} disabled={disabled}
          className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400 disabled:opacity-40">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3">{children}</div>
      {footer && <div className="px-5 py-4 border-t border-gray-100 shrink-0">{footer}</div>}
    </div>
  </div>
);

/* Wide variant for bulk modals */
const WideModalShell = ({ title, subtitle, onClose, disabled, children, footer }) => (
  <div style={{ position: 'fixed', inset: 0, zIndex: 9999, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem', backgroundColor: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}>
    <div style={{ position: 'absolute', inset: 0 }} onClick={!disabled ? onClose : undefined} />
    <div style={{ position: 'relative', width: '100%', maxWidth: '680px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', backgroundColor: '#fff', borderRadius: '1rem', boxShadow: '0 25px 60px rgba(0,0,0,0.25)', overflow: 'hidden' }}
      onClick={e => e.stopPropagation()}>
      <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
        <div>
          <p className="font-bold text-sm text-gray-800">{title}</p>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5">{subtitle}</p>}
        </div>
        <button onClick={onClose} disabled={disabled}
          className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400 disabled:opacity-40">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3">{children}</div>
      {footer && <div className="px-5 py-4 border-t border-gray-100 shrink-0">{footer}</div>}
    </div>
  </div>
);

const Field = ({ label, children }) => (
  <div className="flex flex-col gap-1">
    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">{label}</label>
    {children}
  </div>
);

const inputCls = 'w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent disabled:bg-gray-50 disabled:text-gray-400 transition-all';
const selectCls = inputCls;

const AttendanceManagement = () => {
  const { token, user } = useAuth();

  const canMarkAttendance = user?.role === 'ROLE_ADMIN' || user?.role === 'ROLE_RECEPTIONIST';
  const canApproveLeave   = user?.role === 'ROLE_ADMIN';

  const [activeTab, setActiveTab]             = useState('today');
  const [loading, setLoading]                 = useState(false);
  const [error, setError]                     = useState('');
  const [success, setSuccess]                 = useState('');
  const [employees, setEmployees]             = useState([]);
  const [todayAttendance, setTodayAttendance] = useState([]);
  const [pendingEmployees, setPendingEmployees] = useState([]);
  const [selectedDate, setSelectedDate]       = useState(new Date().toISOString().split('T')[0]);
  const [dateAttendance, setDateAttendance]   = useState([]);
  const [statistics, setStatistics]           = useState(null);

  const [searchTerm, setSearchTerm]           = useState('');
  const [statusFilter, setStatusFilter]       = useState('ALL');
  const [departmentFilter, setDepartmentFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter]         = useState('ALL');

  const [bulkMarkSearch, setBulkMarkSearch]         = useState('');
  const [bulkCheckOutSearch, setBulkCheckOutSearch] = useState('');

  const [showMarkModal, setShowMarkModal]               = useState(false);
  const [showBulkMarkModal, setShowBulkMarkModal]       = useState(false);
  const [showEditModal, setShowEditModal]               = useState(false);
  const [showLeaveModal, setShowLeaveModal]             = useState(false);
  const [showDetailsModal, setShowDetailsModal]         = useState(false);
  const [showCheckOutModal, setShowCheckOutModal]       = useState(false);
  const [showBulkCheckOutModal, setShowBulkCheckOutModal] = useState(false);
  // ── NEW modals ──
  const [showReturnModal, setShowReturnModal]           = useState(false);
  const [showExtendModal, setShowExtendModal]           = useState(false);

  const [selectedEmployee, setSelectedEmployee]         = useState(null);
  const [selectedAttendance, setSelectedAttendance]     = useState(null);
  const [processing, setProcessing]                     = useState(false);

  const [markForm, setMarkForm] = useState({
    employeeId: '', date: new Date().toISOString().split('T')[0],
    status: 'PRESENT', checkInTime: '', checkOutTime: '', shift: null, notes: ''
  });

  const [bulkSelection, setBulkSelection]     = useState([]);
  const [bulkStatus, setBulkStatus]           = useState('PRESENT');
  const [bulkCheckInTime, setBulkCheckInTime] = useState('');

  const [editForm, setEditForm] = useState({
    status: 'PRESENT', checkInTime: '', checkOutTime: '', notes: ''
  });

  const [leaveForm, setLeaveForm] = useState({
    employeeId: '', startDate: '', endDate: '', leaveType: 'ON_LEAVE', reason: ''
  });

  // ── NEW form states ──
  const [extendForm, setExtendForm] = useState({ newEndDate: '', reason: '' });

  const [checkOutForm, setCheckOutForm]                 = useState({ checkOutTime: '' });
  const [bulkCheckOutSelection, setBulkCheckOutSelection] = useState([]);
  const [bulkCheckOutTime, setBulkCheckOutTime]         = useState('');

  useEffect(() => {
    fetchEmployees();
    if (activeTab === 'today') { fetchTodayAttendance(); fetchPendingEmployees(); }
    else if (activeTab === 'statistics') { fetchStatistics(selectedDate); }
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'calendar' && selectedDate) fetchAttendanceByDate(selectedDate);
  }, [selectedDate, activeTab]);

  const fetchEmployees = async () => {
    try {
      // Use getAllEmployees so that ON_LEAVE employees also appear in the
      // Leave tab (for Return / Extend actions) and in the Approve Leave
      // dropdown (filtered to ACTIVE only inside the modal).
      const data = await employeeApiService.getAllEmployees(token);
      setEmployees(data);
    }
    catch (err) { console.error('Failed to fetch employees:', err); }
  };

  const fetchTodayAttendance = async () => {
    setLoading(true); setError('');
    try { const data = await attendanceApiService.getTodaysAttendance(token); setTodayAttendance(data); }
    catch (err) { setError('Failed to fetch today\'s attendance: ' + err.message); }
    finally { setLoading(false); }
  };

  const fetchPendingEmployees = async () => {
    try { const data = await attendanceApiService.getPendingToday(token); setPendingEmployees(data); }
    catch (err) { console.error('Failed to fetch pending employees:', err); }
  };

  const fetchAttendanceByDate = async (date) => {
    setLoading(true); setError('');
    try { const data = await attendanceApiService.getAttendanceByDate(token, date); setDateAttendance(data); }
    catch (err) { setError('Failed to fetch attendance: ' + err.message); }
    finally { setLoading(false); }
  };

  const fetchStatistics = async (date) => {
    setLoading(true); setError('');
    try { const data = await attendanceApiService.getStatistics(token, date); setStatistics(data); }
    catch (err) { setError('Failed to fetch statistics: ' + err.message); }
    finally { setLoading(false); }
  };

  const showMsg = (msg) => { setSuccess(msg); setTimeout(() => setSuccess(''), 3500); };

  const handleMarkAttendance = async (e) => {
    e?.preventDefault(); setError(''); setProcessing(true);
    try {
      await attendanceApiService.markAttendance(token, markForm);
      showMsg('✓ Attendance marked successfully!');
      setShowMarkModal(false); resetMarkForm();
      fetchTodayAttendance(); fetchPendingEmployees();
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  const handleBulkMark = async () => {
    if (bulkSelection.length === 0) { setError('Please select at least one employee'); return; }
    setError(''); setProcessing(true);
    try {
      const requests = bulkSelection.map(empId => {
        const emp = pendingEmployees.find(e => e.id === empId);
        return {
          employeeId: empId,
          date: new Date().toISOString().split('T')[0],
          status: bulkStatus,
          checkInTime: bulkCheckInTime || null,
          checkOutTime: null,
          shift: emp?.shift || null,
          notes: 'Bulk marked'
        };
      });
      await attendanceApiService.markBulkAttendance(token, requests);
      showMsg(`✓ Marked attendance for ${bulkSelection.length} employees!`);
      setShowBulkMarkModal(false); setBulkSelection([]); setBulkStatus('PRESENT');
      setBulkCheckInTime(''); setBulkMarkSearch('');
      fetchTodayAttendance(); fetchPendingEmployees();
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  const handleUpdateAttendance = async (e) => {
    e?.preventDefault(); setError(''); setProcessing(true);
    try {
      await attendanceApiService.updateAttendance(token, selectedAttendance.id, editForm);
      showMsg('✓ Attendance updated successfully!');
      setShowEditModal(false); setSelectedAttendance(null);
      if (activeTab === 'today') fetchTodayAttendance(); else fetchAttendanceByDate(selectedDate);
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  const handleApproveLeave = async (e) => {
    e?.preventDefault(); setError(''); setProcessing(true);
    try {
      await attendanceApiService.approveLeave(token, leaveForm);
      showMsg('✓ Leave approved successfully!');
      setShowLeaveModal(false); resetLeaveForm();
      fetchEmployees(); fetchTodayAttendance();
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  const handleCheckOut = async (e) => {
    e?.preventDefault(); setError(''); setProcessing(true);
    try {
      const updateData = {
        status: selectedAttendance.status,
        checkInTime: selectedAttendance.checkInTime,
        checkOutTime: checkOutForm.checkOutTime,
        notes: selectedAttendance.notes ? selectedAttendance.notes + '\n[Checked out]' : 'Checked out'
      };
      await attendanceApiService.updateAttendance(token, selectedAttendance.id, updateData);
      showMsg('✓ Check out recorded successfully!');
      setShowCheckOutModal(false); setSelectedAttendance(null); setCheckOutForm({ checkOutTime: '' });
      if (activeTab === 'today') fetchTodayAttendance(); else fetchAttendanceByDate(selectedDate);
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  const handleBulkCheckOut = async () => {
    if (bulkCheckOutSelection.length === 0) { setError('Please select at least one employee'); return; }
    if (!bulkCheckOutTime) { setError('Please enter checkout time'); return; }
    setError(''); setProcessing(true);
    try {
      const updatePromises = bulkCheckOutSelection.map(async (attendanceId) => {
        const attendance = todayAttendance.find(a => a.id === attendanceId);
        if (attendance) {
          return attendanceApiService.updateAttendance(token, attendanceId, {
            status: attendance.status, checkInTime: attendance.checkInTime,
            checkOutTime: bulkCheckOutTime,
            notes: attendance.notes ? attendance.notes + '\n[Bulk checked out]' : 'Bulk checked out'
          });
        }
      });
      await Promise.all(updatePromises);
      showMsg(`✓ Checked out ${bulkCheckOutSelection.length} employee(s) successfully!`);
      setShowBulkCheckOutModal(false); setBulkCheckOutSelection([]);
      setBulkCheckOutTime(''); setBulkCheckOutSearch('');
      fetchTodayAttendance();
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  // ══ NEW: Return from Leave ══════════════════════════════════════════════════
  const handleReturnFromLeave = async () => {
    if (!selectedEmployee) return;
    setError(''); setProcessing(true);
    try {
      await attendanceApiService.returnFromLeave(token, selectedEmployee.id);
      showMsg(`✓ ${selectedEmployee.firstName} ${selectedEmployee.lastName} marked as returned from leave. Any unused days have been refunded.`);
      setShowReturnModal(false); setSelectedEmployee(null);
      fetchEmployees(); fetchTodayAttendance();
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  // ══ NEW: Extend Leave ═══════════════════════════════════════════════════════
  const handleExtendLeave = async (e) => {
    e?.preventDefault();
    if (!extendForm.newEndDate) { setError('New end date is required'); return; }
    if (!extendForm.reason.trim()) { setError('Reason for extension is required'); return; }
    setError(''); setProcessing(true);
    try {
      await attendanceApiService.extendLeave(token, {
        employeeId: selectedEmployee.id,
        newEndDate: extendForm.newEndDate,
        reason: extendForm.reason
      });
      showMsg(`✓ Leave extended successfully for ${selectedEmployee.firstName} ${selectedEmployee.lastName}.`);
      setShowExtendModal(false); setSelectedEmployee(null);
      setExtendForm({ newEndDate: '', reason: '' });
      fetchEmployees();
    } catch (err) { setError(err.message); }
    finally { setProcessing(false); }
  };

  const resetMarkForm = () => setMarkForm({
    employeeId: '', date: new Date().toISOString().split('T')[0],
    status: 'PRESENT', checkInTime: '', checkOutTime: '', shift: null, notes: ''
  });

  const resetLeaveForm = () => setLeaveForm({
    employeeId: '', startDate: '', endDate: '', leaveType: 'ON_LEAVE', reason: ''
  });

  const openMarkModal = (employee) => {
    setSelectedEmployee(employee);
    setMarkForm(f => ({ ...f, employeeId: employee.id, shift: employee.shift || null }));
    setShowMarkModal(true);
  };

  const openEditModal = (attendance) => {
    setSelectedAttendance(attendance);
    setEditForm({ status: attendance.status, checkInTime: attendance.checkInTime || '',
      checkOutTime: attendance.checkOutTime || '', notes: attendance.notes || '' });
    setShowEditModal(true);
  };

  const openLeaveModal = (employee = null) => {
    if (employee) setLeaveForm(f => ({ ...f, employeeId: employee.id }));
    setShowLeaveModal(true);
  };

  const openCheckOutModal = (attendance) => {
    setSelectedAttendance(attendance);
    setCheckOutForm({ checkOutTime: attendance.checkOutTime || new Date().toTimeString().slice(0, 5) });
    setShowCheckOutModal(true);
  };

  const openReturnModal = (employee) => {
    setSelectedEmployee(employee);
    setShowReturnModal(true);
  };

  const openExtendModal = (employee) => {
    setSelectedEmployee(employee);
    setExtendForm({ newEndDate: '', reason: '' });
    setShowExtendModal(true);
  };

  const toggleBulkCheckOutSelection = (id) =>
    setBulkCheckOutSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const selectAllForCheckOut = () => {
    const eligible = todayAttendance.filter(a => (a.status === 'PRESENT' || a.status === 'LATE') && !a.checkOutTime);
    setBulkCheckOutSelection(eligible.map(a => a.id));
  };

  const openDetailsModal = (attendance) => { setSelectedAttendance(attendance); setShowDetailsModal(true); };
  const toggleBulkSelection = (id) =>
    setBulkSelection(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  const selectAllPending = () => setBulkSelection(pendingEmployees.map(e => e.id));

  const getStatusColor = (status) => ({
    'PRESENT':    'bg-green-100 text-green-800 border-green-300',
    'LATE':       'bg-yellow-100 text-yellow-800 border-yellow-300',
    'ABSENT':     'bg-red-100 text-red-800 border-red-300',
    'ON_LEAVE':   'bg-blue-100 text-blue-800 border-blue-300',
    'SICK_LEAVE': 'bg-purple-100 text-purple-800 border-purple-300'
  }[status] || 'bg-gray-100 text-gray-800 border-gray-300');

  const getStatusIcon = (status) => ({
    'PRESENT':    <CheckCircle className="w-3.5 h-3.5" />,
    'LATE':       <Clock className="w-3.5 h-3.5" />,
    'ABSENT':     <XCircle className="w-3.5 h-3.5" />,
    'ON_LEAVE':   <Coffee className="w-3.5 h-3.5" />,
    'SICK_LEAVE': <AlertCircle className="w-3.5 h-3.5" />
  }[status] || <Activity className="w-3.5 h-3.5" />);

  const formatTime = (time) => {
    if (!time) return '-';
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  const filterAttendance = (list) => list.filter(att => {
    const emp = att.employee;
    const matchesSearch = !searchTerm ||
      emp.firstName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.lastName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.employeeNumber?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch &&
      (statusFilter === 'ALL' || att.status === statusFilter) &&
      (departmentFilter === 'ALL' || emp.department === departmentFilter) &&
      (shiftFilter === 'ALL' || emp.shift === shiftFilter);
  });

  const filteredPendingForBulk = pendingEmployees.filter(emp => {
    if (!bulkMarkSearch) return true;
    const q = bulkMarkSearch.toLowerCase();
    return emp.firstName?.toLowerCase().includes(q) ||
      emp.lastName?.toLowerCase().includes(q) ||
      emp.employeeNumber?.toLowerCase().includes(q);
  });

  const eligibleForCheckOut = todayAttendance.filter(a =>
    (a.status === 'PRESENT' || a.status === 'LATE') && !a.checkOutTime);

  const filteredEligibleCheckOut = eligibleForCheckOut.filter(att => {
    if (!bulkCheckOutSearch) return true;
    const q = bulkCheckOutSearch.toLowerCase();
    return att.employee.firstName?.toLowerCase().includes(q) ||
      att.employee.lastName?.toLowerCase().includes(q) ||
      att.employee.employeeNumber?.toLowerCase().includes(q);
  });

  const filteredTodayAttendance = filterAttendance(todayAttendance);
  const filteredDateAttendance  = filterAttendance(dateAttendance);

  // Employees currently on leave
  const employeesOnLeave = employees.filter(
    e => e.employmentStatus === 'ON_LEAVE' || e.employmentStatus === 'SICK_LEAVE'
  );

  if (loading && !todayAttendance.length && !dateAttendance.length) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-12 h-12 text-green-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Attendance Management</h1>
          <p className="text-gray-600 mt-1">Track and manage employee attendance</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {canMarkAttendance && activeTab === 'today' && eligibleForCheckOut.length > 0 && (
            <button onClick={() => setShowBulkCheckOutModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm">
              <Clock className="w-4 h-4" /> Bulk Check Out ({eligibleForCheckOut.length})
            </button>
          )}
          {canMarkAttendance && pendingEmployees.length > 0 && (
            <button onClick={() => setShowBulkMarkModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm">
              <UserPlus className="w-4 h-4" /> Bulk Mark ({pendingEmployees.length})
            </button>
          )}
        </div>
      </div>

      {/* Messages */}
      {success && (
        <div className="p-3 bg-green-50 border border-green-200 text-green-700 rounded-xl flex items-center gap-3 text-sm">
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{success}</span>
          <button onClick={() => setSuccess('')}><X className="w-4 h-4" /></button>
        </div>
      )}
      {error && (
        <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Tabs */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-1">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-1">
          {[
            { key: 'today', icon: Clock, label: 'Today' },
            { key: 'calendar', icon: Calendar, label: 'Calendar' },
            { key: 'leave', icon: Coffee, label: `On Leave${employeesOnLeave.length > 0 ? ` (${employeesOnLeave.length})` : ''}` },
            { key: 'statistics', icon: BarChart3, label: 'Statistics' },
          ].map(({ key, icon: Icon, label }) => (
            <button key={key} onClick={() => setActiveTab(key)}
              className={`px-4 py-3 rounded-lg font-medium transition-all flex items-center justify-center gap-2 text-sm
                ${activeTab === key ? 'bg-green-600 text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'}`}>
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </div>
      </div>

      {/* ══ TODAY TAB ══ */}
      {activeTab === 'today' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Present', count: todayAttendance.filter(a => a.status === 'PRESENT').length, icon: CheckCircle, color: 'green' },
              { label: 'Late', count: todayAttendance.filter(a => a.status === 'LATE').length, icon: Clock, color: 'yellow' },
              { label: 'Absent', count: todayAttendance.filter(a => a.status === 'ABSENT').length, icon: XCircle, color: 'red' },
              { label: 'On Leave', count: todayAttendance.filter(a => a.status === 'ON_LEAVE' || a.status === 'SICK_LEAVE').length, icon: Coffee, color: 'blue' },
              { label: 'Pending', count: pendingEmployees.length, icon: UserX, color: 'gray' },
            ].map(({ label, count, icon: Icon, color }) => (
              <div key={label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 bg-${color}-100 rounded-lg flex items-center justify-center shrink-0`}>
                    <Icon className={`w-5 h-5 text-${color}-600`} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">{label}</p>
                    <p className="text-xl font-bold text-gray-800">{count}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 w-4 h-4" />
                <input type="text" placeholder="Search employees…" value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent" />
              </div>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={selectCls}>
                <option value="ALL">All Status</option>
                <option value="PRESENT">Present</option>
                <option value="LATE">Late</option>
                <option value="ABSENT">Absent</option>
                <option value="ON_LEAVE">On Leave</option>
                <option value="SICK_LEAVE">Sick Leave</option>
              </select>
              <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} className={selectCls}>
                <option value="ALL">All Departments</option>
                <option value="PRODUCTION">Production</option>
                <option value="STOCK_MANAGEMENT">Stock Management</option>
                <option value="ACCOUNTING">Accounting</option>
                <option value="ADMINISTRATION">Administration</option>
                <option value="MAINTENANCE">Maintenance</option>
                <option value="SECURITY">Security</option>
              </select>
              <select value={shiftFilter} onChange={e => setShiftFilter(e.target.value)} className={selectCls}>
                <option value="ALL">All Shifts</option>
                <option value="MORNING">Morning</option>
                <option value="AFTERNOON">Afternoon</option>
                <option value="NONE">No Shift</option>
              </select>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {['Employee','Department','Shift','Status','Check In','Check Out','Actions'].map(h => (
                      <th key={h} className={`px-5 py-3 text-xs font-semibold text-gray-500 uppercase ${h === 'Actions' ? 'text-right' : 'text-left'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredTodayAttendance.length === 0 ? (
                    <tr><td colSpan="7" className="px-5 py-8 text-center text-gray-400 text-sm">No attendance records found</td></tr>
                  ) : filteredTodayAttendance.map((att) => (
                    <tr key={att.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4 text-green-600" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-800">{att.employee.firstName} {att.employee.lastName}</div>
                            <div className="text-xs text-gray-400">{att.employee.employeeNumber}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-500">{att.employee.department?.replace('_', ' ')}</td>
                      <td className="px-5 py-3 text-xs text-gray-500">{att.shift || att.employee.shift || 'N/A'}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(att.status)}`}>
                          {getStatusIcon(att.status)}{att.status?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-600">{formatTime(att.checkInTime)}</td>
                      <td className="px-5 py-3 text-xs text-gray-600">{formatTime(att.checkOutTime)}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openDetailsModal(att)}
                            className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors" title="View">
                            <Eye className="w-4 h-4" />
                          </button>
                          {canMarkAttendance && (
                            (att.status === 'PRESENT' || att.status === 'LATE') && !att.checkOutTime ? (
                              <button onClick={() => openCheckOutModal(att)}
                                className="p-1.5 text-orange-500 hover:bg-orange-50 rounded-lg transition-colors flex items-center gap-0.5" title="Check Out">
                                <Clock className="w-4 h-4" /><span className="text-xs font-medium">Out</span>
                              </button>
                            ) : (
                              <button onClick={() => openEditModal(att)}
                                className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors" title="Edit">
                                <Edit className="w-4 h-4" />
                              </button>
                            )
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {canMarkAttendance && pendingEmployees.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
              <h3 className="text-sm font-semibold text-gray-800 mb-3 flex items-center gap-2">
                <UserX className="w-4 h-4 text-orange-500" />
                Without Attendance ({pendingEmployees.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {pendingEmployees.map(emp => (
                  <div key={emp.id} className="border border-gray-200 rounded-xl p-3 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="text-sm font-medium text-gray-800">{emp.firstName} {emp.lastName}</p>
                        <p className="text-xs text-gray-400">{emp.employeeNumber}</p>
                      </div>
                      <span className="text-xs px-2 py-0.5 bg-gray-100 rounded-full text-gray-500">{emp.shift || 'No Shift'}</span>
                    </div>
                    <button onClick={() => openMarkModal(emp)}
                      className="w-full py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 text-xs font-medium transition-colors">
                      Mark Attendance
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ══ CALENDAR TAB ══ */}
      {activeTab === 'calendar' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex items-center gap-3 flex-wrap">
            <label className="text-sm font-medium text-gray-700">Select Date:</label>
            <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
              className={`${inputCls} w-auto`} />
            <button onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
              className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">Today</button>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 w-4 h-4" />
                <input type="text" placeholder="Search…" value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400" />
              </div>
              <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className={selectCls}>
                <option value="ALL">All Status</option>
                <option value="PRESENT">Present</option><option value="LATE">Late</option>
                <option value="ABSENT">Absent</option><option value="ON_LEAVE">On Leave</option>
                <option value="SICK_LEAVE">Sick Leave</option>
              </select>
              <select value={departmentFilter} onChange={e => setDepartmentFilter(e.target.value)} className={selectCls}>
                <option value="ALL">All Departments</option>
                <option value="PRODUCTION">Production</option><option value="STOCK_MANAGEMENT">Stock Management</option>
                <option value="ACCOUNTING">Accounting</option><option value="ADMINISTRATION">Administration</option>
                <option value="MAINTENANCE">Maintenance</option><option value="SECURITY">Security</option>
              </select>
              <select value={shiftFilter} onChange={e => setShiftFilter(e.target.value)} className={selectCls}>
                <option value="ALL">All Shifts</option>
                <option value="MORNING">Morning</option><option value="AFTERNOON">Afternoon</option><option value="NONE">No Shift</option>
              </select>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    {['Employee','Department','Status','Check In','Check Out','Actions'].map(h => (
                      <th key={h} className={`px-5 py-3 text-xs font-semibold text-gray-500 uppercase ${h==='Actions'?'text-right':'text-left'}`}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredDateAttendance.length === 0 ? (
                    <tr><td colSpan="6" className="px-5 py-8 text-center text-gray-400 text-sm">No records for this date</td></tr>
                  ) : filteredDateAttendance.map(att => (
                    <tr key={att.id} className="hover:bg-gray-50">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center shrink-0">
                            <Users className="w-4 h-4 text-green-600" />
                          </div>
                          <div>
                            <div className="text-sm font-medium text-gray-800">{att.employee.firstName} {att.employee.lastName}</div>
                            <div className="text-xs text-gray-400">{att.employee.employeeNumber}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-500">{att.employee.department?.replace('_', ' ')}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(att.status)}`}>
                          {getStatusIcon(att.status)}{att.status?.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-xs text-gray-600">{formatTime(att.checkInTime)}</td>
                      <td className="px-5 py-3 text-xs text-gray-600">{formatTime(att.checkOutTime)}</td>
                      <td className="px-5 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openDetailsModal(att)} className="p-1.5 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors"><Eye className="w-4 h-4" /></button>
                          {canMarkAttendance && (
                            <button onClick={() => openEditModal(att)} className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"><Edit className="w-4 h-4" /></button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ══ LEAVE TAB — UPDATED ══ */}
      {activeTab === 'leave' && (
        <div className="space-y-4">

          {/* Summary bar */}
          <div className="grid grid-cols-2 gap-3">
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center shrink-0">
                <Coffee className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <p className="text-xs text-blue-500 font-medium">On Leave</p>
                <p className="text-2xl font-bold text-blue-700">
                  {employeesOnLeave.filter(e => e.employmentStatus === 'ON_LEAVE').length}
                </p>
              </div>
            </div>
            <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 text-purple-600" />
              </div>
              <div>
                <p className="text-xs text-purple-500 font-medium">Sick Leave</p>
                <p className="text-2xl font-bold text-purple-700">
                  {employeesOnLeave.filter(e => e.employmentStatus === 'SICK_LEAVE').length}
                </p>
              </div>
            </div>
          </div>

          {/* Permission notice */}
          {!canApproveLeave && (
            <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl flex items-start gap-2 text-xs text-blue-700">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>You can view leave status, but only Admins can manage leave actions.</span>
            </div>
          )}

          {/* Employee cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {employeesOnLeave.length === 0 ? (
              <div className="col-span-full bg-white rounded-xl border border-gray-200 p-10 text-center">
                <Coffee className="w-10 h-10 text-gray-200 mx-auto mb-2" />
                <p className="text-sm text-gray-400">No employees currently on leave</p>
              </div>
            ) : employeesOnLeave.map(emp => (
              <div key={emp.id} className="bg-white border border-gray-200 rounded-xl p-4 hover:shadow-sm transition-shadow">
                {/* Card header */}
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-sm font-semibold text-gray-800">{emp.firstName} {emp.lastName}</p>
                    <p className="text-xs text-gray-400">{emp.employeeNumber}</p>
                    <p className="text-xs text-gray-400 mt-0.5">{emp.department?.replace('_', ' ')}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    emp.employmentStatus === 'ON_LEAVE'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-purple-100 text-purple-800'
                  }`}>
                    {emp.employmentStatus?.replace('_', ' ')}
                  </span>
                </div>

                {/* Leave stats */}
                <div className="grid grid-cols-2 gap-2 mb-3">
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-[10px] text-gray-400">Leave Days Left</p>
                    <p className="text-base font-bold text-gray-700">{emp.remainingLeaveDays}</p>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-2 text-center">
                    <p className="text-[10px] text-gray-400">Sick Days Taken</p>
                    <p className="text-base font-bold text-gray-700">{emp.sickLeaveDaysTaken ?? 0}</p>
                  </div>
                </div>

                {/* Action buttons — only for admin */}
                {canApproveLeave && (
                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-gray-100">
                    {/* Return from Leave */}
                    <button
                      onClick={() => openReturnModal(emp)}
                      className="flex items-center justify-center gap-1.5 px-2 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-xs font-semibold"
                      title="Mark as returned from leave"
                    >
                      <LogIn className="w-3.5 h-3.5" /> Return
                    </button>

                    {/* Extend Leave */}
                    <button
                      onClick={() => openExtendModal(emp)}
                      className="flex items-center justify-center gap-1.5 px-2 py-2 bg-amber-500 text-white rounded-lg hover:bg-amber-600 transition-colors text-xs font-semibold"
                      title="Extend leave period"
                    >
                      <CalendarClock className="w-3.5 h-3.5" /> Extend
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ══ STATISTICS TAB ══ */}
      {activeTab === 'statistics' && (
        <div className="space-y-5">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex items-center gap-3 flex-wrap">
            <label className="text-sm font-medium text-gray-700">Select Date:</label>
            <input type="date" value={selectedDate}
              onChange={e => { setSelectedDate(e.target.value); fetchStatistics(e.target.value); }}
              className={`${inputCls} w-auto`} />
            <button onClick={() => { const t = new Date().toISOString().split('T')[0]; setSelectedDate(t); fetchStatistics(t); }}
              className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm">Today</button>
          </div>
          {statistics && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Employees', value: statistics.totalEmployees, icon: Users, color: 'blue' },
                  { label: 'Present', value: statistics.present, icon: CheckCircle, color: 'green', sub: `${statistics.totalEmployees > 0 ? ((statistics.present / statistics.totalEmployees) * 100).toFixed(1) : 0}% of total` },
                  { label: 'Late', value: statistics.late, icon: Clock, color: 'yellow' },
                  { label: 'Absent', value: statistics.absent, icon: XCircle, color: 'red' },
                  { label: 'On Leave', value: statistics.onLeave, icon: Coffee, color: 'purple' },
                  { label: 'Not Marked', value: statistics.notMarked, icon: UserX, color: 'orange' },
                ].map(({ label, value, icon: Icon, color, sub }) => (
                  <div key={label} className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                    <div className="flex items-center justify-between mb-3">
                      <div className={`w-10 h-10 bg-${color}-100 rounded-lg flex items-center justify-center`}>
                        <Icon className={`w-5 h-5 text-${color}-600`} />
                      </div>
                      <span className="text-2xl font-bold text-gray-800">{value}</span>
                    </div>
                    <p className="text-sm font-medium text-gray-600">{label}</p>
                    {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
                  </div>
                ))}
                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-lg p-5 md:col-span-2">
                  <div className="flex items-center justify-between mb-3">
                    <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
                      <TrendingUp className="w-5 h-5 text-white" />
                    </div>
                    <span className="text-3xl font-bold text-white">{statistics.attendanceRate?.toFixed(1)}%</span>
                  </div>
                  <p className="text-sm font-medium text-white">Attendance Rate</p>
                  <p className="text-xs text-white/70 mt-0.5">Based on present employees</p>
                </div>
              </div>
              <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5">
                <h3 className="text-sm font-semibold text-gray-800 mb-4">Breakdown</h3>
                <div className="space-y-3">
                  {[
                    { label: 'Present', count: statistics.present, color: 'bg-green-500' },
                    { label: 'Late', count: statistics.late, color: 'bg-yellow-500' },
                    { label: 'Absent', count: statistics.absent, color: 'bg-red-500' },
                    { label: 'On Leave', count: statistics.onLeave, color: 'bg-purple-500' },
                  ].map(({ label, count, color }) => (
                    <div key={label}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-500">{label}</span>
                        <span className="font-semibold text-gray-700">{count} / {statistics.totalEmployees}</span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-2">
                        <div className={`${color} h-2 rounded-full transition-all`}
                          style={{ width: `${statistics.totalEmployees > 0 ? (count / statistics.totalEmployees) * 100 : 0}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ══════════════════════ EXISTING MODALS (unchanged) ══════════════════════ */}

      {showMarkModal && selectedEmployee && (
        <ModalShell
          title="Mark Attendance"
          subtitle={`${selectedEmployee.firstName} ${selectedEmployee.lastName} · ${selectedEmployee.employeeNumber}`}
          onClose={() => setShowMarkModal(false)}
          disabled={processing}
          footer={
            <div className="flex gap-2">
              <button onClick={() => setShowMarkModal(false)} disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">Cancel</button>
              <button onClick={handleMarkAttendance} disabled={processing}
                className="flex-1 py-2.5 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Marking…</> : <><CheckCircle className="w-4 h-4" />Mark Attendance</>}
              </button>
            </div>
          }
        >
          <div className="flex items-center gap-3 bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
            <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-green-600" />
            </div>
            <div className="text-xs">
              <p className="font-semibold text-gray-800">{selectedEmployee.firstName} {selectedEmployee.lastName}</p>
              <p className="text-gray-400">{selectedEmployee.department?.replace('_', ' ')} · {selectedEmployee.shift || 'No shift'}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date">
              <input type="date" value={markForm.date}
                onChange={e => setMarkForm(f => ({ ...f, date: e.target.value }))}
                className={inputCls} disabled={processing} />
            </Field>
            <Field label="Status *">
              <select value={markForm.status}
                onChange={e => setMarkForm(f => ({ ...f, status: e.target.value }))}
                className={selectCls} disabled={processing}>
                <option value="PRESENT">Present</option>
                <option value="LATE">Late</option>
                <option value="ABSENT">Absent</option>
              </select>
            </Field>
          </div>
          {(markForm.status === 'PRESENT' || markForm.status === 'LATE') && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Check In">
                <input type="time" value={markForm.checkInTime}
                  onChange={e => setMarkForm(f => ({ ...f, checkInTime: e.target.value }))}
                  className={inputCls} disabled={processing} />
              </Field>
              <Field label="Check Out">
                <input type="time" value={markForm.checkOutTime}
                  onChange={e => setMarkForm(f => ({ ...f, checkOutTime: e.target.value }))}
                  className={inputCls} disabled={processing} />
              </Field>
            </div>
          )}
          <Field label="Notes">
            <textarea value={markForm.notes} rows={2} placeholder="Optional notes…"
              onChange={e => setMarkForm(f => ({ ...f, notes: e.target.value }))}
              className={`${inputCls} resize-none`} disabled={processing} />
          </Field>
        </ModalShell>
      )}

      {showBulkMarkModal && (
        <WideModalShell
          title="Bulk Mark Attendance"
          subtitle={`${bulkSelection.length} of ${pendingEmployees.length} selected`}
          onClose={() => { setShowBulkMarkModal(false); setBulkSelection([]); setBulkMarkSearch(''); }}
          disabled={processing}
          footer={
            <div className="flex gap-2">
              <button onClick={() => { setShowBulkMarkModal(false); setBulkSelection([]); setBulkMarkSearch(''); }}
                disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">Cancel</button>
              <button onClick={handleBulkMark} disabled={processing || bulkSelection.length === 0}
                className="flex-1 py-2.5 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Marking…</> : <><ClipboardCheck className="w-4 h-4" />Mark {bulkSelection.length} Employee(s)</>}
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-3">
            <Field label="Status">
              <select value={bulkStatus} onChange={e => setBulkStatus(e.target.value)} className={selectCls}>
                <option value="PRESENT">Present</option>
                <option value="LATE">Late</option>
                <option value="ABSENT">Absent</option>
              </select>
            </Field>
            {(bulkStatus === 'PRESENT' || bulkStatus === 'LATE') && (
              <Field label="Check In Time">
                <input type="time" value={bulkCheckInTime}
                  onChange={e => setBulkCheckInTime(e.target.value)} className={inputCls} />
              </Field>
            )}
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 w-3.5 h-3.5" />
              <input type="text" placeholder="Search employees…" value={bulkMarkSearch}
                onChange={e => setBulkMarkSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-400" />
            </div>
            <button onClick={selectAllPending}
              className="text-xs text-blue-600 hover:text-blue-700 font-medium whitespace-nowrap px-2">
              Select All ({pendingEmployees.length})
            </button>
          </div>
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left w-8">
                      <input type="checkbox"
                        checked={bulkSelection.length === pendingEmployees.length && pendingEmployees.length > 0}
                        onChange={selectAllPending} className="w-3.5 h-3.5 text-green-600 rounded" />
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Employee</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Dept.</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Shift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredPendingForBulk.length === 0 ? (
                    <tr><td colSpan="4" className="px-3 py-5 text-center text-gray-400 text-xs">No employees found</td></tr>
                  ) : filteredPendingForBulk.map(emp => (
                    <tr key={emp.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => toggleBulkSelection(emp.id)}>
                      <td className="px-3 py-2.5">
                        <input type="checkbox" checked={bulkSelection.includes(emp.id)}
                          onChange={() => toggleBulkSelection(emp.id)}
                          className="w-3.5 h-3.5 text-green-600 rounded" onClick={e => e.stopPropagation()} />
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-xs font-medium text-gray-800">{emp.firstName} {emp.lastName}</p>
                        <p className="text-[10px] text-gray-400">{emp.employeeNumber}</p>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{emp.department?.replace('_', ' ')}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{emp.shift || 'N/A'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </WideModalShell>
      )}

      {showEditModal && selectedAttendance && (
        <ModalShell
          title="Edit Attendance"
          subtitle={`${selectedAttendance.employee.firstName} ${selectedAttendance.employee.lastName} · ${new Date(selectedAttendance.attendanceDate).toLocaleDateString()}`}
          onClose={() => setShowEditModal(false)}
          disabled={processing}
          footer={
            <div className="flex gap-2">
              <button onClick={() => setShowEditModal(false)} disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">Cancel</button>
              <button onClick={handleUpdateAttendance} disabled={processing}
                className="flex-1 py-2.5 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Saving…</> : 'Save Changes'}
              </button>
            </div>
          }
        >
          <Field label="Status *">
            <select value={editForm.status}
              onChange={e => setEditForm(f => ({ ...f, status: e.target.value }))}
              className={selectCls} disabled={processing}>
              <option value="PRESENT">Present</option>
              <option value="LATE">Late</option>
              <option value="ABSENT">Absent</option>
              <option value="ON_LEAVE">On Leave</option>
              <option value="SICK_LEAVE">Sick Leave</option>
            </select>
          </Field>
          {(editForm.status === 'PRESENT' || editForm.status === 'LATE') && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Check In">
                <input type="time" value={editForm.checkInTime}
                  onChange={e => setEditForm(f => ({ ...f, checkInTime: e.target.value }))}
                  className={inputCls} disabled={processing} />
              </Field>
              <Field label="Check Out">
                <input type="time" value={editForm.checkOutTime}
                  onChange={e => setEditForm(f => ({ ...f, checkOutTime: e.target.value }))}
                  className={inputCls} disabled={processing} />
              </Field>
            </div>
          )}
          <Field label="Notes">
            <textarea value={editForm.notes} rows={2} placeholder="Add notes…"
              onChange={e => setEditForm(f => ({ ...f, notes: e.target.value }))}
              className={`${inputCls} resize-none`} disabled={processing} />
          </Field>
        </ModalShell>
      )}

      {showLeaveModal && (
        <ModalShell
          title="Approve Leave"
          subtitle="Set leave period for an employee"
          onClose={() => { setShowLeaveModal(false); resetLeaveForm(); }}
          disabled={processing}
          footer={
            <div className="flex gap-2">
              <button onClick={() => { setShowLeaveModal(false); resetLeaveForm(); }} disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">Cancel</button>
              <button onClick={handleApproveLeave} disabled={processing}
                className="flex-1 py-2.5 text-sm bg-purple-600 text-white rounded-xl hover:bg-purple-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Approving…</> : <><CheckCircle className="w-4 h-4" />Approve Leave</>}
              </button>
            </div>
          }
        >
          <Field label="Employee *">
            <select value={leaveForm.employeeId}
              onChange={e => setLeaveForm(f => ({ ...f, employeeId: e.target.value }))}
              className={selectCls} disabled={processing}>
              <option value="">Select Employee</option>
              {employees.filter(e => e.employmentStatus === 'ACTIVE').map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} — {emp.employeeNumber} ({emp.remainingLeaveDays} days left)
                </option>
              ))}
            </select>
          </Field>
          <Field label="Leave Type *">
            <select value={leaveForm.leaveType}
              onChange={e => setLeaveForm(f => ({ ...f, leaveType: e.target.value }))}
              className={selectCls} disabled={processing}>
              <option value="ON_LEAVE">Annual Leave</option>
              <option value="SICK_LEAVE">Sick Leave</option>
            </select>
            <p className="text-[10px] text-gray-400 mt-0.5">
              {leaveForm.leaveType === 'ON_LEAVE' ? 'Deducts from annual leave days' : 'Does not deduct from annual leave'}
            </p>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date *">
              <input type="date" value={leaveForm.startDate}
                onChange={e => setLeaveForm(f => ({ ...f, startDate: e.target.value }))}
                className={inputCls} disabled={processing} />
            </Field>
            <Field label="End Date *">
              <input type="date" value={leaveForm.endDate} min={leaveForm.startDate}
                onChange={e => setLeaveForm(f => ({ ...f, endDate: e.target.value }))}
                className={inputCls} disabled={processing} />
            </Field>
          </div>
          {leaveForm.startDate && leaveForm.endDate && (
            <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2 text-xs text-indigo-700">
              <Calendar className="w-3.5 h-3.5 shrink-0" />
              Duration: <strong>{Math.ceil((new Date(leaveForm.endDate) - new Date(leaveForm.startDate)) / (1000*60*60*24)) + 1} day(s)</strong>
            </div>
          )}
          <Field label="Reason *">
            <textarea value={leaveForm.reason} rows={2} placeholder="Reason for leave…"
              onChange={e => setLeaveForm(f => ({ ...f, reason: e.target.value }))}
              className={`${inputCls} resize-none`} disabled={processing} />
          </Field>
        </ModalShell>
      )}

      {showDetailsModal && selectedAttendance && (
        <ModalShell
          title="Attendance Details"
          subtitle={new Date(selectedAttendance.attendanceDate).toLocaleDateString('en-US', { weekday:'long', year:'numeric', month:'long', day:'numeric' })}
          onClose={() => setShowDetailsModal(false)}
          footer={
            <button onClick={() => setShowDetailsModal(false)}
              className="w-full py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">Close</button>
          }
        >
          <div className="flex items-center gap-3 bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
            <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">{selectedAttendance.employee.firstName} {selectedAttendance.employee.lastName}</p>
              <p className="text-xs text-gray-400">{selectedAttendance.employee.employeeNumber} · {selectedAttendance.employee.department?.replace('_', ' ')}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label: 'Status', value: <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium border ${getStatusColor(selectedAttendance.status)}`}>{getStatusIcon(selectedAttendance.status)}{selectedAttendance.status?.replace('_', ' ')}</span> },
              { label: 'Shift', value: selectedAttendance.shift || '—' },
              { label: 'Check In', value: formatTime(selectedAttendance.checkInTime) },
              { label: 'Check Out', value: formatTime(selectedAttendance.checkOutTime) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-3">
                <p className="text-[10px] text-gray-400 mb-0.5">{label}</p>
                <div className="text-sm font-semibold text-gray-800">{value}</div>
              </div>
            ))}
          </div>
          {selectedAttendance.leaveReason && (
            <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
              <p className="text-xs font-semibold text-blue-700 mb-1">Leave Info</p>
              <p className="text-xs text-gray-600">{selectedAttendance.leaveReason}</p>
              {selectedAttendance.leaveStartDate && selectedAttendance.leaveEndDate && (
                <p className="text-[10px] text-gray-400 mt-1">
                  {new Date(selectedAttendance.leaveStartDate).toLocaleDateString()} – {new Date(selectedAttendance.leaveEndDate).toLocaleDateString()}
                </p>
              )}
            </div>
          )}
          <div className="space-y-1 pt-1 border-t border-gray-100">
            {selectedAttendance.recordedBy && (
              <div className="flex justify-between text-[10px] text-gray-400">
                <span>Recorded by</span>
                <span>{selectedAttendance.recordedBy.firstName} {selectedAttendance.recordedBy.lastName}</span>
              </div>
            )}
            <div className="flex justify-between text-[10px] text-gray-400">
              <span>Created</span><span>{new Date(selectedAttendance.createdAt).toLocaleString()}</span>
            </div>
          </div>
        </ModalShell>
      )}

      {showCheckOutModal && selectedAttendance && (
        <ModalShell
          title="Check Out"
          subtitle={`${selectedAttendance.employee.firstName} ${selectedAttendance.employee.lastName}`}
          onClose={() => setShowCheckOutModal(false)}
          disabled={processing}
          footer={
            <div className="flex gap-2">
              <button onClick={() => setShowCheckOutModal(false)} disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 font-medium">Cancel</button>
              <button onClick={handleCheckOut} disabled={processing || !checkOutForm.checkOutTime}
                className="flex-1 py-2.5 text-sm bg-orange-600 text-white rounded-xl hover:bg-orange-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Recording…</> : <><Clock className="w-4 h-4" />Check Out</>}
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Check In', value: formatTime(selectedAttendance.checkInTime) },
              { label: 'Status', value: selectedAttendance.status?.replace('_', ' ') },
              { label: 'Current Time', value: new Date().toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', hour12: false }) },
            ].map(({ label, value }) => (
              <div key={label} className="bg-gray-50 rounded-xl p-2.5 text-center">
                <p className="text-[10px] text-gray-400">{label}</p>
                <p className="text-xs font-semibold text-gray-800 mt-0.5">{value}</p>
              </div>
            ))}
          </div>
          <Field label="Check Out Time *">
            <input type="time" value={checkOutForm.checkOutTime}
              onChange={e => setCheckOutForm({ checkOutTime: e.target.value })}
              className={`${inputCls} text-lg font-semibold`} disabled={processing} />
          </Field>
          <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5 text-xs text-blue-700">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            You can check out employees before they actually leave. The time will be recorded as entered.
          </div>
        </ModalShell>
      )}

      {showBulkCheckOutModal && (
        <WideModalShell
          title="Bulk Check Out"
          subtitle={`${bulkCheckOutSelection.length} of ${eligibleForCheckOut.length} selected`}
          onClose={() => { setShowBulkCheckOutModal(false); setBulkCheckOutSelection([]); setBulkCheckOutSearch(''); }}
          disabled={processing}
          footer={
            <div className="flex gap-2">
              <button onClick={() => { setShowBulkCheckOutModal(false); setBulkCheckOutSelection([]); setBulkCheckOutSearch(''); }}
                disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 font-medium">Cancel</button>
              <button onClick={handleBulkCheckOut} disabled={processing || bulkCheckOutSelection.length === 0}
                className="flex-1 py-2.5 text-sm bg-orange-600 text-white rounded-xl hover:bg-orange-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Checking Out…</> : <><Clock className="w-4 h-4" />Check Out {bulkCheckOutSelection.length} Employee(s)</>}
              </button>
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-3 items-end">
            <Field label="Check Out Time *">
              <input type="time" value={bulkCheckOutTime}
                onChange={e => setBulkCheckOutTime(e.target.value)}
                className={`${inputCls} text-base font-semibold`} />
              <p className="text-[10px] text-gray-400 mt-0.5">
                Now: {new Date().toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit', hour12: false })}
              </p>
            </Field>
            <div className="pb-5" />
          </div>
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-300 w-3.5 h-3.5" />
              <input type="text" placeholder="Search employees…" value={bulkCheckOutSearch}
                onChange={e => setBulkCheckOutSearch(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400" />
            </div>
            <button onClick={selectAllForCheckOut}
              className="text-xs text-orange-600 hover:text-orange-700 font-medium whitespace-nowrap px-2">
              Select All ({eligibleForCheckOut.length})
            </button>
          </div>
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            <div className="max-h-64 overflow-y-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 w-8 text-left">
                      <input type="checkbox"
                        checked={bulkCheckOutSelection.length === eligibleForCheckOut.length && eligibleForCheckOut.length > 0}
                        onChange={selectAllForCheckOut}
                        className="w-3.5 h-3.5 text-orange-600 rounded" />
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Employee</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Dept.</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">In</th>
                    <th className="px-3 py-2 text-left text-xs font-semibold text-gray-500 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredEligibleCheckOut.length === 0 ? (
                    <tr><td colSpan="5" className="px-3 py-5 text-center text-gray-400 text-xs">No employees found</td></tr>
                  ) : filteredEligibleCheckOut.map(att => (
                    <tr key={att.id} className="hover:bg-gray-50 cursor-pointer" onClick={() => toggleBulkCheckOutSelection(att.id)}>
                      <td className="px-3 py-2.5">
                        <input type="checkbox" checked={bulkCheckOutSelection.includes(att.id)}
                          onChange={() => toggleBulkCheckOutSelection(att.id)}
                          className="w-3.5 h-3.5 text-orange-600 rounded" onClick={e => e.stopPropagation()} />
                      </td>
                      <td className="px-3 py-2.5">
                        <p className="text-xs font-medium text-gray-800">{att.employee.firstName} {att.employee.lastName}</p>
                        <p className="text-[10px] text-gray-400">{att.employee.employeeNumber}</p>
                      </td>
                      <td className="px-3 py-2.5 text-xs text-gray-500">{att.employee.department?.replace('_', ' ')}</td>
                      <td className="px-3 py-2.5 text-xs text-gray-600">{formatTime(att.checkInTime)}</td>
                      <td className="px-3 py-2.5">
                        <span className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-medium border ${getStatusColor(att.status)}`}>
                          {att.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </WideModalShell>
      )}

      {/* ══ NEW: Return from Leave Modal ══════════════════════════════════════ */}
      {showReturnModal && selectedEmployee && (
        <ModalShell
          title="Return from Leave"
          subtitle={`${selectedEmployee.firstName} ${selectedEmployee.lastName} · ${selectedEmployee.employeeNumber}`}
          onClose={() => !processing && setShowReturnModal(false)}
          disabled={processing}
          footer={
            <div className="flex gap-2">
              <button onClick={() => setShowReturnModal(false)} disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 font-medium">Cancel</button>
              <button onClick={handleReturnFromLeave} disabled={processing}
                className="flex-1 py-2.5 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Processing…</> : <><LogIn className="w-4 h-4" />Confirm Return</>}
              </button>
            </div>
          }
        >
          {/* Employee info */}
          <div className="flex items-center gap-3 bg-green-50 border border-green-100 rounded-xl px-3 py-2.5">
            <div className="w-9 h-9 bg-green-100 rounded-full flex items-center justify-center shrink-0">
              <Users className="w-4 h-4 text-green-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">{selectedEmployee.firstName} {selectedEmployee.lastName}</p>
              <p className="text-xs text-gray-400">{selectedEmployee.department?.replace('_', ' ')} · {selectedEmployee.employmentStatus?.replace('_', ' ')}</p>
            </div>
          </div>

          {/* What will happen */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">What will happen</p>
            <div className="space-y-1.5">
              {[
                { icon: <CheckCircle className="w-3.5 h-3.5 text-green-600" />, text: "Employee status will be set back to Active" },
                { icon: <Calendar className="w-3.5 h-3.5 text-blue-600" />, text: "Future leave attendance records (after today) will be removed" },
                { icon: <TrendingUp className="w-3.5 h-3.5 text-amber-500" />, text: `Unused annual leave days (if any) will be refunded to the balance` },
              ].map(({ icon, text }, i) => (
                <div key={i} className="flex items-start gap-2 bg-gray-50 rounded-lg px-3 py-2">
                  <span className="shrink-0 mt-0.5">{icon}</span>
                  <p className="text-xs text-gray-600">{text}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-start gap-2 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5 text-xs text-amber-800">
            <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            Today's attendance will still need to be marked separately after the employee returns.
          </div>
        </ModalShell>
      )}

      {/* ══ NEW: Extend Leave Modal ════════════════════════════════════════════ */}
      {showExtendModal && selectedEmployee && (
        <ModalShell
          title="Extend Leave"
          subtitle={`${selectedEmployee.firstName} ${selectedEmployee.lastName} · ${selectedEmployee.remainingLeaveDays} days remaining`}
          onClose={() => { if (!processing) { setShowExtendModal(false); setExtendForm({ newEndDate: '', reason: '' }); } }}
          disabled={processing}
          footer={
            <div className="flex gap-2">
              <button onClick={() => { setShowExtendModal(false); setExtendForm({ newEndDate: '', reason: '' }); }}
                disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 font-medium">Cancel</button>
              <button onClick={handleExtendLeave}
                disabled={processing || !extendForm.newEndDate || !extendForm.reason.trim()}
                className="flex-1 py-2.5 text-sm bg-amber-500 text-white rounded-xl hover:bg-amber-600 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2">
                {processing ? <><Loader className="w-4 h-4 animate-spin" />Extending…</> : <><CalendarClock className="w-4 h-4" />Extend Leave</>}
              </button>
            </div>
          }
        >
          {/* Employee info */}
          <div className="flex items-center gap-3 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2.5">
            <div className="w-9 h-9 bg-amber-100 rounded-full flex items-center justify-center shrink-0">
              <CalendarClock className="w-4 h-4 text-amber-600" />
            </div>
            <div>
              <p className="text-sm font-bold text-gray-800">{selectedEmployee.firstName} {selectedEmployee.lastName}</p>
              <p className="text-xs text-gray-400">
                {selectedEmployee.employmentStatus?.replace('_', ' ')} · {selectedEmployee.remainingLeaveDays} annual days remaining
              </p>
            </div>
          </div>

          <Field label="New End Date *">
            <input
              type="date"
              value={extendForm.newEndDate}
              min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}  // tomorrow at minimum
              onChange={e => setExtendForm(f => ({ ...f, newEndDate: e.target.value }))}
              className={inputCls}
              disabled={processing}
            />
            <p className="text-[10px] text-gray-400 mt-0.5">
              Must be after the employee's current leave end date. The system will calculate and deduct the additional days.
            </p>
          </Field>

          <Field label="Reason for Extension *">
            <textarea
              value={extendForm.reason}
              rows={3}
              placeholder="Reason for extending the leave period…"
              onChange={e => setExtendForm(f => ({ ...f, reason: e.target.value }))}
              className={`${inputCls} resize-none`}
              disabled={processing}
            />
          </Field>

          {selectedEmployee.employmentStatus === 'ON_LEAVE' && selectedEmployee.remainingLeaveDays <= 2 && (
            <div className="flex items-start gap-2 bg-red-50 border border-red-100 rounded-xl px-3 py-2.5 text-xs text-red-700">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>This employee has only <strong>{selectedEmployee.remainingLeaveDays}</strong> leave day(s) remaining. The extension will fail if the required additional days exceed this balance.</span>
            </div>
          )}
        </ModalShell>
      )}

    </div>
  );
};

export default AttendanceManagement;