import React, { useState } from 'react';
import { useSchool } from '../context/SchoolContext';
import { Lock, User, Eye, EyeOff, LogIn, AlertCircle } from 'lucide-react';

export const LoginScreen = () => {
  const { schoolInfo, loginWithCredentials } = useSchool();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const result = loginWithCredentials(username, password);
    if (!result.success) {
      setError(result.error || 'ឈ្មោះគណនី ឬពាក្យសម្ងាត់មិនត្រឹមត្រូវ!');
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        background: 'linear-gradient(135deg, #580a13 0%, #82101e 50%, #1e293b 100%)',
        fontFamily: "'Khmer OS Siemreap', 'Siemreap', sans-serif"
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          backgroundColor: '#ffffff',
          borderRadius: '18px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.35)',
          overflow: 'hidden'
        }}
      >
        {/* Top School Branding Header */}
        <div
          style={{
            background: 'linear-gradient(135deg, #6b0d19 0%, #82101e 100%)',
            color: '#ffffff',
            padding: '28px 24px 22px',
            textAlign: 'center'
          }}
        >
          <div
            style={{
              width: '74px',
              height: '74px',
              margin: '0 auto 12px',
              borderRadius: '50%',
              backgroundColor: '#ffffff',
              padding: '6px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 14px rgba(0,0,0,0.2)'
            }}
          >
            <img
              src="/logo.png"
              alt="School Logo"
              style={{ width: '100%', height: '100%', objectFit: 'contain', borderRadius: '50%' }}
              onError={(e) => {
                e.currentTarget.src = '/logo.svg';
              }}
            />
          </div>
          <h1
            style={{
              margin: '0 0 4px',
              fontSize: '18px',
              fontWeight: 800,
              fontFamily: "'Khmer OS Muol Light', 'Moul', serif"
            }}
          >
            {schoolInfo?.nameKh || 'សាលាបឋមសិក្សាបុស្សធំ'}
          </h1>
          <div style={{ fontSize: '12.5px', color: '#fde68a', fontWeight: 600 }}>
            ប្រព័ន្ធគ្រប់គ្រងសាលារៀន • ចូលប្រើប្រាស់ប្រព័ន្ធ
          </div>
        </div>

        {/* Login Form */}
        <form onSubmit={handleSubmit} style={{ padding: '24px' }}>
          {error && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '10px 12px',
                borderRadius: '8px',
                backgroundColor: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                fontSize: '12.5px',
                fontWeight: 600,
                marginBottom: '14px'
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          <div style={{ marginBottom: '14px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                color: '#334155',
                marginBottom: '6px'
              }}
            >
              ឈ្មោះគណនី (User)
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <User
                size={16}
                color="#64748b"
                style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
              />
              <input
                type="text"
                className="form-input"
                placeholder="បញ្ចូលឈ្មោះគណនី..."
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
                style={{ width: '100%', paddingLeft: '38px' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '18px' }}>
            <label
              style={{
                display: 'block',
                fontSize: '13px',
                fontWeight: 700,
                color: '#334155',
                marginBottom: '6px'
              }}
            >
              ពាក្យសម្ងាត់ (Password)
            </label>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
              <Lock
                size={16}
                color="#64748b"
                style={{ position: 'absolute', left: '12px', pointerEvents: 'none' }}
              />
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-input"
                placeholder="បញ្ចូលពាក្យសម្ងាត់..."
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
                style={{ width: '100%', paddingLeft: '38px', paddingRight: '38px' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  background: 'transparent',
                  border: 'none',
                  color: '#64748b',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center'
                }}
                title={showPassword ? 'លាក់ពាក្យសម្ងាត់' : 'បង្ហាញពាក្យសម្ងាត់'}
              >
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '8px',
              backgroundColor: '#82101e',
              color: '#ffffff',
              border: 'none',
              padding: '11px 16px',
              borderRadius: '10px',
              fontSize: '14px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(130, 16, 30, 0.25)'
            }}
          >
            <LogIn size={17} />
            <span>ចូលប្រើប្រាស់ប្រព័ន្ធ</span>
          </button>

          <div
            style={{
              marginTop: '16px',
              padding: '10px 12px',
              borderRadius: '8px',
              backgroundColor: '#f8fafc',
              border: '1px solid #e2e8f0',
              fontSize: '11.5px',
              color: '#475569',
              lineHeight: 1.55
            }}
          >
            <div>
              <strong>គណនីនាយក/រដ្ឋបាលដើម៖</strong> User: <code>admin</code> • Pass: <code>admin123</code>
            </div>
            <div style={{ marginTop: '2px', color: '#64748b' }}>
              លោកគ្រូ-អ្នកគ្រូអាចចូលដោយប្រើ User & Password ដែលបានបង្កើតក្នុងម៉ឺនុយ «បុគ្គលិក»។
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
