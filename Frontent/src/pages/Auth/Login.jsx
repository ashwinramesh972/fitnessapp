// src/pages/Auth/Login.jsx
import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Eye, EyeOff, AlertCircle } from 'lucide-react';
import React from 'react';

// ✅ Moved OUTSIDE to prevent re-mounting issue
const InputField = React.memo(
  ({ name, type = 'text', label, placeholder, extra, value, onChange, error }) => (
    <div>
      <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">
        {label}
      </label>

      <div className="relative">
        <input
          type={type}
          className={`w-full p-4 bg-slate-50 rounded-2xl outline-none transition-all text-sm font-medium ${
            error
              ? 'border-2 border-red-300 focus:border-red-400'
              : 'border-2 border-transparent focus:border-brand-primary/30 focus:ring-2 focus:ring-brand-primary/10'
          }`}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
          required
        />
        {extra}
      </div>

      {error && (
        <div className="flex items-center gap-1.5 mt-1.5 ml-1">
          <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
          <p className="text-xs text-red-500 font-medium">{error}</p>
        </div>
      )}
    </div>
  )
);

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [generalError, setGeneralError] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});
    setGeneralError('');
    setLoading(true);

    try {
      await login(credentials);
      navigate('/');
    } catch (err) {
      const data = err.response?.data;

      if (data?.field) {
        setFieldErrors({ [data.field]: data.error });
      } else {
        setGeneralError(data?.error || 'Something went wrong. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-50">
      <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-brand-dark mb-2">Welcome Back</h1>
        <p className="text-sm text-slate-500 mb-8">
          Login to track your transformation
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Username */}
          <InputField
            name="username"
            label="Username"
            placeholder="Username"
            value={credentials.username}
            onChange={(e) => {
              setCredentials((prev) => ({
                ...prev,
                username: e.target.value,
              }));

              if (fieldErrors.username) {
                setFieldErrors((f) => ({ ...f, username: '' }));
              }
            }}
            error={fieldErrors.username}
          />

          {/* Password */}
          <InputField
            name="password"
            type={showPwd ? 'text' : 'password'}
            label="Password"
            placeholder="••••••••"
            value={credentials.password}
            onChange={(e) => {
              setCredentials((prev) => ({
                ...prev,
                password: e.target.value,
              }));

              if (fieldErrors.password) {
                setFieldErrors((f) => ({ ...f, password: '' }));
              }
            }}
            error={fieldErrors.password}
            extra={
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
              >
                {showPwd ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            }
          />

          {/* General Error */}
          {generalError && (
            <div className="flex items-center gap-2 bg-red-50 border border-red-100 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
              <p className="text-xs text-red-600 font-medium">{generalError}</p>
            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-brand-dark text-white rounded-2xl font-bold shadow-lg active:scale-95 transition-all mt-4 disabled:opacity-60 flex items-center justify-center"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
            ) : (
              'Login'
            )}
          </button>
        </form>

        {/* Footer */}
        <p className="text-center text-xs text-slate-400 mt-6">
          Don't have an account?{' '}
          <Link to="/register" className="text-brand-primary font-bold">
            Register Now
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Login;