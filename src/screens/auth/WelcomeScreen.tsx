import React from 'react';
import { NavigationProp } from '../../types';
import { COLORS } from '../../theme';
import GameButton from '../../components/GameButton';

interface WelcomeScreenProps {
  navigation: NavigationProp;
}

export const WelcomeScreen: React.FC<WelcomeScreenProps> = ({ navigation }) => {
  return (
    <div
      className="rc-screen rc-pastel-bg"
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px 25px',
      }}
    >
      <div
        className="rc-float-anim"
        style={{
          height: 310,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <img
          src="/assets/mascot.png"
          alt="ReadChamp Mascot"
          style={{ width: 300, height: 300, objectFit: 'contain' }}
        />
      </div>

      <div style={{ textAlign: 'center', marginTop: -10, marginBottom: 36 }}>
        <h1
          style={{
            fontSize: 46,
            fontWeight: 900,
            color: COLORS.primary,
            margin: '0 0 6px',
          }}
        >
          ReadChamp
        </h1>
        <p
          style={{
            fontSize: 18,
            color: '#607D8B',
            fontWeight: 700,
            margin: 0,
            padding: '0 16px',
          }}
        >
          Ready to be a reading champion? 🏆
        </p>
      </div>

      <div style={{ width: '100%', padding: '0 10px' }}>
        <GameButton
          title="BE A CHAMP!"
          color={COLORS.primary}
          onPress={() => navigation.navigate('Login')}
        />
        <button
          type="button"
          onClick={() => navigation.navigate('RoleSelection')}
          style={{
            display: 'block',
            width: '100%',
            marginTop: 12,
            padding: '10px 0',
            textAlign: 'center',
            color: '#607D8B',
            fontWeight: 800,
            fontSize: 13,
          }}
        >
          Choose Role First →
        </button>
      </div>
    </div>
  );
};

export default WelcomeScreen;
