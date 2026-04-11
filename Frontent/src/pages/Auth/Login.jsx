import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Login = () => {
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await login(credentials);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Invalid username or password');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-50">
      <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
        <h1 className="text-2xl font-bold text-brand-dark mb-2">Welcome Back</h1>
        <p className="text-sm text-slate-500 mb-8">Login to track your 16-week cut</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Username</label>
            <input
              type="text"
              className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-brand-primary/20 transition-all outline-none"
              placeholder="ashwin"
              value={credentials.username}
              onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Password</label>
            <input
              type="password"
              className="w-full p-4 bg-slate-50 rounded-2xl border-none focus:ring-2 focus:ring-brand-primary/20 transition-all outline-none"
              placeholder="••••••••"
              value={credentials.password}
              onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
              required
            />
          </div>

          {error && <p className="text-red-500 text-xs font-medium ml-1">{error}</p>}

          <button 
            type="submit" 
            className="w-full py-4 bg-brand-dark text-white rounded-2xl font-bold shadow-lg shadow-slate-200 active:scale-95 transition-all mt-4"
          >
            Login
          </button>
        </form>

        <p className="text-center text-xs text-slate-400 mt-6">
          Don't have an account? <Link to="/register" className="text-brand-primary font-bold">Register Now</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;