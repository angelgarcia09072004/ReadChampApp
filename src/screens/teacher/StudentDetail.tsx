import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  User,
  Star,
  Flame,
  Pencil,
  RotateCcw,
  CheckCircle2,
  Rocket,
  Crown,
  Compass,
  Trophy,
} from 'lucide-react';
import { FeedbackEntry, NavigationProp, UserAccount } from '../../types';
import { COLORS } from '../../theme';
import { getBadgeDetails, useReadChampStore } from '../../services/store';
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

const formatDateTime = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })}`;
};

const renderBadgeIcon = (icon: string, color: string) => {
  switch (icon) {
    case 'rocket-launch':
      return <Rocket size={18} color={color} />;
    case 'fire':
      return <Flame size={18} color={color} />;
    case 'crown':
      return <Crown size={18} color={color} />;
    case 'compass':
      return <Compass size={18} color={color} />;
    case 'star-circle':
      return <Star size={18} color={color} fill={color} />;
    default:
      return <Trophy size={18} color={color} />;
  }
};

interface StudentDetailProps {
  navigation: NavigationProp;
  student: UserAccount;
}

export const StudentDetail: React.FC<StudentDetailProps> = ({
  navigation,
  student: initialStudent,
}) => {
  const { data, currentUser, sendFeedback, resetStudentProgress } =
    useReadChampStore();

  const studentDocId = initialStudent.docId;
  const studentData = data.users[studentDocId] || initialStudent;

  const gameHistory = useMemo(
    () =>
      data.gameHistory
        .filter((h) => h.studentDocId === studentDocId)
        .sort(
          (a, b) =>
            new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime()
        ),
    [data.gameHistory, studentDocId]
  );

  const feedbackThread = useMemo(
    () =>
      data.feedbacks
        .filter((f) => f.studentDocId === studentDocId)
        .sort(
          (a, b) =>
            new Date(b.updatedAt || b.createdAt).getTime() -
            new Date(a.updatedAt || a.createdAt).getTime()
        ),
    [data.feedbacks, studentDocId]
  );

  const [feedbackModal, setFeedbackModal] = useState(false);
  const [editingFeedbackId, setEditingFeedbackId] = useState<string | null>(null);
  const [feedbackType, setFeedbackType] = useState<'Active Reader' | 'Needs Help'>(
    'Active Reader'
  );
  const [tempMsg, setTempMsg] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);
  const [confirmResetModal, setConfirmResetModal] = useState(false);
  const [resetDoneModal, setResetDoneModal] = useState(false);

  const handleOpenNewFeedback = () => {
    setEditingFeedbackId(null);
    setFeedbackType('Active Reader');
    setTempMsg('');
    setFeedbackModal(true);
  };

  const handleOpenEditFeedback = (item: FeedbackEntry) => {
    setEditingFeedbackId(item.id);
    setFeedbackType(
      item.statusTag === 'Needs Help' ? 'Needs Help' : 'Active Reader'
    );
    setTempMsg(item.message || '');
    setFeedbackModal(true);
  };

  const handleSend = () => {
    const finalMsg = tempMsg.trim() || FEEDBACK_PRESETS[feedbackType][0];
    const teacherName = currentUser?.name || 'Teacher';
    sendFeedback({
      studentDocId,
      teacherId: currentUser?.teacherId || null,
      teacherName,
      statusTag: feedbackType,
      message: finalMsg,
      editingFeedbackId,
    });
    setTempMsg('');
    setEditingFeedbackId(null);
    setFeedbackModal(false);
    setShowSuccess(true);
    window.setTimeout(() => setShowSuccess(false), 1600);
  };

  const handleConfirmReset = () => {
    resetStudentProgress(studentDocId);
    setConfirmResetModal(false);
    setResetDoneModal(true);
  };

  const badges = Array.isArray(studentData.badges) ? studentData.badges : [];
  const completedLevels = Array.isArray(studentData.completedLevels)
    ? studentData.completedLevels
    : [];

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
        <div style={{ fontSize: 20, fontWeight: 900, color: COLORS.text }}>
          Student Dashboard
        </div>
        <div style={{ width: 44 }} />
      </div>

      <div style={{ padding: '6px 22px 40px' }}>
        {/* Profile Card */}
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 32,
            padding: 24,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
            marginBottom: 22,
          }}
        >
          <div
            style={{
              width: 90,
              height: 90,
              borderRadius: 45,
              background: '#F5F5F5',
              display: 'flex',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: 12,
            }}
          >
            <User size={46} color={COLORS.primary} />
          </div>
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              color: COLORS.text,
              textAlign: 'center',
            }}
          >
            {(studentData.name || 'STUDENT').toUpperCase()}
          </div>
          <div
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#78909C',
              marginTop: 2,
              marginBottom: 10,
            }}
          >
            {studentData.email}
          </div>
          <div
            style={{
              background: COLORS.primary,
              padding: '5px 15px',
              borderRadius: 15,
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: 11,
            }}
          >
            {studentData.room || 'Unassigned'} • {completedLevels.length} LEVEL(S)
            COMPLETED
          </div>
        </div>

        {/* Stats */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            gap: 12,
            marginBottom: 22,
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              flex: 1,
              padding: 18,
              borderRadius: 24,
              textAlign: 'center',
              boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
            }}
          >
            <Star size={28} color="#FFD700" fill="#FFD700" style={{ margin: '0 auto' }} />
            <div style={{ fontSize: 24, fontWeight: 900, color: COLORS.text, marginTop: 4 }}>
              {studentData.points || 0}
            </div>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#B0BEC5' }}>
              Total XP
            </div>
          </div>

          <div
            style={{
              background: '#FFFFFF',
              flex: 1,
              padding: 18,
              borderRadius: 24,
              textAlign: 'center',
              boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
            }}
          >
            <Flame size={28} color="#FF7043" fill="#FF7043" style={{ margin: '0 auto' }} />
            <div style={{ fontSize: 24, fontWeight: 900, color: COLORS.text, marginTop: 4 }}>
              {studentData.streak || 0}
            </div>
            <div style={{ fontSize: 11, fontWeight: 800, color: '#B0BEC5' }}>
              Day Streak
            </div>
          </div>
        </div>

        {/* Badges */}
        <div
          style={{
            fontSize: 12,
            fontWeight: 900,
            color: '#90A4AE',
            marginBottom: 10,
          }}
        >
          BADGES EARNED ({badges.length})
        </div>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            marginBottom: 22,
          }}
        >
          {badges.length === 0 ? (
            <div style={{ fontSize: 12, color: '#90A4AE', fontWeight: 600 }}>
              No badges claimed yet.
            </div>
          ) : (
            badges.map((badgeId, idx) => {
              const meta = getBadgeDetails(badgeId);
              return (
                <div
                  key={`${badgeId}-${idx}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    background: 'rgba(255,255,255,0.7)',
                    padding: '8px 12px',
                    borderRadius: 16,
                    border: `1.5px solid ${meta.color}66`,
                  }}
                >
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 14,
                      background: meta.halo,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {renderBadgeIcon(meta.icon, meta.color)}
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 800, color: COLORS.text }}>
                    {meta.title}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Gameplay History */}
        <div
          style={{
            fontSize: 12,
            fontWeight: 900,
            color: '#90A4AE',
            marginBottom: 10,
          }}
        >
          GAMEPLAY HISTORY ({gameHistory.length} SESSIONS)
        </div>
        {gameHistory.length === 0 ? (
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: 18,
              padding: 18,
              marginBottom: 20,
              textAlign: 'center',
              fontSize: 12,
              color: '#90A4AE',
              fontWeight: 600,
            }}
          >
            No games played yet.
          </div>
        ) : (
          gameHistory.map((session) => (
            <div
              key={session.id}
              style={{
                background: '#FFFFFF',
                borderRadius: 20,
                padding: 16,
                marginBottom: 10,
                boxShadow: '0 2px 8px rgba(0,0,0,0.05)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 6,
                }}
              >
                <div
                  style={{
                    background: '#E1F5FE',
                    padding: '4px 10px',
                    borderRadius: 10,
                    fontSize: 11,
                    fontWeight: 900,
                    color: '#0288D1',
                  }}
                >
                  LEVEL {session.levelId}
                </div>
                {session.isNewBest && (
                  <div
                    style={{
                      background: '#FFF8E1',
                      padding: '4px 10px',
                      borderRadius: 10,
                      fontSize: 10,
                      fontWeight: 900,
                      color: '#FFA000',
                    }}
                  >
                    ★ PERSONAL BEST
                  </div>
                )}
              </div>
              <div
                style={{
                  fontSize: 11,
                  fontWeight: 700,
                  color: '#78909C',
                  marginBottom: 8,
                }}
              >
                {formatDateTime(session.playedAt)}
              </div>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  borderTop: '1px solid #F1F5F9',
                  paddingTop: 8,
                }}
              >
                <div style={{ fontSize: 12, fontWeight: 700, color: '#546E7A' }}>
                  Score:{' '}
                  <strong style={{ color: COLORS.text }}>{session.score}</strong>
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, color: '#546E7A' }}>
                  XP Earned:{' '}
                  <strong style={{ color: '#388E3C' }}>+{session.xpEarned}</strong>
                </div>
              </div>
            </div>
          ))
        )}

        <button
          type="button"
          onClick={handleOpenNewFeedback}
          style={{
            width: '100%',
            background: COLORS.primary,
            padding: 16,
            borderRadius: 20,
            color: '#FFFFFF',
            fontWeight: 900,
            fontSize: 14,
            marginTop: 12,
          }}
        >
          SEND FEEDBACK
        </button>

        {/* Feedback History */}
        <div
          style={{
            fontSize: 12,
            fontWeight: 900,
            color: '#90A4AE',
            margin: '24px 0 12px',
          }}
        >
          FEEDBACK HISTORY ({feedbackThread.length})
        </div>
        {feedbackThread.length === 0 ? (
          <div style={{ fontSize: 12, color: '#90A4AE', fontWeight: 600 }}>
            No feedback exchanged yet.
          </div>
        ) : (
          feedbackThread.map((item) => {
            const isStudent = item.senderRole === 'student';
            return (
              <div
                key={item.id}
                style={{
                  background: '#FFFFFF',
                  borderRadius: 18,
                  padding: 14,
                  marginBottom: 10,
                  borderLeft: `5px solid ${isStudent ? '#FF9800' : COLORS.primary}`,
                  boxShadow: '0 2px 6px rgba(0,0,0,0.04)',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 6,
                  }}
                >
                  <div style={{ fontSize: 12, fontWeight: 900, color: COLORS.text }}>
                    {isStudent
                      ? `${studentData.name || 'Student'} (Student)`
                      : `Teacher ${item.teacherName || item.senderName}`}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      style={{ fontSize: 9, fontWeight: 900, color: '#78909C' }}
                    >
                      {(item.statusTag || 'NOTE').toUpperCase()}
                    </span>
                    {!isStudent && (
                      <button
                        type="button"
                        onClick={() => handleOpenEditFeedback(item)}
                        aria-label="Edit feedback"
                      >
                        <Pencil size={15} color={COLORS.primary} />
                      </button>
                    )}
                  </div>
                </div>
                <div
                  style={{
                    fontSize: 13,
                    fontWeight: 600,
                    color: '#546E7A',
                    lineHeight: 1.4,
                  }}
                >
                  {item.message}
                </div>
              </div>
            );
          })
        )}

        {/* Reset Progress */}
        <button
          type="button"
          onClick={() => setConfirmResetModal(true)}
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
            marginTop: 20,
            padding: '14px 0',
            borderRadius: 16,
            background: '#FFF5F5',
            border: '1.5px solid #FFCDD2',
            color: '#E53935',
            fontWeight: 900,
            fontSize: 13,
          }}
        >
          <RotateCcw size={17} color="#E53935" />
          <span>Reset Student Gameplay Progress</span>
        </button>
      </div>

      {/* Feedback Modal */}
      <AppModal visible={feedbackModal} onClose={() => setFeedbackModal(false)}>
        <div style={{ background: '#FFFFFF', borderRadius: 32, padding: 25 }}>
          <div
            style={{
              fontSize: 22,
              fontWeight: 900,
              textAlign: 'center',
              color: COLORS.text,
              marginBottom: 15,
            }}
          >
            {editingFeedbackId ? 'Edit Feedback' : 'Give Feedback'}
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
            placeholder="Type custom message..."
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
            title={editingFeedbackId ? 'UPDATE FEEDBACK' : 'SEND FEEDBACK'}
            color={COLORS.primary}
            onPress={handleSend}
          />
          <button
            type="button"
            onClick={() => setFeedbackModal(false)}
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

      {/* Success Modal */}
      <AppModal visible={showSuccess}>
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
            SAVED SUCCESSFULLY!
          </div>
        </div>
      </AppModal>

      {/* Confirm Reset Modal */}
      <AppModal
        visible={confirmResetModal}
        onClose={() => setConfirmResetModal(false)}
      >
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 19, fontWeight: 900, color: COLORS.text, marginBottom: 10 }}>
            Reset Student Progress?
          </div>
          <div
            style={{
              fontSize: 13,
              color: '#546E7A',
              lineHeight: 1.5,
              marginBottom: 18,
            }}
          >
            This will reset Total XP, Unlocked Levels (to Level 1), Badges, Streak, Personal Best Scores, and Game History ONLY for {studentData.email}. Login credentials and teacher assignment will NOT be deleted.
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              type="button"
              onClick={() => setConfirmResetModal(false)}
              style={{
                flex: 1,
                background: '#ECEFF1',
                padding: 13,
                borderRadius: 14,
                fontWeight: 900,
                color: '#455A64',
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmReset}
              style={{
                flex: 1,
                background: '#E53935',
                padding: 13,
                borderRadius: 14,
                fontWeight: 900,
                color: '#FFFFFF',
              }}
            >
              Reset Progress
            </button>
          </div>
        </div>
      </AppModal>

      {/* Reset Done Modal */}
      <AppModal visible={resetDoneModal} onClose={() => setResetDoneModal(false)}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 19, fontWeight: 900, color: COLORS.text, marginBottom: 8 }}>
            Reset Complete ✓
          </div>
          <div style={{ fontSize: 14, color: '#546E7A', marginBottom: 18 }}>
            {studentData.name || studentData.email} now starts fresh with 0 XP and only Level 1 unlocked.
          </div>
          <GameButton
            title="OK"
            color={COLORS.primary}
            onPress={() => setResetDoneModal(false)}
          />
        </div>
      </AppModal>
    </div>
  );
};

export default StudentDetail;
