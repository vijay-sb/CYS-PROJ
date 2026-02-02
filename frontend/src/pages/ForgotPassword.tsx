import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { KeyRound, Mail, ArrowLeft, CheckCircle } from 'lucide-react';

type Step = 'email' | 'otp' | 'success';

export const ForgotPassword = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const handleRequestOTP = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await axios.post('http://localhost:3000/api/auth/forgot-password', { email });
      setMessage(res.data.message);
      setStep('otp');
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.error || 'Failed to send OTP');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      const res = await axios.post('http://localhost:3000/api/auth/reset-password', {
        email,
        otp,
        newPassword
      });
      setMessage(res.data.message);
      setStep('success');
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(err.response?.data?.error || 'Failed to reset password');
      } else {
        setError('An unexpected error occurred');
      }
    } finally {
      setLoading(false);
    }
  };

  // Step 1: Email Input
  if (step === 'email') {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-icon auth-icon-primary">
            <Mail size={28} />
          </div>
          <h2 className="auth-title">Forgot Password</h2>
          <p className="forgot-description">
            Enter your email address and we'll send you a one-time password to reset your password.
          </p>
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleRequestOTP} className="auth-form">
            <div className="form-group">
              <label className="form-label">Email Address</label>
              <input 
                type="email" 
                required
                placeholder="you@example.com"
                value={email}
                onChange={e => setEmail(e.target.value)}
                disabled={loading}
              />
            </div>
            <button 
              type="submit" 
              className="btn-primary" 
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={loading}
            >
              {loading ? 'Sending...' : 'Send OTP'}
            </button>
          </form>
          <p className="auth-footer">
            <Link to="/login" className="back-link">
              <ArrowLeft size={16} /> Back to Login
            </Link>
          </p>
        </div>
      </div>
    );
  }

  // Step 2: OTP and New Password Input
  if (step === 'otp') {
    return (
      <div className="auth-container">
        <div className="auth-card">
          <div className="auth-icon auth-icon-primary">
            <KeyRound size={28} />
          </div>
          <h2 className="auth-title">Reset Password</h2>
          {message && <div className="success-message">{message}</div>}
          <p className="forgot-description">
            Enter the 6-digit OTP sent to <strong>{email}</strong> and your new password.
          </p>
          {error && <div className="error-message">{error}</div>}
          <form onSubmit={handleResetPassword} className="auth-form">
            <div className="form-group">
              <label className="form-label">OTP Code</label>
              <input 
                type="text" 
                required
                placeholder="123456"
                value={otp}
                onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                maxLength={6}
                disabled={loading}
                className="otp-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input 
                type="password" 
                required
                placeholder="••••••••"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input 
                type="password" 
                required
                placeholder="••••••••"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                disabled={loading}
              />
            </div>
            <button 
              type="submit" 
              className="btn-primary" 
              style={{ width: '100%', marginTop: '0.5rem' }}
              disabled={loading}
            >
              {loading ? 'Resetting...' : 'Reset Password'}
            </button>
          </form>
          <p className="auth-footer">
            <button 
              onClick={() => { setStep('email'); setError(''); }}
              className="btn-link"
              style={{ padding: 0 }}
            >
              <ArrowLeft size={16} /> Use different email
            </button>
          </p>
        </div>
      </div>
    );
  }

  // Step 3: Success
  return (
    <div className="auth-container">
      <div className="auth-card" style={{ textAlign: 'center' }}>
        <div className="auth-icon auth-icon-success">
          <CheckCircle size={28} />
        </div>
        <h2 className="auth-title">Password Reset Successful!</h2>
        <p className="forgot-description">
          Your password has been reset successfully. You can now login with your new password.
        </p>
        <button 
          onClick={() => navigate('/login')}
          className="btn-success"
          style={{ width: '100%', marginTop: '1rem' }}
        >
          Go to Login
        </button>
      </div>
    </div>
  );
};
