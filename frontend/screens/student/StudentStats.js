import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView,
  StatusBar, Platform, Animated
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

const buildAllAvailableBadges = (levelsList) => {
  const streakBadges = [
    { id: 'streak_first_game', title: 'First Adventure!', requirement: 'Finish your 1st game', icon: 'rocket-launch', color: '#29B6F6', halo: 'rgba(79, 195, 247, 0.22)' },
    { id: 'streak_3_days', title: '3-Day Flame!', requirement: 'Play 3 days in a row', icon: 'fire', color: '#FF7043', halo: 'rgba(255, 112, 67, 0.22)' },
    { id: 'streak_7_days', title: 'Weekly Champ!', requirement: '7-day learning streak', icon: 'crown', color: '#AB47BC', halo: 'rgba(171, 71, 188, 0.22)' },
  ];

  const levelBadges = [];
  levelsList.forEach((lvl) => {
    levelBadges.push(
      { id: `lvl_${lvl}_explorer`, title: `Level ${lvl} Explorer`, requirement: `Finish Level ${lvl}`, icon: 'compass', color: '#66BB6A', halo: 'rgba(102, 187, 106, 0.22)' },
      { id: `lvl_${lvl}_superstar`, title: `Level ${lvl} Superstar`, requirement: `5 hearts on Level ${lvl}`, icon: 'star-circle', color: '#FFA000', halo: 'rgba(255, 213, 79, 0.28)' }
    );
  });

  return [...streakBadges, ...levelBadges];
};

const formatDateTime = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

const EarnedBadgeTile = ({ badge }) => {
  const floatAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(floatAnim, { toValue: -4, duration: 1600, useNativeDriver: true }),
        Animated.timing(floatAnim, { toValue: 0, duration: 1600, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[styles.badgeTile, styles.badgeTileEarned, { transform: [{ translateY: floatAnim }] }]}>
      <View style={[styles.haloCircle, { backgroundColor: badge.halo, borderColor: `${badge.color}55` }]}>
        <MaterialCommunityIcons name={badge.icon} size={34} color={badge.color} />
        <Text style={styles.sparkleMini}>✨</Text>
      </View>
      <Text style={styles.badgeTitle} numberOfLines={1}>{badge.title}</Text>
      <View style={[styles.earnedPill, { backgroundColor: badge.halo }]}>
        <Text style={[styles.earnedPillText, { color: badge.color }]}>EARNED ✓</Text>
      </View>
    </Animated.View>
  );
};

