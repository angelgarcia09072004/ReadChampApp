import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Save } from 'lucide-react';
import { NavigationProp, NumberPair } from '../../types';
import { COLORS } from '../../theme';
import { cleanRoomKey, useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';
import GameButton from '../../components/GameButton';

interface NumberWordMatchingProps {
  navigation: NavigationProp;
  roomName?: string;
  levelId?: number;
}

const DEFAULT_PAIRS: NumberPair[] = [
  { num: '1', word: 'One' },
  { num: '2', word: 'Two' },
  { num: '3', word: 'Three' },
];

export const NumberWordMatching: React.FC<NumberWordMatchingProps> = ({
  navigation,
  roomName = 'ROOM 1',
  levelId = 1,
}) => {
  const { data, saveNumberModule } = useReadChampStore();
  const docKey = `number_${cleanRoomKey(roomName)}_lvl_${levelId}`;
  const saved = data.levelDocs[docKey];

  const [pairs, setPairs] = useState<NumberPair[]>(
    (saved?.pairs as NumberPair[] | undefined) || DEFAULT_PAIRS
  );
  const [savedModal, setSavedModal] = useState(false);

  useEffect(() => {
    const existing = data.levelDocs[docKey];
    if (existing?.pairs && Array.isArray(existing.pairs)) {
      setPairs(existing.pairs as NumberPair[]);
    }
  }, [data.levelDocs, docKey]);

  const handleUpdate = (index: number, field: keyof NumberPair, value: string) => {
    setPairs((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const handleSave = () => {
    saveNumberModule(roomName, levelId, pairs);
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
          <div className="rc-header-title">Number + Word</div>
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
          Set 3 Number-to-Word pairs for Level {levelId}:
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
                DIGIT
              </div>
              <input
                type="text"
                inputMode="numeric"
                value={pair.num}
                onChange={(e) => handleUpdate(idx, 'num', e.target.value)}
                placeholder="1"
                style={{
                  width: '100%',
                  height: 50,
                  background: '#F8FBFF',
                  border: '1.5px solid #CFD8DC',
                  borderRadius: 12,
                  fontSize: 20,
                  fontWeight: 800,
                  textAlign: 'center',
                  color: COLORS.text,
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
                WORD FORM
              </div>
              <input
                type="text"
                value={pair.word}
                onChange={(e) => handleUpdate(idx, 'word', e.target.value)}
                placeholder="One"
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
            background: 'linear-gradient(90deg, #FB8C00, #EF6C00)',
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
          <span>SAVE NUMBER ACTIVITY</span>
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
            Number Matching pairs for Level {levelId} saved.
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

export default NumberWordMatching;
