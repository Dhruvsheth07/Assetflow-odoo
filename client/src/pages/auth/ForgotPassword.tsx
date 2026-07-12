import React from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import showToast from '../../lib/toast';
import { Mail } from 'lucide-react';
import { authApi } from '../../api/services';

const schema = z.object({ email: z.string().email('Invalid email') });
type FormData = z.infer<typeof schema>;

const ForgotPassword: React.FC = () => {
  const { register, handleSubmit, formState: { errors, isSubmitting, isSubmitSuccessful } } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    try {
      await authApi.forgotPassword(data.email);
      showToast.success('Reset link sent! Check the server console for the link (dev mode).');
    } catch {
      showToast.error('Something went wrong. Please try again.');
    }
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div className="animate-fade-in" style={{ width: '100%', maxWidth: 420 }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ width: 56, height: 56, background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)', borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22, fontWeight: 800, color: 'white', margin: '0 auto 16px', boxShadow: '0 8px 32px rgba(59,130,246,0.3)' }}>
            AF
          </div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 4px' }}>Reset your password</h1>
          <p style={{ margin: 0, fontSize: 14, color: 'var(--text-muted)' }}>Enter your email to receive a reset link</p>
        </div>

        <div className="card" style={{ padding: 28 }}>
          {isSubmitSuccessful ? (
            <div style={{ textAlign: 'center', padding: '16px 0' }}>
              <div style={{ fontSize: 40, marginBottom: 12 }}>📧</div>
              <p style={{ fontSize: 14, color: 'var(--text-secondary)', margin: '0 0 16px' }}>
                If that email exists, a reset link has been sent. In dev mode, check the <strong>server console</strong>.
              </p>
              <Link to="/login" className="btn btn-primary" style={{ textDecoration: 'none' }}>Back to Login</Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="form-group">
                <label className="form-label">Email address</label>
                <input {...register('email')} type="email" className="form-input" placeholder="you@company.com" />
                {errors.email && <span className="form-error">{errors.email.message}</span>}
              </div>
              <button type="submit" className="btn btn-primary btn-lg" disabled={isSubmitting} style={{ width: '100%', justifyContent: 'center' }}>
                <Mail size={16} />
                {isSubmitting ? 'Sending...' : 'Send Reset Link'}
              </button>
              <div style={{ textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
                <Link to="/login" style={{ color: 'var(--accent)', textDecoration: 'none' }}>Back to login</Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
