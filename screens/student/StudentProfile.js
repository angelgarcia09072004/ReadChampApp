import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity,
  StatusBar, Platform, Modal, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection, doc, onSnapshot, query, setDoc, updateDoc, where
} from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

const StudentProfile = ({ navigation }) => {
  const [student, setStudent] = useState(null);
  const [teachersList, setTeachersList] = useState([]);
  const [selectedTeacher, setSelectedTeacher] = useState(null);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    let unsubStudent = () => {};
    let unsubTeachers = () => {};

    const init = async () => {
      const stored = await AsyncStorage.getItem('user');
      if (!stored) return;
      const localUser = JSON.parse(stored);
      const docId = localUser.docId || localUser.email?.replace(/[^a-z0-9]/g, '_');
      if (!docId) return;

      unsubStudent = onSnapshot(doc(db, 'users', docId), async (snap) => {
        if (snap.exists()) {
          const data = { docId, ...snap.data() };

          // Auto-reconcile: if teacher already assigned this student to a room & teacherId,
          // ensure enrollmentStatus is 'approved' and clear stale pending state for the same teacher.
          const hasAssignedTeacher = Boolean(data.teacherId);
          const hasAssignedRoom = Boolean(data.room && data.room !== 'Unassigned');
          const pendingMatchesSameTeacher = !data.pendingTeacherId || data.pendingTeacherId === data.teacherId;

          if (hasAssignedTeacher && hasAssignedRoom && data.enrollmentStatus !== 'approved' && pendingMatchesSameTeacher) {
            await updateDoc(doc(db, 'users', docId), {
              enrollmentStatus: 'approved',
              pendingTeacherId: null,
              pendingTeacherName: null,
            });
            data.enrollmentStatus = 'approved';
            data.pendingTeacherId = null;
            data.pendingTeacherName = null;
          }

          setStudent(data);
          await AsyncStorage.setItem('user', JSON.stringify({ ...localUser, ...data }));
        }
      });

      unsubTeachers = onSnapshot(
        query(collection(db, 'users'), where('role', '==', 'teacher')),
        (snap) => {
          const list = snap.docs
            .map(d => ({ docId: d.id, ...d.data() }))
            .filter(t => t.teacherId);
          setTeachersList(list);
        }
      );
    };

    init();
    return () => {
      unsubStudent();
      unsubTeachers();
    };
  }, []);

  const isApproved =
    Boolean(student?.teacherId) &&
    (student?.enrollmentStatus === 'approved' ||
      (student?.room && student?.room !== 'Unassigned' && (!student?.pendingTeacherId || student?.pendingTeacherId === student?.teacherId)));

  const isPending = !isApproved && student?.enrollmentStatus === 'pending' && Boolean(student?.pendingTeacherId);

  const handleRequestTeacher = async () => {
    if (isApproved || isPending) return;

    if (!selectedTeacher || !student?.docId) {
      Alert.alert("Select Teacher", "Please choose your teacher from the list first.");
      return;
    }

    try {
      const teacherName = selectedTeacher.name || selectedTeacher.email?.split('@')[0] || 'Teacher';
      const reqId = `${selectedTeacher.teacherId}_${student.docId}`;

      // If student is already assigned to this exact teacher & has a room, approve immediately
      if (student.teacherId === selectedTeacher.teacherId && student.room && student.room !== 'Unassigned') {
        await updateDoc(doc(db, 'users', student.docId), {
          enrollmentStatus: 'approved',
          teacherName,
          pendingTeacherId: null,
          pendingTeacherName: null,
        });
        return;
      }

      await setDoc(doc(db, 'student_requests', reqId), {
        teacherId: selectedTeacher.teacherId,
        teacherName,
        studentDocId: student.docId,
        studentEmail: student.email,
        studentName: student.name || student.email?.split('@')[0] || 'Student',
        status: 'pending',
        requestedAt: new Date().toISOString(),
      });

      await updateDoc(doc(db, 'users', student.docId), {
        pendingTeacherId: selectedTeacher.teacherId,
        pendingTeacherName: teacherName,
        enrollmentStatus: 'pending',
      });

      setSelectedTeacher(null);
      setShowSuccess(true);
    } catch (e) {
      Alert.alert("Error", "Could not send request. Please try again.");
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user');
    navigation.replace('Welcome');
  };

  const displayName = student?.name || student?.email?.split('@')[0] || 'Student';
  const connectedTeacherRecord = teachersList.find(t => t.teacherId === student?.teacherId);
  const connectedTeacherName = connectedTeacherRecord?.name || student?.teacherName || 'Teacher';

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>

          <View style={styles.profileHeader}>
            <View style={styles.avatarLarge}><Text style={{ fontSize: 52 }}>🧒</Text></View>
            <Text style={styles.name}>{displayName}</Text>
            <Text style={styles.emailText}>{student?.email || ''}</Text>
          </View>

          <View style={styles.whiteCard}>
            <Text style={styles.cardTitle}>My Account Details</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Name</Text>
              <Text style={styles.infoValue}>{displayName}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{student?.email || '-'}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Assigned Room</Text>
              <Text style={styles.infoValue}>{student?.room || 'Unassigned'}</Text>
            </View>
            <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.infoLabel}>Status</Text>
              <Text style={[styles.infoValue, { color: isApproved ? '#2E7D32' : isPending ? '#EF6C00' : '#78909C' }]}>
                {isApproved ? 'Connected' : isPending ? 'Pending Approval' : 'Not Connected'}
              </Text>
            </View>
          </View>

          {isApproved ? (
            <View style={styles.connectedCard}>
              <View style={styles.connectedIconCircle}>
                <Ionicons name="school" size={26} color="#2E7D32" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.connectedLabel}>MY CONNECTED TEACHER</Text>
                <Text style={styles.connectedTeacherName}>Teacher {connectedTeacherName}</Text>
                <Text style={styles.connectedRoomText}>{student?.room || 'ROOM 1'}</Text>
              </View>
              <View style={styles.activeBadge}>
                <Ionicons name="checkmark-circle" size={16} color="#2E7D32" />
                <Text style={styles.activeBadgeText}>Active</Text>
              </View>
            </View>
          ) : isPending ? (
            <View style={styles.pendingCard}>
              <View style={styles.pendingIconCircle}>
                <Ionicons name="time-outline" size={26} color="#EF6C00" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.pendingLabel}>PENDING APPROVAL ⏳</Text>
                <Text style={styles.pendingSub}>
                  Waiting for Teacher {student?.pendingTeacherName} to accept your request.
                </Text>
              </View>
            </View>
          ) : (
            <View style={styles.whiteCard}>
              <Text style={styles.cardTitle}>Select Your Teacher 🔗</Text>
              {teachersList.length === 0 ? (
                <Text style={styles.emptyHint}>No registered teachers available yet.</Text>
              ) : (
                <View style={styles.teacherList}>
                  {teachersList.map((t) => {
                    const isSel = selectedTeacher?.teacherId === t.teacherId;
                    return (
                      <TouchableOpacity
                        key={t.docId}
                        style={[styles.teacherRow, isSel && styles.teacherRowActive]}
                        onPress={() => setSelectedTeacher(t)}
                      >
                        <View style={[styles.teacherIcon, isSel && { backgroundColor: 'rgba(255,255,255,0.25)' }]}>
                          <Ionicons name="person" size={20} color={isSel ? 'white' : COLORS.primary} />
                        </View>
                        <Text style={[styles.teacherRowName, isSel && { color: 'white' }]}>
                          Teacher {t.name || t.email?.split('@')[0]}
                        </Text>
                        <Ionicons
                          name={isSel ? 'checkmark-circle' : 'ellipse-outline'}
                          size={22}
                          color={isSel ? 'white' : '#CFD8DC'}
                        />
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}
              <TouchableOpacity style={styles.connectBtn} onPress={handleRequestTeacher}>
                <Text style={styles.connectBtnText}>SEND TEACHER REQUEST</Text>
              </TouchableOpacity>
            </View>
          )}

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out" size={20} color="#FF5252" />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
          <View style={{ height: 40 }} />
        </ScrollView>
      </SafeAreaView>

      <Modal visible={showSuccess} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <LinearGradient colors={['#78C800', '#4CAF50']} style={styles.successCard}>
            <MaterialCommunityIcons name="clock-check-outline" size={72} color="white" />
            <Text style={styles.successTitle}>REQUEST SENT!</Text>
            <Text style={styles.successSub}>
              Waiting for your teacher to approve your request. ✨
            </Text>
            <TouchableOpacity style={styles.popBtn} onPress={() => setShowSuccess(false)}>
              <Text style={styles.popBtnText}>GOT IT!</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 0 },
  scroll: { padding: 25 },
  profileHeader: { alignItems: 'center', marginBottom: 24 },
  avatarLarge: { width: 100, height: 100, borderRadius: 50, backgroundColor: '#E1F5FE', justifyContent: 'center', alignItems: 'center', elevation: 5 },
  name: { fontSize: 24, fontWeight: '900', color: '#455A64', marginTop: 10 },
  emailText: { fontSize: 12, fontWeight: '700', color: '#90A4AE', marginTop: 2 },

  whiteCard: { backgroundColor: 'white', padding: 20, borderRadius: 25, elevation: 4, marginBottom: 20 },
  cardTitle: { fontSize: 15, fontWeight: '900', color: '#455A64', marginBottom: 14 },
  infoRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  infoLabel: { fontSize: 12, fontWeight: '700', color: '#90A4AE' },
  infoValue: { fontSize: 13, fontWeight: '800', color: '#37474F' },

  connectedCard: {
    backgroundColor: 'white', borderRadius: 25, padding: 18, elevation: 4, marginBottom: 20,
    flexDirection: 'row', alignItems: 'center', gap: 14, borderLeftWidth: 6, borderLeftColor: '#4CAF50',
  },
  connectedIconCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#E8F5E9', justifyContent: 'center', alignItems: 'center' },
  connectedLabel: { fontSize: 9, fontWeight: '900', color: '#90A4AE', letterSpacing: 1 },
  connectedTeacherName: { fontSize: 17, fontWeight: '900', color: '#263238', marginTop: 2 },
  connectedRoomText: { fontSize: 11, fontWeight: '700', color: '#4CAF50', marginTop: 2 },
  activeBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#E8F5E9', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  activeBadgeText: { fontSize: 11, fontWeight: '900', color: '#2E7D32' },

  pendingCard: {
    backgroundColor: 'white', borderRadius: 25, padding: 18, elevation: 4, marginBottom: 20,
    flexDirection: 'row', alignItems: 'center', gap: 14, borderLeftWidth: 6, borderLeftColor: '#FF9800',
  },
  pendingIconCircle: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#FFF3E0', justifyContent: 'center', alignItems: 'center' },
  pendingLabel: { fontSize: 11, fontWeight: '900', color: '#EF6C00', letterSpacing: 0.8 },
  pendingSub: { fontSize: 12, fontWeight: '700', color: '#607D8B', marginTop: 4, lineHeight: 17 },

  teacherList: { gap: 8, marginBottom: 14 },
  teacherRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderRadius: 14, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0', gap: 12 },
  teacherRowActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  teacherIcon: { width: 34, height: 34, borderRadius: 17, backgroundColor: '#E1F5FE', justifyContent: 'center', alignItems: 'center' },
  teacherRowName: { flex: 1, fontSize: 14, fontWeight: '800', color: COLORS.text },
  emptyHint: { fontSize: 12, color: '#90A4AE', fontWeight: '600', marginBottom: 12 },
  connectBtn: { backgroundColor: COLORS.primary, padding: 14, borderRadius: 15, alignItems: 'center' },
  connectBtnText: { color: 'white', fontWeight: '900', fontSize: 13 },

  logoutBtn: { flexDirection: 'row', justifyContent: 'center', marginTop: 15 },
  logoutText: { color: '#FF5252', fontWeight: 'bold', marginLeft: 8 },

  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 25 },
  successCard: { borderRadius: 40, padding: 34, alignItems: 'center', elevation: 20 },
  successTitle: { color: 'white', fontSize: 24, fontWeight: '900', textAlign: 'center', marginTop: 16 },
  successSub: { color: 'white', fontSize: 14, textAlign: 'center', marginTop: 10, opacity: 0.95, lineHeight: 20 },
  popBtn: { backgroundColor: 'white', paddingHorizontal: 40, paddingVertical: 15, borderRadius: 20, marginTop: 24 },
  popBtnText: { color: '#4CAF50', fontWeight: '900' }
});

export default StudentProfile;