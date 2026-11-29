import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Dimensions, StatusBar, Platform, Animated, SafeAreaView, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Icon } from 'react-native-elements';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { doc, collection, onSnapshot } from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';

const { width } = Dimensions.get('window');

const LevelNode = ({ level, isLocked, onPress, style, isLeft, isRight }) => {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isLocked) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(floatAnim, { toValue: -6, duration: 2000, useNativeDriver: true }),
          Animated.timing(floatAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [isLocked]);

  return (
    <View style={[styles.nodeWrapper, style]}>
      <View style={[styles.pathDotted, isLeft && styles.pathTurnLeft, isRight && styles.pathTurnRight]} />

      <Animated.View style={{ transform: [{ translateY: isLocked ? 0 : floatAnim }] }}>
        <View style={[styles.glowEffect, isLocked && { backgroundColor: 'transparent' }]}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onPress}
            style={[
              styles.mainCircle,
              isLocked && { backgroundColor: '#CFD8DC', borderBottomColor: '#90A4AE' }
            ]}
          >
            <View style={[styles.innerGlass, isLocked && { backgroundColor: '#ECEFF1' }]}>
              {isLocked ? (
                <Ionicons name="lock-closed" size={30} color="#90A4AE" />
              ) : (
                <Text style={styles.levelNumText}>{level}</Text>
              )}
            </View>
          </TouchableOpacity>
        </View>

        {!isLocked && (
          <>
            <View style={[styles.orbitBadge, { top: 10, left: -5, backgroundColor: '#4FC3F7' }]}>
              <Icon name="mic" size={15} color="white" />
            </View>
            <View style={[styles.orbitBadge, { bottom: 10, left: -5, backgroundColor: '#81C784' }]}>
              <Icon name="volume-up" size={15} color="white" />
            </View>
            <View style={[styles.orbitBadge, { top: 10, right: -5, backgroundColor: '#FFD54F' }]}>
              <Icon name="content-cut" size={15} color="white" />
            </View>
            <View style={[styles.orbitBadge, { bottom: 10, right: -5, backgroundColor: '#FF8A65' }]}>
              <Icon name="edit" size={15} color="white" />
            </View>
          </>
        )}
      </Animated.View>

      <View style={[styles.levelPill, isLocked && { borderColor: '#CFD8DC' }]}>
        <Text style={[styles.levelPillText, isLocked && { color: '#90A4AE' }]}>
          {isLocked ? `LOCKED 🔒` : `LEVEL ${level}`}
        </Text>
      </View>
    </View>
  );
};

