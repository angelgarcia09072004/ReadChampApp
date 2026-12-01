import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Plus,
  Layers,
  Users,
  ChevronRight,
  PlusCircle,
  BarChart3,
} from 'lucide-react';
import { NavigationProp, UserAccount } from '../../types';
import { COLORS } from '../../theme';
import { useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';
import GameButton from '../../components/GameButton';

interface RoomDetailProps {
  navigation: NavigationProp;
  roomName?: string;
  teacherId?: string | null;
}

export const RoomDetail: React.FC<RoomDetailProps> = ({
  navigation,
  roomName = 'ROOM 1',
  teacherId: paramTeacherId = null,
}) => {
  const { currentUser, allStudents, assignStudentToRoom } = useReadChampStore();

  const activeTeacherId = paramTeacherId || currentUser?.teacherId || null;
  const teacherName = currentUser?.name || 'Teacher';
  const teacherCode = currentUser?.teacherCode || '';

  const roomStudents = useMemo(
    () =>
      allStudents.filter(
        (st) =>
          Boolean(activeTeacherId) &&
          st.teacherId === activeTeacherId &&
          st.room === roomName
      ),
    [allStudents, activeTeacherId, roomName]
  );

  const assignableStudents = useMemo(
    () =>
      allStudents.filter(
        (st) =>
          (Boolean(activeTeacherId) && st.teacherId === activeTeacherId) ||
          !st.teacherId
      ),
    [allStudents, activeTeacherId]
  );

  const [assignModal, setAssignModal] = useState(false);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  const handleAssignToThisRoom = (student: UserAccount) => {
    if (!activeTeacherId) return;
    assignStudentToRoom(student.docId, roomName, {
      teacherId: activeTeacherId,
      teacherCode,
      name: teacherName,
    });
    setAssignModal(false);
    setNotice({
      title: 'Student Added ✓',
      body: `${student.name} is now assigned to ${roomName}.`,
    });
  };

  return (
    <div className="rc-screen rc-pastel-bg">
      {/* Header */}
      <div className="rc-sub-header">
        <button
          type="button"
          className="rc-icon-back-btn"
          onClick={() => navigation.goBack()}
          aria-label="Go back"
        >
          <ArrowLeft size={22} />
        </button>
        <div className="rc-header-center">
          <div className="rc-header-sub">CLASSROOM</div>
          <div className="rc-header-title">{roomName}</div>
        </div>
        <button
          type="button"
          className="rc-icon-back-btn"
          onClick={() => setAssignModal(true)}
          aria-label="Add student to room"
        >
          <Plus size={22} color={COLORS.primary} />
        </button>
      </div>

      <div style={{ flex: 1, padding: '8px 20px 100px' }}>
        {/* Summary Card */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 24,
            padding: 18,
            boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
            marginBottom: 20,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div>
            <div style={{ fontSize: 17, fontWeight: 900, color: COLORS.text }}>
              Students in {roomName}
            </div>
            <div
              style={{
                fontSize: 12,
                fontWeight: 600,
                color: COLORS.muted,
                marginTop: 2,
              }}
            >
              {roomStudents.length} active student
              {roomStudents.length !== 1 ? 's' : ''} assigned
            </div>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              onClick={() =>
                navigation.navigate('Analytics', {
                  roomName,
                  students: roomStudents,
                })
              }
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: '#ECEFF1',
                padding: '9px 11px',
                borderRadius: 14,
                color: COLORS.text,
                fontWeight: 900,
                fontSize: 11,
              }}
            >
              <BarChart3 size={16} />
              <span>Analytics</span>
            </button>
            <button
              type="button"
              onClick={() =>
                navigation.navigate('CreateModule', {
                  roomName,
                  teacherId: activeTeacherId,
                })
              }
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                background: COLORS.primary,
                padding: '9px 12px',
                borderRadius: 14,
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 11,
              }}
            >
              <Layers size={16} />
              <span>Modules</span>
            </button>
          </div>
        </div>

        <div
          style={{
            fontSize: 11,
            fontWeight: 900,
            color: COLORS.muted,
            letterSpacing: 1.2,
            marginBottom: 12,
          }}
        >
          ASSIGNED STUDENTS
        </div>

        {roomStudents.length === 0 ? (
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 24,
              padding: 30,
              textAlign: 'center',
              boxShadow: '0 3px 10px rgba(0,0,0,0.05)',
            }}
          >
            <Users size={40} color="#B0BEC5" style={{ margin: '0 auto' }} />
            <div
              style={{
                fontSize: 16,
                fontWeight: 900,
                color: COLORS.text,
                marginTop: 10,
              }}
            >
              No Students in {roomName}
            </div>
            <div style={{ fontSize: 12, color: COLORS.muted, marginTop: 4 }}>
              Tap the + button above to add or assign students to this room.
            </div>
          </div>
        ) : (
          roomStudents.map((student) => {
            const completed = student.completedLevels || [];
            const progress =
              student.progress ?? Math.min(completed.length * 20, 100);
            return (
              <button
                key={student.docId}
                type="button"
                onClick={() => navigation.navigate('StudentDetail', { student })}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: '#FFFFFF',
                  borderRadius: 22,
                  padding: 16,
                  marginBottom: 12,
                  boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    background: '#E1F5FE',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: COLORS.primary,
                    fontWeight: 900,
                    fontSize: 16,
                  }}
                >
                  {(student.name || 'S').charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, marginLeft: 14 }}>
                  <div style={{ fontSize: 15, fontWeight: 900, color: COLORS.text }}>
                    {student.name}
                  </div>
                  <div
                    style={{
                      height: 7,
                      background: '#F5F5F5',
                      borderRadius: 4,
                      overflow: 'hidden',
                      marginTop: 6,
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(progress, 100)}%`,
                        background: COLORS.success,
                      }}
                    />
                  </div>
                  <div
                    style={{
                      fontSize: 11,
                      color: COLORS.muted,
                      fontWeight: 700,
                      marginTop: 4,
                    }}
                  >
                    {student.room} • {student.points || 0} XP
                  </div>
                </div>
                <ChevronRight size={20} color="#B0BEC5" />
              </button>
            );
          })
        )}
      </div>

      {/* Bottom Sticky Action */}
      <div className="rc-sticky-bottom-bar">
        <button
          type="button"
          onClick={() =>
            navigation.navigate('CreateModule', {
              roomName,
              teacherId: activeTeacherId,
            })
          }
          style={{
            width: '100%',
            borderRadius: 18,
            overflow: 'hidden',
            background: 'linear-gradient(90deg, #0288D1, #01579B)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: '16px 0',
            color: '#FFFFFF',
            fontWeight: 900,
            fontSize: 14,
            letterSpacing: 0.5,
          }}
        >
          <Layers size={20} />
          <span>OPEN MODULES & LEVELS</span>
        </button>
      </div>

      {/* Assign Student Modal */}
      <AppModal visible={assignModal} onClose={() => setAssignModal(false)}>
        <div style={{ background: '#FFFFFF', borderRadius: 30, padding: 24 }}>
          <div
            style={{
              fontSize: 19,
              fontWeight: 900,
              color: COLORS.text,
              textAlign: 'center',
              marginBottom: 14,
            }}
          >
            Add Student to {roomName}
          </div>
          <div style={{ maxHeight: 280, overflowY: 'auto' }}>
            {assignableStudents.length === 0 ? (
              <div
                style={{
                  color: '#90A4AE',
                  textAlign: 'center',
                  padding: '20px 0',
                  fontSize: 13,
                }}
              >
                No available student accounts found.
              </div>
            ) : (
              assignableStudents.map((st) => (
                <button
                  key={st.docId}
                  type="button"
                  onClick={() => handleAssignToThisRoom(st)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: 14,
                    borderRadius: 14,
                    background: '#F8FAFC',
                    marginBottom: 8,
                    textAlign: 'left',
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: COLORS.text }}>
                      {st.name}
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#78909C' }}>
                      {st.email} • {st.teacherId ? st.room : 'Unassigned'}
                    </div>
                  </div>
                  <PlusCircle size={24} color={COLORS.success} />
                </button>
              ))
            )}
          </div>
          <button
            type="button"
            onClick={() => setAssignModal(false)}
            style={{
              width: '100%',
              textAlign: 'center',
              marginTop: 14,
              fontWeight: 900,
              color: '#607D8B',
              fontSize: 13,
            }}
          >
            CANCEL
          </button>
        </div>
      </AppModal>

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

export default RoomDetail;
