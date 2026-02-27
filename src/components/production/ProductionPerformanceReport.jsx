import React, { useState, useRef } from 'react';
import { 
  FileText, Download, TrendingUp, Award, 
  AlertCircle, Package, Loader, X, CheckCircle, 
  BarChart3, Activity, Users, Calendar, Target,
  ClipboardList, Zap, Clock, TrendingDown
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import inventoryApiService from '../../services/inventoryApiService';
import taskApiService from '../../services/taskApiService';
import html2pdf from 'html2pdf.js';

const ProductionPerformanceReport = () => {
  const { token, user } = useAuth();
  const [reportData, setReportData] = useState(null);
  const [taskData, setTaskData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(false);
  
  const reportRef = useRef(null);
  
  // Default date range: last 30 days
  const [dateRange, setDateRange] = useState({
    startDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16),
    endDate: new Date().toISOString().slice(0, 16)
  });

  const fetchReport = async () => {
    setLoading(true);
    setError('');
    try {
      // Fetch production performance report
      const report = await inventoryApiService.getProductionPerformanceReport(
        token,
        new Date(dateRange.startDate).toISOString(),
        new Date(dateRange.endDate).toISOString()
      );
      setReportData(report);

      // Fetch task statistics
      try {
        const startDate = new Date(dateRange.startDate).toISOString().split('T')[0];
        const endDate = new Date(dateRange.endDate).toISOString().split('T')[0];
        
        const allTasks = await taskApiService.getTasksByDateRange(token, startDate, endDate);
        const overdueTasks = await taskApiService.getOverdueTasks(token);
        
        // Calculate task statistics
        const totalTasks = allTasks.length;
        const completedTasks = allTasks.filter(t => t.status === 'COMPLETED');
        const inProgressTasks = allTasks.filter(t => t.status === 'IN_PROGRESS');
        const assignedTasks = allTasks.filter(t => t.status === 'ASSIGNED');
        const cancelledTasks = allTasks.filter(t => t.status === 'CANCELLED');
        
        const productionTasks = allTasks.filter(t => t.taskType === 'PRODUCTION');
        const packingTasks = allTasks.filter(t => t.taskType === 'PACKING');
        
        const avgPerformance = completedTasks.length > 0
          ? completedTasks.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / completedTasks.length
          : 0;
        
        const avgQuality = completedTasks.length > 0
          ? completedTasks.reduce((sum, t) => sum + (t.qualityScore || 100), 0) / completedTasks.length
          : 0;
        
        const avgCompletionTime = completedTasks.length > 0
          ? completedTasks.reduce((sum, t) => sum + (t.actualDays || 0), 0) / completedTasks.length
          : 0;
        
        // Shift performance
        const morningTasks = completedTasks.filter(t => t.assignedShift === 'MORNING');
        const afternoonTasks = completedTasks.filter(t => t.assignedShift === 'AFTERNOON');
        
        const morningPerf = morningTasks.length > 0
          ? morningTasks.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / morningTasks.length
          : 0;
        
        const afternoonPerf = afternoonTasks.length > 0
          ? afternoonTasks.reduce((sum, t) => sum + (t.performanceScore || 0), 0) / afternoonTasks.length
          : 0;
        
        // On-time vs late completion
        const onTimeTasks = completedTasks.filter(t => {
          if (!t.actualDays || !t.estimatedDays) return false;
          return t.actualDays <= t.estimatedDays;
        });
        
        const lateTasks = completedTasks.filter(t => {
          if (!t.actualDays || !t.estimatedDays) return false;
          return t.actualDays > t.estimatedDays;
        });
        
        // Top performing tasks
        const topTasks = [...completedTasks]
          .sort((a, b) => (b.performanceScore || 0) - (a.performanceScore || 0))
          .slice(0, 10);
        
        setTaskData({
          totalTasks,
          completedTasks: completedTasks.length,
          inProgressTasks: inProgressTasks.length,
          assignedTasks: assignedTasks.length,
          cancelledTasks: cancelledTasks.length,
          overdueTasks: overdueTasks.length,
          
          productionTasks: productionTasks.length,
          packingTasks: packingTasks.length,
          
          avgPerformance: Math.round(avgPerformance * 10) / 10,
          avgQuality: Math.round(avgQuality * 10) / 10,
          avgCompletionTime: Math.round(avgCompletionTime * 10) / 10,
          
          morningShift: {
            tasks: morningTasks.length,
            avgPerformance: Math.round(morningPerf * 10) / 10
          },
          afternoonShift: {
            tasks: afternoonTasks.length,
            avgPerformance: Math.round(afternoonPerf * 10) / 10
          },
          
          onTimeTasks: onTimeTasks.length,
          lateTasks: lateTasks.length,
          onTimeRate: completedTasks.length > 0 
            ? Math.round((onTimeTasks.length / completedTasks.length) * 100 * 10) / 10
            : 0,
          
          topTasks
        });
      } catch (taskErr) {
        console.log('Error fetching task statistics:', taskErr);
        setTaskData(null);
      }
      
    } catch (err) {
      setError('Failed to generate report: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = async () => {
    if (!reportData || !reportRef.current) return;
    
    setGenerating(true);
    
    try {
      const element = reportRef.current;
      
      const opt = {
        margin: [8, 8, 8, 8],
        filename: `Production_Performance_Report_${new Date().toISOString().slice(0, 10)}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { 
          scale: 2,
          useCORS: true,
          logging: false,
          letterRendering: true
        },
        jsPDF: { 
          unit: 'mm', 
          format: 'a4', 
          orientation: 'portrait',
          compress: true
        },
        pagebreak: { 
          mode: ['avoid-all', 'css', 'legacy'],
          avoid: ['.pdf-keep-together', '.metric-card', 'h3']
        }
      };

      await html2pdf().set(opt).from(element).save();
    } catch (err) {
      setError('Failed to generate PDF: ' + err.message);
    } finally {
      setGenerating(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPerformanceGrade = (score) => {
    if (score >= 90) return 'A+';
    if (score >= 80) return 'A';
    if (score >= 70) return 'B';
    if (score >= 60) return 'C';
    return 'D';
  };

  const getCompletionRate = () => {
    if (!taskData || taskData.totalTasks === 0) return 0;
    return Math.round((taskData.completedTasks / taskData.totalTasks) * 100);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Production Performance Report</h1>
          <p className="text-gray-600 mt-1">Comprehensive production and task management analytics</p>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-start justify-between gap-2">
          <span className="break-words flex-1">{error}</span>
          <button onClick={() => setError('')} className="flex-shrink-0 touch-manipulation">
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* Date Range Selector & Generate Button */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">Report Configuration</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input
              type="datetime-local"
              value={dateRange.startDate}
              onChange={(e) => setDateRange({ ...dateRange, startDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              disabled={loading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <input
              type="datetime-local"
              value={dateRange.endDate}
              onChange={(e) => setDateRange({ ...dateRange, endDate: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none"
              disabled={loading}
            />
          </div>

          <div className="flex items-end gap-2">
            <button
              onClick={fetchReport}
              disabled={loading}
              className="flex-1 px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader className="w-5 h-5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <FileText className="w-5 h-5" />
                  Generate Report
                </>
              )}
            </button>
            
            {reportData && (
              <button
                onClick={generatePDF}
                disabled={generating}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                title="Download PDF"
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
        <div ref={reportRef} className="bg-white" style={{ padding: '20px' }}>
          <style>{`
            @media print {
              body {
                margin: 0;
                padding: 0;
              }
              
              .pdf-keep-together {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
              }
              
              .metric-card {
                page-break-inside: avoid !important;
                break-inside: avoid !important;
              }
              
              table {
                page-break-inside: auto !important;
              }
              
              tr {
                page-break-inside: avoid !important;
                page-break-after: auto !important;
              }
              
              thead {
                display: table-header-group !important;
              }
              
              h3 {
                page-break-after: avoid !important;
                page-break-inside: avoid !important;
              }
              
              .section-spacing {
                margin-bottom: 20px !important;
              }
              
              .status-badge {
                display: inline-block !important;
                -webkit-print-color-adjust: exact !important;
                print-color-adjust: exact !important;
                color-adjust: exact !important;
              }
            }
          `}</style>

          {/* Report Header */}
          <div className="pdf-keep-together section-spacing" style={{ borderBottom: '2px solid #e5e7eb', paddingBottom: '16px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
              <div>
                <h2 style={{ fontSize: '28px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 8px 0' }}>
                  Production Performance Report
                </h2>
                <p style={{ color: '#6b7280', margin: 0 }}>Madras Materials Industries</p>
              </div>
              <div style={{ textAlign: 'right', fontSize: '12px', color: '#6b7280' }}>
                <p style={{ margin: '0 0 4px 0' }}>Report Generated: {formatDateTime(reportData.reportGeneratedAt)}</p>
                <p style={{ margin: 0 }}>Generated By: {reportData.generatedBy}</p>
              </div>
            </div>
            
            <div style={{ backgroundColor: '#eff6ff', borderRadius: '8px', padding: '12px' }}>
              <p style={{ fontSize: '13px', color: '#1e40af', margin: 0 }}>
                <span style={{ fontWeight: 600 }}>Report Period:</span>{' '}
                {formatDate(reportData.dateRangeStart)} - {formatDate(reportData.dateRangeEnd)}
              </p>
            </div>
          </div>

          {/* Task Management Overview - NEW SECTION */}
          {taskData && (
            <>
              <div className="pdf-keep-together section-spacing" style={{ backgroundColor: '#ecfdf5', borderLeft: '4px solid #10b981', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
                <div style={{ display: 'flex', gap: '12px', alignItems: 'start' }}>
                  <ClipboardList style={{ width: '24px', height: '24px', color: '#10b981', flexShrink: 0, marginTop: '2px' }} />
                  <div style={{ flex: 1 }}>
                    <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#065f46', margin: '0 0 12px 0' }}>📋 Task Management Summary</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                      <p style={{ color: '#047857', marginBottom: '4px', fontSize: '13px' }}>
                        • Total Tasks: <strong>{taskData.totalTasks}</strong> ({getCompletionRate()}% completion rate)
                      </p>
                      <p style={{ color: '#047857', marginBottom: '4px', fontSize: '13px' }}>
                        • Avg Performance: <strong>{taskData.avgPerformance}/100</strong> (Grade: {getPerformanceGrade(taskData.avgPerformance)})
                      </p>
                      <p style={{ color: '#047857', marginBottom: '4px', fontSize: '13px' }}>
                        • On-Time Delivery: <strong>{taskData.onTimeRate}%</strong> ({taskData.onTimeTasks} of {taskData.completedTasks})
                      </p>
                      <p style={{ color: '#047857', marginBottom: '4px', fontSize: '13px' }}>
                        • Avg Completion Time: <strong>{taskData.avgCompletionTime} days</strong>
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Task Performance Metrics */}
              <div className="pdf-keep-together section-spacing" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <ClipboardList style={{ width: '24px', height: '24px', color: '#10b981' }} />
                  Task Performance Metrics
                </h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #dbeafe, #bfdbfe)', borderRadius: '8px', padding: '12px', border: '1px solid #93c5fd' }}>
                    <p style={{ fontSize: '10px', color: '#1e40af', fontWeight: 500, margin: '0 0 4px 0' }}>Total Tasks</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e3a8a', margin: 0 }}>{taskData.totalTasks}</p>
                  </div>
                  
                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #d1fae5, #a7f3d0)', borderRadius: '8px', padding: '12px', border: '1px solid #6ee7b7' }}>
                    <p style={{ fontSize: '10px', color: '#065f46', fontWeight: 500, margin: '0 0 4px 0' }}>Completed</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#064e3b', margin: 0 }}>{taskData.completedTasks}</p>
                  </div>
                  
                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #fed7aa, #fdba74)', borderRadius: '8px', padding: '12px', border: '1px solid #fb923c' }}>
                    <p style={{ fontSize: '10px', color: '#9a3412', fontWeight: 500, margin: '0 0 4px 0' }}>In Progress</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#7c2d12', margin: 0 }}>{taskData.inProgressTasks}</p>
                  </div>
                  
                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #e9d5ff, #d8b4fe)', borderRadius: '8px', padding: '12px', border: '1px solid #c084fc' }}>
                    <p style={{ fontSize: '10px', color: '#6b21a8', fontWeight: 500, margin: '0 0 4px 0' }}>Avg Performance</p>
                    <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#581c87', margin: 0 }}>{taskData.avgPerformance}/100</p>
                  </div>

                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #ccfbf1, #99f6e4)', borderRadius: '8px', padding: '12px', border: '1px solid #5eead4' }}>
                    <p style={{ fontSize: '10px', color: '#115e59', fontWeight: 500, margin: '0 0 4px 0' }}>Avg Quality</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#134e4a', margin: 0 }}>{taskData.avgQuality}/100</p>
                  </div>

                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #fce7f3, #fbcfe8)', borderRadius: '8px', padding: '12px', border: '1px solid #f9a8d4' }}>
                    <p style={{ fontSize: '10px', color: '#831843', fontWeight: 500, margin: '0 0 4px 0' }}>On-Time Rate</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#701a75', margin: 0 }}>{taskData.onTimeRate}%</p>
                  </div>

                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #cffafe, #a5f3fc)', borderRadius: '8px', padding: '12px', border: '1px solid #67e8f9' }}>
                    <p style={{ fontSize: '10px', color: '#164e63', fontWeight: 500, margin: '0 0 4px 0' }}>Avg Days</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#155e75', margin: 0 }}>{taskData.avgCompletionTime}</p>
                  </div>

                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #fee2e2, #fecaca)', borderRadius: '8px', padding: '12px', border: '1px solid #fca5a5' }}>
                    <p style={{ fontSize: '10px', color: '#991b1b', fontWeight: 500, margin: '0 0 4px 0' }}>Overdue</p>
                    <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#7f1d1d', margin: 0 }}>{taskData.overdueTasks}</p>
                  </div>
                </div>
              </div>

              {/* Task Type Distribution */}
              <div className="pdf-keep-together section-spacing" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Package style={{ width: '24px', height: '24px', color: '#10b981' }} />
                  Task Type Distribution
                </h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #dbeafe, #bfdbfe)', borderRadius: '8px', padding: '20px', border: '2px solid #93c5fd' }}>
                    <p style={{ fontSize: '12px', color: '#1e40af', fontWeight: 500, margin: '0 0 4px 0' }}>Production Tasks</p>
                    <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#1e3a8a', margin: 0 }}>{taskData.productionTasks}</p>
                    <p style={{ fontSize: '11px', color: '#3b82f6', margin: '4px 0 0 0' }}>
                      {taskData.totalTasks > 0 ? Math.round((taskData.productionTasks / taskData.totalTasks) * 100) : 0}% of total
                    </p>
                  </div>

                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #d1fae5, #a7f3d0)', borderRadius: '8px', padding: '20px', border: '2px solid #6ee7b7' }}>
                    <p style={{ fontSize: '12px', color: '#065f46', fontWeight: 500, margin: '0 0 4px 0' }}>Packing Tasks</p>
                    <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#064e3b', margin: 0 }}>{taskData.packingTasks}</p>
                    <p style={{ fontSize: '11px', color: '#10b981', margin: '4px 0 0 0' }}>
                      {taskData.totalTasks > 0 ? Math.round((taskData.packingTasks / taskData.totalTasks) * 100) : 0}% of total
                    </p>
                  </div>
                </div>
              </div>

              {/* Shift Performance Comparison */}
              <div className="pdf-keep-together section-spacing" style={{ marginBottom: '20px' }}>
                <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Users style={{ width: '24px', height: '24px', color: '#10b981' }} />
                  Shift Performance Comparison
                </h3>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #fef3c7, #fde68a)', borderRadius: '8px', padding: '20px', border: '2px solid #fbbf24' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
                      <div>
                        <p style={{ fontSize: '12px', color: '#78350f', fontWeight: 600, margin: 0 }}>Morning Shift (6 AM - 2 PM)</p>
                        <p style={{ fontSize: '10px', color: '#92400e', margin: '2px 0 0 0' }}>{taskData.morningShift.tasks} completed tasks</p>
                      </div>
                      {taskData.morningShift.avgPerformance > taskData.afternoonShift.avgPerformance && (
                        <Award style={{ width: '20px', height: '20px', color: '#f59e0b', flexShrink: 0 }} />
                      )}
                    </div>
                    <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#78350f', margin: 0 }}>{taskData.morningShift.avgPerformance}/100</p>
                    <p style={{ fontSize: '11px', color: '#92400e', margin: '4px 0 0 0' }}>
                      Grade: {getPerformanceGrade(taskData.morningShift.avgPerformance)}
                    </p>
                  </div>

                  <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #e9d5ff, #d8b4fe)', borderRadius: '8px', padding: '20px', border: '2px solid #c084fc' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
                      <div>
                        <p style={{ fontSize: '12px', color: '#581c87', fontWeight: 600, margin: 0 }}>Afternoon Shift (2 PM - 10 PM)</p>
                        <p style={{ fontSize: '10px', color: '#6b21a8', margin: '2px 0 0 0' }}>{taskData.afternoonShift.tasks} completed tasks</p>
                      </div>
                      {taskData.afternoonShift.avgPerformance > taskData.morningShift.avgPerformance && (
                        <Award style={{ width: '20px', height: '20px', color: '#a855f7', flexShrink: 0 }} />
                      )}
                    </div>
                    <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#581c87', margin: 0 }}>{taskData.afternoonShift.avgPerformance}/100</p>
                    <p style={{ fontSize: '11px', color: '#6b21a8', margin: '4px 0 0 0' }}>
                      Grade: {getPerformanceGrade(taskData.afternoonShift.avgPerformance)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Top Performing Tasks */}
              {taskData.topTasks && taskData.topTasks.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Award style={{ width: '24px', height: '24px', color: '#10b981' }} />
                    Top Performing Tasks
                  </h3>
                  
                  <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                    <thead style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                      <tr>
                        <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Task #</th>
                        <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Type</th>
                        <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Shift</th>
                        <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Performance</th>
                        <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Quality</th>
                        <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Days</th>
                        <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Quantity</th>
                      </tr>
                    </thead>
                    <tbody>
                      {taskData.topTasks.map((task, index) => (
                        <tr key={index} style={{ borderBottom: '1px solid #e5e7eb' }}>
                          <td style={{ padding: '10px', fontWeight: 500, color: '#1f2937' }}>{task.taskNumber}</td>
                          <td style={{ padding: '10px', color: '#6b7280' }}>{task.taskType}</td>
                          <td style={{ padding: '10px', color: '#6b7280' }}>{task.assignedShift}</td>
                          <td style={{ padding: '10px', fontWeight: 'bold', color: '#059669' }}>{task.performanceScore}/100</td>
                          <td style={{ padding: '10px', color: '#6b7280' }}>{task.qualityScore}/100</td>
                          <td style={{ padding: '10px', color: '#6b7280' }}>{task.actualDays}/{task.estimatedDays}</td>
                          <td style={{ padding: '10px', color: '#6b7280' }}>{task.quantityCompleted}/{task.quantityAssigned}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}

          {/* Insights Section */}
          {reportData.insights && reportData.insights.length > 0 && (
            <div className="pdf-keep-together section-spacing" style={{ backgroundColor: '#eff6ff', borderLeft: '4px solid #2563eb', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'start' }}>
                <Activity style={{ width: '24px', height: '24px', color: '#2563eb', flexShrink: 0, marginTop: '2px' }} />
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1e3a8a', margin: '0 0 12px 0' }}>📊 Key Insights</h3>
                  <ul style={{ margin: 0, paddingLeft: '20px' }}>
                    {reportData.insights.map((insight, index) => (
                      <li key={index} style={{ color: '#1e40af', marginBottom: '6px' }}>{insight}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Recommendations Section */}
          {reportData.recommendations && reportData.recommendations.length > 0 && (
            <div className="pdf-keep-together section-spacing" style={{ backgroundColor: '#fffbeb', borderLeft: '4px solid #d97706', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'start' }}>
                <AlertCircle style={{ width: '24px', height: '24px', color: '#d97706', flexShrink: 0, marginTop: '2px' }} />
                <div style={{ flex: 1 }}>
                  <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#78350f', margin: '0 0 12px 0' }}>💡 Recommendations</h3>
                  <ul style={{ margin: 0, paddingLeft: '20px' }}>
                    {reportData.recommendations.map((rec, index) => (
                      <li key={index} style={{ color: '#92400e', marginBottom: '6px' }}>{rec}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Production Volume Metrics */}
          <div className="pdf-keep-together section-spacing" style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <BarChart3 style={{ width: '24px', height: '24px', color: '#0284c7' }} />
              Production Volume Metrics
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #dbeafe, #bfdbfe)', borderRadius: '8px', padding: '12px', border: '1px solid #93c5fd' }}>
                <p style={{ fontSize: '10px', color: '#1e40af', fontWeight: 500, margin: '0 0 4px 0' }}>Production Records</p>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#1e3a8a', margin: 0 }}>{reportData.totalProductionRecords}</p>
              </div>
              
              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #d1fae5, #a7f3d0)', borderRadius: '8px', padding: '12px', border: '1px solid #6ee7b7' }}>
                <p style={{ fontSize: '10px', color: '#065f46', fontWeight: 500, margin: '0 0 4px 0' }}>Sheets Produced</p>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#064e3b', margin: 0 }}>{reportData.totalSheetsProduced.toLocaleString()}</p>
              </div>
              
              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #e9d5ff, #d8b4fe)', borderRadius: '8px', padding: '12px', border: '1px solid #c084fc' }}>
                <p style={{ fontSize: '10px', color: '#6b21a8', fontWeight: 500, margin: '0 0 4px 0' }}>Material Consumed</p>
                <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#581c87', margin: 0 }}>{parseFloat(reportData.totalMaterialConsumed).toFixed(1)}m</p>
              </div>
              
              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #e0e7ff, #c7d2fe)', borderRadius: '8px', padding: '12px', border: '1px solid #a5b4fc' }}>
                <p style={{ fontSize: '10px', color: '#3730a3', fontWeight: 500, margin: '0 0 4px 0' }}>Avg Daily Production</p>
                <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#312e81', margin: 0 }}>{reportData.averageDailyProduction.toFixed(1)} sheets</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #fed7aa, #fdba74)', borderRadius: '8px', padding: '12px', border: '1px solid #fb923c' }}>
                <p style={{ fontSize: '10px', color: '#9a3412', fontWeight: 500, margin: '0 0 4px 0' }}>Pending Approval</p>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#7c2d12', margin: 0 }}>{reportData.pendingApprovalSheets}</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #ccfbf1, #99f6e4)', borderRadius: '8px', padding: '12px', border: '1px solid #5eead4' }}>
                <p style={{ fontSize: '10px', color: '#115e59', fontWeight: 500, margin: '0 0 4px 0' }}>Avg Daily Material</p>
                <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#134e4a', margin: 0 }}>{parseFloat(reportData.averageDailyMaterialUsage).toFixed(1)}m</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #fce7f3, #fbcfe8)', borderRadius: '8px', padding: '12px', border: '1px solid #f9a8d4' }}>
                <p style={{ fontSize: '10px', color: '#831843', fontWeight: 500, margin: '0 0 4px 0' }}>Approval Rate</p>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#701a75', margin: 0 }}>{reportData.approvalRate.toFixed(1)}%</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #cffafe, #a5f3fc)', borderRadius: '8px', padding: '12px', border: '1px solid #67e8f9' }}>
                <p style={{ fontSize: '10px', color: '#164e63', fontWeight: 500, margin: '0 0 4px 0' }}>Correction Rate</p>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#155e75', margin: 0 }}>{reportData.correctionRate.toFixed(1)}%</p>
              </div>
            </div>
          </div>

          {/* Quality & Efficiency Metrics */}
          <div className="pdf-keep-together section-spacing" style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Target style={{ width: '24px', height: '24px', color: '#0284c7' }} />
              Quality & Efficiency Metrics
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px' }}>
              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #d1fae5, #a7f3d0)', borderRadius: '8px', padding: '12px', border: '1px solid #6ee7b7' }}>
                <p style={{ fontSize: '10px', color: '#065f46', fontWeight: 500, margin: '0 0 4px 0' }}>Approved Productions</p>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#064e3b', margin: 0 }}>{reportData.approvedProductions}</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #fed7aa, #fdba74)', borderRadius: '8px', padding: '12px', border: '1px solid #fb923c' }}>
                <p style={{ fontSize: '10px', color: '#9a3412', fontWeight: 500, margin: '0 0 4px 0' }}>Corrected Productions</p>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#7c2d12', margin: 0 }}>{reportData.correctedProductions}</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #ede9fe, #ddd6fe)', borderRadius: '8px', padding: '12px', border: '1px solid #c4b5fd' }}>
                <p style={{ fontSize: '10px', color: '#5b21b6', fontWeight: 500, margin: '0 0 4px 0' }}>Efficiency</p>
                <p style={{ fontSize: '20px', fontWeight: 'bold', color: '#4c1d95', margin: 0 }}>{reportData.sheetsPerMeter.toFixed(3)} sh/m</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #ffe4e6, #fecdd3)', borderRadius: '8px', padding: '12px', border: '1px solid #fda4af' }}>
                <p style={{ fontSize: '10px', color: '#881337', fontWeight: 500, margin: '0 0 4px 0' }}>Coils Consumed</p>
                <p style={{ fontSize: '24px', fontWeight: 'bold', color: '#881337', margin: 0 }}>{reportData.coilsConsumed}</p>
              </div>
            </div>
          </div>

          {/* Current Production Capacity */}
          <div className="pdf-keep-together section-spacing" style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Package style={{ width: '24px', height: '24px', color: '#0284c7' }} />
              Current Production Capacity
            </h3>
            
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #d1fae5, #a7f3d0)', borderRadius: '8px', padding: '20px', border: '2px solid #6ee7b7' }}>
                <p style={{ fontSize: '10px', color: '#065f46', fontWeight: 500, margin: '0 0 4px 0' }}>Available Material</p>
                <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#064e3b', margin: 0 }}>{parseFloat(reportData.currentAvailableMaterial).toFixed(1)}m</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #dbeafe, #bfdbfe)', borderRadius: '8px', padding: '20px', border: '2px solid #93c5fd' }}>
                <p style={{ fontSize: '10px', color: '#1e40af', fontWeight: 500, margin: '0 0 4px 0' }}>Max Sheets Possible</p>
                <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#1e3a8a', margin: 0 }}>{reportData.maxSheetsPossible.toLocaleString()}</p>
              </div>

              <div className="metric-card" style={{ background: 'linear-gradient(to bottom right, #e9d5ff, #d8b4fe)', borderRadius: '8px', padding: '20px', border: '2px solid #c084fc' }}>
                <p style={{ fontSize: '10px', color: '#6b21a8', fontWeight: 500, margin: '0 0 4px 0' }}>Available Coils</p>
                <p style={{ fontSize: '32px', fontWeight: 'bold', color: '#581c87', margin: 0 }}>{reportData.numberOfAvailableCoils}</p>
              </div>
            </div>
          </div>

          {/* Top Productions */}
          {reportData.topProductions && reportData.topProductions.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Award style={{ width: '24px', height: '24px', color: '#0284c7' }} />
                Top 10 Productions
              </h3>
              
              <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                <thead style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                  <tr>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Production #</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Sheets</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Material Used</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Date</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Produced By</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.topProductions.map((prod, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '10px', fontWeight: 500, color: '#1f2937' }}>{prod.productionNumber}</td>
                      <td style={{ padding: '10px', fontWeight: 'bold', color: '#059669' }}>{prod.sheetsProduced.toLocaleString()}</td>
                      <td style={{ padding: '10px', color: '#6b7280' }}>{parseFloat(prod.materialUsed).toFixed(2)}m</td>
                      <td style={{ padding: '10px', color: '#6b7280' }}>{formatDate(prod.productionDate)}</td>
                      <td style={{ padding: '10px', color: '#6b7280' }}>{prod.producedBy}</td>
                      <td style={{ padding: '10px' }}>
                        {prod.wasCorrected ? (
                          <span 
                            className="status-badge"
                            style={{ 
                              display: 'inline-block',
                              padding: '6px 12px', 
                              backgroundColor: '#fcd34d', 
                              color: '#78350f', 
                              borderRadius: '12px', 
                              fontSize: '11px', 
                              fontWeight: 600,
                              WebkitPrintColorAdjust: 'exact',
                              printColorAdjust: 'exact',
                              colorAdjust: 'exact'
                            }}
                          >
                            Corrected
                          </span>
                        ) : (
                          <span 
                            className="status-badge"
                            style={{ 
                              display: 'inline-block',
                              padding: '6px 12px', 
                              backgroundColor: '#86efac', 
                              color: '#14532d', 
                              borderRadius: '12px', 
                              fontSize: '11px', 
                              fontWeight: 600,
                              WebkitPrintColorAdjust: 'exact',
                              printColorAdjust: 'exact',
                              colorAdjust: 'exact'
                            }}
                          >
                            Approved
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Producer Performance */}
          {reportData.producerPerformance && reportData.producerPerformance.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Users style={{ width: '24px', height: '24px', color: '#0284c7' }} />
                Producer Performance
              </h3>
              
              <table style={{ width: '100%', fontSize: '12px', borderCollapse: 'collapse' }}>
                <thead style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                  <tr>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Producer</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Records</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Total Sheets</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Corrections</th>
                    <th style={{ padding: '10px', textAlign: 'left', fontSize: '10px', fontWeight: 600, color: '#6b7280', textTransform: 'uppercase' }}>Avg/Production</th>
                  </tr>
                </thead>
                <tbody>
                  {reportData.producerPerformance.map((producer, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #e5e7eb' }}>
                      <td style={{ padding: '10px', fontWeight: 500, color: '#1f2937' }}>{producer.producerName}</td>
                      <td style={{ padding: '10px', color: '#6b7280' }}>{producer.totalProductionRecords}</td>
                      <td style={{ padding: '10px', fontWeight: 'bold', color: '#059669' }}>{producer.totalSheetsProduced.toLocaleString()}</td>
                      <td style={{ padding: '10px', color: '#6b7280' }}>{producer.correctionsReceived}</td>
                      <td style={{ padding: '10px', color: '#6b7280' }}>{producer.averageSheetsPerProduction} sheets</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Daily Production Summary */}
          {reportData.dailyProductionSummary && reportData.dailyProductionSummary.length > 0 && (
            <div style={{ marginBottom: '20px' }}>
              <h3 style={{ fontSize: '18px', fontWeight: 'bold', color: '#1f2937', margin: '0 0 16px 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Calendar style={{ width: '24px', height: '24px', color: '#0284c7' }} />
                Daily Production Breakdown
              </h3>
              
              <div style={{ backgroundColor: '#f9fafb', borderRadius: '8px', padding: '12px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '10px' }}>
                  {reportData.dailyProductionSummary.map((day, index) => (
                    <div key={index} className="metric-card" style={{ backgroundColor: 'white', borderRadius: '8px', padding: '10px', border: '1px solid #e5e7eb' }}>
                      <p style={{ fontSize: '10px', color: '#6b7280', margin: '0 0 4px 0' }}>{formatDate(day.date)}</p>
                      <p style={{ fontSize: '18px', fontWeight: 'bold', color: '#0284c7', margin: 0 }}>{day.sheetsProduced}</p>
                      <p style={{ fontSize: '10px', color: '#9ca3af', margin: 0 }}>sheets</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Report Footer */}
          <div className="pdf-keep-together" style={{ borderTop: '2px solid #e5e7eb', paddingTop: '16px', textAlign: 'center', fontSize: '12px', color: '#9ca3af', marginTop: '20px' }}>
            <p style={{ margin: '0 0 8px 0' }}>This is a computer-generated report from IIMS System</p>
            <p style={{ margin: 0 }}>For inquiries, contact: production@iims.com</p>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !reportData && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg mb-4">No report generated yet</p>
          <p className="text-gray-400 text-sm">
            Select a date range and click "Generate Report" to view your production performance analysis
          </p>
        </div>
      )}
    </div>
  );
};

export default ProductionPerformanceReport;