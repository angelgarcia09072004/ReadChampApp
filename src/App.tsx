import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  NavigationProp,
  RouteEntry,
  ScreenName,
  UserAccount,
  UserRole,
} from './types';
import { ReadChampProvider, useReadChampStore } from './services/store';
import {
  StudentBottomTabs,
  StudentTabKey,
  TeacherBottomTabs,
  TeacherTabKey,
} from './components/BottomTabs';

import TutorialScreen from './screens/auth/TutorialScreen';
import WelcomeScreen from './screens/auth/WelcomeScreen';
import RoleSelectionScreen from './screens/auth/RoleSelectionScreen';
import LoginScreen from './screens/auth/LoginScreen';

import StudentHome from './screens/student/StudentHome';
import StudentStats from './screens/student/StudentStats';
import StudentProfile from './screens/student/StudentProfile';
import LessonScreen from './screens/student/LessonScreen';

import TeacherHome from './screens/teacher/TeacherHome';
import TeacherStudents from './screens/teacher/TeacherStudents';
import TeacherProfile from './screens/teacher/TeacherProfile';
import StudentDetail from './screens/teacher/StudentDetail';
import RoomDetail from './screens/teacher/RoomDetail';
import CreateModule from './screens/teacher/CreateModule';
import LetterRecognition from './screens/teacher/LetterRecognition';
import PictureMatching from './screens/teacher/PictureMatching';
import WordMatching from './screens/teacher/WordMatching';
import NumberWordMatching from './screens/teacher/NumberWordMatching';
import SoundMatching from './screens/teacher/SoundMatching';
import Storytelling from './screens/teacher/Storytelling';
import Analytics from './screens/teacher/Analytics';

const AppRouter: React.FC = () => {
  const { currentUser } = useReadChampStore();
  const [stack, setStack] = useState<RouteEntry[]>([{ name: 'Welcome' }]);
  const [studentTab, setStudentTab] = useState<StudentTabKey>('Home');
  const [teacherTab, setTeacherTab] = useState<TeacherTabKey>('Dashboard');

  const currentRoute = stack[stack.length - 1];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [currentRoute.name, studentTab, teacherTab]);

  const navigate = useCallback(
    (name: ScreenName, params?: Record<string, unknown>) => {
      if (name === 'MainTabs') {
        setStudentTab('Home');
      } else if (name === 'TeacherTabs') {
        setTeacherTab('Dashboard');
      }
      setStack((prev) => [...prev, { name, params }]);
    },
    []
  );

  const replace = useCallback(
    (name: ScreenName, params?: Record<string, unknown>) => {
      if (name === 'MainTabs') {
        setStudentTab('Home');
      } else if (name === 'TeacherTabs') {
        setTeacherTab('Dashboard');
      }
      setStack([{ name, params }]);
    },
    []
  );

  const goBack = useCallback(() => {
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const navigation: NavigationProp = useMemo(
    () => ({ navigate, replace, goBack }),
    [navigate, replace, goBack]
  );

  const params = currentRoute.params || {};

  const renderStudentTabs = () => (
    <>
      {studentTab === 'Home' && <StudentHome navigation={navigation} />}
      {studentTab === 'Stats' && <StudentStats />}
      {studentTab === 'Profile' && <StudentProfile navigation={navigation} />}
      <StudentBottomTabs activeTab={studentTab} onSelect={setStudentTab} />
    </>
  );

  const renderTeacherTabs = () => (
    <>
      {teacherTab === 'Dashboard' && <TeacherHome navigation={navigation} />}
      {teacherTab === 'Students' && <TeacherStudents navigation={navigation} />}
      {teacherTab === 'Profile' && <TeacherProfile navigation={navigation} />}
      <TeacherBottomTabs activeTab={teacherTab} onSelect={setTeacherTab} />
    </>
  );

  const renderScreen = () => {
    switch (currentRoute.name) {
      case 'Tutorial':
        return <TutorialScreen navigation={navigation} />;
      case 'Welcome':
        return <WelcomeScreen navigation={navigation} />;
      case 'RoleSelection':
        return <RoleSelectionScreen navigation={navigation} />;
      case 'Login':
        return (
          <LoginScreen
            navigation={navigation}
            initialRole={(params.initialRole as UserRole | undefined) ?? 'student'}
          />
        );
      case 'MainTabs':
        return currentUser?.role === 'teacher' ? renderTeacherTabs() : renderStudentTabs();
      case 'LessonScreen':
        return (
          <LessonScreen
            navigation={navigation}
            levelId={Number(params.levelId) || 1}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
          />
        );
      case 'TeacherTabs':
        return currentUser?.role === 'student' ? renderStudentTabs() : renderTeacherTabs();
      case 'StudentDetail':
        return (
          <StudentDetail
            navigation={navigation}
            student={params.student as UserAccount}
          />
        );
      case 'RoomDetail':
        return (
          <RoomDetail
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            teacherId={(params.teacherId as string | null | undefined) ?? null}
          />
        );
      case 'CreateModule':
        return (
          <CreateModule
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            teacherId={(params.teacherId as string | null | undefined) ?? null}
          />
        );
      case 'LetterRecognition':
        return (
          <LetterRecognition
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            levelId={Number(params.levelId) || 1}
          />
        );
      case 'PictureMatching':
        return (
          <PictureMatching
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            levelId={Number(params.levelId) || 1}
          />
        );
      case 'WordMatching':
        return (
          <WordMatching
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            levelId={Number(params.levelId) || 1}
          />
        );
      case 'NumberWordMatching':
        return (
          <NumberWordMatching
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            levelId={Number(params.levelId) || 1}
          />
        );
      case 'SoundMatching':
        return (
          <SoundMatching
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            levelId={Number(params.levelId) || 1}
          />
        );
      case 'Storytelling':
        return (
          <Storytelling
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            levelId={Number(params.levelId) || 1}
            teacherId={(params.teacherId as string | null | undefined) ?? null}
            mode={(params.mode as 'reading' | 'quiz' | undefined) || 'reading'}
          />
        );
      case 'Analytics':
        return (
          <Analytics
            navigation={navigation}
            roomName={(params.roomName as string | undefined) || 'ROOM 1'}
            students={(params.students as UserAccount[] | undefined) || []}
          />
        );
      default:
        return <WelcomeScreen navigation={navigation} />;
    }
  };

  return <div className="rc-app-shell">{renderScreen()}</div>;
};

export function App() {
  return (
    <ReadChampProvider>
      <AppRouter />
    </ReadChampProvider>
  );
}

export default App;
