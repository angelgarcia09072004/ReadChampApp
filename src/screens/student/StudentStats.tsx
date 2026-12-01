import React, { useMemo } from 'react';
import {
  Zap,
  Flame,
  CheckCircle2,
  MessageCircle,
  Lock,
  Gamepad2,
  Star,
  Rocket,
  Crown,
  Compass,
  Trophy,
} from 'lucide-react';
import { BadgeDetail } from '../../types';
import { COLORS } from '../../theme';
import { useReadChampStore } from '../../services/store';

const buildAllAvailableBadges = (levelsList: number[]): Array<BadgeDetail & { requirement: string }> => {
  const streakBadges: Array<BadgeDetail & { requirement: string }> = [
    {
      id: 'streak_first_game',
      title: 'First Adventure!',
      desc: 'Completed your very first reading game!',
      requirement: 'Finish your 1st game',
      icon: 'rocket-launch',
      color: '#29B6F6',
      halo: 'rgba(79, 195, 247, 0.22)',
    },
    {
      id: 'streak_3_days',
      title: '3-Day Flame!',
      desc: 'Played 3 days in a row!',
      requirement: 'Play 3 days in a row',
      icon: 'fire',
      color: '#FF7043',
      halo: 'rgba(255, 112, 67, 0.22)',
    },
    {
      id: 'streak_7_days',
      title: 'Weekly Champ!',
      desc: 'Maintained a 7-day learning streak!',
      requirement: '7-day learning streak',
      icon: 'crown',
      color: '#AB47BC',
      halo: 'rgba(171, 71, 188, 0.22)',
    },
  ];

  const levelBadges: Array<BadgeDetail & { requirement: string }> = [];
  levelsList.forEach((lvl) => {
    levelBadges.push(
      {
        id: `lvl_${lvl}_explorer`,
        title: `Level ${lvl} Explorer`,
        desc: `Completed Level ${lvl}!`,
        requirement: `Finish Level ${lvl}`,
        icon: 'compass',
        color: '#66BB6A',
        halo: 'rgba(102, 187, 106, 0.22)',
      },
      {
        id: `lvl_${lvl}_superstar`,
        title: `Level ${lvl} Superstar`,
        desc: `Finished Level ${lvl} with all 5 hearts!`,
        requirement: `5 hearts on Level ${lvl}`,
        icon: 'star-circle',
        color: '#FFA000',
        halo: 'rgba(255, 213, 79, 0.28)',
      }
    );
  });

  return [...streakBadges, ...levelBadges];
};

const renderBadgeIcon = (icon: BadgeDetail['icon'], size: number, color: string) => {
  switch (icon) {
    case 'rocket-launch':
      return <Rocket size={size} color={color} />;
    case 'fire':
      return <Flame size={size} color={color} />;
    case 'crown':
      return <Crown size={size} color={color} />;
    case 'compass':
      return <Compass size={size} color={color} />;
    case 'star-circle':
      return <Star size={size} color={color} fill={color} />;
    default:
      return <Trophy size={size} color={color} />;
  }
};

const formatDateTime = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

