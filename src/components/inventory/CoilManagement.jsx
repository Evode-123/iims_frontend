import React, { useState, useEffect } from 'react';
import { 
  Package, Plus, Edit, Trash2, Search, Filter, X, Loader, 
  TrendingDown, AlertCircle, CheckCircle, XCircle
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import { 
  VALID_WIDTHS, VALID_BG, STANDARD_COIL_LENGTH, 
  COIL_STATUS, STATUS_COLORS 
} from '../../utils/constants';

const CoilManagement = () => {
  const { token } = useAuth();
  const [coils, setCoils] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [filteredCoils, setFilteredCoils] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [colorFilter, setColorFilter] = useState('ALL');
  
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedCoil, setSelectedCoil] = useState(null);
  const [processing, setProcessing] = useState(false);

  const [formData, setFormData] = useState({
    stockEntryId: '',
    color: '',
    width: 90,
    length: STANDARD_COIL_LENGTH,
    type: '',
    bg: 28,
    supplierId: '',
    driverName: '',
    driverPhone: '',
    carPlateNo: '',
    deliveryDate: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [searchTerm, statusFilter, colorFilter, coils]);

  const fetchData = async () => {
    setLoading(true);
    setError('');
    try {
      const [coilsData, suppliersData] = await Promise.all([
        inventoryApiService.getAllCoils(token),
        inventoryApiService.getAllSuppliers(token)
      ]);
      setCoils(coilsData);
      setSuppliers(suppliersData);
      setFilteredCoils(coilsData);
    } catch (err) {
      setError('Failed to fetch data: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const applyFilters = () => {
    let result = [...coils];

    if (searchTerm) {
      result = result.filter(coil => 
        coil.stockEntryId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        coil.color?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        coil.type?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        coil.supplierName?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'ALL') {
      result = result.filter(coil => coil.status === statusFilter);
    }

    if (colorFilter !== 'ALL') {
      result = result.filter(coil => coil.color === colorFilter);
    }

    setFilteredCoils(result);
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setProcessing(true);
    
    try {
      const submitData = {
        ...formData,
        deliveryDate: formData.deliveryDate ? new Date(formData.deliveryDate).toISOString() : null
      };
      await inventoryApiService.createCoil(token, submitData);
      setSuccess('Coil created successfully!');
      setShowCreateModal(false);
      resetForm();
      fetchData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setProcessing(true);
    
    try {
      const submitData = {
        ...formData,
        deliveryDate: formData.deliveryDate ? new Date(formData.deliveryDate).toISOString() : null
      };
      await inventoryApiService.updateCoil(token, selectedCoil.id, submitData);
      setSuccess('Coil updated successfully!');
      setShowEditModal(false);
      setSelectedCoil(null);
      resetForm();
      fetchData();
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
      await inventoryApiService.deleteCoil(token, selectedCoil.id);
      setSuccess('Coil deleted successfully!');
      setShowDeleteModal(false);
      setSelectedCoil(null);
      fetchData();
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const openEditModal = (coil) => {
    setSelectedCoil(coil);
    setFormData({
      stockEntryId: coil.stockEntryId || '',
      color: coil.color || '',
      width: coil.width || 90,
      length: coil.length || STANDARD_COIL_LENGTH,
      type: coil.type || '',
      bg: coil.bg || 28,
      supplierId: coil.supplierId || '',
      driverName: coil.driverName || '',
      driverPhone: coil.driverPhone || '',
      carPlateNo: coil.carPlateNo || '',
      deliveryDate: coil.deliveryDate ? new Date(coil.deliveryDate).toISOString().slice(0, 16) : '',
      notes: coil.notes || ''
    });
    setShowEditModal(true);
  };

  const openDetailsModal = (coil) => {
    setSelectedCoil(coil);
    setShowDetailsModal(true);
  };

  const resetForm = () => {
    setFormData({
      stockEntryId: '',
      color: '',
      width: 90,
      length: STANDARD_COIL_LENGTH,
      type: '',
      bg: 28,
      supplierId: '',
      driverName: '',
      driverPhone: '',
      carPlateNo: '',
      deliveryDate: '',
      notes: ''
    });
  };

  const closeModal = () => {
    setShowCreateModal(false);
    setShowEditModal(false);
    setShowDeleteModal(false);
    setShowDetailsModal(false);
    setSelectedCoil(null);
    resetForm();
  };

  const getUniqueColors = () => {
    return [...new Set(coils.map(coil => coil.color))].filter(Boolean);
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case COIL_STATUS.AVAILABLE:
        return <CheckCircle className="w-4 h-4" />;
      case COIL_STATUS.IN_USE:
        return <TrendingDown className="w-4 h-4" />;
      case COIL_STATUS.DEPLETED:
        return <XCircle className="w-4 h-4" />;
      default:
        return <AlertCircle className="w-4 h-4" />;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader className="w-12 h-12 text-primary-600 animate-spin mx-auto" />
          <p className="mt-4 text-gray-600">Loading coils...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Coil Inventory</h1>
          <p className="text-gray-600 mt-1">Manage coil stock and deliveries</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center justify-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg hover:bg-primary-700 transition-colors touch-manipulation"
        >
          <Plus className="w-5 h-5" />
          Add Coil
        </button>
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

      {/* Stats Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Available</p>
              <h3 className="text-2xl font-bold text-green-600 mt-1">
                {coils.filter(c => c.status === COIL_STATUS.AVAILABLE).length}
              </h3>
            </div>
            <CheckCircle className="w-10 h-10 text-green-600" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">In Use</p>
              <h3 className="text-2xl font-bold text-yellow-600 mt-1">
                {coils.filter(c => c.status === COIL_STATUS.IN_USE).length}
              </h3>
            </div>
            <TrendingDown className="w-10 h-10 text-yellow-600" />
          </div>
        </div>
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-600 text-sm">Depleted</p>
              <h3 className="text-2xl font-bold text-red-600 mt-1">
                {coils.filter(c => c.status === COIL_STATUS.DEPLETED).length}
              </h3>
            </div>
            <XCircle className="w-10 h-10 text-red-600" />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by ID, color, type..."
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
              <option value={COIL_STATUS.AVAILABLE}>Available</option>
              <option value={COIL_STATUS.IN_USE}>In Use</option>
              <option value={COIL_STATUS.DEPLETED}>Depleted</option>
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5 pointer-events-none" />
            <select
              value={colorFilter}
              onChange={(e) => setColorFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none appearance-none bg-white"
            >
              <option value="ALL">All Colors</option>
              {getUniqueColors().map(color => (
                <option key={color} value={color}>{color}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-3 text-sm text-gray-600">
          Showing {filteredCoils.length} of {coils.length} coils
        </div>
      </div>

      {/* Coils Table - Desktop */}
      <div className="hidden md:block bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Stock ID</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Specifications</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Supplier</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-gray-600 uppercase">Remaining</th>
                <th className="px-6 py-4 text-right text-xs font-semibold text-gray-600 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredCoils.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-6 py-8 text-center text-gray-500">
                    No coils found
                  </td>
                </tr>
              ) : (
                filteredCoils.map((coil) => (
                  <tr key={coil.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-medium text-gray-800">{coil.stockEntryId}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <div className="font-medium text-gray-800">{coil.color} - {coil.type}</div>
                        <div className="text-gray-600">Width: {coil.width}cm | BG: {coil.bg}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-800">{coil.supplierName}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[coil.status]}`}>
                        {getStatusIcon(coil.status)}
                        {coil.status}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        <div className="font-medium text-gray-800">{coil.remainingLength}m</div>
                        <div className="text-gray-600">of {coil.length}m</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => openDetailsModal(coil)}
                          className="p-2 text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Package className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => openEditModal(coil)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit Coil"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setSelectedCoil(coil); setShowDeleteModal(true); }}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Coil"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Coils Cards - Mobile */}
      <div className="md:hidden space-y-4">
        {filteredCoils.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No coils found</p>
          </div>
        ) : (
          filteredCoils.map((coil) => (
            <div key={coil.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h3 className="font-semibold text-gray-800">{coil.stockEntryId}</h3>
                  <p className="text-sm text-gray-600">{coil.color} - {coil.type}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-medium ${STATUS_COLORS[coil.status]}`}>
                  {coil.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm mb-4">
                <div>
                  <p className="text-gray-600">Width</p>
                  <p className="font-medium text-gray-800">{coil.width}cm</p>
                </div>
                <div>
                  <p className="text-gray-600">BG</p>
                  <p className="font-medium text-gray-800">{coil.bg}</p>
                </div>
                <div>
                  <p className="text-gray-600">Remaining</p>
                  <p className="font-medium text-gray-800">{coil.remainingLength}m / {coil.length}m</p>
                </div>
                <div>
                  <p className="text-gray-600">Supplier</p>
                  <p className="font-medium text-gray-800 truncate">{coil.supplierName}</p>
                </div>
              </div>

              <div className="flex gap-2 pt-3 border-t border-gray-200">
                <button
                  onClick={() => openDetailsModal(coil)}
                  className="flex-1 py-2 text-primary-600 border border-primary-600 rounded-lg hover:bg-primary-50 transition-colors text-sm"
                >
                  Details
                </button>
                <button
                  onClick={() => openEditModal(coil)}
                  className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => { setSelectedCoil(coil); setShowDeleteModal(true); }}
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Create/Edit Modal */}
      {(showCreateModal || showEditModal) && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full p-6 my-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800">
                {showCreateModal ? 'Add New Coil' : 'Edit Coil'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" disabled={processing}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={showCreateModal ? handleCreateSubmit : handleEditSubmit} className="space-y-6">
              {/* Basic Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Stock Entry ID *</label>
                    <input
                      type="text"
                      value={formData.stockEntryId}
                      onChange={(e) => setFormData({ ...formData, stockEntryId: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      placeholder="e.g., COIL-2024-001"
                      required
                      disabled={processing}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Supplier *</label>
                    <select
                      value={formData.supplierId}
                      onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      required
                      disabled={processing}
                    >
                      <option value="">Select Supplier</option>
                      {suppliers.map(supplier => (
                        <option key={supplier.id} value={supplier.id}>{supplier.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Specifications */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Specifications</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Color *</label>
                    <input
                      type="text"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      placeholder="e.g., Aluzinc, Red"
                      required
                      disabled={processing}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Type *</label>
                    <input
                      type="text"
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      placeholder="e.g., Risse, PPT"
                      required
                      disabled={processing}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Width (cm) *</label>
                    <select
                      value={formData.width}
                      onChange={(e) => setFormData({ ...formData, width: parseInt(e.target.value) })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      required
                      disabled={processing}
                    >
                      {VALID_WIDTHS.map(width => (
                        <option key={width} value={width}>{width} cm</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">BG (Gauge) *</label>
                    <select
                      value={formData.bg}
                      onChange={(e) => setFormData({ ...formData, bg: parseInt(e.target.value) })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      required
                      disabled={processing}
                    >
                      {VALID_BG.map(bg => (
                        <option key={bg} value={bg}>{bg}</option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Length (meters)
                    </label>
                    <input
                      type="number"
                      value={formData.length}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 outline-none"
                      disabled
                    />
                    <p className="text-sm text-gray-500 mt-1">Standard coil length is 4000 meters</p>
                  </div>
                </div>
              </div>

              {/* Delivery Information */}
              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-4">Delivery Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Driver Name</label>
                    <input
                      type="text"
                      value={formData.driverName}
                      onChange={(e) => setFormData({ ...formData, driverName: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      placeholder="Driver's name"
                      disabled={processing}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Driver Phone</label>
                    <input
                      type="tel"
                      value={formData.driverPhone}
                      onChange={(e) => setFormData({ ...formData, driverPhone: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      placeholder="+250 XXX XXX XXX"
                      disabled={processing}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Car Plate No</label>
                    <input
                      type="text"
                      value={formData.carPlateNo}
                      onChange={(e) => setFormData({ ...formData, carPlateNo: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      placeholder="RAD XXX X"
                      disabled={processing}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Delivery Date & Time</label>
                    <input
                      type="datetime-local"
                      value={formData.deliveryDate}
                      onChange={(e) => setFormData({ ...formData, deliveryDate: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                      disabled={processing}
                    />
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
                  rows="3"
                  placeholder="Additional notes or comments"
                  disabled={processing}
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={processing}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={processing}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processing ? (
                    <>
                      <Loader className="w-4 h-4 animate-spin" />
                      {showCreateModal ? 'Creating...' : 'Updating...'}
                    </>
                  ) : (
                    showCreateModal ? 'Create Coil' : 'Update Coil'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && selectedCoil && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-xl max-w-3xl w-full p-6 my-4">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-gray-800">Coil Details</h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xl font-semibold text-gray-800">{selectedCoil.stockEntryId}</h3>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${STATUS_COLORS[selectedCoil.status]}`}>
                    {selectedCoil.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Color</p>
                    <p className="font-medium text-gray-800">{selectedCoil.color}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Type</p>
                    <p className="font-medium text-gray-800">{selectedCoil.type}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Width</p>
                    <p className="font-medium text-gray-800">{selectedCoil.width} cm</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">BG (Gauge)</p>
                    <p className="font-medium text-gray-800">{selectedCoil.bg}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Total Length</p>
                    <p className="font-medium text-gray-800">{selectedCoil.length} m</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Remaining Length</p>
                    <p className="font-medium text-gray-800">{selectedCoil.remainingLength} m</p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-semibold text-gray-800 mb-3">Supplier Information</h3>
                <p className="text-gray-800">{selectedCoil.supplierName}</p>
              </div>

              {(selectedCoil.driverName || selectedCoil.driverPhone || selectedCoil.carPlateNo || selectedCoil.deliveryDate) && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">Delivery Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedCoil.driverName && (
                      <div>
                        <p className="text-sm text-gray-600">Driver Name</p>
                        <p className="font-medium text-gray-800">{selectedCoil.driverName}</p>
                      </div>
                    )}
                    {selectedCoil.driverPhone && (
                      <div>
                        <p className="text-sm text-gray-600">Driver Phone</p>
                        <p className="font-medium text-gray-800">{selectedCoil.driverPhone}</p>
                      </div>
                    )}
                    {selectedCoil.carPlateNo && (
                      <div>
                        <p className="text-sm text-gray-600">Car Plate No</p>
                        <p className="font-medium text-gray-800">{selectedCoil.carPlateNo}</p>
                      </div>
                    )}
                    {selectedCoil.deliveryDate && (
                      <div>
                        <p className="text-sm text-gray-600">Delivery Date</p>
                        <p className="font-medium text-gray-800">
                          {new Date(selectedCoil.deliveryDate).toLocaleString()}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedCoil.notes && (
                <div>
                  <h3 className="text-lg font-semibold text-gray-800 mb-3">Notes</h3>
                  <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">{selectedCoil.notes}</p>
                </div>
              )}

              {selectedCoil.createdAt && (
                <div className="text-sm text-gray-500 pt-4 border-t border-gray-200">
                  Created: {new Date(selectedCoil.createdAt).toLocaleString()}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && selectedCoil && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-gray-800">Delete Coil</h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg transition-colors" disabled={processing}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>
              <p className="text-center text-gray-600">
                Are you sure you want to delete coil{' '}
                <span className="font-semibold text-gray-800">{selectedCoil.stockEntryId}</span>?
                This action cannot be undone.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={closeModal}
                disabled={processing}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={processing}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {processing ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  'Delete'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CoilManagement;