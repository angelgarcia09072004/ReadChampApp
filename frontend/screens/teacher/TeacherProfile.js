import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, TouchableOpacity, StatusBar,
  Platform, ScrollView, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection, doc, getDocs, updateDoc, setDoc, onSnapshot, query, where
} from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

const generateUniqueTeacherId = async () => {
  for (let i = 0; i < 10; i++) {
    const candidate = `TCH-${Math.floor(100000 + Math.random() * 900000)}`;
    const snap = await getDocs(query(collection(db, 'users'), where('teacherId', '==', candidate)));
    if (snap.empty) return candidate;
  }
  return `TCH-${Date.now().toString().slice(-6)}`;
};

const TeacherProfile = ({ navigation }) => {
  const [user, setUser] = useState(null);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [rooms, setRooms] = useState(['ROOM 1', 'ROOM 2', 'ROOM 3']);
  const [selectedRoomsMap, setSelectedRoomsMap] = useState({});

  useEffect(() => {
    let unsubTeacher = () => {};
    let unsubPending = () => {};
    let unsubRooms = () => {};

    const initProfile = async () => {
      try {
        const stored = await AsyncStorage.getItem('user');
        if (!stored) return;
        const parsed = JSON.parse(stored);
        const docId = parsed.docId || parsed.email?.replace(/[^a-z0-9]/g, '_');
        if (!docId) return;

        const userRef = doc(db, 'users', docId);
        unsubTeacher = onSnapshot(userRef, async (snap) => {
          let profileData = snap.exists() ? { ...parsed, ...snap.data(), docId } : { ...parsed, docId };

          if (!profileData.teacherId) {
            profileData.teacherId = await generateUniqueTeacherId();
            if (snap.exists()) {
              await updateDoc(userRef, { teacherId: profileData.teacherId });
            }
          }

          setUser(profileData);
          await AsyncStorage.setItem('user', JSON.stringify(profileData));

          unsubRooms();
          unsubRooms = onSnapshot(collection(db, 'rooms'), (rSnap) => {
            const list = rSnap.docs
              .map(d => d.data())
              .filter(r => !r.teacherId || r.teacherId === profileData.teacherId)
              .map(r => r.name);
            if (list.length > 0) setRooms([...new Set(list)]);
          });

          unsubPending();
          unsubPending = onSnapshot(
            query(collection(db, 'student_requests'), where('teacherId', '==', profileData.teacherId)),
            (snapshot) => {
              const reqs = snapshot.docs
                .map(d => ({ id: d.id, ...d.data() }))
                .filter(r => r.status === 'pending');
              setPendingRequests(reqs);
            }
          );
        });
      } catch (error) {
        console.log('Error loading teacher profile:', error);
      }
    };

    initProfile();
    return () => {
      unsubTeacher();
      unsubPending();
      unsubRooms();
    };
  }, []);

  const displayName = user?.name || user?.full_name || user?.fullName || user?.username || 'Teacher';
  const teacherID = user?.teacherId || 'TCH-PENDING';

  const handleApproveStudent = async (req) => {
    const chosenRoom = selectedRoomsMap[req.id] || rooms[0] || 'ROOM 1';
    try {
      await setDoc(doc(db, 'users', req.studentDocId), {
        teacherId: user.teacherId,
        teacherName: displayName,
        room: chosenRoom,
        enrollmentStatus: 'approved',
        pendingTeacherId: null,
        pendingTeacherName: null,
      }, { merge: true });

      await updateDoc(doc(db, 'student_requests', req.id), {
        status: 'approved',
        assignedRoom: chosenRoom,
        reviewedAt: new Date().toISOString(),
      });

      Alert.alert("Student Approved 🎉", `${req.studentName} has been added to ${chosenRoom}.`);
    } catch (e) {
      Alert.alert("Error", "Could not approve student request.");
    }
  };

  const handleDeclineStudent = async (req) => {
    try {
      await setDoc(doc(db, 'users', req.studentDocId), {
        enrollmentStatus: 'none',
        pendingTeacherId: null,
        pendingTeacherName: null,
      }, { merge: true });

      await updateDoc(doc(db, 'student_requests', req.id), {
        status: 'declined',
        reviewedAt: new Date().toISOString(),
      });
    } catch (e) {
      Alert.alert("Error", "Could not decline request.");
    }
  };

  const handleLogout = async () => {
    await AsyncStorage.removeItem('user');
    navigation.replace('Welcome');
  };

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <View style={styles.avatarGlow}>
            <View style={styles.avatarInner}>
              <Ionicons name="person" size={60} color={COLORS.primary} />
            </View>
          </View>

          <Text style={styles.name}>Teacher {displayName}</Text>

          <View style={styles.idPill}>
            <Ionicons name="finger-print-outline" size={14} color={COLORS.primary} />
            <Text style={styles.idPillText}>TEACHER ID: {teacherID}</Text>
          </View>

          <View style={styles.pendingSection}>
            <View style={styles.pendingHeader}>
              <Text style={styles.pendingTitle}>Pending Students</Text>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{pendingRequests.length}</Text>
              </View>
            </View>

            {pendingRequests.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons name="checkmark-done-circle-outline" size={28} color="#90A4AE" />
                <Text style={styles.emptyText}>No pending student requests right now.</Text>
              </View>
            ) : (
              pendingRequests.map((req) => {
                const chosenRoom = selectedRoomsMap[req.id] || rooms[0] || 'ROOM 1';
                return (
                  <View key={req.id} style={styles.pendingCard}>
                    <View style={styles.pendingTopRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.reqName}>{req.studentName}</Text>
                        <Text style={styles.reqEmail}>{req.studentEmail}</Text>
                      </View>
                      <View style={styles.pendingTag}>
                        <Text style={styles.pendingTagText}>PENDING</Text>
                      </View>
                    </View>

                    <Text style={styles.assignLabel}>ASSIGN TO ROOM:</Text>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.roomPickRow}>
                      {rooms.map((r) => (
                        <TouchableOpacity
                          key={r}
                          style={[styles.roomChip, chosenRoom === r && styles.roomChipActive]}
                          onPress={() => setSelectedRoomsMap(prev => ({ ...prev, [req.id]: r }))}
                        >
                          <Text style={[styles.roomChipText, chosenRoom === r && styles.roomChipTextActive]}>{r}</Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>

                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.acceptBtn} onPress={() => handleApproveStudent(req)}>
                        <Ionicons name="checkmark-circle" size={18} color="white" />
                        <Text style={styles.acceptText}>Accept</Text>
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.declineBtn} onPress={() => handleDeclineStudent(req)}>
                        <Ionicons name="close-circle" size={18} color="#FF5252" />
                        <Text style={styles.declineText}>Decline</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })
            )}
          </View>

          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Ionicons name="log-out-outline" size={22} color="#FF5252" />
            <Text style={styles.logoutText}>Log Out</Text>
          </TouchableOpacity>
          <View style={{ height: 50 }} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 0 },
  content: { alignItems: 'center', padding: 25 },
  avatarGlow: { width: 120, height: 120, borderRadius: 60, padding: 5, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', marginBottom: 14 },
  avatarInner: { width: 110, height: 110, borderRadius: 55, backgroundColor: 'white', justifyContent: 'center', alignItems: 'center' },
  name: { fontSize: 26, fontWeight: '900', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  idPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'white', paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, elevation: 2, marginBottom: 28 },
  idPillText: { fontSize: 11, fontWeight: '900', color: COLORS.primary, letterSpacing: 1 },

  pendingSection: { width: '100%', marginBottom: 20 },
  pendingHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  pendingTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  countBadge: { backgroundColor: '#FF9800', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 12 },
  countBadgeText: { color: 'white', fontWeight: '900', fontSize: 12 },
  emptyCard: { backgroundColor: 'white', borderRadius: 22, padding: 22, alignItems: 'center', elevation: 2, gap: 6 },
  emptyText: { fontSize: 12, fontWeight: '700', color: '#90A4AE' },
  pendingCard: { backgroundColor: 'white', borderRadius: 22, padding: 16, marginBottom: 12, elevation: 3 },
  pendingTopRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  reqName: { fontSize: 15, fontWeight: '900', color: COLORS.text },
  reqEmail: { fontSize: 11, fontWeight: '600', color: '#78909C', marginTop: 2 },
  pendingTag: { backgroundColor: '#FFF3E0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  pendingTagText: { fontSize: 9, fontWeight: '900', color: '#EF6C00' },
  assignLabel: { fontSize: 9, fontWeight: '900', color: '#90A4AE', marginBottom: 6 },
  roomPickRow: { gap: 8, marginBottom: 12 },
  roomChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, backgroundColor: '#F5F5F5', borderWidth: 1, borderColor: '#E0E0E0' },
  roomChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  roomChipText: { fontSize: 11, fontWeight: '800', color: '#607D8B' },
  roomChipTextActive: { color: 'white' },
  actionRow: { flexDirection: 'row', gap: 10 },
  acceptBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#4CAF50', paddingVertical: 11, borderRadius: 14 },
  acceptText: { color: 'white', fontWeight: '900', fontSize: 13 },
  declineBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: '#FFF5F5', borderWidth: 1, borderColor: '#FFCDD2', paddingVertical: 11, borderRadius: 14 },
  declineText: { color: '#FF5252', fontWeight: '900', fontSize: 13 },

  logoutBtn: { flexDirection: 'row', alignItems: 'center', marginTop: 30 },
  logoutText: { color: '#FF5252', fontWeight: '900', marginLeft: 10, fontSize: 16 },
});

export default TeacherProfile;