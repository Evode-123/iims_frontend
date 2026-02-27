import React, { useState, useEffect } from 'react';
import { 
  Loader, CheckCircle, XCircle, X, Phone, AlertCircle, Clock, 
  DollarSign, Smartphone, CreditCard, ArrowRight, RefreshCw
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import clientOrderApiService from '../../services/clientOrderApiService';

const PaymentStatusModal = ({ paypackRef, phoneNumber, amount, onComplete, onCancel }) => {
  const { token } = useAuth();
  const [status, setStatus] = useState('pending');
  const [message, setMessage] = useState('Waiting for payment confirmation...');
  const [checkCount, setCheckCount] = useState(0);
  const [showCancelOption, setShowCancelOption] = useState(false);

  useEffect(() => {
    const cancelTimer = setTimeout(() => { setShowCancelOption(true); }, 30000);
    const checkInterval = setInterval(() => { checkPaymentStatus(); }, 3000);
    checkPaymentStatus();
    return () => { clearTimeout(cancelTimer); clearInterval(checkInterval); };
  }, []);

  const checkPaymentStatus = async () => {
    try {
      setCheckCount(prev => prev + 1);
      const response = await clientOrderApiService.checkPaymentStatus(token, paypackRef);
      if (response.status === 'successful' || response.status === 'success') {
        setStatus('success');
        setMessage('Payment confirmed! Your order is being processed.');
        setTimeout(() => { onComplete(); }, 2000);
      } else if (response.status === 'failed') {
        setStatus('failed');
        setMessage('Payment failed. Please try again.');
      } else if (response.status === 'pending') {
        setMessage(response.message || 'Waiting for payment confirmation...');
      }
    } catch (error) {
      if (checkCount > 20) {
        setMessage('Taking longer than expected. Check your phone for the payment prompt.');
      }
    }
  };

  const headerBg = status === 'success'
    ? 'bg-gradient-to-r from-emerald-500 to-green-600'
    : status === 'failed'
    ? 'bg-gradient-to-r from-red-500 to-rose-600'
    : 'bg-gradient-to-r from-blue-600 to-indigo-700';

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      {/* max-w-sm + max-h-[90vh] + flex column keeps it fully in view */}
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm flex flex-col max-h-[90vh] overflow-hidden">

        {/* ── Header (never scrolls) ── */}
        <div className={`${headerBg} px-5 py-4 flex-shrink-0 relative`}>
          {(status === 'failed' || showCancelOption) && (
            <button
              onClick={onCancel}
              className="absolute top-3 right-3 p-1.5 rounded-full bg-white/20 hover:bg-white/30 transition-colors"
            >
              <X className="w-4 h-4 text-white" />
            </button>
          )}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
              {status === 'pending' && <Loader className="w-4 h-4 text-white animate-spin" />}
              {status === 'success' && <CheckCircle className="w-4 h-4 text-white" />}
              {status === 'failed'  && <XCircle className="w-4 h-4 text-white" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-white leading-tight">
                {status === 'pending' && 'Processing Payment'}
                {status === 'success' && 'Payment Successful!'}
                {status === 'failed'  && 'Payment Failed'}
              </h2>
              <p className="text-white/70 text-xs mt-0.5">
                {status === 'pending' && 'Complete payment on your phone'}
                {status === 'success' && 'Your order has been confirmed'}
                {status === 'failed'  && 'Transaction could not be completed'}
              </p>
            </div>
          </div>
        </div>

        {/* ── Scrollable body ── */}
        <div className="overflow-y-auto flex-1 p-4 space-y-3">

          {/* Phone + Amount */}
          <div className="grid grid-cols-2 gap-2">
            <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
              <div className="flex items-center gap-1.5 mb-0.5">
                <Phone className="w-3 h-3 text-gray-400" />
                <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-widest">Phone</p>
              </div>
              <p className="text-sm font-bold text-gray-800 truncate">{phoneNumber}</p>
            </div>
            <div className="bg-primary-50 rounded-xl p-3 border border-primary-100">
              <div className="flex items-center gap-1.5 mb-0.5">
                <DollarSign className="w-3 h-3 text-primary-400" />
                <p className="text-[9px] font-semibold text-primary-400 uppercase tracking-widest">Amount</p>
              </div>
              <p className="text-sm font-bold text-primary-800">
                {amount.toLocaleString()} <span className="text-xs font-medium">RWF</span>
              </p>
            </div>
          </div>

          {/* Transaction Ref */}
          <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 rounded-lg border border-gray-100">
            <CreditCard className="w-3.5 h-3.5 text-gray-400 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-[9px] text-gray-400 font-semibold uppercase tracking-widest">Transaction Ref</p>
              <p className="text-xs font-mono text-gray-600 truncate" title={paypackRef}>{paypackRef}</p>
            </div>
          </div>

          {/* ── PENDING ── */}
          {status === 'pending' && (
            <div className="space-y-3">

              {/* Check your phone */}
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex gap-3 items-start">
                <div className="w-8 h-8 bg-amber-400 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Smartphone className="w-4 h-4 text-white" />
                </div>
                <div>
                  <p className="font-bold text-amber-900 text-sm">Check your phone!</p>
                  <p className="text-amber-800 text-xs mt-0.5 leading-relaxed">
                    A prompt was sent to <strong>{phoneNumber}</strong>. Enter your PIN to confirm.
                  </p>
                </div>
              </div>

              {/* Tips in 2-column grid to save space */}
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-2">
                  <Clock className="w-3.5 h-3.5 text-blue-500" />
                  <p className="text-xs font-semibold text-blue-700">Didn't receive the prompt?</p>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                  {[
                    'Check phone number is correct',
                    'Ensure network coverage',
                    'Have sufficient balance',
                    'Wait up to 30 seconds',
                  ].map((tip, i) => (
                    <p key={i} className="text-[11px] text-blue-700 flex gap-1">
                      <span className="text-blue-400 flex-shrink-0">•</span>{tip}
                    </p>
                  ))}
                </div>
              </div>

              {/* Auto-check dots */}
              <div className="flex items-center justify-center gap-2 py-0.5">
                <div className="flex gap-1">
                  {[0, 1, 2].map(i => (
                    <div
                      key={i}
                      className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-bounce"
                      style={{ animationDelay: `${i * 0.15}s` }}
                    />
                  ))}
                </div>
                <p className="text-xs text-gray-400">Auto-checking ({checkCount})</p>
              </div>

              {/* Cancel button — only after 30s */}
              {showCancelOption && (
                <button
                  onClick={onCancel}
                  className="w-full py-2.5 border border-gray-300 text-gray-600 rounded-xl hover:bg-gray-50 transition-colors text-sm font-medium"
                >
                  Cancel &amp; Try Again Later
                </button>
              )}
            </div>
          )}

          {/* ── SUCCESS ── */}
          {status === 'success' && (
            <div className="space-y-3">
              <div className="flex flex-col items-center py-2 text-center">
                <div className="w-14 h-14 bg-green-100 rounded-full flex items-center justify-center mb-2 ring-8 ring-green-50">
                  <CheckCircle className="w-8 h-8 text-green-600" />
                </div>
                <p className="font-bold text-gray-900">Payment Confirmed!</p>
                <p className="text-xs text-gray-500 mt-1">
                  Your order is confirmed and will be processed shortly.
                </p>
              </div>
              <button
                onClick={onComplete}
                className="w-full py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-all font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
              >
                View My Orders <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ── FAILED ── */}
          {status === 'failed' && (
            <div className="space-y-3">
              <div className="bg-red-50 border border-red-200 rounded-xl p-3">
                <div className="flex gap-2 items-start">
                  <AlertCircle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-red-900 text-sm mb-1.5">Payment was not successful</p>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1">
                      {[
                        'Insufficient balance',
                        'Wrong PIN entered',
                        'Payment cancelled',
                        'Network timeout',
                      ].map((r, i) => (
                        <p key={i} className="text-[11px] text-red-700 flex gap-1">
                          <span className="text-red-400 flex-shrink-0">•</span>{r}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
              <button
                onClick={onCancel}
                className="w-full py-2.5 bg-primary-600 text-white rounded-xl hover:bg-primary-700 transition-all font-semibold text-sm flex items-center justify-center gap-2 shadow-sm"
              >
                <RefreshCw className="w-4 h-4" /> Try Again
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

export default PaymentStatusModal;