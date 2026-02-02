import { useState, type FormEvent } from 'react';
import axios from 'axios';
import { useNavigate, Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import { UserPlus } from 'lucide-react';

export const Signup = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('JUNIOR_DEV');
  const [otpUrl, setOtpUrl] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      const res = await axios.post('http://localhost:3000/api/auth/signup', {
        email,
        password,
        role
      });
      setOtpUrl(res.data.otpAuthUrl);
    } catch {
      alert('Signup failed');
    }
  };

  if (otpUrl) {
    return (
      <div className="auth-container">
        <div className="auth-card mfa-container">
          <div className="auth-icon auth-icon-success">
            <UserPlus size={28} />
          </div>
          <h2 className="auth-title">Setup Two-Factor Auth</h2>
          <p className="mfa-description">
            Scan this QR code with Google Authenticator or any TOTP app to secure your account.
          </p>
          <div className="mfa-qr-wrapper">
            <QRCodeCanvas value={otpUrl} size={180} />
          </div>
          <button 
            onClick={() => navigate('/login')}
            className="btn-success"
            style={{ width: '100%' }}
          >
            I've Scanned It, Go to Login
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-icon auth-icon-success">
          <UserPlus size={28} />
        </div>
        <h2 className="auth-title">Create Your Account</h2>
        <form onSubmit={handleSubmit} className="auth-form">
          <div className="form-group">
            <label className="form-label">Email</label>
            <input 
              type="email" 
              required
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input 
              type="password" 
              required
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
            />
          </div>
          <div className="form-group">
             <label className="form-label">Role</label>
             <select 
               value={role} 
               onChange={e => setRole(e.target.value)}
             >
               <option value="JUNIOR_DEV">Junior Dev</option>
               <option value="SENIOR_DEV">Senior Dev</option>
               <option value="ADMIN">Admin</option>
             </select>
          </div>
          <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
            Sign Up
          </button>
        </form>
        <p className="auth-footer">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
};