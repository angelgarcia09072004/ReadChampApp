import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { NavigationProp, UserRole } from '../../types';
import { COLORS } from '../../theme';
import { useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';

interface LoginScreenProps {
  navigation: NavigationProp;
  initialRole?: UserRole;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  navigation,
  initialRole = 'student',
}) => {
  const { signInOrRegister } = useReadChampStore();

  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [roleMismatchInfo, setRoleMismatchInfo] = useState<{
    existingRole: UserRole;
    email: string;
  } | null>(null);

  const routeAfterAuth = (role: UserRole) => {
    if (role === 'student') {
      navigation.replace('MainTabs');
    } else {
      navigation.replace('TeacherTabs');
    }
  };

  const handleSignIn = async (overrideRole?: UserRole) => {
    if (isSubmitting) return;
    setErrorMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (!cleanEmail || !password) {
      setErrorMsg('Please enter your NEU email and password.');
      return;
    }

    if (!cleanEmail.endsWith('@neu.edu.ph')) {
      setErrorMsg('Access Denied ❌ — Only official @neu.edu.ph accounts can sign in.');
      return;
    }

    if (password.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await signInOrRegister({
        email: cleanEmail,
        password,
        fullName: cleanName,
        selectedRole,
        overrideRole,
      });

      if (res.ok) {
        setRoleMismatchInfo(null);
        routeAfterAuth(res.user.role);
        return;
      }

      if ('roleMismatch' in res && res.roleMismatch) {
        setRoleMismatchInfo({ existingRole: res.existingRole, email: res.email });
        return;
      }

      if ('error' in res) {
        setErrorMsg(res.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="rc-screen rc-pastel-bg"
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px 18px 40px',
      }}
    >
      <div style={{ marginBottom: -28, zIndex: 1 }}>
        <img
          src="/assets/mascot.png"
          alt="ReadChamp Mascot"
          style={{ width: 220, height: 220, objectFit: 'contain' }}
        />
      </div>

      <div
        style={{
          backgroundColor: '#FFFFFF',
          width: '100%',
          borderRadius: 35,
          padding: 25,
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.08)',
        }}
      >
        <h1
          style={{
            fontSize: 32,
            fontWeight: 900,
            color: COLORS.primary,
            textAlign: 'center',
            margin: 0,
          }}
        >
          ReadChamp
        </h1>
        <p
          style={{
            fontSize: 13,
            fontWeight: 700,
            color: '#90A4AE',
            margin: '2px 0 20px',
            textAlign: 'center',
          }}
        >
          NEU Reading Companion
        </p>

        <div
          style={{
            fontSize: 11,
            fontWeight: 900,
            color: '#B0BEC5',
            textAlign: 'center',
            marginBottom: 10,
          }}
        >
          I AM A:
        </div>

        <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
          {(['student', 'teacher'] as UserRole[]).map((role) => {
            const active = selectedRole === role;
            return (
              <button
                key={role}
                type="button"
                onClick={() => setSelectedRole(role)}
                style={{
                  flex: 1,
                  padding: '10px 0',
                  borderRadius: 12,
                  border: `2px solid ${active ? COLORS.primary : '#F0F0F0'}`,
                  backgroundColor: active ? COLORS.primary : 'transparent',
                  color: active ? '#FFFFFF' : '#B0BEC5',
                  fontSize: 11,
                  fontWeight: 900,
                }}
              >
                {role.toUpperCase()}
              </button>
            );
          })}
        </div>

        <div style={{ marginBottom: 15 }}>
          <label
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 900,
              color: '#B0BEC5',
              marginBottom: 5,
              marginLeft: 5,
            }}
          >
            {selectedRole === 'teacher' ? 'TEACHER NAME / NICKNAME' : 'STUDENT FULL NAME'}
          </label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={selectedRole === 'teacher' ? 'e.g. Pinky' : 'e.g. Angel Anne Garcia'}
            style={{
              width: '100%',
              backgroundColor: '#F7F7F7',
              padding: 14,
              borderRadius: 15,
              border: '2px solid #E5E5E5',
              fontSize: 14,
              color: '#4B4B4B',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ marginBottom: 15 }}>
          <label
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 900,
              color: '#B0BEC5',
              marginBottom: 5,
              marginLeft: 5,
            }}
          >
            NEU EMAIL
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@neu.edu.ph"
            style={{
              width: '100%',
              backgroundColor: '#F7F7F7',
              padding: 14,
              borderRadius: 15,
              border: '2px solid #E5E5E5',
              fontSize: 14,
              color: '#4B4B4B',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ marginBottom: 15 }}>
          <label
            style={{
              display: 'block',
              fontSize: 11,
              fontWeight: 900,
              color: '#B0BEC5',
              marginBottom: 5,
              marginLeft: 5,
            }}
          >
            PASSWORD
          </label>
          <div style={{ position: 'relative' }}>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSignIn();
              }}
              placeholder="••••••••"
              style={{
                width: '100%',
                backgroundColor: '#F7F7F7',
                padding: '14px 48px 14px 14px',
                borderRadius: 15,
                border: '2px solid #E5E5E5',
                fontSize: 14,
                color: '#4B4B4B',
                outline: 'none',
              }}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              style={{
                position: 'absolute',
                right: 14,
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#B0BEC5',
                display: 'flex',
              }}
            >
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
        </div>

        {errorMsg && (
          <div
            style={{
              backgroundColor: '#FFF5F5',
              border: '1px solid #FFCDD2',
              color: '#D32F2F',
              padding: '10px 12px',
              borderRadius: 12,
              fontSize: 12,
              fontWeight: 700,
              marginBottom: 12,
            }}
          >
            {errorMsg}
          </div>
        )}

        <div style={{ marginTop: 15 }}>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => void handleSignIn()}
            style={{
              width: '100%',
              backgroundColor: isSubmitting ? '#4FC3F7' : '#0288D1',
              padding: '16px 0',
              borderRadius: 18,
              color: '#FFFFFF',
              fontWeight: 900,
              fontSize: 14,
              letterSpacing: 0.5,
              boxShadow: '0 4px 12px rgba(2, 136, 209, 0.3)',
              opacity: isSubmitting ? 0.85 : 1,
            }}
          >
            {isSubmitting ? 'CONNECTING...' : 'ENTER READCHAMP'}
          </button>
        </div>

        <p
          style={{
            marginTop: 18,
            marginBottom: 0,
            fontSize: 11,
            color: '#90A4AE',
            textAlign: 'center',
          }}
        >
          🔒 Only <strong style={{ color: COLORS.primary }}>@neu.edu.ph</strong> accounts can enter.
        </p>
      </div>

      {/* Role Mismatch Modal */}
      <AppModal visible={Boolean(roleMismatchInfo)} onClose={() => setRoleMismatchInfo(null)}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <h2 style={{ fontSize: 20, fontWeight: 900, color: COLORS.text, margin: '0 0 10px' }}>
            Role Mismatch
          </h2>
          <p style={{ fontSize: 13, color: '#546E7A', fontWeight: 600, lineHeight: '19px', margin: '0 0 18px' }}>
            This account ({roleMismatchInfo?.email}) is currently saved as a{' '}
            {roleMismatchInfo?.existingRole.toUpperCase()}, but you selected{' '}
            {selectedRole.toUpperCase()}.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <button
              type="button"
              onClick={() => roleMismatchInfo && handleSignIn(roleMismatchInfo.existingRole)}
              style={{
                backgroundColor: COLORS.primary,
                color: '#FFFFFF',
                padding: 14,
                borderRadius: 14,
                fontWeight: 900,
                fontSize: 13,
              }}
            >
              Continue as {roleMismatchInfo?.existingRole.toUpperCase()}
            </button>
            <button
              type="button"
              onClick={() => handleSignIn(selectedRole)}
              style={{
                backgroundColor: '#F5F5F5',
                color: '#455A64',
                padding: 14,
                borderRadius: 14,
                fontWeight: 900,
                fontSize: 13,
              }}
            >
              Switch to {selectedRole.toUpperCase()}
            </button>
          </div>
        </div>
      </AppModal>
    </div>
  );
};

export default LoginScreen;
