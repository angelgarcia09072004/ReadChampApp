import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  GraduationCap,
  LogOut,
  LogIn,
  User,
  Circle,
} from 'lucide-react';
import { NavigationProp, UserAccount } from '../../types';
import { COLORS } from '../../theme';
import { useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';

interface StudentProfileProps {
  navigation: NavigationProp;
}

export const StudentProfile: React.FC<StudentProfileProps> = ({ navigation }) => {
  const { currentUser, allTeachers, sendTeacherRequest, logout } = useReadChampStore();
  const [selectedTeacher, setSelectedTeacher] = useState<UserAccount | null>(null);
  const [showSuccess, setShowSuccess] = useState(false);
  const [alertMsg, setAlertMsg] = useState<string | null>(null);

  const isApproved =
    Boolean(currentUser?.teacherId) &&
    (currentUser?.enrollmentStatus === 'approved' ||
      (Boolean(currentUser?.room) &&
        currentUser?.room !== 'Unassigned' &&
        (!currentUser?.pendingTeacherId || currentUser?.pendingTeacherId === currentUser?.teacherId)));

  const isPending =
    !isApproved &&
    currentUser?.enrollmentStatus === 'pending' &&
    Boolean(currentUser?.pendingTeacherId);

  const displayName = currentUser?.name || currentUser?.email?.split('@')[0] || 'Student';
  const connectedTeacherRecord = allTeachers.find(
    (t) => t.teacherId === currentUser?.teacherId
  );
  const connectedTeacherName =
    connectedTeacherRecord?.name || currentUser?.teacherName || 'Teacher';

  const handleRequestTeacher = () => {
    if (isApproved || isPending) return;
    if (!currentUser?.docId) {
      navigation.navigate('Login');
      return;
    }
    if (!selectedTeacher) {
      setAlertMsg('Please choose your teacher from the list first.');
      return;
    }
    const result = sendTeacherRequest(currentUser.docId, selectedTeacher);
    setSelectedTeacher(null);
    if (result === 'pending') {
      setShowSuccess(true);
    }
  };

  const handleLogout = () => {
    logout();
    navigation.replace('Welcome');
  };

  return (
    <div
      className="rc-screen rc-screen-with-tabs rc-pastel-bg"
      style={{ padding: '25px 25px 110px' }}
    >
      {/* Profile Header */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: 24 }}>
        <div
          style={{
            width: 100,
            height: 100,
            borderRadius: 50,
            backgroundColor: '#E1F5FE',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 6px 16px rgba(0,0,0,0.08)',
            fontSize: 52,
          }}
        >
          🧒
        </div>
        <h1 style={{ fontSize: 24, fontWeight: 900, color: '#455A64', margin: '10px 0 2px' }}>
          {displayName}
        </h1>
        <div style={{ fontSize: 12, fontWeight: 700, color: '#90A4AE' }}>
          {currentUser?.email || 'Guest Explorer'}
        </div>
      </div>

      {/* Sign in banner when browsing as guest */}
      {!currentUser && (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            padding: 20,
            borderRadius: 25,
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            marginBottom: 20,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 900, color: '#455A64', marginBottom: 6 }}>
            Sign In to Save Your Progress
          </div>
          <p style={{ fontSize: 12, fontWeight: 600, color: '#90A4AE', margin: '0 0 14px' }}>
            Sign in with an @neu.edu.ph Student or Teacher account.
          </p>
          <button
            type="button"
            onClick={() => navigation.navigate('Welcome')}
            style={{
              width: '100%',
              backgroundColor: COLORS.primary,
              color: '#FFFFFF',
              padding: 14,
              borderRadius: 15,
              fontWeight: 900,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <LogIn size={18} />
            <span>SIGN IN / SWITCH ACCOUNT</span>
          </button>
        </div>
      )}

      {/* Account Details */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          padding: 20,
          borderRadius: 25,
          boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
          marginBottom: 20,
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 900, color: '#455A64', marginBottom: 14 }}>
          My Account Details
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 0',
            borderBottom: '1px solid #F1F5F9',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, color: '#90A4AE' }}>Name</span>
          <span style={{ fontSize: 13, fontWeight: 800, color: '#37474F' }}>{displayName}</span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 0',
            borderBottom: '1px solid #F1F5F9',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, color: '#90A4AE' }}>Email</span>
          <span style={{ fontSize: 13, fontWeight: 800, color: '#37474F' }}>
            {currentUser?.email || '-'}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            padding: '10px 0',
            borderBottom: '1px solid #F1F5F9',
          }}
        >
          <span style={{ fontSize: 12, fontWeight: 700, color: '#90A4AE' }}>Assigned Room</span>
          <span style={{ fontSize: 13, fontWeight: 800, color: '#37474F' }}>
            {currentUser?.room || 'Unassigned'}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0' }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: '#90A4AE' }}>Status</span>
          <span
            style={{
              fontSize: 13,
              fontWeight: 800,
              color: isApproved ? '#2E7D32' : isPending ? '#EF6C00' : '#78909C',
            }}
          >
            {isApproved ? 'Connected' : isPending ? 'Pending Approval' : 'Not Connected'}
          </span>
        </div>
      </div>

      {/* Teacher Connection Card */}
      {isApproved ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 25,
            padding: 18,
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            borderLeft: '6px solid #4CAF50',
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#E8F5E9',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <GraduationCap size={24} color="#2E7D32" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 9, fontWeight: 900, color: '#90A4AE', letterSpacing: 1 }}>
              MY CONNECTED TEACHER
            </div>
            <div style={{ fontSize: 17, fontWeight: 900, color: '#263238', marginTop: 2 }}>
              Teacher {connectedTeacherName}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#4CAF50', marginTop: 2 }}>
              {currentUser?.room || 'ROOM 1'}
            </div>
          </div>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              backgroundColor: '#E8F5E9',
              padding: '5px 10px',
              borderRadius: 12,
            }}
          >
            <CheckCircle2 size={15} color="#2E7D32" />
            <span style={{ fontSize: 11, fontWeight: 900, color: '#2E7D32' }}>Active</span>
          </div>
        </div>
      ) : isPending ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 25,
            padding: 18,
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            marginBottom: 20,
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            borderLeft: '6px solid #FF9800',
          }}
        >
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#FFF3E0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Clock size={24} color="#EF6C00" />
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 11, fontWeight: 900, color: '#EF6C00', letterSpacing: 0.8 }}>
              PENDING APPROVAL ⏳
            </div>
            <div style={{ fontSize: 12, fontWeight: 700, color: '#607D8B', marginTop: 4 }}>
              Waiting for Teacher {currentUser?.pendingTeacherName} to accept your request.
            </div>
          </div>
        </div>
      ) : (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            padding: 20,
            borderRadius: 25,
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            marginBottom: 20,
          }}
        >
          <div style={{ fontSize: 15, fontWeight: 900, color: '#455A64', marginBottom: 14 }}>
            Select Your Teacher 🔗
          </div>
          {allTeachers.length === 0 ? (
            <div style={{ fontSize: 12, color: '#90A4AE', fontWeight: 600, marginBottom: 12 }}>
              No registered teachers available yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
              {allTeachers.map((t) => {
                const isSel = selectedTeacher?.teacherId === t.teacherId;
                return (
                  <button
                    key={t.docId}
                    type="button"
                    onClick={() => setSelectedTeacher(t)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 14,
                      backgroundColor: isSel ? COLORS.primary : '#F8FAFC',
                      border: `1px solid ${isSel ? COLORS.primary : '#E2E8F0'}`,
                      gap: 12,
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        width: 34,
                        height: 34,
                        borderRadius: 17,
                        backgroundColor: isSel ? 'rgba(255,255,255,0.25)' : '#E1F5FE',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <User size={18} color={isSel ? '#FFFFFF' : COLORS.primary} />
                    </div>
                    <span
                      style={{
                        flex: 1,
                        fontSize: 14,
                        fontWeight: 800,
                        color: isSel ? '#FFFFFF' : COLORS.text,
                      }}
                    >
                      Teacher {t.name || t.email.split('@')[0]}
                    </span>
                    {isSel ? (
                      <CheckCircle2 size={20} color="#FFFFFF" />
                    ) : (
                      <Circle size={20} color="#CFD8DC" />
                    )}
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={handleRequestTeacher}
            style={{
              width: '100%',
              backgroundColor: COLORS.primary,
              padding: 14,
              borderRadius: 15,
              color: '#FFFFFF',
              fontWeight: 900,
              fontSize: 13,
            }}
          >
            SEND TEACHER REQUEST
          </button>
        </div>
      )}

      {currentUser && (
        <button
          type="button"
          onClick={handleLogout}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            marginTop: 8,
            padding: '14px 18px',
            borderRadius: 18,
            backgroundColor: '#FFF5F5',
            border: '2px solid #FFCDD2',
            color: '#D32F2F',
            fontWeight: 900,
            fontSize: 15,
            boxShadow: '0 4px 10px rgba(211, 47, 47, 0.08)',
          }}
        >
          <LogOut size={19} />
          <span>Log Out</span>
        </button>
      )}

      <AppModal visible={showSuccess} onClose={() => setShowSuccess(false)}>
        <div
          style={{
            background: 'linear-gradient(135deg, #78C800 0%, #4CAF50 100%)',
            borderRadius: 36,
            padding: 32,
            textAlign: 'center',
            color: '#FFFFFF',
          }}
        >
          <Clock size={64} color="#FFFFFF" style={{ margin: '0 auto' }} />
          <h2 style={{ fontSize: 24, fontWeight: 900, margin: '16px 0 10px' }}>REQUEST SENT!</h2>
          <p style={{ fontSize: 14, opacity: 0.95, lineHeight: '20px', margin: '0 0 22px' }}>
            Waiting for your teacher to approve your request. ✨
          </p>
          <button
            type="button"
            onClick={() => setShowSuccess(false)}
            style={{
              backgroundColor: '#FFFFFF',
              color: '#4CAF50',
              padding: '14px 36px',
              borderRadius: 20,
              fontWeight: 900,
            }}
          >
            GOT IT!
          </button>
        </div>
      </AppModal>

      <AppModal visible={Boolean(alertMsg)} onClose={() => setAlertMsg(null)}>
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: 26, padding: 24, textAlign: 'center' }}>
          <h3 style={{ fontSize: 18, fontWeight: 900, color: COLORS.text, margin: '0 0 8px' }}>
            Select Teacher
          </h3>
          <p style={{ fontSize: 13, color: '#607D8B', fontWeight: 600, margin: '0 0 18px' }}>
            {alertMsg}
          </p>
          <button
            type="button"
            onClick={() => setAlertMsg(null)}
            style={{
              backgroundColor: COLORS.primary,
              color: '#FFFFFF',
              padding: '12px 28px',
              borderRadius: 14,
              fontWeight: 900,
            }}
          >
            OK
          </button>
        </div>
      </AppModal>
    </div>
  );
};

export default StudentProfile;
