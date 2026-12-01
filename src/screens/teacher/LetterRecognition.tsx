import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowDown,
  Trash2,
  PlusCircle,
  UploadCloud,
} from 'lucide-react';
import { LetterPair, NavigationProp } from '../../types';
import { COLORS } from '../../theme';
import { cleanRoomKey, useReadChampStore } from '../../services/store';
import AppModal from '../../components/AppModal';
import GameButton from '../../components/GameButton';

const getLevelDefaults = (lvl: number): LetterPair[] => {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
  const startIndex = (lvl - 1) * 3;
  return [
    {
      uppercase: alphabet[startIndex % 26] || 'A',
      lowercase: (alphabet[startIndex % 26] || 'A').toLowerCase(),
    },
    {
      uppercase: alphabet[(startIndex + 1) % 26] || 'B',
      lowercase: (alphabet[(startIndex + 1) % 26] || 'B').toLowerCase(),
    },
    {
      uppercase: alphabet[(startIndex + 2) % 26] || 'C',
      lowercase: (alphabet[(startIndex + 2) % 26] || 'C').toLowerCase(),
    },
  ];
};

interface LetterRecognitionProps {
  navigation: NavigationProp;
  roomName?: string;
  levelId?: number;
}

export const LetterRecognition: React.FC<LetterRecognitionProps> = ({
  navigation,
  roomName = 'ROOM 1',
  levelId = 1,
}) => {
  const { data, saveLetterModule } = useReadChampStore();
  const cleanRoom = cleanRoomKey(roomName);
  const docKey = `letter_${cleanRoom}_lvl_${levelId}`;
  const existingDoc = data.levelDocs[docKey];

  const [pairs, setPairs] = useState<LetterPair[]>(
    (existingDoc?.pairs as LetterPair[] | undefined) || getLevelDefaults(levelId)
  );
  const [isPublished, setIsPublished] = useState<boolean>(
    existingDoc?.isPublished ?? levelId === 1
  );
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(null);

  useEffect(() => {
    const saved = data.levelDocs[docKey];
    if (saved?.pairs && Array.isArray(saved.pairs)) {
      setPairs(saved.pairs as LetterPair[]);
      setIsPublished(Boolean(saved.isPublished));
    } else {
      setPairs(getLevelDefaults(levelId));
      setIsPublished(levelId === 1);
    }
  }, [data.levelDocs, docKey, levelId]);

  const handleUpdateLetter = (
    index: number,
    field: 'uppercase' | 'lowercase',
    value: string
  ) => {
    const char = value.slice(-1);
    setPairs((prev) =>
      prev.map((p, i) => {
        if (i !== index) return p;
        if (field === 'uppercase') {
          const upper = char.toUpperCase();
          const shouldAutoLower =
            !p.lowercase || p.lowercase === p.uppercase.toLowerCase();
          return {
            uppercase: upper,
            lowercase: shouldAutoLower ? upper.toLowerCase() : p.lowercase,
          };
        }
        return { ...p, lowercase: char.toLowerCase() };
      })
    );
  };

  const handleAddPair = () => {
    if (pairs.length >= 6) {
      setNotice({
        title: 'Max Pairs',
        body: 'A level can have up to 6 letter pairs.',
      });
      return;
    }
    setPairs((prev) => [...prev, { uppercase: '', lowercase: '' }]);
  };

  const handleRemovePair = (index: number) => {
    if (pairs.length <= 2) {
      setNotice({
        title: 'Min Pairs',
        body: 'Each level must have at least 2 pairs.',
      });
      return;
    }
    setPairs((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handlePublishLevel = () => {
    saveLetterModule(roomName, levelId, pairs, true);
    setIsPublished(true);
    setNotice({
      title: `Level ${levelId} Published! 🚀`,
      body: `Students in ${roomName} can now open Level ${levelId} and play these letter pairs!`,
    });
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
          <div className="rc-header-sub">{roomName} • LETTER RECOGNITION</div>
          <div className="rc-header-title">Level {levelId} Setup</div>
        </div>
        <div style={{ width: 44 }} />
      </div>

      <div style={{ flex: 1, padding: '8px 20px 100px' }}>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 28,
            padding: 20,
            boxShadow: '0 4px 14px rgba(0,0,0,0.06)',
            marginBottom: 20,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              marginBottom: 20,
            }}
          >
            <div>
              <div style={{ fontSize: 18, fontWeight: 900, color: COLORS.text }}>
                Letter Pairs for Level {levelId}
              </div>
              <div
                style={{
                  fontSize: 11,
                  color: COLORS.muted,
                  fontWeight: 600,
                  marginTop: 2,
                }}
              >
                {levelId === 1
                  ? 'Level 1 is your built-in template guide.'
                  : 'Customize letters students will match.'}
              </div>
            </div>
            <div
              style={{
                padding: '5px 10px',
                borderRadius: 10,
                background: isPublished ? '#E8F5E9' : '#ECEFF1',
                color: isPublished ? '#2E7D32' : '#546E7A',
                fontSize: 10,
                fontWeight: 900,
                whiteSpace: 'nowrap',
              }}
            >
              {isPublished ? 'LIVE 🟢' : 'DRAFT 🔒'}
            </div>
          </div>

          {pairs.map((pair, idx) => (
            <div
              key={idx}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                marginBottom: 14,
              }}
            >
              <div
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 13,
                  background: '#F5F5F5',
                  display: 'flex',
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginTop: 15,
                  fontSize: 12,
                  fontWeight: 900,
                  color: '#90A4AE',
                }}
              >
                {idx + 1}
              </div>

              <div style={{ flex: 1, textAlign: 'center' }}>
                <div
                  style={{
                    fontSize: 9,
                    fontWeight: 900,
                    color: '#B0BEC5',
                    marginBottom: 4,
                  }}
                >
                  UPPERCASE
                </div>
                <input
                  type="text"
                  maxLength={2}
                  value={pair.uppercase}
                  onChange={(e) =>
                    handleUpdateLetter(idx, 'uppercase', e.target.value)
                  }
                  placeholder="A"
                  style={{
                    width: '100%',
                    height: 55,
                    borderRadius: 18,
                    fontSize: 24,
                    fontWeight: 900,
                    textAlign: 'center',
                    background: '#F0F8FF',
                    border: '2px solid #81D4FA',
                    color: '#0288D1',
                    outline: 'none',
                  }}
                />
              </div>

              <ArrowLeftRight size={20} color="#90A4AE" style={{ marginTop: 15 }} />

              <div style={{ flex: 1, textAlign: 'center' }}>
                <div
                  style={{
                    fontSize: 9,
                    fontWeight: 900,
                    color: '#B0BEC5',
                    marginBottom: 4,
                  }}
                >
                  LOWERCASE
                </div>
                <input
                  type="text"
                  maxLength={2}
                  value={pair.lowercase}
                  onChange={(e) =>
                    handleUpdateLetter(idx, 'lowercase', e.target.value)
                  }
                  placeholder="a"
                  style={{
                    width: '100%',
                    height: 55,
                    borderRadius: 18,
                    fontSize: 24,
                    fontWeight: 900,
                    textAlign: 'center',
                    background: '#FDF2F4',
                    border: '2px solid #F48FB1',
                    color: '#D81B60',
                    outline: 'none',
                  }}
                />
              </div>

              {pairs.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemovePair(idx)}
                  style={{ padding: 6, marginTop: 15 }}
                  aria-label="Remove pair"
                >
                  <Trash2 size={18} color="#FF5252" />
                </button>
              )}
            </div>
          ))}

          <button
            type="button"
            onClick={handleAddPair}
            style={{
              width: '100%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '12px 0',
              borderRadius: 14,
              border: `1.5px dashed ${COLORS.primary}`,
              marginTop: 5,
              color: COLORS.primary,
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <PlusCircle size={18} />
            <span>Add Another Pair</span>
          </button>
        </div>

        {/* Preview */}
        <div
          style={{
            fontSize: 10,
            fontWeight: 900,
            color: '#90A4AE',
            letterSpacing: 1.2,
            marginBottom: 8,
            marginLeft: 4,
          }}
        >
          HOW STUDENTS SEE LEVEL {levelId}
        </div>
        <div
          style={{
            background: '#FFFFFF',
            borderRadius: 24,
            padding: 18,
            boxShadow: '0 3px 10px rgba(0,0,0,0.06)',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              fontSize: 12,
              fontWeight: 700,
              color: '#546E7A',
              marginBottom: 12,
            }}
          >
            Tap uppercase to match lowercase:
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-around' }}>
            {pairs.map((p, i) => (
              <div
                key={i}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                }}
              >
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    background: '#0288D1',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#FFFFFF',
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  {p.uppercase || '?'}
                </div>
                <ArrowDown size={13} color="#B0BEC5" style={{ margin: '4px 0' }} />
                <div
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    background: '#D81B60',
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    color: '#FFFFFF',
                    fontSize: 20,
                    fontWeight: 900,
                  }}
                >
                  {p.lowercase || '?'}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rc-sticky-bottom-bar">
        <button
          type="button"
          onClick={handlePublishLevel}
          style={{
            width: '100%',
            borderRadius: 16,
            background: 'linear-gradient(90deg, #0288D1, #01579B)',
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
          <UploadCloud size={20} />
          <span>PUBLISH LEVEL {levelId} TO CLASS</span>
        </button>
      </div>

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

export default LetterRecognition;
