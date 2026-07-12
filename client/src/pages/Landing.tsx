import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  Package, Calendar, Wrench, Shield, CheckCircle, ArrowRight,
  TrendingUp, Users, Clock, Database, Globe
} from 'lucide-react';

const Landing: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const features = [
    {
      title: 'Full Lifecycle Tracking',
      desc: 'Monitor assets from initial registration, allocations, location movements, condition check-ins, to eventual retirement.',
      icon: <Package size={24} />,
      color: 'var(--accent)'
    },
    {
      title: 'Conflict-Free Allocation',
      desc: 'Our backend actively prevents double-allocation and automatically manages transfer requests between team members.',
      icon: <ArrowRight size={24} />,
      color: 'var(--green)'
    },
    {
      title: 'Resource Booking Calendar',
      desc: 'Seamlessly schedule rooms and shared assets with robust server-side time overlap validation.',
      icon: <Calendar size={24} />,
      color: 'var(--purple)'
    },
    {
      title: 'Workflow-Driven Maintenance',
      desc: 'Report issues, assign technicians, approve requests, and automatically transition asset status during repair cycles.',
      icon: <Wrench size={24} />,
      color: 'var(--amber)'
    },
    {
      title: 'Systemized Audits',
      desc: 'Initiate location or department-based audit cycles. Capture discrepancies and auto-update missing asset statuses.',
      icon: <Shield size={24} />,
      color: 'var(--red)'
    },
    {
      title: 'In-Depth Reports',
      desc: 'Gain visibility into peak resource booking hours, asset utilization metrics, and maintenance frequency trends.',
      icon: <TrendingUp size={24} />,
      color: 'var(--purple)'
    }
  ];

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)', overflowX: 'hidden' }}>
      {/* Background glow effects */}
      <div style={{
        position: 'absolute', top: '-10%', left: '15%', width: '500px', height: '500px',
        background: 'radial-gradient(circle, rgba(99, 102, 241, 0.08) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0
      }} />
      <div style={{
        position: 'absolute', top: '40%', right: '10%', width: '600px', height: '600px',
        background: 'radial-gradient(circle, rgba(168, 85, 247, 0.06) 0%, transparent 70%)',
        pointerEvents: 'none', zIndex: 0
      }} />

      {/* Navigation Header */}
      <header style={{
        position: 'sticky', top: 0, backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--border-light)', zIndex: 50,
        background: 'rgba(5, 7, 15, 0.8)'
      }}>
        <div style={{ maxWidth: 1200, margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 38, height: 38, background: 'linear-gradient(135deg, var(--accent), var(--purple))',
              borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 800, color: 'white'
            }}>
              AF
            </div>
            <div>
              <span style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.5px' }}>AssetFlow</span>
              <span style={{ fontSize: 9, display: 'block', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: -2 }}>Enterprise ERM</span>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 12 }}>
            {user ? (
              <button onClick={() => navigate('/dashboard')} className="btn btn-primary">
                Dashboard <ArrowRight size={14} />
              </button>
            ) : (
              <>
                <Link to="/login" className="btn btn-secondary" style={{ textDecoration: 'none' }}>Sign In</Link>
                <Link to="/signup" className="btn btn-primary" style={{ textDecoration: 'none' }}>Get Started</Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section style={{ maxWidth: 1000, margin: '0 auto', padding: '96px 24px 72px', textAlign: 'center', position: 'relative', zIndex: 10 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          background: 'rgba(99, 102, 241, 0.1)', border: '1px solid rgba(99, 102, 241, 0.2)',
          padding: '6px 14px', borderRadius: 9999, fontSize: 12, color: 'var(--accent)',
          fontWeight: 600, marginBottom: 24
        }}>
          <CheckCircle size={12} /> Live Enterprise Asset & Resource Management
        </div>

        <h1 style={{
          fontSize: 'clamp(36px, 5vw, 56px)', fontWeight: 800, lineHeight: 1.1,
          letterSpacing: '-1.5px', marginBottom: 20,
          background: 'linear-gradient(135deg, var(--text-primary) 30%, var(--accent) 100%)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent'
        }}>
          Intelligent Asset & Resource Management
        </h1>

        <p style={{ fontSize: 'clamp(15px, 2vw, 18px)', color: 'var(--text-secondary)', maxWidth: 640, margin: '0 auto 36px', lineHeight: 1.6 }}>
          Track inventory, prevent double-allocations, schedule resources with zero overlap, and run structured audit cycles — all in one modern ERP workspace.
        </p>

        <div style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
          {user ? (
            <button onClick={() => navigate('/dashboard')} className="btn btn-primary btn-lg" style={{ gap: 8 }}>
              Go to Dashboard <ArrowRight size={16} />
            </button>
          ) : (
            <>
              <Link to="/signup" className="btn btn-primary btn-lg" style={{ textDecoration: 'none', gap: 8 }}>
                Get Started Free <ArrowRight size={16} />
              </Link>
              <Link to="/login" className="btn btn-secondary btn-lg" style={{ textDecoration: 'none' }}>
                Sign In
              </Link>
            </>
          )}
        </div>
      </section>

      {/* Feature Grid */}
      <section style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 24px 80px', position: 'relative', zIndex: 10 }}>
        <div style={{ textAlign: 'center', marginBottom: 54 }}>
          <h2 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.5px', margin: '0 0 10px' }}>Comprehensive Feature Suite</h2>
          <p style={{ fontSize: 14, color: 'var(--text-muted)', margin: 0 }}>Built to handle physical inventory, spaces, and workflow pipelines securely.</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
          {features.map((f, i) => (
            <div key={i} className="card" style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{
                width: 44, height: 44, borderRadius: 10,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: `rgba(99, 102, 241, 0.08)`,
                color: f.color
              }}>
                {f.icon}
              </div>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, margin: '0 0 8px' }}>{f.title}</h3>
                <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.5 }}>{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Stats Section */}
      <section style={{ borderTop: '1px solid var(--border-light)', background: 'var(--bg-secondary)', padding: '64px 24px' }}>
        <div style={{ maxWidth: 1000, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 32, textAlign: 'center' }}>
          {[
            { val: '100%', label: 'Conflict Prevention', desc: 'No double-allocations allowed' },
            { val: '0ms', label: 'Overlap Allowed', desc: 'Precise booking checking' },
            { val: '1 Click', label: 'CSV Reports', desc: 'Instant exports of full registry' },
            { val: '4 Roles', label: 'Role-Based Guards', desc: 'Secure authorization policies' }
          ].map((s, i) => (
            <div key={i}>
              <div style={{ fontSize: 36, fontWeight: 800, color: 'var(--accent)', marginBottom: 6 }}>{s.val}</div>
              <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2 }}>{s.label}</div>
              <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer style={{ borderTop: '1px solid var(--border-light)', padding: '32px 24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: 13 }}>
        <p style={{ margin: 0 }}>© {new Date().getFullYear()} AssetFlow Enterprise. All rights reserved.</p>
      </footer>
    </div>
  );
};

export default Landing;
