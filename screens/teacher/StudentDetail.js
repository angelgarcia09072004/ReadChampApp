import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity,
  StatusBar, Platform, Modal, TextInput, Dimensions, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection, doc, addDoc, updateDoc, deleteDoc, getDocs, onSnapshot, query, where
} from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';
import GameButton from '../../components/GameButton';

const { width } = Dimensions.get('window');

const FEEDBACK_PRESETS = {
  'Active Reader': ["Good Job! Keep It Up!", "You're Awesome!", "Good Effort!", "Your Progress Is Awesome!", "Great Memory!", "Nice Progress!"],
  'Needs Help': ["Speak Louder Next Time!", "Practice More!", "Check Your Letters", "Almost Correct", "Try Again", "You Can Do It!"]
};

const getBadgeDetails = (badgeId) => {
  if (badgeId === 'streak_first_game') return { title: 'First Adventure', icon: 'rocket-launch', color: '#29B6F6', halo: 'rgba(79, 195, 247, 0.22)' };
  if (badgeId === 'streak_3_days') return { title: '3-Day Flame', icon: 'fire', color: '#FF7043', halo: 'rgba(255, 112, 67, 0.22)' };
  if (badgeId === 'streak_7_days') return { title: 'Weekly Champ', icon: 'crown', color: '#AB47BC', halo: 'rgba(171, 71, 188, 0.22)' };
  const expMatch = badgeId.match(/^lvl_(\d+)_explorer$/);
  if (expMatch) return { title: `Level ${expMatch[1]} Explorer`, icon: 'compass', color: '#66BB6A', halo: 'rgba(102, 187, 106, 0.22)' };
  const starMatch = badgeId.match(/^lvl_(\d+)_superstar$/);
  if (starMatch) return { title: `Level ${starMatch[1]} Superstar`, icon: 'star-circle', color: '#FFA000', halo: 'rgba(255, 213, 79, 0.28)' };
  return { title: badgeId, icon: 'trophy-variant', color: '#FFA000', halo: 'rgba(255, 213, 79, 0.25)' };
};