const LockedBadgeTile = ({ badge }) => {
  const pulseAnim = useRef(new Animated.Value(0.97)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.01, duration: 1800, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0.97, duration: 1800, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  return (
    <Animated.View style={[styles.badgeTile, styles.badgeTileLocked, { transform: [{ scale: pulseAnim }] }]}>
      <View style={styles.haloCircleLocked}>
        <MaterialCommunityIcons name={badge.icon} size={30} color="rgba(120, 144, 156, 0.55)" />
        <View style={styles.lockOverlay}>
          <Ionicons name="lock-closed" size={11} color="white" />
        </View>
      </View>
      <Text style={styles.badgeTitleLocked} numberOfLines={1}>{badge.title}</Text>
      <Text style={styles.badgeReq} numberOfLines={2}>{badge.requirement}</Text>
    </Animated.View>
  );
};

const StudentStats = ({ navigation }) => {
  const [student, setStudent] = useState(null);
  const [levelsList, setLevelsList] = useState([1, 2, 3]);
  const [gameHistory, setGameHistory] = useState([]);
  const [feedbackList, setFeedbackList] = useState([]);

  useEffect(() => {
    let unsubUser = () => {};
    let unsubLevels = () => {};
    let unsubHistory = () => {};
    let unsubFeedback = () => {};

    const init = async () => {
      const stored = await AsyncStorage.getItem('user');
      if (!stored) return;
      const localUser = JSON.parse(stored);
      const docId = localUser.docId || localUser.email?.replace(/[^a-z0-9]/g, '_');
      if (!docId) return;

      unsubUser = onSnapshot(doc(db, 'users', docId), (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (data.role === 'teacher') {
            navigation.replace('TeacherTabs');
            return;
          }
          setStudent({ docId, ...data });

          const currentRoom = data.room && data.room !== 'Unassigned' ? data.room : 'ROOM 1';
          const teacherId = data.teacherId || null;

          unsubLevels();
          unsubLevels = onSnapshot(collection(db, 'published_levels'), (lSnap) => {
            const lvls = [1, 2, 3];
            lSnap.docs.forEach((d) => {
              const item = d.data();
              const matchesTeacher = !item.teacherId || !teacherId || item.teacherId === teacherId;
              if (item.roomName === currentRoom && matchesTeacher) {
                lvls.push(Number(item.level));
              }
            });
            setLevelsList([...new Set(lvls)].sort((a, b) => a - b));
          });
        }
      });

      unsubHistory = onSnapshot(
        query(collection(db, 'game_history'), where('studentDocId', '==', docId)),
        (snap) => {
          const rows = snap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt));
          setGameHistory(rows);
        }
      );

      unsubFeedback = onSnapshot(
        query(collection(db, 'feedbacks'), where('studentDocId', '==', docId)),
        (snap) => {
          const msgs = snap.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .filter(m => m.senderRole !== 'student')
            .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
          setFeedbackList(msgs);
        }
      );
    };

    init();
    return () => {
      unsubUser();
      unsubLevels();
      unsubHistory();
      unsubFeedback();
    };
  }, []);

  const claimedIds = Array.isArray(student?.badges) ? student.badges : [];
  const completedLevels = Array.isArray(student?.completedLevels) ? student.completedLevels : [];

  const allBadges = useMemo(() => buildAllAvailableBadges(levelsList), [levelsList]);
  const earnedBadges = useMemo(() => allBadges.filter(b => claimedIds.includes(b.id)), [allBadges, claimedIds]);
  const lockedBadges = useMemo(() => allBadges.filter(b => !claimedIds.includes(b.id)), [allBadges, claimedIds]);

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          <Text style={styles.pageTitle}>My Stats & Rewards 🌟</Text>
          <Text style={styles.pageSub}>Track your XP, badges, feedback, and adventures!</Text>

          {/* Top Stats Summary */}
          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Ionicons name="bolt" size={28} color="#FBC02D" />
              <Text style={styles.statVal}>{student?.points || 0}</Text>
              <Text style={styles.statLabel}>Total XP</Text>
            </View>
            <View style={styles.statBox}>
              <Ionicons name="flame" size={28} color="#FF7043" />
              <Text style={styles.statVal}>{student?.streak || 0}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>
            <View style={styles.statBox}>
              <Ionicons name="checkmark-done-circle" size={28} color="#4CAF50" />
              <Text style={styles.statVal}>{completedLevels.length}</Text>
              <Text style={styles.statLabel}>Levels Done</Text>
            </View>
          </View>

          {/* TEACHER FEEDBACK SECTION (Retrieved live from Firestore) */}
          <Text style={styles.sectionTitle}>Teacher Feedback 💬</Text>
          {feedbackList.length === 0 ? (
            <View style={styles.emptyFeedbackCard}>
              <Ionicons name="chatbubble-ellipses-outline" size={24} color="#90A4AE" />
              <Text style={styles.emptyFeedbackText}>No feedback from your teacher yet.</Text>
            </View>
          ) : (
            feedbackList.map((fb) => (
              <View key={fb.id} style={styles.feedbackCard}>
                <View style={styles.feedbackTop}>
                  <Text style={styles.feedbackTeacher}>
                    Teacher {fb.teacherName || fb.senderName || 'Teacher'}
                  </Text>
                  <View style={styles.feedbackTagPill}>
                    <Text style={styles.feedbackTagText}>
                      {(fb.statusTag || 'FEEDBACK').toUpperCase()}
                    </Text>
                  </View>
                </View>
                <Text style={styles.feedbackMsg}>{fb.message}</Text>
                <Text style={styles.feedbackTime}>
                  {formatDateTime(fb.updatedAt || fb.createdAt)}{fb.updatedAt ? ' (Updated)' : ''}
                </Text>
              </View>
            ))
          )}

          {/* EARNED BADGES (Transparent / Child-Friendly Game Reward Style) */}
          {earnedBadges.length > 0 && (
            <>
              <Text style={styles.sectionTitle}>My Badges ({earnedBadges.length}) 🏆</Text>
              <View style={styles.badgesGrid}>
                {earnedBadges.map((badge) => (
                  <EarnedBadgeTile key={badge.id} badge={badge} />
                ))}
              </View>
            </>
          )}

          {/* LOCKED / AVAILABLE BADGES */}
          <Text style={styles.sectionTitle}>
            {earnedBadges.length === 0 ? 'Badges to Unlock 🎯' : `More Badges to Unlock (${lockedBadges.length}) 🔒`}
          </Text>
          <View style={styles.badgesGrid}>
            {lockedBadges.map((badge) => (
              <LockedBadgeTile key={badge.id} badge={badge} />
            ))}
          </View>

          {/* GAMEPLAY HISTORY SECTION */}
          <Text style={styles.sectionTitle}>Game History ({gameHistory.length}) 🎮</Text>
          {gameHistory.length === 0 ? (
            <View style={styles.emptyHistoryCard}>
              <Ionicons name="game-controller-outline" size={38} color="#B0BEC5" />
              <Text style={styles.emptyHistoryTitle}>No Games Played Yet</Text>
              <Text style={styles.emptyHistorySub}>
                Play Level 1 on the Home map to record your first adventure here!
              </Text>
            </View>
          ) : (
            gameHistory.map((session) => (
              <View key={session.id} style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={styles.levelChip}>
                    <Text style={styles.levelChipText}>LEVEL {session.levelId}</Text>
                  </View>
                  {session.isNewBest && (
                    <View style={styles.bestBadge}>
                      <Text style={styles.bestBadgeText}>★ NEW BEST!</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.historyDate}>{formatDateTime(session.playedAt)}</Text>

                <View style={styles.historyBottom}>
                  <View style={styles.metricPill}>
                    <Ionicons name="star" size={14} color="#FFA000" />
                    <Text style={styles.metricText}>Score: {session.score}</Text>
                  </View>
                  <View style={[styles.metricPill, { backgroundColor: '#E8F5E9' }]}>
                    <Ionicons name="bolt" size={14} color="#4CAF50" />
                    <Text style={[styles.metricText, { color: '#2E7D32' }]}>+{session.xpEarned} XP</Text>
                  </View>
                </View>
              </View>
            ))
          )}

          <View style={{ height: 50 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 0 },
  scroll: { padding: 22 },
  pageTitle: { fontSize: 26, fontWeight: '900', color: COLORS.text },
  pageSub: { fontSize: 13, fontWeight: '700', color: '#78909C', marginTop: 2, marginBottom: 20 },

  statsRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10, marginBottom: 24 },
  statBox: { flex: 1, backgroundColor: 'rgba(255,255,255,0.9)', borderRadius: 24, padding: 16, alignItems: 'center', elevation: 3 },
  statVal: { fontSize: 22, fontWeight: '900', color: COLORS.text, marginTop: 6 },
  statLabel: { fontSize: 10, fontWeight: '800', color: '#90A4AE', marginTop: 2 },

  sectionTitle: { fontSize: 18, fontWeight: '900', color: '#455A64', marginBottom: 12, marginTop: 8 },

  // Teacher Feedback Cards
  emptyFeedbackCard: { backgroundColor: 'rgba(255,255,255,0.75)', borderRadius: 20, padding: 18, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 18 },
  emptyFeedbackText: { fontSize: 12, fontWeight: '700', color: '#90A4AE' },
  feedbackCard: { backgroundColor: 'white', borderRadius: 22, padding: 18, marginBottom: 12, elevation: 3, borderLeftWidth: 6, borderLeftColor: '#78C800' },
  feedbackTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  feedbackTeacher: { fontSize: 14, fontWeight: '900', color: COLORS.primary },
  feedbackTagPill: { backgroundColor: '#E8F5E9', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  feedbackTagText: { fontSize: 9, fontWeight: '900', color: '#388E3C' },
  feedbackMsg: { fontSize: 13, fontWeight: '600', color: '#546E7A', lineHeight: 19 },
  feedbackTime: { fontSize: 10, fontWeight: '700', color: '#B0BEC5', marginTop: 8 },

  // Transparent Child-Friendly Badges UI
  badgesGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 16 },
  badgeTile: {
    width: '48%',
    borderRadius: 24,
    paddingVertical: 16,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: 14,
  },
  badgeTileEarned: {
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    borderWidth: 2,
    borderColor: 'rgba(255, 213, 79, 0.75)',
  },
  badgeTileLocked: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(144, 164, 174, 0.45)',
    opacity: 0.72,
  },
  haloCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  sparkleMini: { position: 'absolute', top: -2, right: -2, fontSize: 13 },
  haloCircleLocked: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(236, 239, 241, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 10,
    position: 'relative',
  },
  lockOverlay: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#90A4AE',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.9)',
  },
  badgeTitle: { fontSize: 13, fontWeight: '900', color: '#37474F', textAlign: 'center', marginBottom: 6 },
  badgeTitleLocked: { fontSize: 12, fontWeight: '800', color: '#607D8B', textAlign: 'center', marginBottom: 4 },
  badgeReq: { fontSize: 10, fontWeight: '700', color: '#78909C', textAlign: 'center', lineHeight: 14 },
  earnedPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 10 },
  earnedPillText: { fontSize: 9, fontWeight: '900' },

  emptyHistoryCard: { backgroundColor: 'rgba(255,255,255,0.85)', borderRadius: 24, padding: 28, alignItems: 'center' },
  emptyHistoryTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text, marginTop: 10 },
  emptyHistorySub: { fontSize: 12, fontWeight: '600', color: '#90A4AE', textAlign: 'center', marginTop: 4 },

  historyCard: { backgroundColor: 'white', borderRadius: 22, padding: 16, marginBottom: 12, elevation: 3 },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  levelChip: { backgroundColor: '#E1F5FE', paddingHorizontal: 12, paddingVertical: 4, borderRadius: 10 },
  levelChipText: { fontSize: 11, fontWeight: '900', color: '#0288D1' },
  bestBadge: { backgroundColor: '#FFF8E1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  bestBadgeText: { fontSize: 10, fontWeight: '900', color: '#FFA000' },
  historyDate: { fontSize: 11, fontWeight: '700', color: '#78909C', marginBottom: 10 },
  historyBottom: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  metricPill: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FFFDF4', paddingVertical: 8, borderRadius: 12 },
  metricText: { fontSize: 12, fontWeight: '900', color: COLORS.text },
});

export default StudentStats;