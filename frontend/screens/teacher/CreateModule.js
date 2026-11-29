import React, { useRef, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  StatusBar,
  Platform,
  Animated,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { collection, doc, setDoc, onSnapshot } from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

const MATCHY_SUBMODULES = [
  { id: 'LetterRecognition', title: 'Letter Recognition', subtitle: 'Uppercase & lowercase matching', icon: 'text-outline', accent: '#0288D1', bg: '#E1F5FE' },
  { id: 'PictureMatching', title: 'Picture Matching', subtitle: 'Match images to word pairs', icon: 'images-outline', accent: '#388E3C', bg: '#E8F5E9' },
  { id: 'WordMatching', title: 'Word Matching', subtitle: 'Connect words that belong together', icon: 'git-compare-outline', accent: '#C2185B', bg: '#FCE4EC' },
  { id: 'NumberWordMatching', title: 'Number + Word Matching', subtitle: 'Bridge numbers with written words', icon: 'calculator-outline', accent: '#E65100', bg: '#FFF3E0' },
  { id: 'SoundMatching', title: 'Sound Matching', subtitle: 'Listen carefully and match sounds', icon: 'ear-outline', accent: '#7B1FA2', bg: '#F3E5F5' },
];

const ActivityCard = ({ tag, title, subtitle, icon, colors, accent, isDark = false, onPress, badgeText }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const onPressIn = () =>
    Animated.spring(scale, { toValue: 0.96, useNativeDriver: true, speed: 50 }).start();
  const onPressOut = () =>
    Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 50 }).start();

  return (
    <Animated.View style={{ transform: [{ scale }], marginBottom: 14 }}>
      <TouchableOpacity
        activeOpacity={1}
        onPress={onPress}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        <LinearGradient
          colors={colors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.card, isDark && styles.storyCard]}
        >
          <View style={styles.topRow}>
            <View style={[styles.tag, { backgroundColor: isDark ? 'rgba(255,213,79,0.2)' : 'rgba(255,255,255,0.5)' }]}>
              <Text style={[styles.tagText, { color: isDark ? '#FFD54F' : accent }]}>{tag}</Text>
            </View>
            {!!badgeText && (
              <Text style={[styles.badgeHint, isDark && { color: '#FFD54F' }]}>{badgeText}</Text>
            )}
          </View>

          <View style={styles.cardBody}>
            <View style={[styles.iconCircle, { backgroundColor: isDark ? 'rgba(255,213,79,0.15)' : 'rgba(255,255,255,0.65)' }]}>
              <Ionicons name={icon} size={30} color={isDark ? '#FFD54F' : accent} />
            </View>

            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, isDark && { color: '#FFFFFF' }]}>{title}</Text>
              <Text style={[styles.cardSub, isDark && { color: 'rgba(255,255,255,0.72)' }]}>{subtitle}</Text>
            </View>

            <View style={[styles.arrow, { backgroundColor: isDark ? 'rgba(255,213,79,0.2)' : 'rgba(255,255,255,0.65)' }]}>
              <Ionicons name="chevron-forward" size={18} color={isDark ? '#FFD54F' : accent} />
            </View>
          </View>
        </LinearGradient>
      </TouchableOpacity>
    </Animated.View>
  );
};