const formatDateTime = (iso) => {
  if (!iso) return '-';
  const d = new Date(iso);
  return `${d.toLocaleDateString()} • ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
};

const StudentDetail = ({ route, navigation }) => {
  const { student: initialStudent } = route.params;
  const studentDocId = initialStudent.docId || initialStudent.id || initialStudent.email?.replace(/[^a-z0-9]/g, '_');

  const [studentData, setStudentData] = useState(initialStudent);
  const [gameHistory, setGameHistory] = useState([]);
  const [feedbackThread, setFeedbackThread] = useState([]);
  const [feedbackModal, setFeedbackModal] = useState(false);
  const [editingFeedbackId, setEditingFeedbackId] = useState(null);
  const [feedbackType, setFeedbackType] = useState('Active Reader');
  const [tempMsg, setTempMsg] = useState('');
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (!studentDocId) return;

    const unsubStudent = onSnapshot(doc(db, 'users', studentDocId), (snap) => {
      if (snap.exists()) setStudentData({ docId: snap.id, ...snap.data() });
    });

    const unsubHistory = onSnapshot(
      query(collection(db, 'game_history'), where('studentDocId', '==', studentDocId)),
      (snap) => {
        const rows = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.playedAt) - new Date(a.playedAt));
        setGameHistory(rows);
      }
    );

    const unsubFeedback = onSnapshot(
      query(collection(db, 'feedbacks'), where('studentDocId', '==', studentDocId)),
      (snap) => {
        const msgs = snap.docs
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a, b) => new Date(b.updatedAt || b.createdAt) - new Date(a.updatedAt || a.createdAt));
        setFeedbackThread(msgs);
      }
    );

    return () => {
      unsubStudent();
      unsubHistory();
      unsubFeedback();
    };
  }, [studentDocId]);

  const handleOpenNewFeedback = () => {
    setEditingFeedbackId(null);
    setFeedbackType('Active Reader');
    setTempMsg('');
    setFeedbackModal(true);
  };

  const handleOpenEditFeedback = (item) => {
    setEditingFeedbackId(item.id);
    setFeedbackType(item.statusTag === 'Needs Help' ? 'Needs Help' : 'Active Reader');
    setTempMsg(item.message || '');
    setFeedbackModal(true);
  };

  const handleSend = async () => {
    const finalMsg = tempMsg.trim() || FEEDBACK_PRESETS[feedbackType][0];
    try {
      const stored = await AsyncStorage.getItem('user');
      const teacher = stored ? JSON.parse(stored) : {};
      const teacherName = teacher.name || 'Teacher';

      if (editingFeedbackId) {
        await updateDoc(doc(db, 'feedbacks', editingFeedbackId), {
          statusTag: feedbackType,
          message: finalMsg,
          updatedAt: new Date().toISOString(),
        });
      } else {
        await addDoc(collection(db, 'feedbacks'), {
          studentDocId,
          studentEmail: studentData.email || '',
          studentName: studentData.name || 'Student',
          teacherId: teacher.teacherId || null,
          teacherName,
          senderRole: 'teacher',
          senderName: teacherName,
          statusTag: feedbackType,
          message: finalMsg,
          createdAt: new Date().toISOString(),
        });
      }

      await updateDoc(doc(db, 'users', studentDocId), {
        feedback: finalMsg,
        feedbackStatus: feedbackType,
        feedbackTeacherName: `Teacher ${teacherName}`,
        feedbackUpdatedAt: new Date().toISOString(),
      });

      setTempMsg('');
      setEditingFeedbackId(null);
      setFeedbackModal(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 1800);
    } catch (e) {
      Alert.alert("Error", "Could not save feedback.");
    }
  };

  // Safely reset ONLY gameplay progress for this specific student (preserves credentials & teacher link)
  const handleResetStudentProgress = () => {
    Alert.alert(
      "Reset Student Progress?",
      `This will reset Total XP, Unlocked Levels (to Level 1), Badges, Streak, Personal Best Scores, and Game History ONLY for ${studentData.email}.\n\nLogin credentials and teacher assignment will NOT be deleted.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Reset Progress",
          style: "destructive",
          onPress: async () => {
            try {
              await updateDoc(doc(db, 'users', studentDocId), {
                points: 0,
                streak: 0,
                lastActivityDate: null,
                unlockedLevels: [1],
                completedLevels: [],
                completedActivitiesCount: 0,
                lastCompletedLevel: null,
                progress: 0,
                badges: [],
                levelBestScores: {},
                levelBestXP: {},
              });

              const histSnap = await getDocs(
                query(collection(db, 'game_history'), where('studentDocId', '==', studentDocId))
              );
              await Promise.all(histSnap.docs.map(d => deleteDoc(doc(db, 'game_history', d.id))));

              Alert.alert("Reset Complete ✓", `${studentData.name || studentData.email} now starts fresh with 0 XP and only Level 1 unlocked.`);
            } catch (e) {
              Alert.alert("Error", "Could not reset student progress.");
            }
          }
        }
      ]
    );
  };

  const badges = Array.isArray(studentData.badges) ? studentData.badges : [];
  const completedLevels = Array.isArray(studentData.completedLevels) ? studentData.completedLevels : [];

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}><Ionicons name="arrow-back" size={24} color={COLORS.text} /></TouchableOpacity>
          <Text style={styles.title}>Student Dashboard</Text>
          <View style={{ width: 45 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={styles.profileCard}>
            <View style={styles.avatarLarge}><Ionicons name="person" size={50} color={COLORS.primary} /></View>
            <Text style={styles.stName}>{(studentData.name || 'STUDENT').toUpperCase()}</Text>
            <Text style={styles.stEmail}>{studentData.email}</Text>
            <View style={styles.chip}>
              <Text style={styles.chipText}>
                {studentData.room || 'Unassigned'} • {completedLevels.length} LEVEL(S) COMPLETED
              </Text>
            </View>
          </View>

          <View style={styles.statsGrid}>
            <View style={styles.statBox}>
              <Ionicons name="star" size={30} color="#FFD700" />
              <Text style={styles.statNumber}>{studentData.points || 0}</Text>
              <Text style={styles.statDesc}>Total XP</Text>
            </View>
            <View style={styles.statBox}>
              <Ionicons name="flame" size={30} color="#FF7043" />
              <Text style={styles.statNumber}>{studentData.streak || 0}</Text>
              <Text style={styles.statDesc}>Day Streak</Text>
            </View>
          </View>

          {/* Badges Earned (Matching Transparent Pastel Design) */}
          <Text style={styles.label}>BADGES EARNED ({badges.length})</Text>
          <View style={styles.badgesRow}>
            {badges.length === 0 ? (
              <Text style={styles.emptyText}>No badges claimed yet.</Text>
            ) : (
              badges.map((badgeId, idx) => {
                const meta = getBadgeDetails(badgeId);
                return (
                  <View key={`${badgeId}-${idx}`} style={[styles.badgeChip, { borderColor: `${meta.color}66` }]}>
                    <View style={[styles.badgeMiniHalo, { backgroundColor: meta.halo }]}>
                      <MaterialCommunityIcons name={meta.icon} size={18} color={meta.color} />
                    </View>
                    <Text style={styles.badgeChipText}>{meta.title}</Text>
                  </View>
                );
              })
            )}
          </View>

          {/* Complete Synchronized Game History */}
          <Text style={styles.label}>GAMEPLAY HISTORY ({gameHistory.length} SESSIONS)</Text>
          {gameHistory.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyText}>No games played yet.</Text>
            </View>
          ) : (
            gameHistory.map((session) => (
              <View key={session.id} style={styles.historyCard}>
                <View style={styles.historyTop}>
                  <View style={styles.levelBadge}>
                    <Text style={styles.levelBadgeText}>LEVEL {session.levelId}</Text>
                  </View>
                  {session.isNewBest && (
                    <View style={styles.bestTag}>
                      <Text style={styles.bestTagText}>★ PERSONAL BEST</Text>
                    </View>
                  )}
                </View>
                <Text style={styles.historyDate}>{formatDateTime(session.playedAt)}</Text>
                <View style={styles.historyMetrics}>
                  <Text style={styles.metricText}>Score: <Text style={styles.metricBold}>{session.score}</Text></Text>
                  <Text style={styles.metricText}>XP Earned: <Text style={[styles.metricBold, { color: '#388E3C' }]}>+{session.xpEarned}</Text></Text>
                </View>
              </View>
            ))
          )}

          <TouchableOpacity style={styles.feedbackBtn} onPress={handleOpenNewFeedback}>
            <Text style={styles.feedbackBtnText}>SEND FEEDBACK</Text>
          </TouchableOpacity>

          <Text style={[styles.label, { marginTop: 24 }]}>FEEDBACK HISTORY ({feedbackThread.length})</Text>
          {feedbackThread.length === 0 ? (
            <Text style={styles.emptyText}>No feedback exchanged yet.</Text>
          ) : (
            feedbackThread.map((item) => {
              const isStudent = item.senderRole === 'student';
              return (
                <View key={item.id} style={[styles.threadCard, { borderLeftColor: isStudent ? '#FF9800' : COLORS.primary }]}>
                  <View style={styles.threadHeader}>
                    <Text style={styles.threadSender}>
                      {isStudent ? `${studentData.name || 'Student'} (Student)` : `Teacher ${item.teacherName || item.senderName}`}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={styles.threadTag}>{(item.statusTag || 'NOTE').toUpperCase()}</Text>
                      {!isStudent && (
                        <TouchableOpacity onPress={() => handleOpenEditFeedback(item)}>
                          <Ionicons name="create-outline" size={16} color={COLORS.primary} />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                  <Text style={styles.threadMsg}>{item.message}</Text>
                </View>
              );
            })
          )}

          {/* Reset Gameplay Progress Button */}
          <TouchableOpacity style={styles.resetBtn} onPress={handleResetStudentProgress}>
            <Ionicons name="refresh-circle-outline" size={18} color="#E53935" />
            <Text style={styles.resetBtnText}>Reset Student Gameplay Progress</Text>
          </TouchableOpacity>

          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>

      <Modal visible={feedbackModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{editingFeedbackId ? 'Edit Feedback' : 'Give Feedback'}</Text>
            <View style={styles.tabRow}>
              <TouchableOpacity style={[styles.tab, feedbackType === 'Active Reader' && { backgroundColor: COLORS.success }]} onPress={() => setFeedbackType('Active Reader')}><Text style={[styles.tabText, feedbackType === 'Active Reader' && { color: 'white' }]}>ACTIVE</Text></TouchableOpacity>
              <TouchableOpacity style={[styles.tab, feedbackType === 'Needs Help' && { backgroundColor: '#FF5252' }]} onPress={() => setFeedbackType('Needs Help')}><Text style={[styles.tabText, feedbackType === 'Needs Help' && { color: 'white' }]}>NEEDS HELP</Text></TouchableOpacity>
            </View>
            <View style={styles.presetGrid}>
              {FEEDBACK_PRESETS[feedbackType].map(p => (
                <TouchableOpacity key={p} style={[styles.phraseBtn, tempMsg === p && { backgroundColor: COLORS.primary }]} onPress={() => setTempMsg(p)}>
                  <Text style={[styles.phraseText, tempMsg === p && { color: 'white' }]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={styles.input} placeholder="Type custom message..." multiline value={tempMsg} onChangeText={setTempMsg} />
            <GameButton title={editingFeedbackId ? "UPDATE FEEDBACK" : "SEND FEEDBACK"} color={COLORS.primary} onPress={handleSend} />
            <TouchableOpacity onPress={() => setFeedbackModal(false)}><Text style={styles.cancelText}>CANCEL</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={showSuccess} transparent animationType="fade">
        <View style={styles.successOverlay}><LinearGradient colors={[COLORS.success, '#8BC34A']} style={styles.successCard}><Ionicons name="checkmark-circle" size={40} color="white" /><Text style={styles.successText}>SAVED SUCCESSFULLY!</Text></LinearGradient></View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, alignItems: 'center' },
  backBtn: { backgroundColor: 'white', padding: 10, borderRadius: 15, elevation: 4 },
  title: { fontSize: 20, fontWeight: '900', color: COLORS.text },
  scroll: { padding: 25 },
  profileCard: { backgroundColor: 'white', borderRadius: 35, padding: 26, alignItems: 'center', elevation: 5, marginBottom: 22 },
  avatarLarge: { width: 92, height: 92, borderRadius: 46, backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center', marginBottom: 12 },
  stName: { fontSize: 20, fontWeight: '900', color: COLORS.text, textAlign: 'center' },
  stEmail: { fontSize: 12, fontWeight: '600', color: '#78909C', marginTop: 2, marginBottom: 10 },
  chip: { backgroundColor: COLORS.primary, paddingHorizontal: 15, paddingVertical: 5, borderRadius: 15 },
  chipText: { color: 'white', fontWeight: 'bold', fontSize: 11 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 22 },
  statBox: { backgroundColor: 'white', width: '48%', padding: 20, borderRadius: 25, alignItems: 'center', elevation: 4 },
  statNumber: { fontSize: 24, fontWeight: '900', color: COLORS.text },
  statDesc: { fontSize: 11, fontWeight: 'bold', color: '#B0BEC5' },
  label: { fontSize: 12, fontWeight: '900', color: '#90A4AE', marginBottom: 12 },
  badgesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 22 },
  badgeChip: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(255,255,255,0.65)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16, borderWidth: 1.5 },
  badgeMiniHalo: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  badgeChipText: { fontSize: 12, fontWeight: '800', color: COLORS.text },
  emptyCard: { backgroundColor: 'white', borderRadius: 18, padding: 18, marginBottom: 20, alignItems: 'center' },
  emptyText: { fontSize: 12, color: '#90A4AE', fontWeight: '600', marginBottom: 14 },

  historyCard: { backgroundColor: 'white', borderRadius: 20, padding: 16, marginBottom: 10, elevation: 3 },
  historyTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  levelBadge: { backgroundColor: '#E1F5FE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  levelBadgeText: { fontSize: 11, fontWeight: '900', color: '#0288D1' },
  bestTag: { backgroundColor: '#FFF8E1', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 10 },
  bestTagText: { fontSize: 10, fontWeight: '900', color: '#FFA000' },
  historyDate: { fontSize: 11, fontWeight: '700', color: '#78909C', marginBottom: 8 },
  historyMetrics: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 8 },
  metricText: { fontSize: 12, fontWeight: '700', color: '#546E7A' },
  metricBold: { fontWeight: '900', color: COLORS.text },

  feedbackBtn: { backgroundColor: COLORS.primary, padding: 18, borderRadius: 20, alignItems: 'center', marginTop: 12 },
  feedbackBtnText: { color: 'white', fontWeight: '900' },
  threadCard: { backgroundColor: 'white', borderRadius: 18, padding: 14, marginBottom: 10, borderLeftWidth: 5, elevation: 2 },
  threadHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  threadSender: { fontSize: 12, fontWeight: '900', color: COLORS.text },
  threadTag: { fontSize: 9, fontWeight: '900', color: '#78909C' },
  threadMsg: { fontSize: 13, fontWeight: '600', color: '#546E7A', lineHeight: 18 },

  resetBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    marginTop: 20, paddingVertical: 14, borderRadius: 16,
    backgroundColor: '#FFF5F5', borderWidth: 1.5, borderColor: '#FFCDD2',
  },
  resetBtnText: { color: '#E53935', fontWeight: '900', fontSize: 13 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 25 },
  modalCard: { backgroundColor: 'white', borderRadius: 35, padding: 25 },
  modalTitle: { fontSize: 22, fontWeight: '900', textAlign: 'center', color: COLORS.text, marginBottom: 15 },
  tabRow: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  tab: { flex: 1, padding: 10, borderRadius: 12, backgroundColor: '#F5F5F5', alignItems: 'center' },
  tabText: { fontWeight: '900', fontSize: 10, color: '#B0BEC5' },
  presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 15 },
  phraseBtn: { backgroundColor: '#F5F5F5', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#ECEFF1' },
  phraseText: { fontSize: 9, fontWeight: 'bold', color: '#78909C' },
  input: { backgroundColor: '#F5F5F5', borderRadius: 15, padding: 12, height: 60, textAlignVertical: 'top', marginBottom: 15 },
  cancelText: { textAlign: 'center', marginTop: 15, fontWeight: '900', color: '#455A64', fontSize: 13 },
  successOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  successCard: { padding: 30, borderRadius: 30, alignItems: 'center', elevation: 10, width: width * 0.8 },
  successText: { color: 'white', fontWeight: '900', marginTop: 10 }
});

export default StudentDetail;