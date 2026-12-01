import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  PlusCircle,
  Gamepad2,
  BookOpen,
  Trophy,
  Type,
  Images,
  GitCompare,
  Calculator,
  Ear,
  Lock,
  Rocket,
} from 'lucide-react';
import { NavigationProp, ScreenName } from '../../types';
import { COLORS } from '../../theme';
import { useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';
import GameButton from '../../components/GameButton';

interface SubmoduleItem {
  id: ScreenName;
  title: string;
  subtitle: string;
  Icon: React.ElementType;
  accent: string;
  bg: string;
}

const MATCHY_SUBMODULES: SubmoduleItem[] = [
  {
    id: 'LetterRecognition',
    title: 'Letter Recognition',
    subtitle: 'Uppercase & lowercase matching',
    Icon: Type,
    accent: '#0288D1',
    bg: '#E1F5FE',
  },
  {
    id: 'PictureMatching',
    title: 'Picture Matching',
    subtitle: 'Match images to word pairs',
    Icon: Images,
    accent: '#388E3C',
    bg: '#E8F5E9',
  },
  {
    id: 'WordMatching',
    title: 'Word Matching',
    subtitle: 'Connect words that belong together',
    Icon: GitCompare,
    accent: '#C2185B',
    bg: '#FCE4EC',
  },
  {
    id: 'NumberWordMatching',
    title: 'Number + Word Matching',
    subtitle: 'Bridge numbers with written words',
    Icon: Calculator,
    accent: '#E65100',
    bg: '#FFF3E0',
  },
  {
    id: 'SoundMatching',
    title: 'Sound Matching',
    subtitle: 'Listen carefully and match sounds',
    Icon: Ear,
    accent: '#7B1FA2',
    bg: '#F3E5F5',
  },
];

interface CreateModuleProps {
  navigation: NavigationProp;
  roomName?: string;
  teacherId?: string | null;
}

export const CreateModule: React.FC<CreateModuleProps> = ({
  navigation,
  roomName = 'ROOM 1',
  teacherId = null,
}) => {
  const { data, currentUser, addLevelForRoom, togglePublishLevel } =
    useReadChampStore();
  const activeTeacherId = teacherId || currentUser?.teacherId || null;

  const [openedLevel, setOpenedLevel] = useState<number | null>(null);
  const [practiceExpanded, setPracticeExpanded] = useState(true);
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  const { levelsList, publishedLevels } = useMemo(() => {
    const all = [1, 2, 3];
    const active = [1];

    Object.values(data.publishedLevels).forEach((item) => {
      const matchesTeacher =
        !item.teacherId || !activeTeacherId || item.teacherId === activeTeacherId;
      if (item.roomName === roomName && matchesTeacher) {
        const lvl = Number(item.level);
        all.push(lvl);
        if (item.isPublished) active.push(lvl);
      }
    });

    return {
      levelsList: [...new Set(all)].sort((a, b) => a - b),
      publishedLevels: [...new Set(active)],
    };
  }, [data.publishedLevels, roomName, activeTeacherId]);

  const handleAddLevel = () => {
    addLevelForRoom(roomName, activeTeacherId);
  };

  const handleTogglePublish = (levelNum: number) => {
    if (levelNum === 1) {
      setNotice({
        title: 'Built-in Guide',
        body: 'Level 1 is always published by default.',
      });
      return;
    }
    const currentlyLive = publishedLevels.includes(levelNum);
    const nextState = !currentlyLive;
    togglePublishLevel(roomName, levelNum, activeTeacherId, nextState);
    setNotice({
      title: nextState ? `Level ${levelNum} Published! 🚀` : `Level ${levelNum} Locked 🔒`,
      body: nextState
        ? `Level ${levelNum} is now unlocked on Student Maps in ${roomName}.`
        : `Level ${levelNum} is now locked from students.`,
    });
  };

  const handleBack = () => {
    if (openedLevel !== null) setOpenedLevel(null);
    else navigation.goBack();
  };

  const isOpenedLevelLive =
    openedLevel !== null && publishedLevels.includes(openedLevel);

  return (
    <div className="rc-screen rc-pastel-bg">
      {/* Header */}
      <div className="rc-sub-header">
        <button
          type="button"
          className="rc-icon-back-btn"
          onClick={handleBack}
          aria-label="Go back"
        >
          <ArrowLeft size={22} />
        </button>
        <div className="rc-header-center">
          <div className="rc-header-sub">
            {openedLevel !== null ? `${roomName} • LEVEL ${openedLevel}` : roomName}
          </div>
          <div className="rc-header-title">
            {openedLevel !== null ? `Level ${openedLevel} Activities` : 'Select a Level'}
          </div>
        </div>
        <div style={{ width: 44 }} />
      </div>

      {openedLevel === null ? (
        <div style={{ flex: 1, padding: '8px 22px 40px' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 14,
            }}
          >
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: 4,
                background: '#4FC3F7',
              }}
            />
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                color: COLORS.muted,
                letterSpacing: 2,
              }}
            >
              LEVELS IN {roomName}
            </span>
          </div>

          {levelsList.map((lvl) => {
            const isLive = publishedLevels.includes(lvl);
            return (
              <button
                key={lvl}
                type="button"
                onClick={() => setOpenedLevel(lvl)}
                style={{
                  width: '100%',
                  textAlign: 'left',
                  background: '#FFFFFF',
                  borderRadius: 22,
                  padding: 16,
                  marginBottom: 12,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 14,
                  boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    background: isLive ? '#78C800' : '#90A4AE',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#FFFFFF',
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  {lvl}
                </div>

                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 17, fontWeight: 900, color: COLORS.text }}>
                    Level {lvl}
                  </div>
                  <div
                    style={{
                      fontSize: 10,
                      fontWeight: 900,
                      marginTop: 3,
                      color: isLive ? '#2E7D32' : '#E65100',
                    }}
                  >
                    {isLive ? 'LIVE ON STUDENT MAP 🟢' : 'LOCKED FROM STUDENTS 🔒'}
                  </div>
                </div>

                <ChevronRight size={22} color={COLORS.primary} />
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleAddLevel}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              background: '#FFFFFF',
              borderRadius: 20,
              padding: '16px 0',
              marginTop: 6,
              border: `2px dashed ${COLORS.primary}`,
              color: COLORS.primary,
              fontSize: 15,
              fontWeight: 900,
            }}
          >
            <PlusCircle size={20} />
            <span>(+) Add Level</span>
          </button>
        </div>
      ) : (
        <>
          <div style={{ flex: 1, padding: '8px 22px 100px' }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                marginBottom: 14,
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: 4,
                  background: '#4FC3F7',
                }}
              />
              <span
                style={{
                  fontSize: 11,
                  fontWeight: 800,
                  color: COLORS.muted,
                  letterSpacing: 2,
                }}
              >
                LEVEL {openedLevel} ACTIVITIES (Q{openedLevel})
              </span>
            </div>

            {/* 1. Practice Matchy-Matchy */}
            <button
              type="button"
              onClick={() => setPracticeExpanded((v) => !v)}
              style={{
                width: '100%',
                textAlign: 'left',
                borderRadius: 24,
                padding: 18,
                marginBottom: 14,
                background: 'linear-gradient(135deg, #B3E5FC, #81D4FA)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: 12,
                }}
              >
                <span
                  style={{
                    background: 'rgba(255,255,255,0.55)',
                    padding: '4px 10px',
                    borderRadius: 20,
                    fontSize: 10,
                    fontWeight: 900,
                    letterSpacing: 1.2,
                    color: '#0288D1',
                  }}
                >
                  1. PRACTICE
                </span>
                <span style={{ fontSize: 10, fontWeight: 800, color: '#0277BD' }}>
                  {practiceExpanded ? 'Tap to hide' : 'Tap to expand'}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 18,
                    background: 'rgba(255,255,255,0.65)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Gamepad2 size={28} color="#0288D1" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 17, fontWeight: 900, color: '#263238' }}>
                    Matchy-Matchy Game
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: '#546E7A',
                      fontWeight: 600,
                      marginTop: 2,
                    }}
                  >
                    Letter, Picture, Word, Number & Sound matching for Level{' '}
                    {openedLevel}
                  </div>
                </div>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.65)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ChevronRight size={18} color="#0288D1" />
                </div>
              </div>
            </button>

            {practiceExpanded && (
              <div
                style={{
                  background: 'rgba(255,255,255,0.75)',
                  borderRadius: 20,
                  padding: 10,
                  marginTop: -4,
                  marginBottom: 16,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                }}
              >
                {MATCHY_SUBMODULES.map(({ id, title, subtitle, Icon, accent, bg }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      navigation.navigate(id, {
                        roomName,
                        levelId: openedLevel,
                        teacherId: activeTeacherId,
                      })
                    }
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      padding: 12,
                      borderRadius: 16,
                      gap: 12,
                      background: bg,
                      textAlign: 'left',
                    }}
                  >
                    <div
                      style={{
                        width: 38,
                        height: 38,
                        borderRadius: 12,
                        background: '#FFFFFF',
                        display: 'flex',
                        justifyContent: 'center',
                        alignItems: 'center',
                      }}
                    >
                      <Icon size={20} color={accent} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 14, fontWeight: 900, color: '#263238' }}>
                        {title}
                      </div>
                      <div style={{ fontSize: 11, fontWeight: 600, color: '#607D8B' }}>
                        {subtitle}
                      </div>
                    </div>
                    <ChevronRight size={18} color={accent} />
                  </button>
                ))}
              </div>
            )}

            {/* 2. Practice Reading */}
            <button
              type="button"
              onClick={() =>
                navigation.navigate('Storytelling', {
                  roomName,
                  levelId: openedLevel,
                  teacherId: activeTeacherId,
                  mode: 'reading',
                })
              }
              style={{
                width: '100%',
                textAlign: 'left',
                borderRadius: 24,
                padding: 18,
                marginBottom: 14,
                background: 'linear-gradient(135deg, #C8E6C9, #A5D6A7)',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
              }}
            >
              <div style={{ marginBottom: 12 }}>
                <span
                  style={{
                    background: 'rgba(255,255,255,0.55)',
                    padding: '4px 10px',
                    borderRadius: 20,
                    fontSize: 10,
                    fontWeight: 900,
                    letterSpacing: 1.2,
                    color: '#2E7D32',
                  }}
                >
                  2. PRACTICE READING
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 18,
                    background: 'rgba(255,255,255,0.65)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <BookOpen size={28} color="#2E7D32" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 17, fontWeight: 900, color: '#263238' }}>
                    Practice Reading
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: '#546E7A',
                      fontWeight: 600,
                      marginTop: 2,
                    }}
                  >
                    Level {openedLevel} story pages, sentences & vocabulary
                  </div>
                </div>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 12,
                    background: 'rgba(255,255,255,0.65)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ChevronRight size={18} color="#2E7D32" />
                </div>
              </div>
            </button>

            {/* 3. Start Quiz */}
            <button
              type="button"
              onClick={() =>
                navigation.navigate('Storytelling', {
                  roomName,
                  levelId: openedLevel,
                  teacherId: activeTeacherId,
                  mode: 'quiz',
                })
              }
              style={{
                width: '100%',
                textAlign: 'left',
                borderRadius: 26,
                padding: 20,
                background: 'linear-gradient(135deg, #37474F, #263238)',
                boxShadow: '0 8px 18px rgba(38, 50, 56, 0.25)',
              }}
            >
              <div style={{ marginBottom: 12 }}>
                <span
                  style={{
                    background: 'rgba(255,213,79,0.2)',
                    padding: '4px 10px',
                    borderRadius: 20,
                    fontSize: 10,
                    fontWeight: 900,
                    letterSpacing: 1.2,
                    color: '#FFD54F',
                  }}
                >
                  3. START QUIZ
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  style={{
                    width: 54,
                    height: 54,
                    borderRadius: 18,
                    background: 'rgba(255,213,79,0.15)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Trophy size={28} color="#FFD54F" />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 17, fontWeight: 900, color: '#FFFFFF' }}>
                    Start Quiz (Q{openedLevel})
                  </div>
                  <div
                    style={{
                      fontSize: 12,
                      color: 'rgba(255,255,255,0.72)',
                      fontWeight: 600,
                      marginTop: 2,
                    }}
                  >
                    Level {openedLevel} storytelling quiz & read-aloud
                  </div>
                </div>
                <div
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: 12,
                    background: 'rgba(255,213,79,0.2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ChevronRight size={18} color="#FFD54F" />
                </div>
              </div>
            </button>
          </div>

          <div className="rc-sticky-bottom-bar">
            <button
              type="button"
              onClick={() => handleTogglePublish(openedLevel)}
              style={{
                width: '100%',
                borderRadius: 18,
                background: isOpenedLevelLive
                  ? 'linear-gradient(90deg, #FF5252, #D32F2F)'
                  : 'linear-gradient(90deg, #0288D1, #01579B)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                padding: '15px 0',
                color: '#FFFFFF',
                fontWeight: 900,
                fontSize: 14,
              }}
            >
              {isOpenedLevelLive ? <Lock size={19} /> : <Rocket size={19} />}
              <span>
                {isOpenedLevelLive
                  ? `LOCK LEVEL ${openedLevel} FROM CLASS`
                  : `PUBLISH LEVEL ${openedLevel} TO CLASS 🚀`}
              </span>
            </button>
          </div>
        </>
      )}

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

export default CreateModule;
