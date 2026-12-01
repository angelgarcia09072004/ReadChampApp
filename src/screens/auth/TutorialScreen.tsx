import React, { useState, useEffect } from 'react';
import { ArrowLeft, ArrowRight, Play, Rocket, Volume2 } from 'lucide-react';
import { NavigationProp } from '../../types';
import { speakText, stopSpeech } from '../../services/speech';
import { useReadChampStore } from '../../services/store';

const STEPS = [
  {
    title: "Hi! I'm Champ!",
    description: "Your new reading buddy! Let's learn reading through fun games and stories!",
    image: '/assets/mascot-trophy.png',
    narration: "Hi kids! Welcome to ReadChamp! I'm Champ the Reading Buddy! Let's learn reading through fun games and stories!",
  },
  {
    title: 'How to Play',
    description: 'Play games, read stories, and earn cool badges!',
    image: '/assets/mascot-trophy.png',
    narration: 'Play games, read stories, and earn cool badges!',
  },
  {
    title: 'Read Along!',
    description: 'Tap the words while reading to hear them out loud!',
    image: '/assets/mascot-trophy.png',
    narration: 'Tap the words while reading to hear them out loud!',
  },
  {
    title: 'Earn Rewards',
    description: 'Answer quizzes to earn XP points and unlock badges!',
    image: '/assets/mascot-trophy.png',
    narration: 'Answer quizzes to earn XP points and unlock badges!',
  },
  {
    title: 'Ready to Start?',
    description: "Let's begin our reading adventure together!",
    image: '/assets/mascot-trophy.png',
    narration: "Are you ready? Tap 'Start Adventure' to begin!",
  },
];

interface TutorialScreenProps {
  navigation: NavigationProp;
}

