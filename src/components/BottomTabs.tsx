import React from 'react';
import { Home, BarChart2, User, LayoutGrid, Users } from 'lucide-react';
import { COLORS } from '../theme';

export type StudentTabKey = 'Home' | 'Stats' | 'Profile';
export type TeacherTabKey = 'Dashboard' | 'Students' | 'Profile';

interface StudentBottomTabsProps {
  activeTab: StudentTabKey;
  onSelect: (tab: StudentTabKey) => void;
}

export const StudentBottomTabs: React.FC<StudentBottomTabsProps> = ({
  activeTab,
  onSelect,
}) => {
  const tabs: { key: StudentTabKey; label: string; Icon: React.ElementType }[] = [
    { key: 'Home', label: 'Home', Icon: Home },
    { key: 'Stats', label: 'Stats', Icon: BarChart2 },
    { key: 'Profile', label: 'Profile', Icon: User },
  ];

  return (
    <nav className="rc-bottom-tabs" aria-label="Student navigation">
      {tabs.map(({ key, label, Icon }) => {
        const active = activeTab === key;
        return (
          <button
            key={key}
            type="button"
            className="rc-tab-btn"
            onClick={() => onSelect(key)}
            style={{ color: active ? COLORS.primary : '#B0BEC5' }}
          >
            <Icon size={22} strokeWidth={2.4} />
            <span className="rc-tab-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
};

interface TeacherBottomTabsProps {
  activeTab: TeacherTabKey;
  onSelect: (tab: TeacherTabKey) => void;
}

export const TeacherBottomTabs: React.FC<TeacherBottomTabsProps> = ({
  activeTab,
  onSelect,
}) => {
  const tabs: { key: TeacherTabKey; label: string; Icon: React.ElementType }[] = [
    { key: 'Dashboard', label: 'Dashboard', Icon: LayoutGrid },
    { key: 'Students', label: 'Students', Icon: Users },
    { key: 'Profile', label: 'Profile', Icon: User },
  ];

  return (
    <nav className="rc-bottom-tabs rc-bottom-tabs-teacher" aria-label="Teacher navigation">
      {tabs.map(({ key, label, Icon }) => {
        const active = activeTab === key;
        return (
          <button
            key={key}
            type="button"
            className="rc-tab-btn"
            onClick={() => onSelect(key)}
            style={{ color: active ? COLORS.primary : '#78909C' }}
          >
            <Icon size={22} strokeWidth={2.4} />
            <span className="rc-tab-label">{label}</span>
          </button>
        );
      })}
    </nav>
  );
};
