import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [error, setError] = useState('');
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    firstName: '',
    lastName: '',
    email: '',
    dob: '',
    age: '',
    height: '',
    startWeight: '',
    targetWeight: '',
    activityLevel: 'moderate'
  });

  const calculateAge = (birthday) => {
    const ageDifMs = Date.now() - new Date(birthday).getTime();
    const ageDate = new Date(ageDifMs);
    return Math.abs(ageDate.getUTCFullYear() - 1970);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'dob') {
      const age = calculateAge(value);
      setFormData({ ...formData, dob: value, age: age });
    } else {
      setFormData({ ...formData, [name]: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await register(formData);
      navigate('/'); 
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-6 bg-slate-50 overflow-y-auto pb-24">
      <div className="w-full max-w-sm bg-white p-8 rounded-3xl shadow-sm border border-slate-100 mt-20">
        <h1 className="text-2xl font-bold text-brand-dark mb-2">Create Account</h1>
        <p className="text-sm text-slate-500 mb-8">Start your 16-week transformation</p>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-brand-primary uppercase tracking-widest border-b pb-2">Account Info</h3>
            <input name="username" placeholder="Username" className="w-full p-4 bg-slate-50 rounded-2xl outline-none" onChange={handleChange} required />
            <input name="password" type="password" placeholder="Password" className="w-full p-4 bg-slate-50 rounded-2xl outline-none" onChange={handleChange} required />
            <input name="email" type="email" placeholder="Email Address" className="w-full p-4 bg-slate-50 rounded-2xl outline-none" onChange={handleChange} required />
          </div>

          <div className="space-y-4 pt-4">
            <h3 className="text-xs font-bold text-brand-primary uppercase tracking-widest border-b pb-2">Physical Metrics</h3>
            <div className="grid grid-cols-2 gap-3">
              <input name="firstName" placeholder="First Name" className="p-4 bg-slate-50 rounded-2xl outline-none" onChange={handleChange} required />
              <input name="lastName" placeholder="Last Name" className="p-4 bg-slate-50 rounded-2xl outline-none" onChange={handleChange} required />
            </div>
            
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase ml-1">Date of Birth</label>
              <div className="flex gap-3">
                <input name="dob" type="date" className="flex-1 p-4 bg-slate-50 rounded-2xl outline-none text-slate-500" onChange={handleChange} required />
                <div className="w-16 p-4 bg-slate-100 rounded-2xl text-center font-bold text-brand-dark">
                  {formData.age || '--'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3">
              <input name="height" type="number" placeholder="Height (cm)" className="p-4 bg-slate-50 rounded-2xl outline-none" onChange={handleChange} required />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <input name="startWeight" type="number" placeholder="Current (kg)" className="p-4 bg-slate-50 rounded-2xl outline-none" onChange={handleChange} required />
              <input name="targetWeight" type="number" placeholder="Target (kg)" className="p-4 bg-slate-50 rounded-2xl outline-none" onChange={handleChange} required />
            </div>
            
            <select name="activityLevel" className="w-full p-4 bg-slate-50 rounded-2xl outline-none text-slate-500" onChange={handleChange} value={formData.activityLevel}>
              <option value="sedentary">Sedentary</option>
              <option value="light">Lightly Active</option>
              <option value="moderate">Moderately Active</option>
              <option value="active">Very Active</option>
            </select>
          </div>

          {error && <p className="text-red-500 text-xs font-medium text-center">{error}</p>}

          <button type="submit" className="w-full py-4 bg-brand-dark text-white rounded-2xl font-bold shadow-lg mt-6 active:scale-95 transition-all">
            Join the Program
          </button>

          <p className="text-center text-xs text-slate-400 mt-4">
            Already have an account? <Link to="/login" className="text-brand-primary font-bold">Login</Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Register;