import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, Modal, TextInput, StatusBar, Platform, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection, onSnapshot, doc, setDoc, deleteDoc, updateDoc, getDocs, query, where
} from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';
import GameButton from '../../components/GameButton';

const ensureTeacherIds = async (teacherDocId, data, fallbackName) => {
  const updates = {};
  let teacherId = data?.teacherId;
  let teacherCode = data?.teacherCode;

  if (!teacherId) {
    for (let i = 0; i < 10; i++) {
      const candidate = `TCH-${Math.floor(100000 + Math.random() * 900000)}`;
      const snap = await getDocs(query(collection(db, 'users'), where('teacherId', '==', candidate)));
      if (snap.empty) {
        teacherId = candidate;
        break;
      }
    }
    teacherId = teacherId || `TCH-${Date.now().toString().slice(-6)}`;
    updates.teacherId = teacherId;
  }

  if (!teacherCode) {
    const firstToken = (data?.name || fallbackName || 'TEACH').split(/[.\s_@-]+/)[0];
    const prefix = firstToken.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 8) || 'TEACH';
    for (let i = 0; i < 10; i++) {
      const candidate = `${prefix}-${Math.floor(100 + Math.random() * 900)}`;
      const snap = await getDocs(query(collection(db, 'users'), where('teacherCode', '==', candidate)));
      if (snap.empty) {
        teacherCode = candidate;
        break;
      }
    }
    teacherCode = teacherCode || `${prefix}-${Date.now().toString().slice(-3)}`;
    updates.teacherCode = teacherCode;
  }

  if (Object.keys(updates).length > 0 && teacherDocId) {
    await updateDoc(doc(db, 'users', teacherDocId), updates);
  }
  return { teacherId, teacherCode };
};

