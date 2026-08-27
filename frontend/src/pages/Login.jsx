import { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Zap, Eye, EyeOff, AlertCircle } from 'lucide-react';
import toast from 'react-hot-toast';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const user = await login(username, password);
      toast.success(`Welcome, ${user.displayName}!`);
      if (user.role === 'classroom') {
        navigate('/classroom');
      } else {
        navigate('/admin');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-surface-950">
      {/* Animated 3D Background */}
      <div className="absolute inset-0">
        {/* Ambient gradient orbs */}
        <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full blur-[150px] animate-ambient"
          style={{ background: 'radial-gradient(circle, rgba(99, 102, 241, 0.12) 0%, transparent 70%)' }}
        />
        <div className="absolute bottom-1/4 right-1/4 w-[400px] h-[400px] rounded-full blur-[120px] animate-ambient"
          style={{ background: 'radial-gradient(circle, rgba(129, 140, 248, 0.06) 0%, transparent 70%)', animationDelay: '2s' }}
        />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] rounded-full blur-[100px] animate-float-3d"
          style={{ background: 'radial-gradient(circle, rgba(99, 102, 241, 0.05) 0%, transparent 70%)' }}
        />
        {/* Dot grid pattern */}
        <div className="absolute inset-0" style={{
          backgroundImage: 'radial-gradient(rgba(99, 102, 241, 0.04) 1px, transparent 1px)',
          backgroundSize: '40px 40px',
        }} />
        {/* Horizontal gradient line */}
        <div className="absolute top-1/2 left-0 right-0 h-[1px]"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(99, 102, 241, 0.06), transparent)' }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-md mx-4"
      >
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.5 }}
          className="text-center mb-8"
        >
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl gradient-bg mb-4 animate-glow-pulse"
            style={{
              boxShadow: '0 0 30px rgba(99, 102, 241, 0.3), 0 8px 20px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255,255,255,0.2)',
            }}
          >
            <Zap className="w-8 h-8 text-white" style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.3))' }} />
          </div>
          <h1 className="text-3xl font-extrabold gradient-text tracking-tight">CampusCast AI Pro</h1>
          <p className="text-surface-400 mt-2 text-sm font-medium">The AI-Powered Smart School Broadcasting Platform</p>
        </motion.div>

        {/* Login Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.5 }}
          className="glass-card p-8 relative overflow-hidden"
          style={{
            boxShadow: '0 24px 48px rgba(0, 0, 0, 0.4), 0 8px 24px rgba(99, 102, 241, 0.06), inset 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          {/* Top shine line */}
          <div className="absolute top-0 left-0 right-0 h-[1px]"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(99, 102, 241, 0.3), transparent)' }}
          />

          <h2 className="text-xl font-bold text-white mb-6" style={{ textShadow: '0 2px 8px rgba(0,0,0,0.2)' }}>Sign In</h2>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-2 p-3 mb-4 rounded-xl text-red-400 text-sm"
              style={{
                background: 'rgba(239, 68, 68, 0.06)',
                border: '1px solid rgba(239, 68, 68, 0.15)',
                boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.02), 0 4px 12px rgba(239, 68, 68, 0.05)',
              }}
            >
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {error}
            </motion.div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" autoComplete="off">
            <div>
              <label htmlFor="login-username" className="block text-xs font-semibold text-surface-300 mb-2 uppercase tracking-wider">Username</label>
              <input
                id="login-username"
                name="campuscast_user"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="input-field"
                placeholder="Enter your username"
                required
                autoFocus
                autoComplete="off"
                data-form-type="other"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-xs font-semibold text-surface-300 mb-2 uppercase tracking-wider">Password</label>
              <div className="relative">
                <input
                  id="login-password"
                  name="campuscast_pass"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-10"
                  placeholder="Enter your password"
                  required
                  autoComplete="new-password"
                  data-form-type="other"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-surface-500 hover:text-white transition-colors duration-200"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <motion.button
              type="submit"
              disabled={loading}
              whileHover={{ scale: 1.01, y: -1 }}
              whileTap={{ scale: 0.99, y: 1 }}
              className="btn-primary w-full flex items-center justify-center gap-2 py-3"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Sign In'
              )}
            </motion.button>
          </form>

          <div className="mt-6 pt-6" style={{ borderTop: '1px solid rgba(99, 102, 241, 0.08)' }}>
            <p className="text-xs text-surface-500 text-center">
              Default Admin: <span className="text-surface-300 font-medium">admin / admin123</span>
            </p>
          </div>
        </motion.div>

        <p className="text-center text-xs text-surface-600 mt-6 font-medium">
          CampusCast AI Pro v1.0 • Secure School Broadcasting
        </p>
      </motion.div>
    </div>
  );
}

