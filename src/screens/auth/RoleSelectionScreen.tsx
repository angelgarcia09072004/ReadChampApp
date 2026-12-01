import React from 'react';
import { ChevronRight, GraduationCap, User } from 'lucide-react';
import { NavigationProp } from '../../types';

interface RoleSelectionScreenProps {
  navigation: NavigationProp;
}

interface RoleCardProps {
  icon: React.ReactNode;
  title: string;
  description: string;
  accentColor: string;
  onPress: () => void;
}

const RoleCard: React.FC<RoleCardProps> = ({
  icon,
  title,
  description,
  accentColor,
  onPress,
}) => (
  <button
    type="button"
    onClick={onPress}
    style={{
      backgroundColor: '#FFFFFF',
      display: 'flex',
      alignItems: 'center',
      padding: 24,
      borderRadius: 24,
      border: `1.5px solid ${accentColor}30`,
      boxShadow: '0 10px 25px rgba(0, 0, 0, 0.05)',
      width: '100%',
      textAlign: 'left',
    }}
  >
    <div
      style={{
        width: 56,
        height: 56,
        borderRadius: 18,
        backgroundColor: `${accentColor}15`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: accentColor,
      }}
    >
      {icon}
    </div>

    <div style={{ flex: 1, marginLeft: 20 }}>
      <div style={{ fontSize: 20, fontWeight: 800, color: '#455A64', marginBottom: 4 }}>
        {title}
      </div>
      <div style={{ fontSize: 12, color: '#90A4AE', fontWeight: 700 }}>{description}</div>
    </div>

    <ChevronRight size={20} color="#CFD8DC" />
  </button>
);

export const RoleSelectionScreen: React.FC<RoleSelectionScreenProps> = ({ navigation }) => {
  return (
    <div
      className="rc-screen rc-pastel-bg"
      style={{
        justifyContent: 'center',
        padding: '24px 30px',
      }}
    >
      <div style={{ marginBottom: 44, textAlign: 'center' }}>
        <h1
          style={{
            fontSize: 34,
            fontWeight: 900,
            color: '#263238',
            letterSpacing: -0.5,
            margin: '0 0 8px',
          }}
        >
          Join the Team!
        </h1>
        <p style={{ fontSize: 16, color: '#78909C', fontWeight: 600, margin: 0 }}>
          Choose your role to sign up
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <RoleCard
          icon={<GraduationCap size={28} />}
          title="Student"
          description="I am ready to learn and play"
          accentColor="#1CB0F6"
          onPress={() => navigation.navigate('Login', { initialRole: 'student' })}
        />
        <RoleCard
          icon={<User size={28} />}
          title="Teacher"
          description="I want to manage my classroom"
          accentColor="#FFA000"
          onPress={() => navigation.navigate('Login', { initialRole: 'teacher' })}
        />
      </div>

      <button
        type="button"
        onClick={() => navigation.goBack()}
        style={{
          marginTop: 56,
          alignSelf: 'center',
          padding: '10px 20px',
          fontSize: 13,
          fontWeight: 900,
          color: '#B0BEC5',
          letterSpacing: 2,
        }}
      >
        GO BACK
      </button>
    </div>
  );
};

export default RoleSelectionScreen;