const TeacherHome = ({ navigation }) => {
  const [teacherName, setTeacherName] = useState('Teacher');
  const [teacherId, setTeacherId] = useState(null);
  const [teacherCode, setTeacherCode] = useState('');
  const [students, setStudents] = useState([]);
  const [availableStudents, setAvailableStudents] = useState([]);
  const [rooms, setRooms] = useState([]);

  const [isAddRoomVisible, setAddRoomVisible] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');
  const [deleteModal, setDeleteModal] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState(null);

  const [addStudentModal, setAddStudentModal] = useState(false);
  const [targetStudent, setTargetStudent] = useState(null);
  const [targetAssignRoom, setTargetAssignRoom] = useState('ROOM 1');

  useEffect(() => {
    let unsubTeacher = () => {};
    let unsubRooms = () => {};
    let unsubUsers = () => {};

    const init = async () => {
      const stored = await AsyncStorage.getItem('user');
      if (!stored) return;
      const localUser = JSON.parse(stored);
      const teacherDocId = localUser.docId || localUser.email?.replace(/[^a-z0-9]/g, '_');
      if (!teacherDocId) return;

      unsubTeacher = onSnapshot(doc(db, 'users', teacherDocId), async (tSnap) => {
        const tData = tSnap.exists() ? tSnap.data() : localUser;
        const resolvedName = tData.name || localUser.email?.split('@')[0] || 'Teacher';
        const { teacherId: tId, teacherCode: tCode } = await ensureTeacherIds(teacherDocId, tData, resolvedName);

        setTeacherName(resolvedName);
        setTeacherId(tId);
        setTeacherCode(tCode);
        await AsyncStorage.setItem('user', JSON.stringify({
          ...localUser,
          docId: teacherDocId,
          name: resolvedName,
          teacherId: tId,
          teacherCode: tCode,
        }));

        unsubRooms();
        unsubRooms = onSnapshot(collection(db, 'rooms'), (snapshot) => {
          const loadedRooms = snapshot.docs
            .map(d => ({ id: d.id, ...d.data() }))
            .filter(r => !r.teacherId || r.teacherId === tId);

          if (loadedRooms.length > 0) {
            setRooms(loadedRooms);
          } else {
            setRooms([
              { id: '1', name: 'ROOM 1', color: COLORS.primary },
              { id: '2', name: 'ROOM 2', color: COLORS.secondary },
              { id: '3', name: 'ROOM 3', color: COLORS.success },
            ]);
          }
        });

        unsubUsers();
        unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
          const seenEmails = new Set();
          const enrolled = [];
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

            if (st.teacherId === tId) {
              enrolled.push(st);
              assignable.push(st);
            } else if (!st.teacherId) {
              assignable.push(st);
            }
          });

          setStudents(enrolled);
          setAvailableStudents(assignable);
        });
      });
    };

    init();
    return () => {
      unsubTeacher();
      unsubRooms();
      unsubUsers();
    };
  }, []);

  const handleAddRoom = async () => {
    if (newRoomName.trim()) {
      const roomId = `room_${Date.now()}`;
      const newRoom = {
        name: newRoomName.trim().toUpperCase(),
        color: COLORS.primary,
        teacherId: teacherId || null,
        createdAt: new Date().toISOString()
      };
      try {
        await setDoc(doc(db, 'rooms', roomId), newRoom);
        setNewRoomName('');
        setAddRoomVisible(false);
      } catch (e) {
        Alert.alert("Error", "Could not save room to cloud.");
      }
    }
  };

  const confirmDeleteRoom = async () => {
    if (roomToDelete?.id) {
      try {
        await deleteDoc(doc(db, 'rooms', roomToDelete.id));
      } catch (e) {
        setRooms(prev => prev.filter(r => r.id !== roomToDelete.id));
      }
    }
    setDeleteModal(false);
  };

  const handleAssignStudent = async () => {
    if (!targetStudent || !teacherId) {
      Alert.alert("Select Student", "Please tap a student to assign.");
      return;
    }
    try {
      await updateDoc(doc(db, 'users', targetStudent.docId), {
        room: targetAssignRoom,
        teacherId,
        teacherCode,
        teacherName,
        enrollmentStatus: 'approved',
        pendingTeacherId: null,
        pendingTeacherName: null,
      });

      await setDoc(doc(db, 'student_requests', `${teacherId}_${targetStudent.docId}`), {
        teacherId,
        teacherName,
        studentDocId: targetStudent.docId,
        status: 'approved',
        assignedRoom: targetAssignRoom,
        reviewedAt: new Date().toISOString(),
      }, { merge: true });

      setAddStudentModal(false);
      setTargetStudent(null);
      Alert.alert("Assigned! ✓", `${targetStudent.name} is now in ${targetAssignRoom}.`);
    } catch (e) {
      Alert.alert("Error", "Could not assign student.");
    }
  };

  const getRoomCount = (name) => students.filter(s => s.room === name).length;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />

      <SafeAreaView style={styles.safeArea}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
          <View style={styles.welcomeBox}>
            <Ionicons name="person-circle-outline" size={50} color="white" />
            <Text style={styles.welcomeLabel}>WELCOME BACK,</Text>
            <Text style={styles.teacherName}>Teacher {teacherName.toUpperCase()}!</Text>
            {!!teacherId && (
              <View style={styles.codeBadge}>
                <Text style={styles.codeBadgeText}>TEACHER ID: {teacherId}</Text>
              </View>
            )}
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>My Classes</Text>
            <TouchableOpacity style={styles.addRoomBtn} onPress={() => setAddRoomVisible(true)}>
              <Ionicons name="add-circle" size={20} color={COLORS.primary} />
              <Text style={styles.addRoomText}>Add Room</Text>
            </TouchableOpacity>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.roomScroll} contentContainerStyle={{ paddingRight: 20 }}>
            {rooms.map(room => (
              <TouchableOpacity
                key={room.id}
                style={[styles.roomCard, { backgroundColor: room.color || COLORS.primary }]}
                onPress={() => navigation.navigate('RoomDetail', {
                  roomName: room.name,
                  teacherId,
                })}
              >
                <TouchableOpacity style={styles.roomTrash} onPress={() => { setRoomToDelete(room); setDeleteModal(true); }}>
                  <Ionicons name="trash-outline" size={18} color="white" />
                </TouchableOpacity>
                <MaterialCommunityIcons name="school-outline" size={30} color="white" />
                <Text style={styles.roomName}>{room.name}</Text>
                <Text style={styles.roomSub}>{getRoomCount(room.name)} Students</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Students ({students.length})</Text>
            <TouchableOpacity
              style={styles.addStudentBtn}
              onPress={() => {
                setTargetStudent(null);
                setTargetAssignRoom(rooms[0]?.name || 'ROOM 1');
                setAddStudentModal(true);
              }}
            >
              <Ionicons name="add-circle" size={22} color={COLORS.success} />
              <Text style={styles.addStudentText}>Assign</Text>
            </TouchableOpacity>
          </View>

          {students.length === 0 ? (
            <Text style={{ color: COLORS.muted, textAlign: 'center', marginVertical: 20 }}>
              No students enrolled under you yet. Tap + Assign or approve requests in Profile.
            </Text>
          ) : (
            students.map(student => (
              <TouchableOpacity key={student.id} style={styles.stCard} onPress={() => navigation.navigate('StudentDetail', { student })}>
                <Ionicons name="person-outline" size={24} color={COLORS.primary} />
                <View style={{ flex: 1, marginLeft: 15 }}>
                  <Text style={styles.stName}>{student.name}</Text>
                  <View style={styles.pBarBg}>
                    <View style={[styles.pBarFill, { width: `${Math.min(student.progress, 100)}%` }]} />
                  </View>
                  <Text style={styles.stMeta}>
                    {student.room} • {student.xp} XP • 🔥 {student.streak}d • 🏆 {student.badges.length} • {student.completedLevels.length} Lvl(s)
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          )}
          <View style={{ height: 50 }} />
        </ScrollView>
      </SafeAreaView>

      <Modal visible={isAddRoomVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Create New Room</Text>
            <TextInput style={styles.input} placeholder="Ex: ROOM 4" placeholderTextColor="#B0BEC5" value={newRoomName} onChangeText={setNewRoomName} />
            <GameButton title="CREATE" color={COLORS.success} onPress={handleAddRoom} />
            <TouchableOpacity onPress={() => setAddRoomVisible(false)}>
              <Text style={styles.cancelLink}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={deleteModal} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { alignItems: 'center' }]}>
            <View style={styles.warnIcon}><Ionicons name="hand-right" size={40} color="white" /></View>
            <Text style={styles.modalTitle}>Wait! ✋</Text>
            <Text style={styles.modalSubText}>Are you sure you want to delete {roomToDelete?.name}?</Text>
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.confirmBtn} onPress={confirmDeleteRoom}>
                <Text style={styles.btnText}>YES, DELETE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: COLORS.muted }]} onPress={() => setDeleteModal(false)}>
                <Text style={[styles.btnText, { color: '#455A64' }]}>CANCEL</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={addStudentModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add / Assign Student (+)</Text>
            <Text style={styles.modalLabel}>1. SELECT STUDENT:</Text>
            <ScrollView style={{ maxHeight: 180, marginBottom: 14 }}>
              {availableStudents.length === 0 ? (
                <Text style={{ color: '#90A4AE', textAlign: 'center', paddingVertical: 15 }}>
                  No available student accounts found.
                </Text>
              ) : (
                availableStudents.map(st => {
                  const isSelected = targetStudent?.docId === st.docId;
                  return (
                    <TouchableOpacity
                      key={st.docId}
                      style={[styles.pickStudentRow, isSelected && styles.pickStudentRowActive]}
                      onPress={() => setTargetStudent(st)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.pickStudentName, isSelected && { color: 'white' }]}>{st.name}</Text>
                        <Text style={[styles.pickStudentEmail, isSelected && { color: 'rgba(255,255,255,0.85)' }]}>{st.email}</Text>
                      </View>
                      <Text style={[styles.pickStudentSub, isSelected && { color: 'white' }]}>
                        {st.teacherId ? st.room : 'Unassigned'}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <Text style={styles.modalLabel}>2. SELECT ROOM:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 18 }}>
              {rooms.map(r => (
                <TouchableOpacity
                  key={r.id}
                  style={[styles.roomFilterChip, targetAssignRoom === r.name && styles.roomFilterChipActive]}
                  onPress={() => setTargetAssignRoom(r.name)}
                >
                  <Text style={[styles.roomFilterText, targetAssignRoom === r.name && styles.roomFilterTextActive]}>
                    {r.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <GameButton title="ASSIGN TO ROOM" color={COLORS.success} onPress={handleAssignStudent} />
            <TouchableOpacity onPress={() => setAddStudentModal(false)}>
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
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 0 },
  scroll: { padding: 25 },
  welcomeBox: { backgroundColor: COLORS.text, padding: 26, borderRadius: 30, elevation: 5, marginBottom: 22, alignItems: 'center' },
  welcomeLabel: { fontSize: 10, fontWeight: '900', color: 'rgba(255,255,255,0.6)', letterSpacing: 2, marginTop: 8 },
  teacherName: { fontSize: 24, fontWeight: '900', color: 'white' },
  codeBadge: { marginTop: 10, backgroundColor: 'rgba(255,255,255,0.14)', paddingHorizontal: 14, paddingVertical: 5, borderRadius: 14 },
  codeBadgeText: { color: '#FFD54F', fontSize: 11, fontWeight: '900', letterSpacing: 0.8 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  sectionTitle: { fontSize: 19, fontWeight: '900', color: COLORS.text },
  addRoomBtn: { backgroundColor: 'white', flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, alignItems: 'center', elevation: 2 },
  addRoomText: { color: COLORS.primary, fontWeight: 'bold', fontSize: 11, marginLeft: 5 },
  addStudentBtn: { backgroundColor: 'white', flexDirection: 'row', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, alignItems: 'center', elevation: 2 },
  addStudentText: { color: COLORS.success, fontWeight: '900', fontSize: 11, marginLeft: 4 },
  roomScroll: { marginBottom: 22 },
  roomCard: { width: 150, padding: 20, borderRadius: 25, elevation: 5, marginRight: 15, borderBottomWidth: 5, borderBottomColor: 'rgba(0,0,0,0.1)' },
  roomTrash: { alignSelf: 'flex-end', marginTop: -10, marginRight: -10, backgroundColor: 'rgba(255,255,255,0.2)', padding: 5, borderRadius: 10 },
  roomName: { color: 'white', fontSize: 18, fontWeight: '900', marginTop: 5 },
  roomSub: { color: 'white', fontSize: 10, fontWeight: 'bold', opacity: 0.8 },
  stCard: { backgroundColor: 'white', padding: 18, borderRadius: 25, flexDirection: 'row', alignItems: 'center', marginBottom: 12, elevation: 3 },
  stName: { fontSize: 14, fontWeight: '900', color: COLORS.text },
  pBarBg: { height: 8, backgroundColor: '#F5F5F5', borderRadius: 4, overflow: 'hidden', marginTop: 5 },
  pBarFill: { height: '100%', backgroundColor: COLORS.success },
  stMeta: { fontSize: 10, color: COLORS.muted, fontWeight: 'bold', marginTop: 4 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', padding: 25 },
  modalCard: { backgroundColor: 'white', borderRadius: 35, padding: 26, elevation: 10 },
  modalTitle: { fontSize: 20, fontWeight: '900', color: COLORS.text, textAlign: 'center', marginBottom: 14 },
  modalLabel: { fontSize: 10, fontWeight: '900', color: '#90A4AE', marginBottom: 8 },
  pickStudentRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#F5F5F5', marginBottom: 8 },
  pickStudentRowActive: { backgroundColor: COLORS.primary },
  pickStudentName: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  pickStudentEmail: { fontSize: 10, fontWeight: '600', color: '#78909C' },
  pickStudentSub: { fontSize: 11, fontWeight: '700', color: '#78909C' },
  roomFilterChip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, backgroundColor: '#F5F5F5' },
  roomFilterChipActive: { backgroundColor: COLORS.text },
  roomFilterText: { fontSize: 11, fontWeight: '800', color: '#607D8B' },
  roomFilterTextActive: { color: 'white' },
  input: { width: '100%', backgroundColor: '#F5F5F5', padding: 15, borderRadius: 15, marginBottom: 20, color: '#000', fontWeight: 'bold' },
  cancelLink: { textAlign: 'center', marginTop: 15, color: '#455A64', fontWeight: 'bold', fontSize: 13 },
  warnIcon: { backgroundColor: '#FF5252', width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', marginBottom: 15 },
  modalSubText: { textAlign: 'center', color: COLORS.muted, marginVertical: 20, lineHeight: 20 },
  btnRow: { flexDirection: 'row', gap: 10 },
  confirmBtn: { flex: 1, backgroundColor: '#FF5252', padding: 15, borderRadius: 15, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: '900' }
});

export default TeacherHome;