import React, { useEffect, useState } from 'react';
import { ArrowLeft, Volume2, Save } from 'lucide-react';
import { NavigationProp, SoundItem } from '../../types';
import { COLORS } from '../../theme';
import { cleanRoomKey, useReadChampStore } from '../../services/store';
import { speakText } from '../../services/speech';
import AppModal from '../../components/AppModal';
import GameButton from '../../components/GameButton';

const getLevelSoundDefaults = (lvl: number): SoundItem[] => [
  { id: '1', word: lvl === 1 ? 'Cat' : 'Dog', distractor1: 'Bat', distractor2: 'Rat' },
  { id: '2', word: lvl === 1 ? 'Sun' : 'Moon', distractor1: 'Fun', distractor2: 'Run' },
  { id: '3', word: lvl === 1 ? 'Pen' : 'Book', distractor1: 'Hen', distractor2: 'Ten' },
];

interface SoundMatchingProps {
  navigation: NavigationProp;
  roomName?: string;
  levelId?: number;
}

export const SoundMatching: React.FC<SoundMatchingProps> = ({
  navigation,
  roomName = 'ROOM 1',
  levelId = 1,
}) => {
  const { data, saveSoundModule } = useReadChampStore();
  const docKey = `sound_${cleanRoomKey(roomName)}_lvl_${levelId}`;
  const saved = data.levelDocs[docKey];

  const [items, setItems] = useState<SoundItem[]>(
    saved?.items || getLevelSoundDefaults(levelId)
  );
  const [savedModal, setSavedModal] = useState(false);

  useEffect(() => {
    const existing = data.levelDocs[docKey];
    if (existing?.items && Array.isArray(existing.items)) {
      setItems(existing.items);
    }
  }, [data.levelDocs, docKey]);

  const handleUpdate = (
    index: number,
    field: 'word' | 'distractor1' | 'distractor2',
    value: string
  ) => {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, [field]: value } : item))
    );
  };

  const testListen = (word: string) => {
    if (word) speakText(word, 0.85, 1.0);
  };

  const handleSaveActivity = () => {
    saveSoundModule(roomName, levelId, items);
    setSavedModal(true);
  };

  return (
    <div className="rc-screen rc-pastel-bg">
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
          <div className="rc-header-sub">{roomName} • LEVEL {levelId}</div>
          <div className="rc-header-title">Sound Matching Setup</div>
        </div>
        <div style={{ width: 44 }} />
      </div>

      <div style={{ flex: 1, padding: '8px 20px 100px' }}>
        <div
          style={{
            fontSize: 12,
            fontWeight: 700,
            color: '#546E7A',
            marginBottom: 15,
          }}
        >
          Set 3 target words for students to listen to and recognize:
        </div>

        {items.map((item, idx) => (
          <div
            key={item.id}
            style={{
              background: '#FFFFFF',
              borderRadius: 24,
              padding: 18,
              marginBottom: 15,
              boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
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
              <div style={{ fontSize: 16, fontWeight: 900, color: COLORS.text }}>
                Word #{idx + 1}
              </div>
              <button
                type="button"
                onClick={() => testListen(item.word)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  background: '#F3E5F5',
                  padding: '6px 10px',
                  borderRadius: 12,
                  color: '#7B1FA2',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                <Volume2 size={16} />
                <span>Listen</span>
              </button>
            </div>

            <div
              style={{
                fontSize: 9,
                fontWeight: 900,
                color: '#B0BEC5',
                marginBottom: 4,
                marginTop: 8,
              }}
            >
              CORRECT WORD (VOICE WILL PRONOUNCE THIS)
            </div>
            <input
              type="text"
              value={item.word}
              onChange={(e) => handleUpdate(idx, 'word', e.target.value)}
              placeholder="e.g. Cat"
              style={{
                width: '100%',
                height: 46,
                background: '#F3E5F5',
                border: '1.5px solid #7B1FA2',
                borderRadius: 12,
                padding: '0 14px',
                fontSize: 14,
                fontWeight: 700,
                color: COLORS.text,
                outline: 'none',
              }}
            />

            <div
              style={{
                fontSize: 9,
                fontWeight: 900,
                color: '#B0BEC5',
                marginBottom: 4,
                marginTop: 10,
              }}
            >
              DISTRACTOR 1 (WRONG CHOICE)
            </div>
            <input
              type="text"
              value={item.distractor1}
              onChange={(e) => handleUpdate(idx, 'distractor1', e.target.value)}
              placeholder="e.g. Bat"
              style={{
                width: '100%',
                height: 46,
                background: '#F8FBFF',
                border: '1.5px solid #CFD8DC',
                borderRadius: 12,
                padding: '0 14px',
                fontSize: 14,
                fontWeight: 700,
                color: COLORS.text,
                outline: 'none',
              }}
            />

            <div
              style={{
                fontSize: 9,
                fontWeight: 900,
                color: '#B0BEC5',
                marginBottom: 4,
                marginTop: 10,
              }}
            >
              DISTRACTOR 2 (WRONG CHOICE)
            </div>
            <input
              type="text"
              value={item.distractor2}
              onChange={(e) => handleUpdate(idx, 'distractor2', e.target.value)}
              placeholder="e.g. Rat"
              style={{
                width: '100%',
                height: 46,
                background: '#F8FBFF',
                border: '1.5px solid #CFD8DC',
                borderRadius: 12,
                padding: '0 14px',
                fontSize: 14,
                fontWeight: 700,
                color: COLORS.text,
                outline: 'none',
              }}
            />
          </div>
        ))}
      </div>

      <div className="rc-sticky-bottom-bar">
        <button
          type="button"
          onClick={handleSaveActivity}
          style={{
            width: '100%',
            borderRadius: 18,
            background: 'linear-gradient(90deg, #7B1FA2, #4A148C)',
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
          <Save size={20} />
          <span>SAVE SOUND ACTIVITY</span>
        </button>
      </div>

      <AppModal
        visible={savedModal}
        onClose={() => {
          setSavedModal(false);
          navigation.goBack();
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 24,
            textAlign: 'center',
          }}
        >
          <div style={{ fontSize: 19, fontWeight: 900, color: COLORS.text, marginBottom: 8 }}>
            Saved! 💾
          </div>
          <div style={{ fontSize: 14, color: '#546E7A', fontWeight: 600, marginBottom: 18 }}>
            Sound Matching questions for Level {levelId} saved.
          </div>
          <GameButton
            title="OK"
            color={COLORS.primary}
            onPress={() => {
              setSavedModal(false);
              navigation.goBack();
            }}
          />
        </div>
      </AppModal>
    </div>
  );
};

export default SoundMatching;