const StudentHome = ({ navigation }) => {
  const [user, setUser] = useState({ name: 'CHAMPION', points: 0, roomName: 'Unassigned', teacherId: null });
  const [levelsList, setLevelsList] = useState([1, 2, 3]);
  const [unlockedLevels, setUnlockedLevels] = useState([1]);

  useEffect(() => {
    let unsubUser = () => {};
    let unsubLevels = () => {};

    const syncStudent = async () => {
      try {
        const stored = await AsyncStorage.getItem('user');
        if (!stored) return;
        const localUser = JSON.parse(stored);
        const docId = localUser.docId || localUser.email?.replace(/[^a-z0-9]/g, '_');

        unsubUser = onSnapshot(doc(db, 'users', docId), (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data.role === 'teacher') {
              navigation.replace('TeacherTabs');
              return;
            }

            const currentRoom = data.room && data.room !== 'Unassigned' ? data.room : 'ROOM 1';
            const studentTeacherId = data.teacherId || null;
            const studentCompleted = Array.isArray(data.completedLevels) ? data.completedLevels : [];
            const studentPersonalUnlocked = Array.isArray(data.unlockedLevels) ? data.unlockedLevels : [1];

            setUser({
              name: data.name || data.email?.split('@')[0] || 'CHAMPION',
              points: data.points || 0,
              roomName: data.room || 'Unassigned',
              teacherId: studentTeacherId,
            });

            unsubLevels();
            unsubLevels = onSnapshot(collection(db, 'published_levels'), (snapshot) => {
              const active = [1]; // Level 1 is always unlocked
              const allLevels = [1, 2, 3];

              snapshot.docs.forEach((docItem) => {
                const item = docItem.data();
                const matchesTeacher = !item.teacherId || !studentTeacherId || item.teacherId === studentTeacherId;
                if (item.roomName === currentRoom && matchesTeacher) {
                  const lvlNum = Number(item.level);
                  allLevels.push(lvlNum);

                  // Level N (>1) unlocks ONLY if teacher published it AND student unlocked/cleared previous level
                  const studentReached =
                    studentPersonalUnlocked.includes(lvlNum) ||
                    studentCompleted.includes(lvlNum - 1);

                  if (item.isPublished && studentReached) {
                    active.push(lvlNum);
                  }
                }
              });

              setLevelsList([...new Set(allLevels)].sort((a, b) => a - b));
              setUnlockedLevels([...new Set(active)]);
            });
          }
        });
      } catch (err) {
        console.log("Error syncing student map:", err);
      }
    };

    syncStudent();
    return () => {
      unsubUser();
      unsubLevels();
    };
  }, []);

  const displayName = (user.name || "CHAMPION").toUpperCase();
  const roomName = user.roomName || 'Unassigned';
  const playRoom = roomName !== 'Unassigned' ? roomName : 'ROOM 1';

  const handleLevelPress = (lvl, isLocked) => {
    if (isLocked) {
      Alert.alert(
        "Level Locked 🔒",
        lvl === 1
          ? "Level 1 is ready for you!"
          : `Complete Level ${lvl - 1} and wait for your teacher to publish Level ${lvl}!`
      );
      return;
    }
    navigation.navigate('LessonScreen', { levelId: lvl, roomName: playRoom });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <View style={StyleSheet.absoluteFill}>
        <View style={styles.waterBg} />
        <View style={[styles.islandMass, { left: -100, top: 50, backgroundColor: '#8bbb54', borderRadius: 100 }]} />
        <View style={[styles.islandMass, { right: -150, top: 350, backgroundColor: '#9CCC65', borderRadius: 120 }]} />
        <View style={[styles.islandMass, { left: -80, top: 550, backgroundColor: '#73a040', borderRadius: 150 }]} />
        <View style={[styles.decorRock, { top: 200, left: width * 0.4 }]} />
      </View>

      <SafeAreaView style={styles.headerArea}>
        <View style={styles.bannerOuter}>
          <LinearGradient colors={['#FFEB3B', '#FBC02D']} style={styles.bannerInner}>
            <View style={styles.bannerIconBox}>
              <Text style={styles.starEmoji}>🌟</Text>
            </View>
            <View style={styles.bannerTextContainer}>
              <Text style={styles.bannerHi} numberOfLines={1}>Hello, {displayName}!</Text>
              <Text style={styles.bannerSub}>BE READY ADVENTURER! ({roomName})</Text>
            </View>
            <View style={styles.xpPill}>
              <Icon name="bolt" size={22} color="#FBC02D" />
              <Text style={styles.xpText}>{user.points} XP</Text>
            </View>
          </LinearGradient>
        </View>
      </SafeAreaView>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.mapScroll}>
        {levelsList.map((lvl, index) => {
          const isRight = index % 4 === 1;
          const isLeft = index % 4 === 3;
          const isLocked = !unlockedLevels.includes(lvl);

          return (
            <LevelNode
              key={lvl}
              level={lvl}
              isLocked={isLocked}
              isLeft={isLeft}
              isRight={isRight}
              onPress={() => handleLevelPress(lvl, isLocked)}
              style={{ marginLeft: isRight ? 110 : isLeft ? -110 : 0 }}
            />
          );
        })}
        <View style={styles.footerSpace} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  waterBg: { flex: 1, backgroundColor: '#81D4FA' },
  islandMass: { position: 'absolute', width: width * 0.7, height: 400, opacity: 0.9 },
  decorRock: { position: 'absolute', width: 30, height: 30, backgroundColor: '#B0BEC5', borderRadius: 10, opacity: 0.5 },
  headerArea: { zIndex: 20 },
  bannerOuter: { margin: 20, marginTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 10, elevation: 12 },
  bannerInner: { flexDirection: 'row', padding: 15, borderRadius: 30, alignItems: 'center', borderWidth: 3, borderColor: 'white', borderBottomWidth: 8, borderBottomColor: 'rgba(0,0,0,0.1)' },
  bannerIconBox: { backgroundColor: 'white', padding: 5, borderRadius: 20 },
  starEmoji: { fontSize: 24 },
  bannerTextContainer: { flex: 1, marginLeft: 10 },
  bannerHi: { color: '#5D4037', fontWeight: '900', fontSize: 17 },
  bannerSub: { color: '#795548', fontWeight: 'bold', fontSize: 9 },
  xpPill: { backgroundColor: 'white', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 15, flexDirection: 'row', alignItems: 'center', gap: 4 },
  xpText: { color: '#FBC02D', fontWeight: '900', fontSize: 13 },
  mapScroll: { paddingTop: 20, alignItems: 'center' },
  nodeWrapper: { alignItems: 'center', marginBottom: 80, position: 'relative' },
  pathDotted: { position: 'absolute', top: 60, width: 4, height: 100, backgroundColor: 'rgba(255,255,255,0.5)', borderRadius: 2, zIndex: -1 },
  pathTurnLeft: { transform: [{ rotate: '45deg' }], left: 60 },
  pathTurnRight: { transform: [{ rotate: '-45deg' }], right: 60 },
  glowEffect: { padding: 8, borderRadius: 60, backgroundColor: 'rgba(255,255,255,0.4)', elevation: 10 },
  mainCircle: { width: 85, height: 85, borderRadius: 42.5, backgroundColor: '#78C800', padding: 6, borderBottomWidth: 10, borderBottomColor: '#589000' },
  innerGlass: { flex: 1, borderRadius: 40, backgroundColor: '#A5D6A7', justifyContent: 'center', alignItems: 'center' },
  levelNumText: { fontSize: 34, fontWeight: '900', color: 'white' },
  orbitBadge: { position: 'absolute', width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: 'white', elevation: 5 },
  levelPill: { backgroundColor: 'white', paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15, marginTop: 15, elevation: 4, borderBottomWidth: 3, borderBottomColor: '#ECEFF1' },
  levelPillText: { fontWeight: '900', color: '#388E3C', fontSize: 10 },
  footerSpace: { height: 120 },
});

export default StudentHome;