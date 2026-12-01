import React, { useMemo, useState } from 'react';
import {
  UserCircle2,
  PlusCircle,
  Trash2,
  GraduationCap,
  Hand,
} from 'lucide-react';
import { NavigationProp, Room, UserAccount } from '../../types';
import { COLORS } from '../../theme';
import { useReadChampStore } from '../../services/store';
import GameButton from '../../components/GameButton';
import AppModal from '../../components/AppModal';

interface TeacherHomeProps {
  navigation: NavigationProp;
}

export const TeacherHome: React.FC<TeacherHomeProps> = ({ navigation }) => {
  const {
    data,
    currentUser,
    allStudents,
    addRoom,
    deleteRoom,
    assignStudentToRoom,
  } = useReadChampStore();

  const teacherName =
    currentUser?.name || currentUser?.email?.split('@')[0] || 'Teacher';
  const teacherId = currentUser?.teacherId || null;
  const teacherCode = currentUser?.teacherCode || '';

  const rooms = useMemo(
    () => data.rooms.filter((r) => !r.teacherId || r.teacherId === teacherId),
    [data.rooms, teacherId]
  );

  const students = useMemo(
    () => allStudents.filter((s) => s.teacherId === teacherId),
    [allStudents, teacherId]
  );

  const availableStudents = useMemo(
    () => allStudents.filter((s) => s.teacherId === teacherId || !s.teacherId),
    [allStudents, teacherId]
  );

  const [isAddRoomVisible, setAddRoomVisible] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [deleteModal, setDeleteModal] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<Room | null>(null);

  const [addStudentModal, setAddStudentModal] = useState(false);
  const [targetStudent, setTargetStudent] = useState<UserAccount | null>(null);
  const [targetAssignRoom, setTargetAssignRoom] = useState(
    rooms[0]?.name || 'ROOM 1'
  );
  const [noticeMsg, setNoticeMsg] = useState<{ title: string; body: string } | null>(null);

  const getRoomCount = (roomName: string) =>
    students.filter((s) => s.room === roomName).length;

  const handleAddRoom = () => {
    if (!newRoomName.trim()) return;
    addRoom(newRoomName, teacherId);
    setNewRoomName('');
    setAddRoomVisible(false);
  };

  const confirmDeleteRoom = () => {
    if (roomToDelete?.id) {
      deleteRoom(roomToDelete.id);
    }
    setDeleteModal(false);
    setRoomToDelete(null);
  };

  const handleAssignStudent = () => {
    if (!targetStudent || !teacherId) {
      setNoticeMsg({
        title: 'Select Student',
        body: 'Please tap a student to assign.',
      });
      return;
    }
    assignStudentToRoom(targetStudent.docId, targetAssignRoom, {
      teacherId,
      teacherCode,
      name: teacherName,
    });
    const assignedName = targetStudent.name;
    setAddStudentModal(false);
    setTargetStudent(null);
    setNoticeMsg({
      title: 'Assigned! ✓',
      body: `${assignedName} is now in ${targetAssignRoom}.`,
    });
  };

  return (
    <div className="rc-screen rc-pastel-bg rc-screen-with-tabs">
      <div style={{ padding: '24px 22px 40px' }}>
        {/* Welcome Banner */}
        <div
          style={{
            background: COLORS.text,
            padding: 26,
            borderRadius: 30,
            boxShadow: '0 8px 20px rgba(38, 50, 56, 0.2)',
            marginBottom: 22,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            textAlign: 'center',
          }}
        >
          <UserCircle2 size={50} color="#FFFFFF" />
          <div
            style={{
              fontSize: 10,
              fontWeight: 900,
              color: 'rgba(255,255,255,0.6)',
              letterSpacing: 2,
              marginTop: 8,
            }}
          >
            WELCOME BACK,
          </div>
          <div style={{ fontSize: 24, fontWeight: 900, color: '#FFFFFF', marginTop: 2 }}>
            Teacher {teacherName.toUpperCase()}!
          </div>
          {teacherId && (
            <div
              style={{
                marginTop: 10,
                background: 'rgba(255,255,255,0.14)',
                padding: '5px 14px',
                borderRadius: 14,
                color: '#FFD54F',
                fontSize: 11,
                fontWeight: 900,
                letterSpacing: 0.8,
              }}
            >
              TEACHER ID: {teacherId}
            </div>
          )}
        </div>

        {/* My Classes */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div style={{ fontSize: 19, fontWeight: 900, color: COLORS.text }}>
            My Classes
          </div>
          <button
            type="button"
            onClick={() => setAddRoomVisible(true)}
            style={{
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              borderRadius: 12,
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            }}
          >
            <PlusCircle size={18} color={COLORS.primary} />
            <span style={{ color: COLORS.primary, fontWeight: 800, fontSize: 11 }}>
              Add Room
            </span>
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 14,
            overflowX: 'auto',
            paddingBottom: 8,
            marginBottom: 20,
          }}
        >
          {rooms.map((room) => (
            <div
              key={room.id}
              onClick={() =>
                navigation.navigate('RoomDetail', {
                  roomName: room.name,
                  teacherId,
                })
              }
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  navigation.navigate('RoomDetail', {
                    roomName: room.name,
                    teacherId,
                  });
                }
              }}
              style={{
                minWidth: 150,
                background: room.color || COLORS.primary,
                padding: 18,
                borderRadius: 25,
                boxShadow: '0 6px 14px rgba(0,0,0,0.12)',
                borderBottom: '5px solid rgba(0,0,0,0.1)',
                cursor: 'pointer',
                position: 'relative',
              }}
            >
              <button
                type="button"
                aria-label={`Delete ${room.name}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setRoomToDelete(room);
                  setDeleteModal(true);
                }}
                style={{
                  position: 'absolute',
                  top: 10,
                  right: 10,
                  background: 'rgba(255,255,255,0.22)',
                  padding: 6,
                  borderRadius: 10,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Trash2 size={16} color="#FFFFFF" />
              </button>
              <GraduationCap size={30} color="#FFFFFF" />
              <div
                style={{
                  color: '#FFFFFF',
                  fontSize: 18,
                  fontWeight: 900,
                  marginTop: 6,
                }}
              >
                {room.name}
              </div>
              <div
                style={{
                  color: '#FFFFFF',
                  fontSize: 11,
                  fontWeight: 700,
                  opacity: 0.85,
                }}
              >
                {getRoomCount(room.name)} Students
              </div>
            </div>
          ))}
        </div>

        {/* Students */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <div style={{ fontSize: 19, fontWeight: 900, color: COLORS.text }}>
            Students ({students.length})
          </div>
          <button
            type="button"
            onClick={() => {
              setTargetStudent(null);
              setTargetAssignRoom(rooms[0]?.name || 'ROOM 1');
              setAddStudentModal(true);
            }}
            style={{
              background: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              padding: '6px 12px',
              borderRadius: 12,
              boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            }}
          >
            <PlusCircle size={18} color={COLORS.success} />
            <span style={{ color: COLORS.success, fontWeight: 900, fontSize: 11 }}>
              Assign
            </span>
          </button>
        </div>

        {students.length === 0 ? (
          <div
            style={{
              color: COLORS.muted,
              textAlign: 'center',
              margin: '20px 0',
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            No students enrolled under you yet. Tap + Assign or approve requests in Profile.
          </div>
        ) : (
          students.map((student) => {
            const completed = student.completedLevels || [];
            const progress =
              student.progress ?? Math.min(completed.length * 20, 100);
            const badges = student.badges || [];
            return (
              <button
                key={student.docId}
                type="button"
                onClick={() => navigation.navigate('StudentDetail', { student })}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: '#FFFFFF',
                  padding: 18,
                  borderRadius: 25,
                  display: 'flex',
                  alignItems: 'center',
                  marginBottom: 12,
                  boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
                }}
              >
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    background: '#E1F5FE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: COLORS.primary,
                    fontWeight: 900,
                    fontSize: 16,
                  }}
                >
                  {(student.name || 'S').charAt(0).toUpperCase()}
                </div>
                <div style={{ flex: 1, marginLeft: 14 }}>
                  <div style={{ fontSize: 14, fontWeight: 900, color: COLORS.text }}>
                    {student.name}
                  </div>
                  <div
                    style={{
                      height: 8,
                      background: '#F5F5F5',
                      borderRadius: 4,
                      overflow: 'hidden',
                      marginTop: 5,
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
                      fontSize: 10,
                      color: COLORS.muted,
                      fontWeight: 700,
                      marginTop: 5,
                    }}
                  >
                    {student.room || 'Unassigned'} • {student.points || 0} XP • 🔥{' '}
                    {student.streak || 0}d • 🏆 {badges.length} • {completed.length}{' '}
                    Lvl(s)
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Add Room Modal */}
      <AppModal visible={isAddRoomVisible} onClose={() => setAddRoomVisible(false)}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 32,
            padding: 26,
            boxShadow: '0 12px 30px rgba(0,0,0,0.18)',
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              color: COLORS.text,
              textAlign: 'center',
              marginBottom: 14,
            }}
          >
            Create New Room
          </div>
          <input
            type="text"
            placeholder="Ex: ROOM 4"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
            style={{
              width: '100%',
              background: '#F5F5F5',
              padding: 14,
              borderRadius: 15,
              marginBottom: 16,
              border: 'none',
              fontSize: 14,
              fontWeight: 700,
              color: '#000',
              outline: 'none',
            }}
          />
          <GameButton title="CREATE" color={COLORS.success} onPress={handleAddRoom} />
          <button
            type="button"
            onClick={() => setAddRoomVisible(false)}
            style={{
              width: '100%',
              textAlign: 'center',
              marginTop: 12,
              color: '#455A64',
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            CANCEL
          </button>
        </div>
      </AppModal>

      {/* Delete Room Confirmation */}
      <AppModal visible={deleteModal} onClose={() => setDeleteModal(false)}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 32,
            padding: 26,
            textAlign: 'center',
          }}
        >
          <div
            style={{
              background: '#FF5252',
              width: 70,
              height: 70,
              borderRadius: 35,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 14px',
            }}
          >
            <Hand size={36} color="#FFFFFF" />
          </div>
          <div style={{ fontSize: 20, fontWeight: 900, color: COLORS.text }}>
            Wait! ✋
          </div>
          <div
            style={{
              color: COLORS.muted,
              margin: '14px 0 20px',
              lineHeight: 1.4,
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Are you sure you want to delete {roomToDelete?.name}?
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={confirmDeleteRoom}
              style={{
                flex: 1,
                background: '#FF5252',
                padding: 14,
                borderRadius: 15,
                color: '#FFFFFF',
                fontWeight: 900,
              }}
            >
              YES, DELETE
            </button>
            <button
              type="button"
              onClick={() => setDeleteModal(false)}
              style={{
                flex: 1,
                background: '#ECEFF1',
                padding: 14,
                borderRadius: 15,
                color: '#455A64',
                fontWeight: 900,
              }}
            >
              CANCEL
            </button>
          </div>
        </div>
      </AppModal>

      {/* Assign Student Modal */}
      <AppModal visible={addStudentModal} onClose={() => setAddStudentModal(false)}>
        <div style={{ background: '#FFFFFF', borderRadius: 32, padding: 26 }}>
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              color: COLORS.text,
              textAlign: 'center',
              marginBottom: 14,
            }}
          >
            Add / Assign Student (+)
          </div>

          <div
            style={{
              fontSize: 10,
              fontWeight: 900,
              color: '#90A4AE',
              marginBottom: 8,
            }}
          >
            1. SELECT STUDENT:
          </div>
          <div style={{ maxHeight: 185, overflowY: 'auto', marginBottom: 14 }}>
            {availableStudents.length === 0 ? (
              <div
                style={{
                  color: '#90A4AE',
                  textAlign: 'center',
                  padding: '15px 0',
                  fontSize: 13,
                }}
              >
                No available student accounts found.
              </div>
            ) : (
              availableStudents.map((st) => {
                const isSelected = targetStudent?.docId === st.docId;
                return (
                  <button
                    key={st.docId}
                    type="button"
                    onClick={() => setTargetStudent(st)}
                    style={{
                      width: '100%',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 12,
                      background: isSelected ? COLORS.primary : '#F5F5F5',
                      marginBottom: 8,
                      textAlign: 'left',
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          fontSize: 13,
                          fontWeight: 800,
                          color: isSelected ? '#FFFFFF' : COLORS.text,
                        }}
                      >
                        {st.name}
                      </div>
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 600,
                          color: isSelected
                            ? 'rgba(255,255,255,0.85)'
                            : '#78909C',
                        }}
                      >
                        {st.email}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        color: isSelected ? '#FFFFFF' : '#78909C',
                      }}
                    >
                      {st.teacherId ? st.room : 'Unassigned'}
                    </span>
                  </button>
                );
              })
            )}
          </div>

          <div
            style={{
              fontSize: 10,
              fontWeight: 900,
              color: '#90A4AE',
              marginBottom: 8,
            }}
          >
            2. SELECT ROOM:
          </div>
          <div
            style={{
              display: 'flex',
              gap: 8,
              overflowX: 'auto',
              marginBottom: 16,
              paddingBottom: 4,
            }}
          >
            {rooms.map((r) => {
              const active = targetAssignRoom === r.name;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setTargetAssignRoom(r.name)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 10,
                    background: active ? COLORS.text : '#F5F5F5',
                    color: active ? '#FFFFFF' : '#607D8B',
                    fontSize: 11,
                    fontWeight: 800,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {r.name}
                </button>
              );
            })}
          </div>

          <GameButton
            title="ASSIGN TO ROOM"
            color={COLORS.success}
            onPress={handleAssignStudent}
          />
          <button
            type="button"
            onClick={() => setAddStudentModal(false)}
            style={{
              width: '100%',
              textAlign: 'center',
              marginTop: 12,
              color: '#455A64',
              fontWeight: 800,
              fontSize: 13,
            }}
          >
            CANCEL
          </button>
        </div>
      </AppModal>

      {/* Notice Modal */}
      <AppModal visible={Boolean(noticeMsg)} onClose={() => setNoticeMsg(null)}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 19, fontWeight: 900, color: COLORS.text, marginBottom: 8 }}>
            {noticeMsg?.title}
          </div>
          <div style={{ fontSize: 14, color: '#546E7A', fontWeight: 600, marginBottom: 18 }}>
            {noticeMsg?.body}
          </div>
          <GameButton title="OK" color={COLORS.primary} onPress={() => setNoticeMsg(null)} />
        </div>
      </AppModal>
    </div>
  );
};

export default TeacherHome;
