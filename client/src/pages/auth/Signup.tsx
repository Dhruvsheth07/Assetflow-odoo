import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { UserPlus, Eye, EyeOff, Info } from 'lucide-react';
import { authApi } from '../../api/services';
import { useAuth } from '../../context/AuthContext';
import showToast from '../../lib/toast';

const schema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters'),
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string(),
}).refine((d) => d.password === d.confirmPassword, {
  message: 'Passwords do not match',
  path: ['confirmPassword'],
});

type FormData = z.infer<typeof schema>;

const Signup: React.FC = () => {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      const res = await authApi.signup({
        name: data.name,
        email: data.email,
        password: data.password,
      });
      login(res.token, res.user);
      showToast.success('Account created! Welcome to AssetFlow.');
      navigate('/dashboard');
    } catch (err: any) {
      const status = err.response?.status;
      const serverMsg: string = err.response?.data?.message || '';

      if (status === 400 && serverMsg.toLowerCase().includes('already')) {
        // Email already taken — guide them to login instead
        showToast.error('An account with this email already exists. Sign in instead.');
      } else {
        showToast.error(serverMsg || 'Signup failed. Please try again.');
      }
    }
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'var(--bg-primary)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16,
    }}>
      <div className="animate-fade-in" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 4px' }}>Join AssetFlow</h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>Create your employee account</p>
        </div>

        <div className="card" style={{ padding: 28 }}>
          {/* Role notice */}
          <div style={{ display: 'flex', gap: 8, padding: '10px 12px', background: 'rgba(59,130,246,0.08)', borderRadius: 8, marginBottom: 20, border: '1px solid rgba(59,130,246,0.2)' }}>
            <Info size={14} style={{ color: 'var(--accent)', flexShrink: 0, marginTop: 1 }} />
            <p style={{ margin: 0, fontSize: 12, color: 'var(--text-secondary)' }}>
              New accounts are created with the <strong>Employee</strong> role. An Admin can promote your role from the Employee Directory.
            </p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label">Full name</label>
              <input {...register('name')} className="form-input" placeholder="John Smith" />
              {errors.name && <span className="form-error">{errors.name.message}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Email address</label>
              <input {...register('email')} type="email" className="form-input" placeholder="you@company.com" />
              {errors.email && <span className="form-error">{errors.email.message}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <div style={{ position: 'relative' }}>
                <input
                  {...register('password')}
                  type={showPwd ? 'text' : 'password'}
                  className="form-input"
                  placeholder="Min 6 characters"
                  style={{ paddingRight: 40 }}
                />
                <button type="button" onClick={() => setShowPwd(!showPwd)} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && <span className="form-error">{errors.password.message}</span>}
            </div>

            <div className="form-group">
              <label className="form-label">Confirm password</label>
              <input {...register('confirmPassword')} type="password" className="form-input" placeholder="Repeat password" />
              {errors.confirmPassword && <span className="form-error">{errors.confirmPassword.message}</span>}
            </div>

            <button type="submit" className="btn btn-primary btn-lg" disabled={isSubmitting} style={{ width: '100%', justifyContent: 'center' }}>
              <UserPlus size={16} />
              {isSubmitting ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <div style={{ marginTop: 20, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
            Already have an account?{' '}
            <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none', fontWeight: 600 }}>Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Signup;
