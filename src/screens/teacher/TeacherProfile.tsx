import React, { useMemo, useState } from 'react';
import {
  User,
  Fingerprint,
  CheckCheck,
  CheckCircle2,
  XCircle,
  LogOut,
} from 'lucide-react';
import { NavigationProp, StudentRequest } from '../../types';
import { COLORS } from '../../theme';
import { useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';
import GameButton from '../../components/GameButton';

interface TeacherProfileProps {
  navigation: NavigationProp;
}

export const TeacherProfile: React.FC<TeacherProfileProps> = ({ navigation }) => {
  const {
    data,
    currentUser,
    approveStudentRequest,
    declineStudentRequest,
    logout,
  } = useReadChampStore();

  const displayName =
    currentUser?.name || currentUser?.email?.split('@')[0] || 'Teacher';
  const teacherID = currentUser?.teacherId || 'TCH-PENDING';

  const rooms = useMemo(() => {
    const list = data.rooms
      .filter((r) => !r.teacherId || r.teacherId === currentUser?.teacherId)
      .map((r) => r.name);
    return list.length > 0 ? [...new Set(list)] : ['ROOM 1', 'ROOM 2', 'ROOM 3'];
  }, [data.rooms, currentUser?.teacherId]);

  const pendingRequests = useMemo(
    () =>
      Object.values(data.studentRequests).filter(
        (r) => r.teacherId === currentUser?.teacherId && r.status === 'pending'
      ),
    [data.studentRequests, currentUser?.teacherId]
  );

  const [selectedRoomsMap, setSelectedRoomsMap] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  const handleApproveStudent = (req: StudentRequest) => {
    const chosenRoom = selectedRoomsMap[req.id] || rooms[0] || 'ROOM 1';
    approveStudentRequest(req.id, chosenRoom, displayName);
    setNotice({
      title: 'Student Approved 🎉',
      body: `${req.studentName} has been added to ${chosenRoom}.`,
    });
  };

  const handleDeclineStudent = (req: StudentRequest) => {
    declineStudentRequest(req.id);
  };

  const handleLogout = () => {
    logout();
    navigation.replace('Welcome');
  };

  return (
    <div className="rc-screen rc-pastel-bg rc-screen-with-tabs">
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '28px 24px 110px',
        }}
      >
        <div
          style={{
            width: 120,
            height: 120,
            borderRadius: 60,
            padding: 5,
            background: COLORS.primary,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <div
            style={{
              width: 110,
              height: 110,
              borderRadius: 55,
              background: '#FFFFFF',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
            }}
          >
            <User size={58} color={COLORS.primary} />
          </div>
        </div>

        <div
          style={{
            fontSize: 26,
            fontWeight: 900,
            color: COLORS.text,
            marginBottom: 8,
            textAlign: 'center',
          }}
        >
          Teacher {displayName}
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            background: '#FFFFFF',
            padding: '6px 14px',
            borderRadius: 20,
            boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
            marginBottom: 28,
          }}
        >
          <Fingerprint size={14} color={COLORS.primary} />
          <span
            style={{
              fontSize: 11,
              fontWeight: 900,
              color: COLORS.primary,
              letterSpacing: 1,
            }}
          >
            TEACHER ID: {teacherID}
          </span>
        </div>

        {/* Pending Student Requests */}
        <div style={{ width: '100%', marginBottom: 20 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 12,
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 900, color: COLORS.text }}>
              Pending Students
            </div>
            <div
              style={{
                background: '#FF9800',
                padding: '3px 10px',
                borderRadius: 12,
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 12,
              }}
            >
              {pendingRequests.length}
            </div>
          </div>

          {pendingRequests.length === 0 ? (
            <div
              style={{
                background: '#FFFFFF',
                borderRadius: 22,
                padding: 22,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 3px 10px rgba(0,0,0,0.05)',
              }}
            >
              <CheckCheck size={28} color="#90A4AE" />
              <div style={{ fontSize: 12, fontWeight: 700, color: '#90A4AE' }}>
                No pending student requests right now.
              </div>
            </div>
          ) : (
            pendingRequests.map((req) => {
              const chosenRoom = selectedRoomsMap[req.id] || rooms[0] || 'ROOM 1';
              return (
                <div
                  key={req.id}
                  style={{
                    background: '#FFFFFF',
                    borderRadius: 22,
                    padding: 16,
                    marginBottom: 12,
                    boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      marginBottom: 10,
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 15, fontWeight: 900, color: COLORS.text }}>
                        {req.studentName}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          fontWeight: 600,
                          color: '#78909C',
                          marginTop: 2,
                        }}
                      >
                        {req.studentEmail}
                      </div>
                    </div>
                    <div
                      style={{
                        background: '#FFF3E0',
                        padding: '4px 8px',
                        borderRadius: 8,
                        fontSize: 9,
                        fontWeight: 900,
                        color: '#EF6C00',
                      }}
                    >
                      PENDING
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: 9,
                      fontWeight: 900,
                      color: '#90A4AE',
                      marginBottom: 6,
                    }}
                  >
                    ASSIGN TO ROOM:
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      gap: 8,
                      overflowX: 'auto',
                      marginBottom: 12,
                      paddingBottom: 2,
                    }}
                  >
                    {rooms.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() =>
                          setSelectedRoomsMap((prev) => ({ ...prev, [req.id]: r }))
                        }
                        style={{
                          padding: '6px 12px',
                          borderRadius: 12,
                          background: chosenRoom === r ? COLORS.primary : '#F5F5F5',
                          border: `1px solid ${
                            chosenRoom === r ? COLORS.primary : '#E0E0E0'
                          }`,
                          color: chosenRoom === r ? '#FFFFFF' : '#607D8B',
                          fontSize: 11,
                          fontWeight: 800,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {r}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      type="button"
                      onClick={() => handleApproveStudent(req)}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        background: '#4CAF50',
                        padding: '11px 0',
                        borderRadius: 14,
                        color: '#FFFFFF',
                        fontWeight: 900,
                        fontSize: 13,
                      }}
                    >
                      <CheckCircle2 size={18} color="#FFFFFF" />
                      <span>Accept</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeclineStudent(req)}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 6,
                        background: '#FFF5F5',
                        border: '1px solid #FFCDD2',
                        padding: '11px 0',
                        borderRadius: 14,
                        color: '#FF5252',
                        fontWeight: 900,
                        fontSize: 13,
                      }}
                    >
                      <XCircle size={18} color="#FF5252" />
                      <span>Decline</span>
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
            marginTop: 18,
            padding: '14px 20px',
            borderRadius: 18,
            backgroundColor: '#FFF5F5',
            border: '2px solid #FFCDD2',
            color: '#D32F2F',
            fontWeight: 900,
            fontSize: 15,
            boxShadow: '0 4px 10px rgba(211, 47, 47, 0.08)',
          }}
        >
          <LogOut size={20} color="#D32F2F" />
          <span>Log Out</span>
        </button>
      </div>

      <AppModal visible={Boolean(notice)} onClose={() => setNotice(null)}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 19, fontWeight: 900, color: COLORS.text, marginBottom: 8 }}>
            {notice?.title}
          </div>
          <div style={{ fontSize: 14, color: '#546E7A', fontWeight: 600, marginBottom: 18 }}>
            {notice?.body}
          </div>
          <GameButton title="OK" color={COLORS.primary} onPress={() => setNotice(null)} />
        </div>
      </AppModal>
    </div>
  );
};

export default TeacherProfile;
