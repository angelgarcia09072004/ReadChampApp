import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, StatusBar, Platform, Modal, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { collection, onSnapshot, doc, setDoc, updateDoc } from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

const RoomDetail = ({ route, navigation }) => {
  const { roomName = 'ROOM 1', teacherId: paramTeacherId = null } = route.params ?? {};

  const [teacherId, setTeacherId] = useState(paramTeacherId);
  const [teacherName, setTeacherName] = useState('Teacher');
  const [teacherCode, setTeacherCode] = useState('');
  const [roomStudents, setRoomStudents] = useState([]);
  const [assignableStudents, setAssignableStudents] = useState([]);
  const [assignModal, setAssignModal] = useState(false);

  useEffect(() => {
    let unsubUsers = () => {};

    const init = async () => {
      let activeTeacherId = paramTeacherId;
      const stored = await AsyncStorage.getItem('user');
      if (stored) {
        const u = JSON.parse(stored);
        if (!activeTeacherId) activeTeacherId = u.teacherId || null;
        setTeacherId(activeTeacherId);
        setTeacherName(u.name || 'Teacher');
        setTeacherCode(u.teacherCode || '');
      }

      unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
        const seenEmails = new Set();
        const inThisRoom = [];
        const assignable = [];

        snapshot.docs.forEach((d) => {
          const raw = d.data();
          if (raw.role !== 'student') return;

          const normalizedEmail = (raw.email || d.id).toLowerCase();
          if (seenEmails.has(normalizedEmail)) return;
          seenEmails.add(normalizedEmail);

          const badgesArr = Array.isArray(raw.badges) ? raw.badges : [];
          const completedArr = Array.isArray(raw.completedLevels) ? raw.completedLevels : [];

          const st = {
            id: d.id,
            docId: d.id,
            name: raw.name || normalizedEmail.split('@')[0],
            email: raw.email || normalizedEmail,
            room: raw.room || 'Unassigned',
            teacherId: raw.teacherId || null,
            enrollmentStatus: raw.enrollmentStatus || 'none',
            points: raw.points || 0,
            xp: raw.points || 0,
            streak: raw.streak || 0,
            badges: badgesArr,
            completedLevels: completedArr,
            progress: raw.progress || Math.min(completedArr.length * 20, 100),
            status: (raw.points || 0) >= 50 ? 'Active Reader' : 'Needs Help',
          };

          const isMine = activeTeacherId && st.teacherId === activeTeacherId;
          const isUnassigned = !st.teacherId;

          if (isMine && st.room === roomName) {
            inThisRoom.push(st);
          }
          if (isMine || isUnassigned) {
            assignable.push(st);
          }
        });

        setRoomStudents(inThisRoom);
        setAssignableStudents(assignable);
      });
    };

    init();
    return () => unsubUsers();
  }, [roomName, paramTeacherId]);

  const handleAssignToThisRoom = async (student) => {
    if (!teacherId) return;
    try {
      await updateDoc(doc(db, 'users', student.docId), {
        room: roomName,
        teacherId,
        teacherCode,
        teacherName,
        enrollmentStatus: 'approved',
        pendingTeacherId: null,
        pendingTeacherName: null,
      });

      await setDoc(doc(db, 'student_requests', `${teacherId}_${student.docId}`), {
        teacherId,
        teacherName,
        studentDocId: student.docId,
        status: 'approved',
        assignedRoom: roomName,
        reviewedAt: new Date().toISOString(),
      }, { merge: true });

      setAssignModal(false);
      Alert.alert("Student Added ✓", `${student.name} is now assigned to ${roomName}.`);
    } catch (e) {
      Alert.alert("Error", "Could not assign student to room.");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerSub}>CLASSROOM</Text>
            <Text style={styles.headerTitle}>{roomName}</Text>
          </View>
          <TouchableOpacity style={styles.headerBtn} onPress={() => setAssignModal(true)}>
            <Ionicons name="add" size={24} color={COLORS.primary} />
          </TouchableOpacity>
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={styles.summaryCard}>
            <View>
              <Text style={styles.summaryTitle}>Students in {roomName}</Text>
              <Text style={styles.summarySub}>{roomStudents.length} active student{roomStudents.length !== 1 ? 's' : ''} assigned</Text>
            </View>
            <TouchableOpacity
              style={styles.modulesTopBtn}
              onPress={() => navigation.navigate('CreateModule', { roomName, teacherId })}
            >
              <Ionicons name="layers-outline" size={18} color="white" />
              <Text style={styles.modulesTopBtnText}>Modules</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.sectionHeading}>ASSIGNED STUDENTS</Text>

          {roomStudents.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="people-outline" size={40} color="#B0BEC5" />
              <Text style={styles.emptyTitle}>No Students in {roomName}</Text>
              <Text style={styles.emptySub}>Tap the + button above to add or assign students to this room.</Text>
            </View>
          ) : (
            roomStudents.map((student) => (
              <TouchableOpacity
                key={student.id}
                style={styles.studentCard}
                onPress={() => navigation.navigate('StudentDetail', { student })}
              >
                <View style={styles.avatarCircle}>
                  <Ionicons name="person" size={22} color={COLORS.primary} />
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.studentName}>{student.name}</Text>
                  <View style={styles.pBarBg}>
                    <View style={[styles.pBarFill, { width: `${Math.min(student.progress, 100)}%` }]} />
                  </View>
                  <Text style={styles.studentMeta}>{student.room} • {student.xp} XP</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color="#B0BEC5" />
              </TouchableOpacity>
            ))
          )}

          <View style={{ height: 110 }} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity
            style={styles.modulesBtn}
            onPress={() => navigation.navigate('CreateModule', { roomName, teacherId })}
          >
            <LinearGradient colors={['#0288D1', '#01579B']} style={styles.modulesGrad}>
              <Ionicons name="layers-outline" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={styles.modulesBtnText}>OPEN MODULES & LEVELS</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>

      <Modal visible={assignModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Student to {roomName}</Text>
            <ScrollView style={{ maxHeight: 280 }}>
              {assignableStudents.length === 0 ? (
                <Text style={{ color: '#90A4AE', textAlign: 'center', paddingVertical: 20 }}>
                  No available student accounts found.
                </Text>
              ) : (
                assignableStudents.map((st) => (
                  <TouchableOpacity
                    key={st.docId}
                    style={styles.pickRow}
                    onPress={() => handleAssignToThisRoom(st)}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pickName}>{st.name}</Text>
                      <Text style={styles.pickRoom}>{st.email} • {st.teacherId ? st.room : 'Unassigned'}</Text>
                    </View>
                    <Ionicons name="add-circle" size={24} color={COLORS.success} />
                  </TouchableOpacity>
                ))
              )}
            </ScrollView>
            <TouchableOpacity onPress={() => setAssignModal(false)}>
              <Text style={styles.cancelLink}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 5 : 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  headerBtn: { backgroundColor: 'white', padding: 10, borderRadius: 15, elevation: 3 },
  headerCenter: { alignItems: 'center' },
  headerSub: { fontSize: 10, fontWeight: '800', color: COLORS.muted, letterSpacing: 1.5 },
  headerTitle: { fontSize: 20, fontWeight: '900', color: COLORS.text, marginTop: 2 },
  scroll: { padding: 20 },
  summaryCard: { backgroundColor: 'white', borderRadius: 24, padding: 18, elevation: 4, marginBottom: 20, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  summaryTitle: { fontSize: 17, fontWeight: '900', color: COLORS.text },
  summarySub: { fontSize: 12, fontWeight: '600', color: COLORS.muted, marginTop: 2 },
  modulesTopBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14 },
  modulesTopBtnText: { color: 'white', fontWeight: '900', fontSize: 12 },
  sectionHeading: { fontSize: 11, fontWeight: '900', color: COLORS.muted, letterSpacing: 1.2, marginBottom: 12 },
  emptyCard: { backgroundColor: 'white', borderRadius: 24, padding: 30, alignItems: 'center', elevation: 2 },
  emptyTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text, marginTop: 10 },
  emptySub: { fontSize: 12, color: COLORS.muted, textAlign: 'center', marginTop: 4 },
  studentCard: { backgroundColor: 'white', borderRadius: 22, padding: 16, marginBottom: 12, elevation: 3, flexDirection: 'row', alignItems: 'center' },
  avatarCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: '#E1F5FE', justifyContent: 'center', alignItems: 'center' },
  studentName: { fontSize: 15, fontWeight: '900', color: COLORS.text },
  pBarBg: { height: 7, backgroundColor: '#F5F5F5', borderRadius: 4, overflow: 'hidden', marginTop: 6 },
  pBarFill: { height: '100%', backgroundColor: COLORS.success },
  studentMeta: { fontSize: 11, color: COLORS.muted, fontWeight: '700', marginTop: 4 },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 14, elevation: 12 },
  modulesBtn: { borderRadius: 18, overflow: 'hidden' },
  modulesGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16 },
  modulesBtnText: { color: 'white', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 25 },
  modalCard: { backgroundColor: 'white', borderRadius: 30, padding: 24, elevation: 10 },
  modalTitle: { fontSize: 19, fontWeight: '900', color: COLORS.text, textAlign: 'center', marginBottom: 14 },
  pickRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 14, borderRadius: 14, backgroundColor: '#F8FAFC', marginBottom: 8 },
  pickName: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  pickRoom: { fontSize: 11, fontWeight: '600', color: '#78909C' },
  cancelLink: { textAlign: 'center', marginTop: 14, fontWeight: '900', color: '#607D8B', fontSize: 13 }
});

export default RoomDetail;