import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Save } from 'lucide-react';
import { NavigationProp, PicturePair } from '../../types';
import { COLORS } from '../../theme';
import { cleanRoomKey, useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';
import GameButton from '../../components/GameButton';

interface PictureMatchingProps {
  navigation: NavigationProp;
  roomName?: string;
  levelId?: number;
}

const DEFAULT_PAIRS: PicturePair[] = [
  { emoji: '🍎', word: 'Apple' },
  { emoji: '🐶', word: 'Dog' },
  { emoji: '🚗', word: 'Car' },
];

export const PictureMatching: React.FC<PictureMatchingProps> = ({
  navigation,
  roomName = 'ROOM 1',
  levelId = 1,
}) => {
  const { data, savePictureModule } = useReadChampStore();
  const docKey = `picture_${cleanRoomKey(roomName)}_lvl_${levelId}`;
  const saved = data.levelDocs[docKey];

  const [pairs, setPairs] = useState<PicturePair[]>(
    (saved?.pairs as PicturePair[] | undefined) || DEFAULT_PAIRS
  );
  const [savedModal, setSavedModal] = useState(false);

  useEffect(() => {
    const existing = data.levelDocs[docKey];
    if (existing?.pairs && Array.isArray(existing.pairs)) {
      setPairs(existing.pairs as PicturePair[]);
    }
  }, [data.levelDocs, docKey]);

  const handleUpdate = (index: number, field: keyof PicturePair, value: string) => {
    setPairs((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const handleSave = () => {
    savePictureModule(roomName, levelId, pairs);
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
          <div className="rc-header-title">Picture Matching</div>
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
          Set 3 Emoji/Picture pairs for Level {levelId}:
        </div>

        {pairs.map((pair, idx) => (
          <div
            key={idx}
            style={{
              background: '#FFFFFF',
              borderRadius: 22,
              padding: 16,
              marginBottom: 12,
              boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 900,
                  color: '#B0BEC5',
                  marginBottom: 4,
                }}
              >
                EMOJI / ICON
              </div>
              <input
                type="text"
                value={pair.emoji}
                onChange={(e) => handleUpdate(idx, 'emoji', e.target.value)}
                placeholder="🍎"
                style={{
                  width: '100%',
                  height: 50,
                  background: '#F8FBFF',
                  border: '1.5px solid #CFD8DC',
                  borderRadius: 12,
                  fontSize: 24,
                  textAlign: 'center',
                  outline: 'none',
                }}
              />
            </div>

            <ArrowLeftRight size={22} color="#90A4AE" style={{ marginTop: 15 }} />

            <div style={{ flex: 2 }}>
              <div
                style={{
                  fontSize: 9,
                  fontWeight: 900,
                  color: '#B0BEC5',
                  marginBottom: 4,
                }}
              >
                MATCHING WORD
              </div>
              <input
                type="text"
                value={pair.word}
                onChange={(e) => handleUpdate(idx, 'word', e.target.value)}
                placeholder="Apple"
                style={{
                  width: '100%',
                  height: 50,
                  background: '#F8FBFF',
                  border: '1.5px solid #CFD8DC',
                  borderRadius: 12,
                  padding: '0 12px',
                  fontSize: 15,
                  fontWeight: 700,
                  color: COLORS.text,
                  outline: 'none',
                }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="rc-sticky-bottom-bar">
        <button
          type="button"
          onClick={handleSave}
          style={{
            width: '100%',
            borderRadius: 18,
            background: 'linear-gradient(90deg, #43A047, #2E7D32)',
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
          <span>SAVE PICTURE ACTIVITY</span>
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
            Picture Matching pairs for Level {levelId} saved.
          </div>
          <GameButton
            title="OK"
            color={COLORS.success}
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

export default PictureMatching;
