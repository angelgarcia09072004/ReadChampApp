import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, SectionList, TouchableOpacity, SafeAreaView,
  Modal, TextInput, StatusBar, Platform, ScrollView, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  collection, onSnapshot, doc, setDoc, addDoc, updateDoc, getDocs, query, where
} from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';
import GameButton from '../../components/GameButton';

const FEEDBACK_PRESETS = {
  'Active Reader': ["Good Job! Keep It Up!", "You're Awesome!", "Good Effort!", "Your Progress Is Awesome!", "Great Memory!", "Nice Progress!"],
  'Needs Help': ["Speak Louder Next Time!", "Practice More!", "Check Your Letters", "Almost Correct", "Try Again", "You Can Do It!"]
};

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

const TeacherStudents = ({ navigation }) => {
  const [teacherInfo, setTeacherInfo] = useState({ teacherId: null, teacherCode: '', name: 'Teacher', docId: null });
  const [enrolledStudents, setEnrolledStudents] = useState([]);
  const [unassignedStudents, setUnassignedStudents] = useState([]);
  const [rooms, setRooms] = useState(['ROOM 1', 'ROOM 2', 'ROOM 3']);

  const [activeModal, setActiveModal] = useState(null);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [targetRoom, setTargetRoom] = useState('ROOM 1');
  const [feedbackType, setFeedbackType] = useState('Active Reader');
  const [tempMsg, setTempMsg] = useState('');

  useEffect(() => {
    let unsubTeacher = () => {};
    let unsubUsers = () => {};
    let unsubRooms = () => {};

    const init = async () => {
      const stored = await AsyncStorage.getItem('user');
      if (!stored) return;
      const localUser = JSON.parse(stored);
      const teacherDocId = localUser.docId || localUser.email?.replace(/[^a-z0-9]/g, '_');
      if (!teacherDocId) return;

      unsubTeacher = onSnapshot(doc(db, 'users', teacherDocId), async (tSnap) => {
        const tData = tSnap.exists() ? tSnap.data() : localUser;
        const resolvedName = tData.name || localUser.email?.split('@')[0] || 'Teacher';
        const { teacherId, teacherCode } = await ensureTeacherIds(teacherDocId, tData, resolvedName);

        setTeacherInfo({ docId: teacherDocId, teacherId, teacherCode, name: resolvedName });
        await AsyncStorage.setItem('user', JSON.stringify({
          ...localUser,
          docId: teacherDocId,
          name: resolvedName,
          teacherId,
          teacherCode,
        }));

        unsubRooms();
        unsubRooms = onSnapshot(collection(db, 'rooms'), (snap) => {
          const list = snap.docs
            .map(d => d.data())
            .filter(r => !r.teacherId || r.teacherId === teacherId)
            .map(r => r.name);
          if (list.length > 0) setRooms([...new Set(list)]);
        });

        unsubUsers();
        unsubUsers = onSnapshot(collection(db, 'users'), (snapshot) => {
          const seenEmails = new Set();
          const enrolled = [];
          const unassigned = [];

          snapshot.docs.forEach((d) => {
            const raw = d.data();
            if (raw.role !== 'student') return;

            const normalizedEmail = (raw.email || d.id).toLowerCase();
            if (seenEmails.has(normalizedEmail)) return;
            seenEmails.add(normalizedEmail);

            const badgesArr = Array.isArray(raw.badges) ? raw.badges : [];
            const completedArr = Array.isArray(raw.completedLevels) ? raw.completedLevels : [];

            const studentObj = {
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

            if (studentObj.teacherId === teacherId) {
              enrolled.push(studentObj);
            } else if (!studentObj.teacherId) {
              unassigned.push(studentObj);
            }
          });

          setEnrolledStudents(enrolled);
          setUnassignedStudents(unassigned);
        });
      });
    };

    init();
    return () => {
      unsubTeacher();
      unsubUsers();
      unsubRooms();
    };
  }, []);

  const showSuccessToast = () => {
    setActiveModal('success');
    setTimeout(() => setActiveModal(null), 1300);
  };

  const handleAssignRoom = async (student, chosenRoom) => {
    if (!student || !teacherInfo.teacherId) return;
    try {
      await updateDoc(doc(db, 'users', student.docId), {
        room: chosenRoom,
        teacherId: teacherInfo.teacherId,
        teacherCode: teacherInfo.teacherCode,
        teacherName: teacherInfo.name,
        enrollmentStatus: 'approved',
        pendingTeacherId: null,
        pendingTeacherName: null,
      });

      await setDoc(doc(db, 'student_requests', `${teacherInfo.teacherId}_${student.docId}`), {
        teacherId: teacherInfo.teacherId,
        teacherName: teacherInfo.name,
        studentDocId: student.docId,
        status: 'approved',
        assignedRoom: chosenRoom,
        reviewedAt: new Date().toISOString(),
      }, { merge: true });

      showSuccessToast();
    } catch (e) {
      Alert.alert("Error", "Could not update student room.");
    }
  };

  const handleSendFeedback = async () => {
    if (!selectedStudent) return;
    const finalMsg = tempMsg.trim() || FEEDBACK_PRESETS[feedbackType][0];
    try {
      await addDoc(collection(db, 'feedbacks'), {
        studentDocId: selectedStudent.docId,
        studentEmail: selectedStudent.email,
        studentName: selectedStudent.name,
        teacherId: teacherInfo.teacherId || null,
        teacherName: teacherInfo.name,
        senderRole: 'teacher',
        senderName: teacherInfo.name,
        statusTag: feedbackType,
        message: finalMsg,
        createdAt: new Date().toISOString(),
      });

      await updateDoc(doc(db, 'users', selectedStudent.docId), {
        feedback: finalMsg,
        feedbackStatus: feedbackType,
        feedbackTeacherName: `Teacher ${teacherInfo.name}`,
        feedbackUpdatedAt: new Date().toISOString(),
      });
      showSuccessToast();
    } catch (e) {
      Alert.alert("Error", "Could not save feedback.");
    }
  };

  const handleRemoveStudent = async () => {
    if (!selectedStudent) return;
    try {
      await updateDoc(doc(db, 'users', selectedStudent.docId), {
        room: 'Unassigned',
        teacherId: null,
        teacherCode: null,
        teacherName: null,
        enrollmentStatus: 'none',
        pendingTeacherId: null,
        pendingTeacherName: null,
      });
      showSuccessToast();
    } catch (e) {
      Alert.alert("Error", "Could not remove student.");
    }
  };

  const sections = [
    {
      title: `MY CLASS STUDENTS (${enrolledStudents.length})`,
      data: enrolledStudents,
      isUnassignedSection: false,
    },
    ...(unassignedStudents.length > 0
      ? [{
          title: `NEWLY REGISTERED / UNASSIGNED (${unassignedStudents.length})`,
          data: unassignedStudents,
          isUnassignedSection: true,
        }]
      : []),
  ];

  const assignablePool = [...unassignedStudents, ...enrolledStudents];

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.title}>Manage Students</Text>
              {!!teacherInfo.teacherId && (
                <Text style={styles.subCode}>Teacher {teacherInfo.name} • {teacherInfo.teacherId}</Text>
              )}
            </View>
            <TouchableOpacity
              style={styles.plusBtn}
              onPress={() => {
                setSelectedStudent(null);
                setTargetRoom(rooms[0] || 'ROOM 1');
                setActiveModal('add_new');
              }}
            >
              <Ionicons name="add" size={26} color="white" />
            </TouchableOpacity>
          </View>

          <SectionList
            sections={sections}
            keyExtractor={(item) => item.docId}
            stickySectionHeadersEnabled={false}
            renderSectionHeader={({ section: { title } }) => (
              <Text style={styles.sectionHeading}>{title}</Text>
            )}
            ListEmptyComponent={
              <View style={styles.emptyCard}>
                <Ionicons name="people-outline" size={38} color="#B0BEC5" />
                <Text style={styles.emptyListText}>
                  No registered student accounts yet. When a student signs in, they will appear here automatically.
                </Text>
              </View>
            }
            renderItem={({ item, section }) => (
              <View style={styles.card}>
                <TouchableOpacity
                  style={{ flex: 1 }}
                  onPress={() => navigation.navigate('StudentDetail', { student: item })}
                >
                  <Text style={styles.stName}>{item.name}</Text>
                  <Text style={styles.stEmail}>{item.email}</Text>
                  <Text style={[styles.stRoom, { color: section.isUnassignedSection ? '#EF6C00' : COLORS.primary }]}>
                    {section.isUnassignedSection ? 'Unassigned • Tap + to add to room' : `${item.room} • ${item.xp} XP`}
                  </Text>
                </TouchableOpacity>

                <View style={styles.iconCol}>
                  <TouchableOpacity onPress={() => { setSelectedStudent(item); setActiveModal('assign'); }}>
                    <Ionicons name="add-circle-outline" size={26} color={COLORS.success} />
                  </TouchableOpacity>
                  {!section.isUnassignedSection && (
                    <>
                      <TouchableOpacity onPress={() => { setSelectedStudent(item); setFeedbackType('Active Reader'); setTempMsg(''); setActiveModal('feedback'); }}>
                        <Ionicons name="chatbubble-ellipses-outline" size={24} color={COLORS.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => { setSelectedStudent(item); setActiveModal('delete'); }}>
                        <Ionicons name="trash-outline" size={24} color="#FF5252" />
                      </TouchableOpacity>
                    </>
                  )}
                </View>
              </View>
            )}
          />
        </View>
      </SafeAreaView>

      <Modal visible={activeModal === 'add_new'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add & Assign Student (+)</Text>
            <Text style={styles.modalLabel}>1. CHOOSE REGISTERED STUDENT:</Text>
            <ScrollView style={{ maxHeight: 190, marginBottom: 14 }}>
              {assignablePool.length === 0 ? (
                <Text style={{ color: '#90A4AE', textAlign: 'center', paddingVertical: 15 }}>
                  No available student accounts found.
                </Text>
              ) : (
                assignablePool.map(st => {
                  const isSelected = selectedStudent?.docId === st.docId;
                  return (
                    <TouchableOpacity
                      key={st.docId}
                      style={[styles.pickRow, isSelected && styles.pickRowActive]}
                      onPress={() => setSelectedStudent(st)}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.pickName, isSelected && { color: 'white' }]}>{st.name}</Text>
                        <Text style={[styles.pickEmail, isSelected && { color: 'rgba(255,255,255,0.85)' }]}>{st.email}</Text>
                      </View>
                      <Text style={[styles.pickRoom, isSelected && { color: 'white' }]}>
                        {st.teacherId ? st.room : 'Unassigned'}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>

            <Text style={styles.modalLabel}>2. SELECT ROOM:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 16 }}>
              {rooms.map(r => (
                <TouchableOpacity
                  key={r}
                  style={[styles.roomChip, targetRoom === r && styles.roomChipActive]}
                  onPress={() => setTargetRoom(r)}
                >
                  <Text style={[styles.roomChipText, targetRoom === r && styles.roomChipTextActive]}>{r}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <GameButton
              title="ASSIGN TO CLASS"
              color={COLORS.success}
              onPress={() => {
                if (!selectedStudent) {
                  Alert.alert("Select Student", "Please tap a student first.");
                  return;
                }
                handleAssignRoom(selectedStudent, targetRoom);
              }}
            />
            <TouchableOpacity onPress={() => setActiveModal(null)}>
              <Text style={styles.cancelText}>CANCEL</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={activeModal === 'feedback'} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Give Feedback ✨</Text>
            <View style={styles.tabRow}>
              <TouchableOpacity style={[styles.tab, feedbackType === 'Active Reader' && { backgroundColor: COLORS.success }]} onPress={() => setFeedbackType('Active Reader')}>
                <Text style={[styles.tabText, feedbackType === 'Active Reader' && { color: 'white' }]}>ACTIVE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.tab, feedbackType === 'Needs Help' && { backgroundColor: '#FF5252' }]} onPress={() => setFeedbackType('Needs Help')}>
                <Text style={[styles.tabText, feedbackType === 'Needs Help' && { color: 'white' }]}>NEEDS HELP</Text>
              </TouchableOpacity>
            </View>
            <View style={styles.presetGrid}>
              {FEEDBACK_PRESETS[feedbackType].map(p => (
                <TouchableOpacity key={p} style={[styles.phraseBtn, tempMsg === p && { backgroundColor: COLORS.primary }]} onPress={() => setTempMsg(p)}>
                  <Text style={[styles.phraseText, tempMsg === p && { color: 'white' }]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput style={styles.input} placeholder="Type message..." multiline value={tempMsg} onChangeText={setTempMsg} />
            <GameButton title="SEND FEEDBACK" color={COLORS.primary} onPress={handleSendFeedback} />
            <TouchableOpacity onPress={() => setActiveModal(null)}><Text style={styles.cancelText}>CANCEL</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={activeModal === 'delete'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { alignItems: 'center' }]}>
            <View style={styles.warnIcon}><Ionicons name="hand-right" size={40} color="white" /></View>
            <Text style={styles.modalTitle}>Wait! ✋</Text>
            <Text style={styles.modalSubText}>Remove {selectedStudent?.name} from your class?</Text>
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.confirmBtn} onPress={handleRemoveStudent}>
                <Text style={styles.btnText}>YES, REMOVE</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.confirmBtn, { backgroundColor: COLORS.muted }]} onPress={() => setActiveModal(null)}>
                <Text style={[styles.btnText, { color: '#455A64' }]}>CANCEL</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={activeModal === 'assign'} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Assign Room 📍</Text>
            {rooms.map(r => (
              <TouchableOpacity key={r} style={styles.optionBtn} onPress={() => handleAssignRoom(selectedStudent, r)}>
                <Text style={styles.optionText}>{r}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity onPress={() => setActiveModal(null)}><Text style={styles.cancelText}>CANCEL</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={activeModal === 'success'} transparent animationType="fade">
        <View style={styles.successOverlay}>
          <LinearGradient colors={[COLORS.success, '#8BC34A']} style={styles.successCard}>
            <Ionicons name="checkmark-circle" size={40} color="white" />
            <Text style={styles.successText}>SUCCESSFULLY UPDATED!</Text>
          </LinearGradient>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 10 : 0 },
  container: { flex: 1, padding: 25 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title: { fontSize: 28, fontWeight: '900', color: COLORS.text },
  subCode: { fontSize: 11, fontWeight: '800', color: COLORS.primary, marginTop: 2 },
  plusBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: COLORS.primary, justifyContent: 'center', alignItems: 'center', elevation: 4 },
  sectionHeading: { fontSize: 11, fontWeight: '900', color: '#78909C', letterSpacing: 1.2, marginTop: 10, marginBottom: 10 },
  emptyCard: { backgroundColor: 'white', borderRadius: 24, padding: 26, alignItems: 'center', marginTop: 20, elevation: 2 },
  emptyListText: { textAlign: 'center', color: COLORS.muted, marginTop: 10, fontWeight: '700', fontSize: 12, lineHeight: 18 },
  card: { backgroundColor: 'white', padding: 18, borderRadius: 25, flexDirection: 'row', alignItems: 'center', marginBottom: 12, elevation: 4 },
  stName: { fontSize: 15, fontWeight: '900', color: COLORS.text },
  stEmail: { fontSize: 11, fontWeight: '600', color: '#78909C', marginTop: 1 },
  stRoom: { fontSize: 11, fontWeight: 'bold', marginTop: 4 },
  iconCol: { gap: 12, borderLeftWidth: 1, borderLeftColor: '#F5F5F5', paddingLeft: 14, flexDirection: 'row', alignItems: 'center' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 25 },
  modalCard: { backgroundColor: 'white', borderRadius: 35, padding: 25 },
  modalTitle: { fontSize: 20, fontWeight: '900', textAlign: 'center', color: COLORS.text, marginBottom: 15 },
  modalLabel: { fontSize: 10, fontWeight: '900', color: '#90A4AE', marginBottom: 8 },
  pickRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: '#F5F5F5', marginBottom: 8 },
  pickRowActive: { backgroundColor: COLORS.primary },
  pickName: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  pickEmail: { fontSize: 10, fontWeight: '600', color: '#78909C' },
  pickRoom: { fontSize: 11, fontWeight: '700', color: '#78909C' },
  roomChip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, backgroundColor: '#F5F5F5' },
  roomChipActive: { backgroundColor: COLORS.text },
  roomChipText: { fontSize: 11, fontWeight: '800', color: '#607D8B' },
  roomChipTextActive: { color: 'white' },
  tabRow: { flexDirection: 'row', gap: 10, marginBottom: 15 },
  tab: { flex: 1, padding: 10, borderRadius: 12, backgroundColor: '#F5F5F5', alignItems: 'center' },
  tabText: { color: '#B0BEC5', fontWeight: '900', fontSize: 10 },
  presetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 15 },
  phraseBtn: { backgroundColor: '#F5F5F5', padding: 8, borderRadius: 8, borderWidth: 1, borderColor: '#ECEFF1' },
  phraseText: { fontSize: 9, fontWeight: 'bold', color: '#78909C' },
  input: { backgroundColor: '#F5F5F5', borderRadius: 15, padding: 12, height: 60, textAlignVertical: 'top', marginBottom: 15 },
  warnIcon: { backgroundColor: '#FF5252', width: 70, height: 70, borderRadius: 35, justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: 15 },
  modalSubText: { textAlign: 'center', color: COLORS.muted, marginBottom: 20 },
  btnRow: { flexDirection: 'row', gap: 10 },
  confirmBtn: { flex: 1, backgroundColor: '#FF5252', padding: 15, borderRadius: 15, alignItems: 'center' },
  btnText: { color: 'white', fontWeight: '900' },
  optionBtn: { backgroundColor: '#F5F5F5', padding: 15, borderRadius: 15, marginBottom: 10, alignItems: 'center' },
  optionText: { fontWeight: 'bold', color: COLORS.primary },
  cancelText: { textAlign: 'center', marginTop: 15, fontWeight: '900', color: '#455A64', fontSize: 13 },
  successOverlay: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  successCard: { padding: 30, borderRadius: 30, alignItems: 'center', elevation: 10 },
  successText: { color: 'white', fontWeight: '900', marginTop: 10 }
});

export default TeacherStudents;