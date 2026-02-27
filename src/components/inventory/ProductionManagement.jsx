import React, { useState, useEffect } from 'react';
import { 
  FileText, Plus, Eye, Trash2, Search, Filter, X, Loader, 
  CheckCircle, AlertCircle, Info, Clock, Check, Calendar, User as UserIcon,
  Package, TrendingDown, Award
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import { 
  PRODUCTION_COLOR, PRODUCTION_WIDTH, PRODUCTION_TYPE, PRODUCTION_BG,
  DEFAULT_SHEET_LENGTH
} from '../../utils/constants';

/* ─── validation constants ─── */
const PROD_NOTES_MAX = 150;
const MAX_SHEETS = 999999;

/* ─── Field wrapper ─── */
const Field = ({ label, icon: Icon, required, error, hint, children }) => (
  <div className="flex flex-col gap-1">
    <label className="flex items-center gap-1.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">
      {Icon && <Icon className="w-3.5 h-3.5" />}
      {label}{required && <span className="text-red-400">*</span>}
    </label>
    {children}
    {hint && !error && <p className="text-[10px] text-gray-400 mt-0.5">{hint}</p>}
    {error && <p className="text-xs text-red-500 mt-0.5">{error}</p>}
  </div>
);

/* ─── Styled input ─── */
const PInput = ({ className = '', ...props }) => (
  <input
    className={`w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white
      focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent
      disabled:bg-gray-50 disabled:text-gray-400 placeholder-gray-300 transition-all ${className}`}
    {...props}
  />
);

/* ─── Character counter ─── */
const CharCount = ({ current, max }) => {
  const near = current >= max * 0.85;
  const over = current > max;
  return (
    <span className={`text-xs text-right block mt-0.5 ${over ? 'text-red-500 font-semibold' : near ? 'text-amber-500' : 'text-gray-300'}`}>
      {current}/{max}
    </span>
  );
};

const ProductionManagement = ({ onUpdate }) => {
  const { token, user } = useAuth();
  const [sheets, setSheets] = useState([]);
  const [filteredSheets, setFilteredSheets] = useState([]);
  const [stockInfo, setStockInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showStockInfoModal, setShowStockInfoModal] = useState(false);
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [selectedSheet, setSelectedSheet] = useState(null);
  const [processing, setProcessing] = useState(false);

  /* ── create-form validation errors ── */
  const [sheetsError, setSheetsError]     = useState('');
  const [lengthError, setLengthError]     = useState('');
  const [prodNotesError, setProdNotesError] = useState('');

  const [formData, setFormData] = useState({
    numberOfSheets: '',
    lengthPerSheet: DEFAULT_SHEET_LENGTH,
    productionDate: '',
    notes: ''
  });

  const [approvalData, setApprovalData] = useState({
    correctedNumberOfSheets: '',
    notes: ''
  });

  const isStockManager = user?.role === 'ROLE_STOCK_MGT' || user?.role === 'ROLE_ADMIN';
  const isProductionManager = user?.role === 'ROLE_PRODUCTION_MGT' || user?.role === 'ROLE_ADMIN';

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchTerm, statusFilter, sheets]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [sheetsData, stockData] = await Promise.all([
        inventoryApiService.getAllRoofingSheets(token),
        inventoryApiService.getProductionStockInfo(token)
      ]);
      setSheets(sheetsData);
      setFilteredSheets(sheetsData);
      setStockInfo(stockData);
    } catch (err) {
      setError('Failed to fetch data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...sheets];
    if (searchTerm) {
      result = result.filter(sheet => 
        sheet.productionNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        sheet.notes?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }
    if (statusFilter !== 'ALL') {
      result = result.filter(sheet => sheet.productionStatus === statusFilter);
    }
    setFilteredSheets(result);
  };

  const getPendingCount = () => {
    return sheets.filter(s => s.productionStatus === 'PENDING_APPROVAL').length;
  };

  /* ── field handlers with validation ── */
  const handleSheetsChange = (e) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, String(MAX_SHEETS).length);
    setFormData({ ...formData, numberOfSheets: raw });
    if (!raw) { setSheetsError('Number of sheets is required'); return; }
    const n = parseInt(raw);
    if (n < 1) { setSheetsError('Must be at least 1'); return; }
    if (n > MAX_SHEETS) { setSheetsError(`Cannot exceed ${MAX_SHEETS.toLocaleString()} sheets`); return; }
    if (stockInfo && n > stockInfo.maxSheetsPossible) {
      setSheetsError(`Exceeds available stock (max: ${stockInfo.maxSheetsPossible})`);
    } else {
      setSheetsError('');
    }
  };

  const handleLengthChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, lengthPerSheet: val });
    if (!val) { setLengthError('Length is required'); return; }
    const n = parseFloat(val);
    if (isNaN(n) || n <= 0) { setLengthError('Must be greater than 0'); return; }
    setLengthError('');
  };

  const handleProdNotesChange = (e) => {
    const val = e.target.value;
    setFormData({ ...formData, notes: val });
    setProdNotesError(val.length > PROD_NOTES_MAX ? `Notes must not exceed ${PROD_NOTES_MAX} characters` : '');
  };

  const canSubmitProduction = () => {
    if (!formData.numberOfSheets) return false;
    if (sheetsError || prodNotesError) return false;
    if (stockInfo && parseInt(formData.numberOfSheets) > stockInfo.maxSheetsPossible) return false;
    return true;
  };

  const handleCreateSubmit = async (e) => {
    if (e?.preventDefault) e.preventDefault();
    setError('');
    setSuccess('');
    if (!canSubmitProduction()) return;
    setProcessing(true);
    try {
      const submitData = {
        numberOfSheets: parseInt(formData.numberOfSheets),
        lengthPerSheet: 3,
        productionDate: formData.productionDate ? new Date(formData.productionDate).toISOString() : null,
        notes: formData.notes,
        color: PRODUCTION_COLOR,
        width: PRODUCTION_WIDTH,
        type: PRODUCTION_TYPE,
        bg: PRODUCTION_BG
      };
      await inventoryApiService.createRoofingSheet(token, submitData);
      setSuccess('Production recorded successfully! Waiting for stock manager approval.');
      setShowCreateModal(false);
      resetForm();
      fetchData();
      if (onUpdate) onUpdate();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleApproveProduction = async () => {
    setError('');
    setSuccess('');
    setProcessing(true);
    try {
      const submitData = {
        correctedNumberOfSheets: approvalData.correctedNumberOfSheets ? 
          parseInt(approvalData.correctedNumberOfSheets) : null,
        notes: approvalData.notes || null
      };
      await inventoryApiService.approveProduction(token, selectedSheet.id, submitData);
      const message = approvalData.correctedNumberOfSheets ? 
        `Production approved with corrected count: ${approvalData.correctedNumberOfSheets} sheets` :
        'Production approved successfully!';
      setSuccess(message);
      setShowApproveModal(false);
      setSelectedSheet(null);
      setApprovalData({ correctedNumberOfSheets: '', notes: '' });
      fetchData();
      if (onUpdate) onUpdate();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async () => {
    setError('');
    setSuccess('');
    setProcessing(true);
    try {
      await inventoryApiService.deleteRoofingSheet(token, selectedSheet.id);
      setSuccess('Production record deleted successfully!');
      setShowDeleteModal(false);
      setSelectedSheet(null);
      fetchData();
      if (onUpdate) onUpdate();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const openDetailsModal = (sheet) => {
    setSelectedSheet(sheet);
    setShowDetailsModal(true);
  };

  const openApproveModal = (sheet) => {
    setSelectedSheet(sheet);
    setApprovalData({ correctedNumberOfSheets: '', notes: '' });
    setShowApproveModal(true);
  };

  const resetForm = () => {
    setFormData({
      numberOfSheets: '',
      lengthPerSheet: DEFAULT_SHEET_LENGTH,
      productionDate: '',
      notes: ''
    });
    setSheetsError('');
    setLengthError('');
    setProdNotesError('');
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setShowDetailsModal(false);
    setShowDeleteModal(false);
    setShowStockInfoModal(false);
    setShowApproveModal(false);
    setSelectedSheet(null);
    resetForm();
    setApprovalData({ correctedNumberOfSheets: '', notes: '' });
  };

  if (loading && sheets.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-12 h-12 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading production data...</p>
        </div>
      </div>
    );
  }

  const pendingCount = getPendingCount();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            {isStockManager && !isProductionManager ? 'Production Approvals' : 'Production Management'}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {isStockManager && !isProductionManager 
              ? 'Review and approve finished production records' 
              : 'Record roofing sheet production'}
          </p>
        </div>
        <div className="flex gap-2">
          {isProductionManager && (
            <>
              <button
                onClick={() => setShowStockInfoModal(true)}
                className="flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors touch-manipulation"
              >
                <Info className="w-5 h-5" />
                Stock Info
              </button>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center justify-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors touch-manipulation"
              >
                <Plus className="w-5 h-5" />
                Record Production
              </button>
            </>
          )}
        </div>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-start justify-between gap-2">
          <span className="break-words flex-1">{success}</span>
          <button onClick={() => setSuccess('')} className="flex-shrink-0 touch-manipulation">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start justify-between gap-2">
          <span className="break-words flex-1">{error}</span>
          <button onClick={() => setError('')} className="flex-shrink-0 touch-manipulation">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Pending Approvals Notification */}
      {isStockManager && pendingCount > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg px-4 py-3 flex items-center gap-3">
          <div className="w-8 h-8 bg-orange-500 rounded-full flex items-center justify-center flex-shrink-0">
            <Clock className="w-4 h-4 text-white" />
          </div>
          <p className="text-orange-800 text-sm flex-1">
            <strong>{pendingCount}</strong> production record{pendingCount !== 1 ? 's' : ''} waiting for approval.
          </p>
          <button
            onClick={() => setStatusFilter('PENDING_APPROVAL')}
            className="px-3 py-1.5 bg-orange-500 text-white rounded-md hover:bg-orange-600 transition-colors text-xs font-medium flex-shrink-0"
          >
            Review
          </button>
        </div>
      )}

      {/* Combined Stats Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {isProductionManager && stockInfo && (
          <div className="px-5 pt-4 pb-3 bg-gradient-to-r from-primary-50 to-blue-50 border-b border-primary-100">
            <p className="text-[10px] font-semibold text-primary-500 uppercase tracking-widest mb-2">Current Production Stock</p>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-[11px] text-gray-500 mb-0.5">Available Material</p>
                <p className="text-xl font-bold text-primary-600 leading-none">
                  {stockInfo.totalAvailableLength} <span className="text-sm font-medium">m</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 mb-0.5">Max Sheets (3m)</p>
                <p className="text-xl font-bold text-primary-600 leading-none">
                  {stockInfo.maxSheetsPossible} <span className="text-sm font-medium">sheets</span>
                </p>
              </div>
              <div>
                <p className="text-[11px] text-gray-500 mb-0.5">Available Coils</p>
                <p className="text-xl font-bold text-primary-600 leading-none">
                  {stockInfo.numberOfCoilsAvailable} <span className="text-sm font-medium">coils</span>
                </p>
              </div>
            </div>
          </div>
        )}
        <div className="px-5 pt-3 pb-4">
          <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest mb-3">Production Summary</p>
          <div className="grid grid-cols-3 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-[11px] text-gray-500 leading-tight">Total</p>
                <p className="text-xl font-bold text-blue-600 leading-none">{sheets.length}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-green-50 rounded-lg flex items-center justify-center flex-shrink-0">
                <CheckCircle className="w-4 h-4 text-green-600" />
              </div>
              <div>
                <p className="text-[11px] text-gray-500 leading-tight">Approved</p>
                <p className="text-xl font-bold text-green-600 leading-none">
                  {sheets.filter(s => s.productionStatus === 'APPROVED').length}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-orange-50 rounded-lg flex items-center justify-center flex-shrink-0">
                <Clock className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <p className="text-[11px] text-gray-500 leading-tight">Pending</p>
                <p className="text-xl font-bold text-orange-500 leading-none">{pendingCount}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by production number or notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none appearance-none bg-white"
            >
              <option value="ALL">All Status</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
            </select>
          </div>
        </div>
        <div className="mt-3 text-sm text-gray-600">
          Showing {filteredSheets.length} of {sheets.length} production records
        </div>
      </div>

      {/* Productions Table - Desktop */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Production #</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Sheets</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Total Length</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Produced By</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredSheets.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                    No production records found
                  </td>
                </tr>
              ) : (
                filteredSheets.map((sheet) => (
                  <tr key={sheet.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800">{sheet.productionNumber}</div>
                      {sheet.productionDate && (
                        <div className="text-sm text-gray-500">
                          {new Date(sheet.productionDate).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800">{sheet.numberOfSheets} sheets</div>
                      {sheet.initialNumberOfSheets !== sheet.numberOfSheets && (
                        <div className="text-xs text-orange-600">Originally: {sheet.initialNumberOfSheets}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-800">{sheet.totalLengthRequired}m</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-800">{sheet.producedBy || 'N/A'}</div>
                      {sheet.approvedBy && (
                        <div className="text-xs text-green-600">Approved by: {sheet.approvedBy}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        sheet.productionStatus === 'APPROVED' 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-orange-100 text-orange-800'
                      }`}>
                        {sheet.productionStatus === 'PENDING_APPROVAL' ? 'Pending' : 'Approved'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openDetailsModal(sheet)}
                          className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {isStockManager && sheet.productionStatus === 'PENDING_APPROVAL' && (
                          <button
                            onClick={() => openApproveModal(sheet)}
                            className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Approve Production"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        )}
                        {(user?.role === 'ROLE_ADMIN') && (
                          <button
                            onClick={() => { setSelectedSheet(sheet); setShowDeleteModal(true); }}
                            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Productions Cards - Mobile */}
      <div className="md:hidden space-y-4">
        {filteredSheets.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No production records found</p>
          </div>
        ) : (
          filteredSheets.map((sheet) => (
            <div key={sheet.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800">{sheet.productionNumber}</h3>
                  <p className="text-sm text-gray-600">
                    {sheet.productionDate ? new Date(sheet.productionDate).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                  sheet.productionStatus === 'APPROVED' 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-orange-100 text-orange-800'
                }`}>
                  {sheet.productionStatus === 'PENDING_APPROVAL' ? 'Pending' : 'Approved'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                <div>
                  <p className="text-gray-600">Sheets</p>
                  <p className="font-medium text-gray-800">{sheet.numberOfSheets}</p>
                  {sheet.initialNumberOfSheets !== sheet.numberOfSheets && (
                    <p className="text-xs text-orange-600">Was: {sheet.initialNumberOfSheets}</p>
                  )}
                </div>
                <div>
                  <p className="text-gray-600">Total Length</p>
                  <p className="font-medium text-gray-800">{sheet.totalLengthRequired}m</p>
                </div>
                <div className="col-span-2">
                  <p className="text-gray-600">Produced By</p>
                  <p className="font-medium text-gray-800">{sheet.producedBy || 'N/A'}</p>
                  {sheet.approvedBy && (
                    <p className="text-xs text-green-600">Approved by: {sheet.approvedBy}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2 pt-3 border-t border-gray-200">
                <button
                  onClick={() => openDetailsModal(sheet)}
                  className="flex-1 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors text-sm"
                >
                  Details
                </button>
                {isStockManager && sheet.productionStatus === 'PENDING_APPROVAL' && (
                  <button
                    onClick={() => openApproveModal(sheet)}
                    className="flex-1 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                  >
                    Approve
                  </button>
                )}
                {(user?.role === 'ROLE_ADMIN') && (
                  <button
                    onClick={() => { setSelectedSheet(sheet); setShowDeleteModal(true); }}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* ── Create Production Modal — compact ── */}
      {showCreateModal && isProductionManager && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[92vh]">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-800">Record Production</h2>
                <p className="text-xs text-gray-400 mt-0.5">Enter details for this production run</p>
              </div>
              <button onClick={closeModal} disabled={processing}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3">

              {/* Stock availability banner */}
              {stockInfo && (
                <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 rounded-xl px-3 py-2.5 text-xs">
                  <Package className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                  <span className="text-indigo-700">
                    Available: <strong>{stockInfo.totalAvailableLength}m</strong>
                    {' · '}Max sheets: <strong>{stockInfo.maxSheetsPossible}</strong>
                    {' · '}{stockInfo.numberOfCoilsAvailable} coil{stockInfo.numberOfCoilsAvailable !== 1 ? 's' : ''}
                  </span>
                </div>
              )}

              {/* Number of sheets + Length per sheet */}
              <div className="grid grid-cols-2 gap-3">
                <Field label="No. of Sheets" icon={FileText} required error={sheetsError}>
                  <PInput
                    type="number"
                    min="1"
                    max={MAX_SHEETS}
                    value={formData.numberOfSheets}
                    onChange={handleSheetsChange}
                    placeholder="e.g. 500"
                    disabled={processing}
                    className={sheetsError ? 'border-red-300 focus:ring-red-300' : ''}
                  />
                  {formData.numberOfSheets && !sheetsError && stockInfo && (
                    <span className="text-[10px] text-green-600 mt-0.5 block">✓ Sufficient stock</span>
                  )}
                  {!sheetsError && (
                    <span className="text-[10px] text-gray-300 mt-0.5 block">Max: {MAX_SHEETS.toLocaleString()}</span>
                  )}
                </Field>

                <Field label="Length / Sheet (m)" icon={TrendingDown} required
                  hint="Fixed standard length">
                  <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                    <span className="text-sm font-semibold text-indigo-600">3 m</span>
                    <span className="text-xs text-gray-400">· standard · fixed</span>
                  </div>
                </Field>
              </div>

              {/* Total material required — read-only computed */}
              <Field label="Total Material Required">
                <div className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-lg px-3 py-2">
                  <span className="text-sm font-semibold text-indigo-600">
                    {formData.numberOfSheets
                      ? `${(parseFloat(formData.numberOfSheets) * 3).toFixed(2)} m`
                      : '—'}
                  </span>
                  <span className="text-xs text-gray-400">· auto-calculated</span>
                </div>
              </Field>

              {/* Production date */}
              <Field label="Production Date & Time" icon={Calendar}>
                <PInput
                  type="datetime-local"
                  value={formData.productionDate}
                  onChange={(e) => setFormData({ ...formData, productionDate: e.target.value })}
                  disabled={processing}
                />
              </Field>

              {/* Notes with char counter */}
              <Field label="Notes" icon={AlertCircle} error={prodNotesError}>
                <textarea
                  value={formData.notes}
                  onChange={handleProdNotesChange}
                  rows={2}
                  placeholder="Optional notes about this production run…"
                  disabled={processing}
                  maxLength={PROD_NOTES_MAX + 10}
                  className={`w-full px-3 py-2 text-sm border rounded-lg resize-none
                    focus:outline-none focus:ring-2 focus:border-transparent
                    disabled:bg-gray-50 placeholder-gray-300 transition-all
                    ${prodNotesError
                      ? 'border-red-300 focus:ring-red-300'
                      : 'border-gray-200 focus:ring-indigo-400'}`}
                />
                <CharCount current={formData.notes.length} max={PROD_NOTES_MAX} />
              </Field>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0">
              {error && <p className="text-xs text-red-500 mb-3 text-center">{error}</p>}
              <div className="flex gap-2">
                <button onClick={closeModal} disabled={processing}
                  className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium">
                  Cancel
                </button>
                <button
                  onClick={handleCreateSubmit}
                  disabled={processing || !canSubmitProduction()}
                  className="flex-1 py-2.5 text-sm bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
                >
                  {processing
                    ? <><Loader className="w-4 h-4 animate-spin" />Recording…</>
                    : <><Plus className="w-4 h-4" />Record Production</>}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Approve Production Modal — compact ── */}
      {showApproveModal && selectedSheet && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[92vh]">

            {/* Header */}
            <div className="bg-gradient-to-r from-green-600 to-emerald-500 rounded-t-2xl px-5 py-4 flex items-start justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-1.5 bg-white/20 rounded-lg">
                  <Check className="w-4 h-4 text-white" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white leading-tight">Approve Production</h2>
                  <p className="text-xs text-white/75 mt-0.5">{selectedSheet.productionNumber}</p>
                </div>
              </div>
              <button onClick={closeModal} disabled={processing}
                className="p-1 hover:bg-white/20 rounded-lg transition-colors ml-4">
                <X className="w-4 h-4 text-white" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3">

              {/* Production summary tiles */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-gray-50 border border-gray-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mb-1">Reported</p>
                  <p className="text-lg font-bold text-gray-800 leading-none">{selectedSheet.initialNumberOfSheets}</p>
                  <p className="text-[10px] text-gray-400 mt-0.5">sheets</p>
                </div>
                <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] text-indigo-500 font-semibold uppercase tracking-wide mb-1">Length</p>
                  <p className="text-lg font-bold text-indigo-700 leading-none">{selectedSheet.totalLengthRequired}</p>
                  <p className="text-[10px] text-indigo-400 mt-0.5">metres</p>
                </div>
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3 text-center">
                  <p className="text-[10px] text-amber-500 font-semibold uppercase tracking-wide mb-1">Produced By</p>
                  <p className="text-xs font-bold text-amber-800 leading-tight mt-0.5 truncate">{selectedSheet.producedBy || '—'}</p>
                </div>
              </div>

              {/* Info row */}
              <div className="flex items-start gap-2 bg-blue-50 border border-blue-100 rounded-xl px-3 py-2.5 text-xs text-blue-700">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-blue-500" />
                <span>
                  Verify the actual sheet count in the warehouse. Leave the corrected count empty if it matches the reported count.
                </span>
              </div>

              {/* Corrected count */}
              <Field label="Corrected Sheet Count" icon={FileText}
                hint={`Leave empty to approve as ${selectedSheet.initialNumberOfSheets} sheets`}>
                <PInput
                  type="number"
                  min="1"
                  value={approvalData.correctedNumberOfSheets}
                  onChange={(e) => setApprovalData(p => ({ ...p, correctedNumberOfSheets: e.target.value }))}
                  placeholder={`Reported: ${selectedSheet.initialNumberOfSheets}`}
                  disabled={processing}
                />
                {approvalData.correctedNumberOfSheets &&
                  parseInt(approvalData.correctedNumberOfSheets) !== selectedSheet.initialNumberOfSheets && (
                  <span className="text-[10px] text-orange-600 mt-0.5 block flex items-center gap-1">
                    ⚠ Count will change from {selectedSheet.initialNumberOfSheets} → {approvalData.correctedNumberOfSheets} sheets
                  </span>
                )}
              </Field>

              {/* Approval notes */}
              <Field label="Approval Notes" icon={AlertCircle}>
                <textarea
                  value={approvalData.notes}
                  onChange={(e) => setApprovalData(p => ({ ...p, notes: e.target.value }))}
                  rows={2}
                  placeholder="Optional notes about this approval or any corrections…"
                  disabled={processing}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg resize-none
                    focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent
                    disabled:bg-gray-50 placeholder-gray-300 transition-all"
                />
              </Field>

              {/* What happens next */}
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-3">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">After approval</p>
                <ul className="space-y-1.5">
                  {[
                    { text: 'Status changes to "Approved"', color: 'bg-green-400' },
                    { text: 'Record appears in finished goods inventory', color: 'bg-blue-400' },
                    { text: 'Your approval is timestamped', color: 'bg-indigo-400' },
                    ...(approvalData.correctedNumberOfSheets ? [{
                      text: `Count updated to ${approvalData.correctedNumberOfSheets} sheets`,
                      color: 'bg-orange-400'
                    }] : []),
                  ].map((item, i) => (
                    <li key={i} className="flex items-center gap-2 text-xs text-gray-600">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.color}`} />
                      {item.text}
                    </li>
                  ))}
                </ul>
              </div>

            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0 flex gap-2">
              <button
                onClick={closeModal}
                disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleApproveProduction}
                disabled={processing}
                className="flex-1 py-2.5 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {processing
                  ? <><Loader className="w-4 h-4 animate-spin" />Approving…</>
                  : <><Check className="w-4 h-4" />Approve Production</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Details Modal — compact ── */}
      {showDetailsModal && selectedSheet && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-800">{selectedSheet.productionNumber}</h2>
                <p className="text-xs text-gray-400 mt-0.5">Production Details</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold ${
                  selectedSheet.productionStatus === 'APPROVED'
                    ? 'bg-green-100 text-green-700'
                    : 'bg-orange-100 text-orange-700'
                }`}>
                  {selectedSheet.productionStatus === 'APPROVED'
                    ? <><CheckCircle className="w-3 h-3" />Approved</>
                    : <><Clock className="w-3 h-3" />Pending</>}
                </span>
                <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">

              {/* Key stats grid */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { label: 'Sheets Produced', value: selectedSheet.numberOfSheets },
                  { label: 'Length / Sheet',  value: `${selectedSheet.lengthPerSheet}m` },
                  { label: 'Material Used',   value: `${selectedSheet.totalLengthRequired}m` },
                  { label: 'Production Date', value: selectedSheet.productionDate
                      ? new Date(selectedSheet.productionDate).toLocaleDateString()
                      : '—' },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">{label}</p>
                    <p className="text-sm font-semibold text-gray-800">{value}</p>
                  </div>
                ))}
              </div>

              {/* Correction note */}
              {selectedSheet.initialNumberOfSheets !== selectedSheet.numberOfSheets && (
                <div className="flex items-center gap-2 bg-orange-50 border border-orange-100 rounded-xl px-3 py-2 text-xs text-orange-700">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  Corrected from {selectedSheet.initialNumberOfSheets} sheets
                </div>
              )}

              {/* People */}
              <div className="grid grid-cols-2 gap-2">
                <div className="bg-gray-50 rounded-xl p-3">
                  <p className="text-xs text-gray-400 mb-0.5">Produced By</p>
                  <p className="text-sm font-semibold text-gray-800">{selectedSheet.producedBy || '—'}</p>
                  {selectedSheet.createdAt && (
                    <p className="text-[10px] text-gray-400 mt-0.5">
                      {new Date(selectedSheet.createdAt).toLocaleString()}
                    </p>
                  )}
                </div>
                {selectedSheet.approvedBy ? (
                  <div className="bg-green-50 rounded-xl p-3 border border-green-100">
                    <p className="text-xs text-green-600 mb-0.5 flex items-center gap-1">
                      <Award className="w-3 h-3" />Approved By
                    </p>
                    <p className="text-sm font-semibold text-green-800">{selectedSheet.approvedBy}</p>
                    {selectedSheet.approvedAt && (
                      <p className="text-[10px] text-green-600 mt-0.5">
                        {new Date(selectedSheet.approvedAt).toLocaleString()}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="bg-gray-50 rounded-xl p-3">
                    <p className="text-xs text-gray-400 mb-0.5">Approved By</p>
                    <p className="text-sm text-gray-400 italic">Not yet approved</p>
                  </div>
                )}
              </div>

              {/* Coils used */}
              {selectedSheet.coilsUsed?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                    Coils Used ({selectedSheet.coilsUsed.length})
                  </p>
                  <div className="space-y-2">
                    {selectedSheet.coilsUsed.map((usage, i) => (
                      <div key={i} className="flex items-center gap-3 bg-gray-50 border border-gray-200 rounded-xl p-3">
                        <div className="w-7 h-7 bg-indigo-100 text-indigo-600 rounded-lg flex items-center justify-center text-xs font-bold shrink-0">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-gray-800">{usage.coilStockEntryId}</p>
                          <p className="text-xs text-gray-400">{usage.coilColor}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-indigo-600">{usage.lengthUsed}m</p>
                          <p className="text-[10px] text-gray-400">consumed</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Notes */}
              {selectedSheet.notes && (
                <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                  <p className="text-xs font-semibold text-amber-600 mb-1">Notes</p>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{selectedSheet.notes}</p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0 flex gap-2">
              <button
                onClick={closeModal}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              >
                Close
              </button>
              {isStockManager && selectedSheet.productionStatus === 'PENDING_APPROVAL' && (
                <button
                  onClick={() => { setShowDetailsModal(false); openApproveModal(selectedSheet); }}
                  className="flex-1 py-2.5 text-sm bg-green-600 text-white rounded-xl hover:bg-green-700 active:scale-95 transition-all font-semibold flex items-center justify-center gap-2"
                >
                  <Check className="w-4 h-4" /> Approve Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Stock Info Modal — compact ── */}
      {showStockInfoModal && stockInfo && isProductionManager && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg flex flex-col max-h-[90vh]">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-800">Production Stock Info</h2>
                <p className="text-xs text-gray-400 mt-0.5">Current availability for production</p>
              </div>
              <button onClick={closeModal} className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable body */}
            <div className="overflow-y-auto flex-1 px-5 py-4 space-y-4">

              {/* 3 stat tiles */}
              <div className="grid grid-cols-3 gap-2">
                {[
                  { label: 'Available Material', value: `${stockInfo.totalAvailableLength} m` },
                  { label: 'Max Sheets (3m)',     value: stockInfo.maxSheetsPossible },
                  { label: 'Available Coils',     value: stockInfo.numberOfCoilsAvailable },
                ].map(({ label, value }) => (
                  <div key={label} className="bg-indigo-50 border border-indigo-100 rounded-xl p-3 text-center">
                    <p className="text-[10px] text-indigo-500 font-semibold uppercase tracking-wide mb-1">{label}</p>
                    <p className="text-lg font-bold text-indigo-700 leading-none">{value}</p>
                  </div>
                ))}
              </div>

              {/* Required specs */}
              {stockInfo.requiredSpecs && (
                <div className="bg-gray-50 border border-gray-200 rounded-xl p-3">
                  <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1.5">
                    Required Specifications
                  </p>
                  <p className="text-sm text-gray-700">{stockInfo.requiredSpecs}</p>
                </div>
              )}

              {/* Important notes */}
              <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                <p className="text-xs font-semibold text-amber-600 uppercase tracking-wide mb-2">
                  ℹ️ Important Notes
                </p>
                <ul className="space-y-1.5">
                  {[
                    'Only coils with the required specifications can be used for production',
                    'System automatically selects and deducts from the oldest coils first',
                    'If one coil isn\'t enough, multiple coils will be used automatically',
                    'Coil status updates automatically based on remaining material',
                  ].map((note, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-amber-800">
                      <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />
                      {note}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0">
              <button
                onClick={closeModal}
                className="w-full py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Delete Confirmation Modal — compact ── */}
      {showDeleteModal && selectedSheet && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md flex flex-col">

            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 shrink-0">
              <div>
                <h2 className="text-base font-bold text-gray-800">Delete Production Record</h2>
                <p className="text-xs text-gray-400 mt-0.5">{selectedSheet.productionNumber}</p>
              </div>
              <button onClick={closeModal} disabled={processing}
                className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="px-5 py-5 space-y-4">
              <div className="flex flex-col items-center text-center gap-3">
                <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center">
                  <Trash2 className="w-7 h-7 text-red-600" />
                </div>
                <p className="text-sm text-gray-600">
                  Are you sure you want to delete{' '}
                  <span className="font-semibold text-gray-800">{selectedSheet.productionNumber}</span>?
                  This action cannot be undone.
                </p>
              </div>
              <div className="flex items-start gap-2 bg-yellow-50 border border-yellow-100 rounded-xl px-3 py-2.5 text-xs text-yellow-800">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-yellow-600" />
                This will <strong>not</strong> restore material back to the coils.
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-4 border-t border-gray-100 shrink-0 flex gap-2">
              <button
                onClick={closeModal}
                disabled={processing}
                className="flex-1 py-2.5 text-sm border border-gray-200 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={processing}
                className="flex-1 py-2.5 text-sm bg-red-600 text-white rounded-xl hover:bg-red-700 active:scale-95 transition-all font-semibold disabled:opacity-40 flex items-center justify-center gap-2"
              >
                {processing
                  ? <><Loader className="w-4 h-4 animate-spin" />Deleting…</>
                  : <><Trash2 className="w-4 h-4" />Delete</>}
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ProductionManagement;