export const TutorialScreen: React.FC<TutorialScreenProps> = ({ navigation }) => {
  const { currentUser } = useReadChampStore();
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    speakText(STEPS[currentStep].narration, 0.8, 1.15);
    return () => stopSpeech();
  }, [currentStep]);

  const finishTutorial = () => {
    try {
      localStorage.setItem('hasSeenTutorial', 'true');
    } catch {
      // ignore
    }
    stopSpeech();
    if (currentUser?.role === 'teacher') {
      navigation.replace('TeacherTabs');
    } else if (currentUser?.role === 'student') {
      navigation.replace('MainTabs');
    } else {
      navigation.replace('Welcome');
    }
  };

  const handleNext = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      finishTutorial();
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  const step = STEPS[currentStep];

  return (
    <div
      className="rc-screen"
      style={{
        backgroundColor: '#EBF5FF',
        justifyContent: 'space-between',
        overflow: 'hidden',
      }}
    >
      {/* Decorative Background Letters & Circles */}
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 0,
        }}
      >
        <span style={{ position: 'absolute', top: '10%', left: '8%', color: '#FF6B6B', fontSize: 38, fontWeight: 900, opacity: 0.25 }}>A</span>
        <span style={{ position: 'absolute', top: '14%', right: '10%', color: '#4D96FF', fontSize: 44, fontWeight: 900, opacity: 0.25 }}>B</span>
        <span style={{ position: 'absolute', top: '38%', left: '6%', color: '#6BCB77', fontSize: 34, fontWeight: 900, opacity: 0.25 }}>C</span>
        <span style={{ position: 'absolute', top: '42%', right: '6%', color: '#FFD93D', fontSize: 42, fontWeight: 900, opacity: 0.25 }}>Z</span>

        <span style={{ position: 'absolute', bottom: '26%', left: '10%', color: '#4D96FF', fontSize: 36, fontWeight: 900, opacity: 0.25 }}>1</span>
        <span style={{ position: 'absolute', bottom: '30%', right: '8%', color: '#FF6B6B', fontSize: 38, fontWeight: 900, opacity: 0.25 }}>2</span>
        <span style={{ position: 'absolute', bottom: '15%', left: '46%', color: '#6BCB77', fontSize: 40, fontWeight: 900, opacity: 0.25 }}>3</span>

        <div style={{ position: 'absolute', top: '22%', right: '24%', width: 20, height: 20, borderRadius: '50%', backgroundColor: '#FFD93D', opacity: 0.4 }} />
        <div style={{ position: 'absolute', top: '30%', left: '20%', width: 35, height: 35, borderRadius: '50%', backgroundColor: '#D8E7FF', opacity: 0.5 }} />
        <div style={{ position: 'absolute', bottom: '38%', left: '28%', width: 25, height: 25, borderRadius: '50%', backgroundColor: '#FFEAEA', opacity: 0.6 }} />
        <div style={{ position: 'absolute', bottom: '20%', right: '28%', width: 30, height: 30, borderRadius: '50%', backgroundColor: '#FFF2B2', opacity: 0.6 }} />
      </div>

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          padding: '22px 20px 0',
          zIndex: 5,
        }}
      >
        {currentStep > 0 ? (
          <button
            type="button"
            onClick={handleBack}
            style={{
              width: 100,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#B5D3F7',
              position: 'relative',
            }}
          >
            <div
              style={{
                height: 42,
                borderRadius: 24,
                backgroundColor: '#FFFFFF',
                border: '2px solid #D0E1FD',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                color: '#1E62D0',
                fontWeight: 900,
                fontSize: 15,
              }}
            >
              <ArrowLeft size={18} />
              <span>Back</span>
            </div>
          </button>
        ) : (
          <div style={{ width: 100 }} />
        )}

        {currentStep < STEPS.length - 1 ? (
          <button
            type="button"
            onClick={finishTutorial}
            style={{
              width: 100,
              height: 48,
              borderRadius: 24,
              backgroundColor: '#FFCCCC',
              position: 'relative',
            }}
          >
            <div
              style={{
                height: 42,
                borderRadius: 24,
                backgroundColor: '#FFEAEA',
                border: '2px solid #FFD1D1',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                color: '#FF5E5E',
                fontWeight: 900,
                fontSize: 15,
              }}
            >
              <span>Skip</span>
              <Play size={14} fill="#FF5E5E" />
            </div>
          </button>
        ) : (
          <div style={{ width: 100 }} />
        )}
      </div>

      {/* Mascot & Content */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '10px 24px',
          zIndex: 5,
        }}
      >
        <div
          style={{
            position: 'relative',
            width: 280,
            height: 260,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: 8,
          }}
        >
          <div
            style={{
              position: 'absolute',
              width: 240,
              height: 240,
              borderRadius: '50%',
              backgroundColor: '#FFF2B2',
              opacity: 0.7,
            }}
          />
          <div
            style={{
              position: 'absolute',
              width: 268,
              height: 268,
              borderRadius: '50%',
              border: '2.5px dashed rgba(255,255,255,0.7)',
            }}
          />
          <img
            src={step.image}
            alt="Champ the Reading Buddy"
            style={{
              width: 250,
              height: 250,
              objectFit: 'contain',
              position: 'relative',
              zIndex: 2,
            }}
          />
        </div>

        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <h1
            style={{
              fontSize: 36,
              fontWeight: 900,
              color: '#1E62D0',
              margin: '0 0 8px',
              letterSpacing: 0.4,
            }}
          >
            {step.title}
          </h1>
          <p
            style={{
              fontSize: 18,
              color: '#4B5563',
              lineHeight: '26px',
              fontWeight: 800,
              margin: 0,
            }}
          >
            {step.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => speakText(step.narration, 0.8, 1.15)}
          style={{
            width: 220,
            height: 52,
            borderRadius: 26,
            backgroundColor: '#9EC5FE',
            display: 'flex',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              width: '100%',
              height: 46,
              borderRadius: 26,
              backgroundColor: '#FFFFFF',
              border: '2px solid #4D96FF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              color: '#1E62D0',
              fontSize: 15,
              fontWeight: 900,
            }}
          >
            <Volume2 size={20} />
            <span>Hear Champ speak!</span>
          </div>
        </button>
      </div>

      {/* Footer */}
      <div
        style={{
          paddingBottom: 34,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          zIndex: 5,
        }}
      >
        <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
          {STEPS.map((_, index) => (
            <div
              key={index}
              style={{
                height: 10,
                borderRadius: 5,
                width: currentStep === index ? 28 : 10,
                backgroundColor: currentStep === index ? '#FF6B6B' : '#D0D5DD',
                transition: 'width 0.2s ease',
              }}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={handleNext}
          style={{
            width: '78%',
            height: 60,
            borderRadius: 30,
            backgroundColor: '#E04A4A',
            display: 'flex',
            alignItems: 'flex-start',
          }}
        >
          <div
            style={{
              width: '100%',
              height: 54,
              borderRadius: 30,
              backgroundColor: '#FF6B6B',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              color: '#FFFFFF',
              fontSize: 22,
              fontWeight: 900,
            }}
          >
            <span>{currentStep === STEPS.length - 1 ? 'Start Adventure!' : 'Next'}</span>
            {currentStep === STEPS.length - 1 ? <Rocket size={22} /> : <ArrowRight size={22} />}
          </div>
        </button>
      </div>
    </div>
  );
};

export default TutorialScreen;