const CreateModule = ({ route, navigation }) => {
  const { roomName = 'ROOM 1', teacherId = null } = route.params ?? {};

  // null = show Levels List first; number = show Activities for that specific Level
  const [openedLevel, setOpenedLevel] = useState(null);
  const [levelsList, setLevelsList] = useState([1, 2, 3]);
  const [publishedLevels, setPublishedLevels] = useState([1]);
  const [practiceExpanded, setPracticeExpanded] = useState(true);

  const cleanRoom = roomName.replace(/[^a-z0-9]/gi, '_');

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'published_levels'), (snapshot) => {
      const active = [1];
      const all = [1, 2, 3];

      snapshot.docs.forEach((d) => {
        const item = d.data();
        const matchesTeacher = !item.teacherId || !teacherId || item.teacherId === teacherId;
        if (item.roomName === roomName && matchesTeacher) {
          const lvl = Number(item.level);
          all.push(lvl);
          if (item.isPublished) active.push(lvl);
        }
      });

      setLevelsList([...new Set(all)].sort((a, b) => a - b));
      setPublishedLevels([...new Set(active)]);
    });
    return () => unsub();
  }, [roomName, teacherId]);

  const handleAddLevel = async () => {
    const nextLvl = (levelsList[levelsList.length - 1] || 0) + 1;
    try {
      await setDoc(doc(db, 'published_levels', `${cleanRoom}_level_${nextLvl}`), {
        roomName,
        level: nextLvl,
        teacherId: teacherId || null,
        isPublished: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      setLevelsList(prev => [...new Set([...prev, nextLvl])].sort((a, b) => a - b));
    } catch (e) {
      Alert.alert("Error", "Could not add level.");
    }
  };

  const handleTogglePublish = async (levelNum) => {
    if (levelNum === 1) {
      Alert.alert("Built-in Guide", "Level 1 is always published by default.");
      return;
    }
    const currentlyLive = publishedLevels.includes(levelNum);
    const nextState = !currentlyLive;
    try {
      await setDoc(doc(db, 'published_levels', `${cleanRoom}_level_${levelNum}`), {
        roomName,
        level: levelNum,
        teacherId: teacherId || null,
        isPublished: nextState,
        updatedAt: new Date().toISOString(),
      });
      Alert.alert(
        nextState ? `Level ${levelNum} Published! 🚀` : `Level ${levelNum} Locked 🔒`,
        nextState
          ? `Level ${levelNum} is now unlocked on Student Maps in ${roomName}.`
          : `Level ${levelNum} is now locked from students.`
      );
    } catch (e) {
      Alert.alert("Error", "Could not update level status.");
    }
  };

  const handleBack = () => {
    if (openedLevel !== null) {
      setOpenedLevel(null); // Return to Levels List
    } else {
      navigation.goBack();
    }
  };

  const isOpenedLevelLive = openedLevel !== null && publishedLevels.includes(openedLevel);

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />

      <SafeAreaView style={styles.safeArea}>
        {/* HEADER */}
        <View style={styles.header}>
          <TouchableOpacity onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerSub}>
              {openedLevel !== null ? `${roomName} • LEVEL ${openedLevel}` : roomName}
            </Text>
            <Text style={styles.headerTitle}>
              {openedLevel !== null ? `Level ${openedLevel} Activities` : 'Select a Level'}
            </Text>
          </View>
          <View style={{ width: 45 }} />
        </View>

        {/* VIEW 1: LEVELS LIST (Separate from Reading Activities!) */}
        {openedLevel === null ? (
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <View style={styles.sectionLabel}>
              <View style={styles.sectionDot} />
              <Text style={styles.sectionText}>LEVELS IN {roomName}</Text>
            </View>

            {levelsList.map((lvl) => {
              const isLive = publishedLevels.includes(lvl);
              return (
                <TouchableOpacity
                  key={lvl}
                  style={styles.levelRowCard}
                  activeOpacity={0.85}
                  onPress={() => setOpenedLevel(lvl)}
                >
                  <View style={[styles.levelBadgeCircle, isLive ? styles.levelBadgeLive : styles.levelBadgeLocked]}>
                    <Text style={styles.levelBadgeNum}>{lvl}</Text>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.levelRowTitle}>Level {lvl}</Text>
                    <Text style={[styles.levelRowStatus, { color: isLive ? '#2E7D32' : '#E65100' }]}>
                      {isLive ? 'LIVE ON STUDENT MAP 🟢' : 'LOCKED FROM STUDENTS 🔒'}
                    </Text>
                  </View>

                  <Ionicons name="chevron-forward-circle" size={26} color={COLORS.primary} />
                </TouchableOpacity>
              );
            })}

            {/* (+) ADD LEVEL BUTTON AT THE BOTTOM OF EXISTING LIST */}
            <TouchableOpacity style={styles.addLevelBtn} onPress={handleAddLevel}>
              <Ionicons name="add-circle" size={22} color={COLORS.primary} />
              <Text style={styles.addLevelBtnText}>(+) Add Level</Text>
            </TouchableOpacity>

            <View style={{ height: 40 }} />
          </ScrollView>
        ) : (
          /* VIEW 2: READING ACTIVITIES FOR ONLY THE SELECTED LEVEL */
          <>
            <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
              <View style={styles.sectionLabel}>
                <View style={styles.sectionDot} />
                <Text style={styles.sectionText}>LEVEL {openedLevel} ACTIVITIES (Q{openedLevel})</Text>
              </View>

              {/* 1. PRACTICE - MATCHY-MATCHY GAME */}
              <ActivityCard
                tag="1. PRACTICE"
                title="Matchy-Matchy Game"
                subtitle={`Letter, Picture, Word, Number & Sound matching for Level ${openedLevel}`}
                icon="game-controller-outline"
                colors={['#B3E5FC', '#81D4FA']}
                accent="#0288D1"
                badgeText={practiceExpanded ? 'Tap to hide' : 'Tap to expand'}
                onPress={() => setPracticeExpanded(v => !v)}
              />

              {practiceExpanded && (
                <View style={styles.subListWrap}>
                  {MATCHY_SUBMODULES.map((sub) => (
                    <TouchableOpacity
                      key={sub.id}
                      style={[styles.subCard, { backgroundColor: sub.bg }]}
                      onPress={() => navigation.navigate(sub.id, {
                        roomName,
                        levelId: openedLevel,
                        teacherId,
                      })}
                    >
                      <View style={styles.subIconBox}>
                        <Ionicons name={sub.icon} size={20} color={sub.accent} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.subTitle}>{sub.title}</Text>
                        <Text style={styles.subDesc}>{sub.subtitle}</Text>
                      </View>
                      <Ionicons name="chevron-forward" size={18} color={sub.accent} />
                    </TouchableOpacity>
                  ))}
                </View>
              )}

              {/* 2. PRACTICE READING - READING EXERCISES */}
              <ActivityCard
                tag="2. PRACTICE READING"
                title="Practice Reading"
                subtitle={`Level ${openedLevel} story pages, sentences & vocabulary`}
                icon="book-outline"
                colors={['#C8E6C9', '#A5D6A7']}
                accent="#2E7D32"
                onPress={() => navigation.navigate('Storytelling', {
                  roomName,
                  levelId: openedLevel,
                  teacherId,
                  mode: 'reading',
                })}
              />

              {/* 3. START QUIZ - STORYTELLING ACTIVITY */}
              <ActivityCard
                tag="3. START QUIZ"
                title={`Start Quiz (Q${openedLevel})`}
                subtitle={`Level ${openedLevel} storytelling quiz & read-aloud`}
                icon="trophy-outline"
                colors={['#37474F', '#263238']}
                accent="#FFD54F"
                isDark
                onPress={() => navigation.navigate('Storytelling', {
                  roomName,
                  levelId: openedLevel,
                  teacherId,
                  mode: 'quiz',
                })}
              />

              <View style={{ height: 110 }} />
            </ScrollView>

            {/* Bottom Publish / Lock Level Bar */}
            <View style={styles.bottomBar}>
              <TouchableOpacity style={styles.publishBtn} onPress={() => handleTogglePublish(openedLevel)}>
                <LinearGradient
                  colors={isOpenedLevelLive ? ['#FF5252', '#D32F2F'] : ['#0288D1', '#01579B']}
                  style={styles.publishGrad}
                >
                  <Ionicons
                    name={isOpenedLevelLive ? "lock-closed" : "rocket"}
                    size={20}
                    color="white"
                    style={{ marginRight: 8 }}
                  />
                  <Text style={styles.publishBtnText}>
                    {isOpenedLevelLive
                      ? `LOCK LEVEL ${openedLevel} FROM CLASS`
                      : `PUBLISH LEVEL ${openedLevel} TO CLASS 🚀`
                    }
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </>
        )}
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14, alignItems: 'center' },
  backBtn: { backgroundColor: 'white', padding: 10, borderRadius: 15, elevation: 4 },
  headerCenter: { alignItems: 'center' },
  headerSub: { fontSize: 11, fontWeight: '700', color: COLORS.muted, letterSpacing: 1.5, textTransform: 'uppercase' },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.text, marginTop: 2 },
  scroll: { paddingHorizontal: 22, paddingTop: 8 },
  sectionLabel: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  sectionDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#4FC3F7' },
  sectionText: { fontSize: 11, fontWeight: '800', color: COLORS.muted, letterSpacing: 2 },

  // Levels List Cards
  levelRowCard: {
    backgroundColor: 'white', borderRadius: 22, padding: 16, marginBottom: 12,
    flexDirection: 'row', alignItems: 'center', gap: 14, elevation: 3,
  },
  levelBadgeCircle: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center' },
  levelBadgeLive: { backgroundColor: '#78C800' },
  levelBadgeLocked: { backgroundColor: '#90A4AE' },
  levelBadgeNum: { color: 'white', fontSize: 20, fontWeight: '900' },
  levelRowTitle: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  levelRowStatus: { fontSize: 10, fontWeight: '900', marginTop: 3 },
  addLevelBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: 'white', borderRadius: 20, paddingVertical: 16, marginTop: 6,
    borderWidth: 2, borderColor: COLORS.primary, borderStyle: 'dashed', elevation: 2,
  },
  addLevelBtnText: { fontSize: 15, fontWeight: '900', color: COLORS.primary },

  // Activity Cards
  card: {
    borderRadius: 24, padding: 18, elevation: 4,
    shadowColor: '#000', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.08, shadowRadius: 8,
  },
  storyCard: { borderRadius: 26, padding: 20, elevation: 8, shadowColor: '#263238', shadowOpacity: 0.25, shadowRadius: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  tag: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 20 },
  tagText: { fontSize: 10, fontWeight: '900', letterSpacing: 1.2 },
  badgeHint: { fontSize: 10, fontWeight: '800', color: '#0277BD' },
  cardBody: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  iconCircle: { width: 54, height: 54, borderRadius: 18, justifyContent: 'center', alignItems: 'center' },
  cardText: { flex: 1 },
  cardTitle: { fontSize: 17, fontWeight: '900', color: '#263238', marginBottom: 3 },
  cardSub: { fontSize: 12, color: '#546E7A', fontWeight: '600', lineHeight: 16 },
  arrow: { width: 34, height: 34, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },

  subListWrap: { backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 20, padding: 10, marginTop: -6, marginBottom: 16, gap: 8 },
  subCard: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 16, gap: 12 },
  subIconBox: { width: 38, height: 38, borderRadius: 12, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center' },
  subTitle: { fontSize: 14, fontWeight: '900', color: '#263238' },
  subDesc: { fontSize: 11, fontWeight: '600', color: '#607D8B' },

  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 14, elevation: 12 },
  publishBtn: { borderRadius: 18, overflow: 'hidden' },
  publishGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  publishBtnText: { color: 'white', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
});

export default CreateModule;