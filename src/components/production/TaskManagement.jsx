import React, { useState, useEffect } from 'react';
import { 
  Clock, Play, CheckCircle, X, Loader, AlertCircle, 
  Package, Calendar, TrendingUp, Award, Box, Edit
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import taskApiService from '../../services/taskApiService';

const TaskManagement = ({ onTaskComplete }) => {
  const { token } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [processing, setProcessing] = useState(false);
  
  const [selectedShift, setSelectedShift] = useState('MORNING');
  const [selectedTask, setSelectedTask] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showCompleteModal, setShowCompleteModal] = useState(false);
  const [showProgressModal, setShowProgressModal] = useState(false); // NEW
  
  const [completeData, setCompleteData] = useState({
    finalQuantity: '',
    qualityScore: 100,
    notes: ''
  });

  // NEW: Progress update data
  const [progressData, setProgressData] = useState({
    quantityCompleted: ''
  });

  useEffect(() => {
    fetchActiveTasks();
  }, [selectedShift]);

  const fetchActiveTasks = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await taskApiService.getTodaysActiveTasksForShift(token, selectedShift);
      setTasks(data);
    } catch (err) {
      setError('Failed to fetch tasks: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStartTask = async (taskId) => {
    setProcessing(true);
    setError('');
    setSuccess('');
    
    try {
      await taskApiService.startTask(token, taskId);
      setSuccess('✓ Task started successfully!');
      fetchActiveTasks();
      if (onTaskComplete) onTaskComplete();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  // NEW: Handle progress update
  const handleUpdateProgress = async () => {
    setProcessing(true);
    setError('');
    setSuccess('');
    
    try {
      const quantity = parseInt(progressData.quantityCompleted);
      
      if (isNaN(quantity) || quantity < 0) {
        throw new Error('Please enter a valid quantity');
      }
      
      if (quantity > selectedTask.quantityAssigned) {
        throw new Error(`Quantity cannot exceed ${selectedTask.quantityAssigned}`);
      }
      
      await taskApiService.updateTaskProgress(token, selectedTask.id, quantity);
      setSuccess('✓ Progress updated successfully!');
      setShowProgressModal(false);
      setProgressData({ quantityCompleted: '' });
      fetchActiveTasks();
      if (onTaskComplete) onTaskComplete();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleCompleteTask = async () => {
    setProcessing(true);
    setError('');
    setSuccess('');
    
    try {
      const payload = {
        finalQuantity: completeData.finalQuantity || selectedTask.quantityAssigned,
        qualityScore: completeData.qualityScore || 100,
        notes: completeData.notes || ''
      };
      
      await taskApiService.completeTask(token, selectedTask.id, payload);
      setSuccess('✓ Task completed successfully!');
      setShowCompleteModal(false);
      setCompleteData({ finalQuantity: '', qualityScore: 100, notes: '' });
      fetchActiveTasks();
      if (onTaskComplete) onTaskComplete();
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'ASSIGNED': 'bg-blue-100 text-blue-800 border-blue-200',
      'IN_PROGRESS': 'bg-green-100 text-green-800 border-green-200',
      'COMPLETED': 'bg-gray-100 text-gray-800 border-gray-200',
      'CANCELLED': 'bg-red-100 text-red-800 border-red-200'
    };
    return colors[status] || 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getTaskTypeIcon = (type) => {
    return type === 'PRODUCTION' ? <Package className="w-4 h-4" /> : <Box className="w-4 h-4" />;
  };

  const getTaskTypeLabel = (type) => {
    return type === 'PRODUCTION' ? 'Production' : 'Packing';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader className="w-12 h-12 text-green-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Success/Error Messages */}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 text-green-700 rounded-lg flex items-start gap-3">
          <CheckCircle className="w-5 h-5 flex-shrink-0" />
          <span className="flex-1">{success}</span>
          <button onClick={() => setSuccess('')} className="flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0" />
          <span className="flex-1">{error}</span>
          <button onClick={() => setError('')} className="flex-shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Shift Selector */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-1">
        <div className="grid grid-cols-2 gap-1">
          <button
            onClick={() => setSelectedShift('MORNING')}
            className={`px-4 py-3 rounded-lg transition-all font-medium ${
              selectedShift === 'MORNING'
                ? 'bg-green-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Morning Shift (6 AM - 2 PM)
          </button>
          <button
            onClick={() => setSelectedShift('AFTERNOON')}
            className={`px-4 py-3 rounded-lg transition-all font-medium ${
              selectedShift === 'AFTERNOON'
                ? 'bg-green-600 text-white shadow-md'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Afternoon Shift (2 PM - 10 PM)
          </button>
        </div>
      </div>

      {/* Tasks List */}
      <div className="space-y-4">
        {tasks.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <Package className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">No active tasks for {selectedShift.toLowerCase()} shift</p>
            <p className="text-gray-400 text-sm mt-2">Tasks will appear here when orders enter production</p>
          </div>
        ) : (
          tasks.map((task) => (
            <div key={task.id} className="bg-white rounded-lg shadow-sm border border-gray-200 hover:shadow-md transition-all duration-300">
              <div className="flex flex-col lg:flex-row">
                {/* Left Section - Task Info */}
                <div className="flex-1 p-4 border-b lg:border-b-0 lg:border-r border-gray-100">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {getTaskTypeIcon(task.taskType)}
                        <h3 className="text-lg font-bold text-gray-900 truncate">{task.taskNumber}</h3>
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs font-semibold rounded">
                          {getTaskTypeLabel(task.taskType)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600">{task.taskDescription}</p>
                    </div>
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ml-2 flex-shrink-0 border ${getStatusColor(task.status)}`}>
                      {task.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-xs text-gray-500 space-y-0.5">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3 h-3" />
                      <p>Assigned: {new Date(task.taskDate).toLocaleDateString()}</p>
                    </div>
                    {task.expectedCompletionDate && (
                      <div className="flex items-center gap-2">
                        <Clock className="w-3 h-3" />
                        <p>Expected: {new Date(task.expectedCompletionDate).toLocaleDateString()}</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Middle Section - Progress */}
                <div className="flex-1 p-4 border-b lg:border-b-0 lg:border-r border-gray-100">
                  <h4 className="text-xs font-semibold text-gray-700 mb-3 uppercase tracking-wide">Progress</h4>
                  <div className="space-y-3">
                    <div>
                      <div className="flex justify-between text-sm mb-1">
                        <span className="text-gray-600">Quantity</span>
                        <span className="font-semibold text-gray-800">
                          {task.quantityCompleted} / {task.quantityAssigned}
                        </span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-green-600 h-2 rounded-full transition-all"
                          style={{ width: `${task.completionPercentage || 0}%` }}
                        />
                      </div>
                      <p className="text-xs text-gray-500 mt-1">{task.completionPercentage || 0}% complete</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-sm">
                      <div>
                        <p className="text-xs text-gray-500">Estimated Days</p>
                        <p className="font-semibold text-gray-800">{task.estimatedDays} days</p>
                      </div>
                      {task.actualDays && (
                        <div>
                          <p className="text-xs text-gray-500">Actual Days</p>
                          <p className="font-semibold text-gray-800">{task.actualDays} days</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Section - Actions */}
                <div className="p-4 lg:w-64">
                  {task.status === 'ASSIGNED' && (
                    <button
                      onClick={() => handleStartTask(task.id)}
                      disabled={processing}
                      className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 font-medium"
                    >
                      {processing ? (
                        <>
                          <Loader className="w-5 h-5 animate-spin" />
                          Starting...
                        </>
                      ) : (
                        <>
                          <Play className="w-5 h-5" />
                          Start Task
                        </>
                      )}
                    </button>
                  )}
                  
                  {task.status === 'IN_PROGRESS' && (
                    <div className="space-y-2">
                      {/* NEW: Update Progress Button */}
                      <button
                        onClick={() => { 
                          setSelectedTask(task); 
                          setProgressData({ quantityCompleted: task.quantityCompleted || '' }); 
                          setShowProgressModal(true); 
                        }}
                        disabled={processing}
                        className="w-full px-4 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 font-medium"
                      >
                        <Edit className="w-5 h-5" />
                        Update Progress
                      </button>

                      <button
                        onClick={() => { 
                          setSelectedTask(task); 
                          setCompleteData({ 
                            finalQuantity: task.quantityAssigned, 
                            qualityScore: 100, 
                            notes: '' 
                          }); 
                          setShowCompleteModal(true); 
                        }}
                        disabled={processing}
                        className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2 font-medium"
                      >
                        <CheckCircle className="w-5 h-5" />
                        Complete Task
                      </button>
                    </div>
                  )}

                  {task.status === 'COMPLETED' && (
                    <div className="space-y-2">
                      {task.performanceScore && (
                        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                          <div className="flex items-center gap-2 justify-center">
                            <Award className="w-5 h-5 text-yellow-600" />
                            <span className="font-semibold text-gray-800">
                              Performance: {task.performanceScore}/100
                            </span>
                          </div>
                        </div>
                      )}
                      <div className="text-center text-sm text-gray-500">
                        Completed on {task.completedAt ? new Date(task.completedAt).toLocaleDateString() : 'N/A'}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* NEW: Update Progress Modal */}
      {showProgressModal && selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full my-8">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-xl font-bold text-gray-900">Update Progress</h3>
              <button 
                onClick={() => setShowProgressModal(false)} 
                className="text-gray-400 hover:text-gray-600"
                disabled={processing}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-gray-700 mb-1"><strong>Task:</strong> {selectedTask.taskNumber}</p>
                <p className="text-sm text-gray-700 mb-1"><strong>Type:</strong> {getTaskTypeLabel(selectedTask.taskType)}</p>
                <p className="text-sm text-gray-700 mb-1"><strong>Assigned:</strong> {selectedTask.quantityAssigned} units</p>
                <p className="text-sm text-gray-700"><strong>Current Progress:</strong> {selectedTask.quantityCompleted} units ({selectedTask.completionPercentage}%)</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quantity Completed So Far
                </label>
                <input
                  type="number"
                  min="0"
                  max={selectedTask.quantityAssigned}
                  value={progressData.quantityCompleted}
                  onChange={(e) => setProgressData({ quantityCompleted: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 outline-none"
                  placeholder="Enter completed quantity"
                  disabled={processing}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Enter the total quantity completed so far (max: {selectedTask.quantityAssigned})
                </p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-xs text-gray-600">
                  <strong>Note:</strong> This updates the progress for multi-day tasks. Use "Complete Task" when the entire task is finished.
                </p>
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-gray-200 bg-white">
              <button
                onClick={() => setShowProgressModal(false)}
                disabled={processing}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-semibold disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpdateProgress}
                disabled={processing}
                className="flex-1 px-6 py-3 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-all font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Edit className="w-5 h-5" />
                    Update Progress
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Complete Task Modal */}
      {showCompleteModal && selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full my-8 max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
              <h3 className="text-xl font-bold text-gray-900">Complete Task</h3>
              <button 
                onClick={() => setShowCompleteModal(false)} 
                className="text-gray-400 hover:text-gray-600"
                disabled={processing}
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-gray-700 mb-1"><strong>Task:</strong> {selectedTask.taskNumber}</p>
                <p className="text-sm text-gray-700 mb-1"><strong>Type:</strong> {getTaskTypeLabel(selectedTask.taskType)}</p>
                <p className="text-sm text-gray-700"><strong>Assigned:</strong> {selectedTask.quantityAssigned} units</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Final Quantity Completed
                </label>
                <input
                  type="number"
                  min="0"
                  max={selectedTask.quantityAssigned}
                  value={completeData.finalQuantity}
                  onChange={(e) => setCompleteData({ ...completeData, finalQuantity: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  placeholder={selectedTask.quantityAssigned.toString()}
                  disabled={processing}
                />
                <p className="mt-1 text-xs text-gray-500">
                  Leave empty to use assigned quantity ({selectedTask.quantityAssigned})
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Quality Score (0-100)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={completeData.qualityScore}
                  onChange={(e) => setCompleteData({ ...completeData, qualityScore: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none"
                  disabled={processing}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={completeData.notes}
                  onChange={(e) => setCompleteData({ ...completeData, notes: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 outline-none resize-none"
                  rows="3"
                  placeholder="Add any notes about this task..."
                  disabled={processing}
                />
              </div>
            </div>

            <div className="flex gap-3 p-6 border-t border-gray-200 flex-shrink-0 bg-white">
              <button
                onClick={() => setShowCompleteModal(false)}
                disabled={processing}
                className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-all font-semibold disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCompleteTask}
                disabled={processing}
                className="flex-1 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-all font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {processing ? (
                  <>
                    <Loader className="w-5 h-5 animate-spin" />
                    Completing...
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    Complete Task
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TaskManagement;