export const StudentStats: React.FC = () => {
  const { currentUser, data } = useReadChampStore();

  const currentRoom = currentUser?.room && currentUser.room !== 'Unassigned' ? currentUser.room : 'ROOM 1';
  const teacherId = currentUser?.teacherId || null;

  const levelsList = useMemo(() => {
    const lvls = new Set<number>([1, 2, 3]);
    Object.values(data.publishedLevels).forEach((item) => {
      const matchesTeacher = !item.teacherId || !teacherId || item.teacherId === teacherId;
      if (item.roomName === currentRoom && matchesTeacher) {
        lvls.add(Number(item.level));
      }
    });
    return Array.from(lvls).sort((a, b) => a - b);
  }, [currentRoom, data.publishedLevels, teacherId]);

  const gameHistory = useMemo(() => {
    if (!currentUser?.docId) return [];
    return data.gameHistory
      .filter((h) => h.studentDocId === currentUser.docId)
      .sort((a, b) => new Date(b.playedAt).getTime() - new Date(a.playedAt).getTime());
  }, [currentUser?.docId, data.gameHistory]);

  const feedbackList = useMemo(() => {
    if (!currentUser?.docId) return [];
    return data.feedbacks
      .filter((f) => f.studentDocId === currentUser.docId && f.senderRole !== 'student')
      .sort(
        (a, b) =>
          new Date(b.updatedAt || b.createdAt).getTime() -
          new Date(a.updatedAt || a.createdAt).getTime()
      );
  }, [currentUser?.docId, data.feedbacks]);

  const claimedIds = Array.isArray(currentUser?.badges) ? currentUser.badges : [];
  const completedLevels = Array.isArray(currentUser?.completedLevels) ? currentUser.completedLevels : [];

  const allBadges = useMemo(() => buildAllAvailableBadges(levelsList), [levelsList]);
  const earnedBadges = useMemo(
    () => allBadges.filter((b) => claimedIds.includes(b.id)),
    [allBadges, claimedIds]
  );
  const lockedBadges = useMemo(
    () => allBadges.filter((b) => !claimedIds.includes(b.id)),
    [allBadges, claimedIds]
  );

  return (
    <div className="rc-screen rc-screen-with-tabs rc-pastel-bg" style={{ padding: '22px 22px 104px' }}>
      <h1 style={{ fontSize: 26, fontWeight: 900, color: COLORS.text, margin: 0 }}>
        My Stats & Rewards 🌟
      </h1>
      <p style={{ fontSize: 13, fontWeight: 700, color: '#78909C', margin: '2px 0 20px' }}>
        Track your XP, badges, feedback, and adventures!
      </p>

      {/* Top Stats Summary */}
      <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(255,255,255,0.9)',
            borderRadius: 24,
            padding: 16,
            textAlign: 'center',
            boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
          }}
        >
          <Zap size={26} color="#FBC02D" fill="#FBC02D" style={{ margin: '0 auto' }} />
          <div style={{ fontSize: 22, fontWeight: 900, color: COLORS.text, marginTop: 6 }}>
            {currentUser?.points || 0}
          </div>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#90A4AE', marginTop: 2 }}>
            Total XP
          </div>
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(255,255,255,0.9)',
            borderRadius: 24,
            padding: 16,
            textAlign: 'center',
            boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
          }}
        >
          <Flame size={26} color="#FF7043" fill="#FF7043" style={{ margin: '0 auto' }} />
          <div style={{ fontSize: 22, fontWeight: 900, color: COLORS.text, marginTop: 6 }}>
            {currentUser?.streak || 0}
          </div>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#90A4AE', marginTop: 2 }}>
            Day Streak
          </div>
        </div>

        <div
          style={{
            flex: 1,
            backgroundColor: 'rgba(255,255,255,0.9)',
            borderRadius: 24,
            padding: 16,
            textAlign: 'center',
            boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
          }}
        >
          <CheckCircle2 size={26} color="#4CAF50" style={{ margin: '0 auto' }} />
          <div style={{ fontSize: 22, fontWeight: 900, color: COLORS.text, marginTop: 6 }}>
            {completedLevels.length}
          </div>
          <div style={{ fontSize: 10, fontWeight: 800, color: '#90A4AE', marginTop: 2 }}>
            Levels Done
          </div>
        </div>
      </div>

      {/* Teacher Feedback */}
      <h2 style={{ fontSize: 18, fontWeight: 900, color: '#455A64', margin: '8px 0 12px' }}>
        Teacher Feedback 💬
      </h2>
      {feedbackList.length === 0 ? (
        <div
          style={{
            backgroundColor: 'rgba(255,255,255,0.75)',
            borderRadius: 20,
            padding: 18,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            marginBottom: 18,
          }}
        >
          <MessageCircle size={22} color="#90A4AE" />
          <span style={{ fontSize: 12, fontWeight: 700, color: '#90A4AE' }}>
            No feedback from your teacher yet.
          </span>
        </div>
      ) : (
        feedbackList.map((fb) => (
          <div
            key={fb.id}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 22,
              padding: 18,
              marginBottom: 12,
              boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
              borderLeft: '6px solid #78C800',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 14, fontWeight: 900, color: COLORS.primary }}>
                Teacher {fb.teacherName || fb.senderName || 'Teacher'}
              </span>
              <span
                style={{
                  backgroundColor: '#E8F5E9',
                  padding: '4px 8px',
                  borderRadius: 8,
                  fontSize: 9,
                  fontWeight: 900,
                  color: '#388E3C',
                }}
              >
                {(fb.statusTag || 'FEEDBACK').toUpperCase()}
              </span>
            </div>
            <p style={{ fontSize: 13, fontWeight: 600, color: '#546E7A', lineHeight: '19px', margin: 0 }}>
              {fb.message}
            </p>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#B0BEC5', marginTop: 8 }}>
              {formatDateTime(fb.updatedAt || fb.createdAt)}
              {fb.updatedAt ? ' (Updated)' : ''}
            </div>
          </div>
        ))
      )}

      {/* Earned Badges */}
      {earnedBadges.length > 0 && (
        <>
          <h2 style={{ fontSize: 18, fontWeight: 900, color: '#455A64', margin: '12px 0' }}>
            My Badges ({earnedBadges.length}) 🏆
          </h2>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
            {earnedBadges.map((badge) => (
              <div
                key={badge.id}
                className="rc-float-small"
                style={{
                  borderRadius: 24,
                  padding: '16px 12px',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  backgroundColor: 'rgba(255,255,255,0.65)',
                  border: '2px solid rgba(255, 213, 79, 0.75)',
                }}
              >
                <div
                  style={{
                    width: 66,
                    height: 66,
                    borderRadius: 33,
                    backgroundColor: badge.halo,
                    border: `2px solid ${badge.color}55`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: 10,
                    position: 'relative',
                  }}
                >
                  {renderBadgeIcon(badge.icon, 32, badge.color)}
                  <span style={{ position: 'absolute', top: -2, right: -2, fontSize: 13 }}>✨</span>
                </div>
                <div style={{ fontSize: 13, fontWeight: 900, color: '#37474F', textAlign: 'center', marginBottom: 6 }}>
                  {badge.title}
                </div>
                <span
                  style={{
                    backgroundColor: badge.halo,
                    color: badge.color,
                    padding: '3px 10px',
                    borderRadius: 10,
                    fontSize: 9,
                    fontWeight: 900,
                  }}
                >
                  EARNED ✓
                </span>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Locked Badges */}
      <h2 style={{ fontSize: 18, fontWeight: 900, color: '#455A64', margin: '12px 0' }}>
        {earnedBadges.length === 0
          ? 'Badges to Unlock 🎯'
          : `More Badges to Unlock (${lockedBadges.length}) 🔒`}
      </h2>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
        {lockedBadges.map((badge) => (
          <div
            key={badge.id}
            className="rc-pulse-soft"
            style={{
              borderRadius: 24,
              padding: '16px 12px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              backgroundColor: 'rgba(255,255,255,0.3)',
              border: '1.5px dashed rgba(144, 164, 174, 0.45)',
              opacity: 0.75,
            }}
          >
            <div
              style={{
                width: 62,
                height: 62,
                borderRadius: 31,
                backgroundColor: 'rgba(236, 239, 241, 0.55)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: 10,
                position: 'relative',
              }}
            >
              {renderBadgeIcon(badge.icon, 28, 'rgba(120, 144, 156, 0.55)')}
              <div
                style={{
                  position: 'absolute',
                  bottom: -2,
                  right: -2,
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  backgroundColor: '#90A4AE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid #FFFFFF',
                }}
              >
                <Lock size={11} color="#FFFFFF" />
              </div>
            </div>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#607D8B', textAlign: 'center', marginBottom: 4 }}>
              {badge.title}
            </div>
            <div style={{ fontSize: 10, fontWeight: 700, color: '#78909C', textAlign: 'center', lineHeight: '14px' }}>
              {badge.requirement}
            </div>
          </div>
        ))}
      </div>

      {/* Gameplay History */}
      <h2 style={{ fontSize: 18, fontWeight: 900, color: '#455A64', margin: '12px 0' }}>
        Game History ({gameHistory.length}) 🎮
      </h2>
      {gameHistory.length === 0 ? (
        <div
          style={{
            backgroundColor: 'rgba(255,255,255,0.85)',
            borderRadius: 24,
            padding: 28,
            textAlign: 'center',
          }}
        >
          <Gamepad2 size={38} color="#B0BEC5" style={{ margin: '0 auto' }} />
          <div style={{ fontSize: 16, fontWeight: 900, color: COLORS.text, marginTop: 10 }}>
            No Games Played Yet
          </div>
          <p style={{ fontSize: 12, fontWeight: 600, color: '#90A4AE', marginTop: 4 }}>
            Play Level 1 on the Home map to record your first adventure here!
          </p>
        </div>
      ) : (
        gameHistory.map((session) => (
          <div
            key={session.id}
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: 22,
              padding: 16,
              marginBottom: 12,
              boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <span
                style={{
                  backgroundColor: '#E1F5FE',
                  padding: '4px 12px',
                  borderRadius: 10,
                  fontSize: 11,
                  fontWeight: 900,
                  color: '#0288D1',
                }}
              >
                LEVEL {session.levelId}
              </span>
              {session.isNewBest && (
                <span
                  style={{
                    backgroundColor: '#FFF8E1',
                    padding: '4px 10px',
                    borderRadius: 10,
                    fontSize: 10,
                    fontWeight: 900,
                    color: '#FFA000',
                  }}
                >
                  ★ NEW BEST!
                </span>
              )}
            </div>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#78909C', marginBottom: 10 }}>
              {formatDateTime(session.playedAt)}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  backgroundColor: '#FFFDF4',
                  padding: '8px 0',
                  borderRadius: 12,
                }}
              >
                <Star size={14} color="#FFA000" fill="#FFA000" />
                <span style={{ fontSize: 12, fontWeight: 900, color: COLORS.text }}>
                  Score: {session.score}
                </span>
              </div>
              <div
                style={{
                  flex: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  backgroundColor: '#E8F5E9',
                  padding: '8px 0',
                  borderRadius: 12,
                }}
              >
                <Zap size={14} color="#4CAF50" fill="#4CAF50" />
                <span style={{ fontSize: 12, fontWeight: 900, color: '#2E7D32' }}>
                  +{session.xpEarned} XP
                </span>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
};

export default StudentStats;
