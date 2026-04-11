import { AlertCircle, RefreshCw } from 'lucide-react';

const ErrorState = ({ message = "Something went wrong", onRetry }) => (
  <div className="flex flex-col items-center justify-center p-8 text-center space-y-4 min-h-75">
    <div className="p-4 bg-red-50 rounded-full">
      <AlertCircle className="w-8 h-8 text-red-500" />
    </div>
    <div>
      <h3 className="text-lg font-bold text-brand-dark">Update Failed</h3>
      <p className="text-sm text-slate-500 max-w-50 mx-auto">{message}</p>
    </div>
    {onRetry && (
      <button 
        onClick={onRetry}
        className="flex items-center gap-2 px-6 py-3 bg-brand-dark text-white rounded-2xl font-bold text-xs active:scale-95 transition-all"
      >
        <RefreshCw className="w-4 h-4" /> Try Again
      </button>
    )}
  </div>
);

export default ErrorState;