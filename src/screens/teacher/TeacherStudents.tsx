import React, { useMemo, useState } from 'react';
import {
  Plus,
  Users,
  PlusCircle,
  MessageCircle,
  Trash2,
  Hand,
  CheckCircle2,
} from 'lucide-react';
import { NavigationProp, UserAccount } from '../../types';
import { COLORS } from '../../theme';
import { useReadChampStore } from '../../services/store';
import GameButton from '../../components/GameButton';
import AppModal from '../../components/AppModal';

const FEEDBACK_PRESETS: Record<'Active Reader' | 'Needs Help', string[]> = {
  'Active Reader': [
    'Good Job! Keep It Up!',
    "You're Awesome!",
    'Good Effort!',
    'Your Progress Is Awesome!',
    'Great Memory!',
    'Nice Progress!',
  ],
  'Needs Help': [
    'Speak Louder Next Time!',
    'Practice More!',
    'Check Your Letters',
    'Almost Correct',
    'Try Again',
    'You Can Do It!',
  ],
};

interface TeacherStudentsProps {
  navigation: NavigationProp;
}

export const TeacherStudents: React.FC<TeacherStudentsProps> = ({ navigation }) => {
  const {
    data,
    currentUser,
    allStudents,
    assignStudentToRoom,
    removeStudentFromClass,
    sendFeedback,
  } = useReadChampStore();

  const teacherId = currentUser?.teacherId || null;
  const teacherCode = currentUser?.teacherCode || '';
  const teacherName =
    currentUser?.name || currentUser?.email?.split('@')[0] || 'Teacher';

  const rooms = useMemo(() => {
    const list = data.rooms
      .filter((r) => !r.teacherId || r.teacherId === teacherId)
      .map((r) => r.name);
    return list.length > 0 ? [...new Set(list)] : ['ROOM 1', 'ROOM 2', 'ROOM 3'];
  }, [data.rooms, teacherId]);

  const enrolledStudents = useMemo(
    () => allStudents.filter((s) => s.teacherId === teacherId),
    [allStudents, teacherId]
  );

  const unassignedStudents = useMemo(
    () => allStudents.filter((s) => !s.teacherId),
    [allStudents]
  );

  const assignablePool = useMemo(
    () => [...unassignedStudents, ...enrolledStudents],
    [unassignedStudents, enrolledStudents]
  );

  const [activeModal, setActiveModal] = useState<
    null | 'add_new' | 'feedback' | 'delete' | 'assign' | 'success'
  >(null);
  const [selectedStudent, setSelectedStudent] = useState<UserAccount | null>(null);
  const [targetRoom, setTargetRoom] = useState(rooms[0] || 'ROOM 1');
  const [feedbackType, setFeedbackType] = useState<'Active Reader' | 'Needs Help'>(
    'Active Reader'
  );
  const [tempMsg, setTempMsg] = useState('');
  const [errorPrompt, setErrorPrompt] = useState<string | null>(null);

  const showSuccessToast = () => {
    setActiveModal('success');
    window.setTimeout(() => setActiveModal(null), 1200);
  };

  const handleAssignRoom = (student: UserAccount | null, chosenRoom: string) => {
    if (!student || !teacherId) return;
    assignStudentToRoom(student.docId, chosenRoom, {
      teacherId,
      teacherCode,
      name: teacherName,
    });
    showSuccessToast();
  };

  const handleSendFeedback = () => {
    if (!selectedStudent) return;
    const finalMsg = tempMsg.trim() || FEEDBACK_PRESETS[feedbackType][0];
    sendFeedback({
      studentDocId: selectedStudent.docId,
      teacherId,
      teacherName,
      statusTag: feedbackType,
      message: finalMsg,
    });
    showSuccessToast();
  };

  const handleRemoveStudent = () => {
    if (!selectedStudent) return;
    removeStudentFromClass(selectedStudent.docId);
    showSuccessToast();
  };

  const renderStudentCard = (item: UserAccount, isUnassignedSection: boolean) => (
    <div
      key={item.docId}
      style={{
        background: '#FFFFFF',
        padding: 18,
        borderRadius: 25,
        display: 'flex',
        alignItems: 'center',
        marginBottom: 12,
        boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
      }}
    >
      <button
        type="button"
        onClick={() => navigation.navigate('StudentDetail', { student: item })}
        style={{ flex: 1, textAlign: 'left' }}
      >
        <div style={{ fontSize: 15, fontWeight: 900, color: COLORS.text }}>
          {item.name}
        </div>
        <div style={{ fontSize: 11, fontWeight: 600, color: '#78909C', marginTop: 1 }}>
          {item.email}
        </div>
        <div
          style={{
            fontSize: 11,
            fontWeight: 800,
            marginTop: 4,
            color: isUnassignedSection ? '#EF6C00' : COLORS.primary,
          }}
        >
          {isUnassignedSection
            ? 'Unassigned • Tap + to add to room'
            : `${item.room || 'Unassigned'} • ${item.points || 0} XP`}
        </div>
      </button>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          borderLeft: '1px solid #F5F5F5',
          paddingLeft: 14,
        }}
      >
        <button
          type="button"
          title="Assign to room"
          onClick={() => {
            setSelectedStudent(item);
            setActiveModal('assign');
          }}
        >
          <PlusCircle size={25} color={COLORS.success} />
        </button>

        {!isUnassignedSection && (
          <>
            <button
              type="button"
              title="Send feedback"
              onClick={() => {
                setSelectedStudent(item);
                setFeedbackType('Active Reader');
                setTempMsg('');
                setActiveModal('feedback');
              }}
            >
              <MessageCircle size={23} color={COLORS.primary} />
            </button>
            <button
              type="button"
              title="Remove from class"
              onClick={() => {
                setSelectedStudent(item);
                setActiveModal('delete');
              }}
            >
              <Trash2 size={23} color="#FF5252" />
            </button>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div className="rc-screen rc-pastel-bg rc-screen-with-tabs">
      <div style={{ padding: '24px 22px 40px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 18,
          }}
        >
          <div>
            <div style={{ fontSize: 28, fontWeight: 900, color: COLORS.text }}>
              Manage Students
            </div>
            {teacherId && (
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: COLORS.primary,
                  marginTop: 2,
                }}
              >
                Teacher {teacherName} • {teacherId}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedStudent(null);
              setTargetRoom(rooms[0] || 'ROOM 1');
              setActiveModal('add_new');
            }}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              background: COLORS.primary,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 12px rgba(3, 169, 244, 0.35)',
            }}
          >
            <Plus size={26} color="#FFFFFF" />
          </button>
        </div>

        {enrolledStudents.length === 0 && unassignedStudents.length === 0 ? (
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 24,
              padding: 26,
              textAlign: 'center',
              marginTop: 20,
              boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
            }}
          >
            <Users size={38} color="#B0BEC5" style={{ margin: '0 auto' }} />
            <div
              style={{
                color: COLORS.muted,
                marginTop: 10,
                fontWeight: 700,
                fontSize: 12,
                lineHeight: 1.5,
              }}
            >
              No registered student accounts yet. When a student signs in, they will appear here automatically.
            </div>
          </div>
        ) : (
          <>
            <div
              style={{
                fontSize: 11,
                fontWeight: 900,
                color: '#78909C',
                letterSpacing: 1.2,
                margin: '10px 0',
              }}
            >
              MY CLASS STUDENTS ({enrolledStudents.length})
            </div>
            {enrolledStudents.map((st) => renderStudentCard(st, false))}

            {unassignedStudents.length > 0 && (
              <>
                <div
                  style={{
                    fontSize: 11,
                    fontWeight: 900,
                    color: '#78909C',
                    letterSpacing: 1.2,
                    margin: '16px 0 10px',
                  }}
                >
                  NEWLY REGISTERED / UNASSIGNED ({unassignedStudents.length})
                </div>
                {unassignedStudents.map((st) => renderStudentCard(st, true))}
              </>
            )}
          </>
        )}
      </div>

      {/* Add & Assign Modal */}
      <AppModal
        visible={activeModal === 'add_new'}
        onClose={() => setActiveModal(null)}
      >
        <div style={{ background: '#FFFFFF', borderRadius: 32, padding: 25 }}>
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              textAlign: 'center',
              color: COLORS.text,
              marginBottom: 15,
            }}
          >
            Add & Assign Student (+)
          </div>
          <div
            style={{
              fontSize: 10,
              fontWeight: 900,
              color: '#90A4AE',
              marginBottom: 8,
            }}
          >
            1. CHOOSE REGISTERED STUDENT:
          </div>
          <div style={{ maxHeight: 190, overflowY: 'auto', marginBottom: 14 }}>
            {assignablePool.length === 0 ? (
              <div
                style={{
                  color: '#90A4AE',
                  textAlign: 'center',
                  padding: '15px 0',
                }}
              >
                No available student accounts found.
              </div>
            ) : (
              assignablePool.map((st) => {
                const isSelected = selectedStudent?.docId === st.docId;
                return (
                  <button
                    key={st.docId}
                    type="button"
                    onClick={() => setSelectedStudent(st)}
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
            {rooms.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setTargetRoom(r)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 12,
                  background: targetRoom === r ? COLORS.text : '#F5F5F5',
                  color: targetRoom === r ? '#FFFFFF' : '#607D8B',
                  fontSize: 11,
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <GameButton
            title="ASSIGN TO CLASS"
            color={COLORS.success}
            onPress={() => {
              if (!selectedStudent) {
                setErrorPrompt('Please tap a student first.');
                return;
              }
              handleAssignRoom(selectedStudent, targetRoom);
            }}
          />
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            style={{
              width: '100%',
              textAlign: 'center',
              marginTop: 12,
              fontWeight: 900,
              color: '#455A64',
              fontSize: 13,
            }}
          >
            CANCEL
          </button>
        </div>
      </AppModal>

      {/* Feedback Modal */}
      <AppModal
        visible={activeModal === 'feedback'}
        onClose={() => setActiveModal(null)}
      >
        <div style={{ background: '#FFFFFF', borderRadius: 32, padding: 25 }}>
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              textAlign: 'center',
              color: COLORS.text,
              marginBottom: 15,
            }}
          >
            Give Feedback ✨
          </div>
          <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
            <button
              type="button"
              onClick={() => setFeedbackType('Active Reader')}
              style={{
                flex: 1,
                padding: 10,
                borderRadius: 12,
                background:
                  feedbackType === 'Active Reader' ? COLORS.success : '#F5F5F5',
                color: feedbackType === 'Active Reader' ? '#FFFFFF' : '#B0BEC5',
                fontWeight: 900,
                fontSize: 10,
              }}
            >
              ACTIVE
            </button>
            <button
              type="button"
              onClick={() => setFeedbackType('Needs Help')}
              style={{
                flex: 1,
                padding: 10,
                borderRadius: 12,
                background:
                  feedbackType === 'Needs Help' ? '#FF5252' : '#F5F5F5',
                color: feedbackType === 'Needs Help' ? '#FFFFFF' : '#B0BEC5',
                fontWeight: 900,
                fontSize: 10,
              }}
            >
              NEEDS HELP
            </button>
          </div>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              marginBottom: 14,
            }}
          >
            {FEEDBACK_PRESETS[feedbackType].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setTempMsg(p)}
                style={{
                  background: tempMsg === p ? COLORS.primary : '#F5F5F5',
                  color: tempMsg === p ? '#FFFFFF' : '#78909C',
                  padding: 8,
                  borderRadius: 8,
                  border: '1px solid #ECEFF1',
                  fontSize: 10,
                  fontWeight: 700,
                }}
              >
                {p}
              </button>
            ))}
          </div>
          <textarea
            placeholder="Type message..."
            value={tempMsg}
            onChange={(e) => setTempMsg(e.target.value)}
            rows={3}
            style={{
              width: '100%',
              background: '#F5F5F5',
              borderRadius: 15,
              padding: 12,
              border: 'none',
              marginBottom: 14,
              fontSize: 13,
              resize: 'none',
              outline: 'none',
            }}
          />
          <GameButton
            title="SEND FEEDBACK"
            color={COLORS.primary}
            onPress={handleSendFeedback}
          />
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            style={{
              width: '100%',
              textAlign: 'center',
              marginTop: 12,
              fontWeight: 900,
              color: '#455A64',
              fontSize: 13,
            }}
          >
            CANCEL
          </button>
        </div>
      </AppModal>

      {/* Delete Confirmation */}
      <AppModal
        visible={activeModal === 'delete'}
        onClose={() => setActiveModal(null)}
      >
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 32,
            padding: 25,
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
              margin: '12px 0 20px',
              fontSize: 14,
              fontWeight: 600,
            }}
          >
            Remove {selectedStudent?.name} from your class?
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={handleRemoveStudent}
              style={{
                flex: 1,
                background: '#FF5252',
                padding: 14,
                borderRadius: 15,
                color: '#FFFFFF',
                fontWeight: 900,
              }}
            >
              YES, REMOVE
            </button>
            <button
              type="button"
              onClick={() => setActiveModal(null)}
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

      {/* Quick Assign Modal */}
      <AppModal
        visible={activeModal === 'assign'}
        onClose={() => setActiveModal(null)}
      >
        <div style={{ background: '#FFFFFF', borderRadius: 32, padding: 25 }}>
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              textAlign: 'center',
              color: COLORS.text,
              marginBottom: 15,
            }}
          >
            Assign Room 📍
          </div>
          {rooms.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => handleAssignRoom(selectedStudent, r)}
              style={{
                width: '100%',
                background: '#F5F5F5',
                padding: 14,
                borderRadius: 15,
                marginBottom: 10,
                fontWeight: 800,
                color: COLORS.primary,
              }}
            >
              {r}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            style={{
              width: '100%',
              textAlign: 'center',
              marginTop: 8,
              fontWeight: 900,
              color: '#455A64',
              fontSize: 13,
            }}
          >
            CANCEL
          </button>
        </div>
      </AppModal>

      {/* Success Toast */}
      <AppModal visible={activeModal === 'success'}>
        <div
          style={{
            background: `linear-gradient(135deg, ${COLORS.success}, #8BC34A)`,
            padding: 30,
            borderRadius: 30,
            textAlign: 'center',
            color: '#FFFFFF',
          }}
        >
          <CheckCircle2 size={44} color="#FFFFFF" style={{ margin: '0 auto' }} />
          <div style={{ fontWeight: 900, marginTop: 10, fontSize: 15 }}>
            SUCCESSFULLY UPDATED!
          </div>
        </div>
      </AppModal>

      {/* Error Prompt */}
      <AppModal visible={Boolean(errorPrompt)} onClose={() => setErrorPrompt(null)}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 18, fontWeight: 900, color: COLORS.text, marginBottom: 8 }}>
            Select Student
          </div>
          <div style={{ fontSize: 14, color: '#546E7A', marginBottom: 16 }}>
            {errorPrompt}
          </div>
          <GameButton title="OK" color={COLORS.primary} onPress={() => setErrorPrompt(null)} />
        </div>
      </AppModal>
    </div>
  );
};

export default TeacherStudents;
