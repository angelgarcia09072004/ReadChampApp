import React, { useMemo, useState } from 'react';
import { Lock, Mic, Volume2, Scissors, Pencil, Zap } from 'lucide-react';
import { NavigationProp } from '../../types';
import { useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';

interface StudentHomeProps {
  navigation: NavigationProp;
}

interface LevelNodeProps {
  level: number;
  isLocked: boolean;
  isLeft: boolean;
  isRight: boolean;
  onPress: () => void;
}

const LevelNode: React.FC<LevelNodeProps> = ({
  level,
  isLocked,
  isLeft,
  isRight,
  onPress,
}) => {
  const offsetX = isRight ? 110 : isLeft ? -110 : 0;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        marginBottom: 76,
        position: 'relative',
        transform: `translateX(${offsetX}px)`,
      }}
    >
      {/* Dotted path connector */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: 66,
          width: 4,
          height: 100,
          backgroundColor: 'rgba(255,255,255,0.55)',
          borderRadius: 2,
          zIndex: 0,
          transform: isLeft ? 'rotate(45deg)' : isRight ? 'rotate(-45deg)' : 'none',
          left: isLeft ? 68 : undefined,
          right: isRight ? 68 : undefined,
        }}
      />

      <div
        className={isLocked ? '' : 'rc-float-small'}
        style={{ position: 'relative', zIndex: 2 }}
      >
        <div
          style={{
            padding: 8,
            borderRadius: 60,
            backgroundColor: isLocked ? 'transparent' : 'rgba(255,255,255,0.4)',
            boxShadow: isLocked ? 'none' : '0 8px 18px rgba(0,0,0,0.12)',
          }}
        >
          <button
            type="button"
            onClick={onPress}
            style={{
              width: 85,
              height: 85,
              borderRadius: '50%',
              backgroundColor: isLocked ? '#CFD8DC' : '#78C800',
              padding: 6,
              borderBottom: `10px solid ${isLocked ? '#90A4AE' : '#589000'}`,
              display: 'flex',
              alignItems: 'stretch',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                flex: 1,
                borderRadius: '50%',
                backgroundColor: isLocked ? '#ECEFF1' : '#A5D6A7',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isLocked ? (
                <Lock size={28} color="#90A4AE" />
              ) : (
                <span style={{ fontSize: 34, fontWeight: 900, color: '#FFFFFF' }}>{level}</span>
              )}
            </div>
          </button>
        </div>

        {!isLocked && (
          <>
            <div
              style={{
                position: 'absolute',
                top: 10,
                left: -5,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: '#4FC3F7',
                border: '2px solid #FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}
            >
              <Mic size={14} color="#FFFFFF" />
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: 10,
                left: -5,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: '#81C784',
                border: '2px solid #FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}
            >
              <Volume2 size={14} color="#FFFFFF" />
            </div>
            <div
              style={{
                position: 'absolute',
                top: 10,
                right: -5,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: '#FFD54F',
                border: '2px solid #FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}
            >
              <Scissors size={14} color="#FFFFFF" />
            </div>
            <div
              style={{
                position: 'absolute',
                bottom: 10,
                right: -5,
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: '#FF8A65',
                border: '2px solid #FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
              }}
            >
              <Pencil size={14} color="#FFFFFF" />
            </div>
          </>
        )}
      </div>

      <div
        style={{
          backgroundColor: '#FFFFFF',
          padding: '5px 15px',
          borderRadius: 15,
          marginTop: 14,
          borderBottom: `3px solid ${isLocked ? '#CFD8DC' : '#ECEFF1'}`,
          boxShadow: '0 3px 8px rgba(0,0,0,0.08)',
          zIndex: 2,
        }}
      >
        <span
          style={{
            fontWeight: 900,
            fontSize: 10,
            color: isLocked ? '#90A4AE' : '#388E3C',
          }}
        >
          {isLocked ? 'LOCKED 🔒' : `LEVEL ${level}`}
        </span>
      </div>
    </div>
  );
};

export const StudentHome: React.FC<StudentHomeProps> = ({ navigation }) => {
  const { currentUser, data } = useReadChampStore();
  const [lockedAlertMsg, setLockedAlertMsg] = useState<string | null>(null);

  const userName = currentUser?.name || currentUser?.email?.split('@')[0] || 'CHAMPION';
  const points = currentUser?.points || 0;
  const roomName = currentUser?.room || 'Unassigned';
  const currentRoom = roomName && roomName !== 'Unassigned' ? roomName : 'ROOM 1';
  const studentTeacherId = currentUser?.teacherId || null;

  const { levelsList, unlockedLevels } = useMemo(() => {
    const completed = Array.isArray(currentUser?.completedLevels) ? currentUser.completedLevels : [];
    const personalUnlocked = Array.isArray(currentUser?.unlockedLevels) ? currentUser.unlockedLevels : [1];
    const active = new Set<number>([1]);
    const all = new Set<number>([1, 2, 3]);

    Object.values(data.publishedLevels).forEach((item) => {
      const matchesTeacher =
        !item.teacherId || !studentTeacherId || item.teacherId === studentTeacherId;
      if (item.roomName === currentRoom && matchesTeacher) {
        const lvlNum = Number(item.level);
        all.add(lvlNum);
        const studentReached =
          personalUnlocked.includes(lvlNum) || completed.includes(lvlNum - 1);
        if (item.isPublished && studentReached) {
          active.add(lvlNum);
        }
      }
    });

    return {
      levelsList: Array.from(all).sort((a, b) => a - b),
      unlockedLevels: Array.from(active),
    };
  }, [currentRoom, currentUser?.completedLevels, currentUser?.unlockedLevels, data.publishedLevels, studentTeacherId]);

  const handleLevelPress = (lvl: number, isLocked: boolean) => {
    if (isLocked) {
      setLockedAlertMsg(
        lvl === 1
          ? 'Level 1 is ready for you!'
          : `Complete Level ${lvl - 1} and wait for your teacher to publish Level ${lvl}!`
      );
      return;
    }
    navigation.navigate('LessonScreen', { levelId: lvl, roomName: currentRoom });
  };

  return (
    <div
      className="rc-screen rc-screen-with-tabs"
      style={{
        backgroundColor: '#81D4FA',
        overflow: 'hidden',
      }}
    >
      {/* Decorative Island Masses */}
      <div
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 0 }}
      >
        <div
          style={{
            position: 'absolute',
            left: -100,
            top: 50,
            width: 300,
            height: 360,
            backgroundColor: '#8bbb54',
            borderRadius: 100,
            opacity: 0.9,
          }}
        />
        <div
          style={{
            position: 'absolute',
            right: -130,
            top: 320,
            width: 300,
            height: 360,
            backgroundColor: '#9CCC65',
            borderRadius: 120,
            opacity: 0.9,
          }}
        />
        <div
          style={{
            position: 'absolute',
            left: -80,
            top: 560,
            width: 300,
            height: 360,
            backgroundColor: '#73a040',
            borderRadius: 150,
            opacity: 0.9,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 200,
            left: '40%',
            width: 30,
            height: 30,
            backgroundColor: '#B0BEC5',
            borderRadius: 10,
            opacity: 0.5,
          }}
        />
      </div>

      {/* Header Banner */}
      <div style={{ padding: '18px 20px 10px', zIndex: 10 }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #FFEB3B 0%, #FBC02D 100%)',
            display: 'flex',
            alignItems: 'center',
            padding: 15,
            borderRadius: 30,
            border: '3px solid #FFFFFF',
            borderBottom: '8px solid rgba(0,0,0,0.12)',
            boxShadow: '0 8px 20px rgba(0,0,0,0.12)',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '5px 8px',
              borderRadius: 20,
              fontSize: 22,
            }}
          >
            🌟
          </div>

          <div style={{ flex: 1, marginLeft: 10, minWidth: 0 }}>
            <div
              style={{
                color: '#5D4037',
                fontWeight: 900,
                fontSize: 17,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              Hello, {userName.toUpperCase()}!
            </div>
            <div style={{ color: '#795548', fontWeight: 700, fontSize: 10 }}>
              BE READY ADVENTURER! ({roomName})
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '6px 10px',
              borderRadius: 15,
              display: 'flex',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Zap size={18} color="#FBC02D" fill="#FBC02D" />
            <span style={{ color: '#FBC02D', fontWeight: 900, fontSize: 13 }}>
              {points} XP
            </span>
          </div>
        </div>
      </div>

      {/* Level Path Map */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          paddingTop: 22,
          paddingBottom: 60,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: 5,
        }}
      >
        {levelsList.map((lvl, index) => {
          const isRight = index % 4 === 1;
          const isLeft = index % 4 === 3;
          const isLocked = !unlockedLevels.includes(lvl);
          return (
            <LevelNode
              key={lvl}
              level={lvl}
              isLocked={isLocked}
              isLeft={isLeft}
              isRight={isRight}
              onPress={() => handleLevelPress(lvl, isLocked)}
            />
          );
        })}
      </div>

      <AppModal visible={Boolean(lockedAlertMsg)} onClose={() => setLockedAlertMsg(null)}>
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <h2 style={{ fontSize: 20, fontWeight: 900, color: '#263238', margin: '0 0 8px' }}>
            Level Locked 🔒
          </h2>
          <p style={{ fontSize: 14, color: '#546E7A', fontWeight: 600, margin: '0 0 18px' }}>
            {lockedAlertMsg}
          </p>
          <button
            type="button"
            onClick={() => setLockedAlertMsg(null)}
            style={{
              backgroundColor: '#03A9F4',
              color: '#FFFFFF',
              padding: '12px 28px',
              borderRadius: 14,
              fontWeight: 900,
              fontSize: 13,
            }}
          >
            OK
          </button>
        </div>
      </AppModal>
    </div>
  );
};

export default StudentHome;
