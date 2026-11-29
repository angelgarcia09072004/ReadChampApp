import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Image, TextInput, SafeAreaView,
  Dimensions, Alert, ActivityIndicator, TouchableOpacity,
  KeyboardAvoidingView, Platform, ScrollView
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, setDoc, updateDoc, collection, query, where, getDocs } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

const { width } = Dimensions.get('window');

const generateUniqueTeacherId = async () => {
  for (let i = 0; i < 10; i++) {
    const candidate = `TCH-${Math.floor(100000 + Math.random() * 900000)}`;
    const snap = await getDocs(query(collection(db, 'users'), where('teacherId', '==', candidate)));
    if (snap.empty) return candidate;
  }
  return `TCH-${Date.now().toString().slice(-6)}`;
};

const generateUniqueTeacherCode = async (rawName) => {
  const firstToken = (rawName || 'TEACH').split(/[.\s_@-]+/)[0];
  const cleanPrefix = firstToken.replace(/[^a-zA-Z]/g, '').toUpperCase().slice(0, 8) || 'TEACH';

  for (let i = 0; i < 15; i++) {
    const num = Math.floor(100 + Math.random() * 900);
    const candidate = `${cleanPrefix}-${num}`;
    const snap = await getDocs(query(collection(db, 'users'), where('teacherCode', '==', candidate)));
    if (snap.empty) return candidate;
  }
  return `${cleanPrefix}-${Date.now().toString().slice(-3)}`;
};

const LoginScreen = ({ navigation }) => {
  const [selectedRole, setSelectedRole] = useState('student');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const completeLogin = async (docId, userDocRef, existingData, finalRole, cleanEmail, cleanName) => {
    const resolvedName = cleanName || existingData?.name || cleanEmail.split('@')[0];
    const userPayload = {
      ...(existingData || {}),
      email: cleanEmail,
      role: finalRole,
      name: resolvedName,
    };

    const updates = { role: finalRole };
    if (cleanName && cleanName !== existingData?.name) updates.name = cleanName;

    if (finalRole === 'teacher') {
      if (!userPayload.teacherId) {
        userPayload.teacherId = await generateUniqueTeacherId();
        updates.teacherId = userPayload.teacherId;
      }
      if (!userPayload.teacherCode) {
        userPayload.teacherCode = await generateUniqueTeacherCode(resolvedName);
        updates.teacherCode = userPayload.teacherCode;
      }
    } else {
      if (userPayload.room === undefined) {
        userPayload.room = 'Unassigned';
        updates.room = 'Unassigned';
      }
      if (userPayload.teacherId === undefined) {
        userPayload.teacherId = null;
        updates.teacherId = null;
      }
      if (userPayload.enrollmentStatus === undefined) {
        userPayload.enrollmentStatus = 'none';
        updates.enrollmentStatus = 'none';
      }
      if (userPayload.points === undefined) {
        userPayload.points = 0;
        updates.points = 0;
      }
      if (userPayload.progress === undefined) {
        userPayload.progress = 0;
        updates.progress = 0;
      }
    }

    await updateDoc(userDocRef, updates);

    const sessionUser = {
      docId,
      email: userPayload.email,
      role: finalRole,
      name: userPayload.name,
      teacherId: userPayload.teacherId || null,
      teacherCode: userPayload.teacherCode || null,
      room: userPayload.room || 'Unassigned',
    };
    await AsyncStorage.setItem('user', JSON.stringify(sessionUser));

    if (finalRole === 'student') {
      navigation.replace('MainTabs');
    } else {
      navigation.replace('TeacherTabs');
    }
  };

  const handleSignIn = async () => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (!cleanEmail || !password) {
      Alert.alert("Missing Fields", "Please enter your NEU email and password.");
      return;
    }

    if (!cleanEmail.endsWith('@neu.edu.ph')) {
      Alert.alert("Access Denied ❌", "Only official @neu.edu.ph accounts can sign in.");
      return;
    }

    if (password.length < 6) {
      Alert.alert("Password Error", "Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    try {
      const docId = cleanEmail.replace(/[^a-z0-9]/g, '_');
      const userDocRef = doc(db, 'users', docId);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        const existingData = userDoc.data();

        if (existingData.password !== password) {
          Alert.alert("Incorrect Password", "The password you entered does not match our records.");
          setLoading(false);
          return;
        }

        // If the saved role differs from what was selected, ask to switch or keep!
        if (existingData.role && existingData.role !== selectedRole) {
          setLoading(false);
          Alert.alert(
            "Role Mismatch",
            `This account (${cleanEmail}) is currently saved as a ${existingData.role.toUpperCase()}, but you selected ${selectedRole.toUpperCase()}.`,
            [
              {
                text: `Continue as ${existingData.role.toUpperCase()}`,
                onPress: async () => {
                  setLoading(true);
                  await completeLogin(docId, userDocRef, existingData, existingData.role, cleanEmail, cleanName);
                  setLoading(false);
                },
              },
              {
                text: `Switch to ${selectedRole.toUpperCase()}`,
                onPress: async () => {
                  setLoading(true);
                  await completeLogin(docId, userDocRef, existingData, selectedRole, cleanEmail, cleanName);
                  setLoading(false);
                },
              },
            ]
          );
          return;
        }

        await completeLogin(docId, userDocRef, existingData, existingData.role || selectedRole, cleanEmail, cleanName);
      } else {
        const defaultName = cleanName || cleanEmail.split('@')[0];
        const newPayload = {
          email: cleanEmail,
          name: defaultName,
          password,
          role: selectedRole,
          createdAt: new Date().toISOString(),
        };

        if (selectedRole === 'teacher') {
          newPayload.teacherId = await generateUniqueTeacherId();
          newPayload.teacherCode = await generateUniqueTeacherCode(defaultName);
        } else {
          newPayload.room = 'Unassigned';
          newPayload.teacherId = null;
          newPayload.teacherName = null;
          newPayload.enrollmentStatus = 'none';
          newPayload.points = 0;
          newPayload.streak = 0;
          newPayload.badges = [];
          newPayload.completedLevels = [];
          newPayload.progress = 0;
        }

        await setDoc(userDocRef, newPayload);

        const sessionUser = {
          docId,
          email: newPayload.email,
          role: selectedRole,
          name: newPayload.name,
          teacherId: newPayload.teacherId || null,
          teacherCode: newPayload.teacherCode || null,
          room: newPayload.room || 'Unassigned',
        };
        await AsyncStorage.setItem('user', JSON.stringify(sessionUser));

        if (selectedRole === 'student') {
          navigation.replace('MainTabs');
        } else {
          navigation.replace('TeacherTabs');
        }
      }
    } catch (error) {
      console.error(error);
      Alert.alert("Sign In Error", "Could not connect to database. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scrollContent}>

            <View style={styles.imageContainer}>
              <Image source={require('../../assets/mascot.png')} style={styles.mascot} resizeMode="contain" />
            </View>

            <View style={styles.formCard}>
              <Text style={styles.title}>ReadChamp</Text>
              <Text style={styles.subtitle}>NEU Reading Companion</Text>

              <Text style={styles.labelCenter}>I AM A:</Text>
              <View style={styles.roleContainer}>
                {['student', 'teacher'].map((role) => (
                  <TouchableOpacity
                    key={role}
                    style={[
                      styles.roleButton,
                      selectedRole === role && { backgroundColor: COLORS.primary, borderColor: COLORS.primary }
                    ]}
                    onPress={() => setSelectedRole(role)}
                  >
                    <Text style={[styles.roleButtonText, selectedRole === role && { color: 'white' }]}>
                      {role.toUpperCase()}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>
                  {selectedRole === 'teacher' ? 'TEACHER NAME / NICKNAME' : 'STUDENT FULL NAME'}
                </Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder={selectedRole === 'teacher' ? 'e.g. Pinky' : 'e.g. Angel Anne Garcia'}
                  placeholderTextColor="#BDBDBD"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>NEU EMAIL</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@neu.edu.ph"
                  placeholderTextColor="#BDBDBD"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>PASSWORD</Text>
                <View style={styles.passwordWrapper}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    value={password}
                    onChangeText={setPassword}
                    placeholder="••••••••"
                    placeholderTextColor="#BDBDBD"
                    secureTextEntry={!showPassword}
                  />
                  <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowPassword(!showPassword)}>
                    <Ionicons name={showPassword ? "eye-off" : "eye"} size={22} color="#B0BEC5" />
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.buttonWrapper}>
                {loading ? (
                  <ActivityIndicator size="large" color={COLORS.primary} />
                ) : (
                  <TouchableOpacity style={styles.signInButton} onPress={handleSignIn}>
                    <Text style={styles.signInButtonText}>ENTER READCHAMP</Text>
                  </TouchableOpacity>
                )}
              </View>

              <Text style={styles.domainNotice}>
                🔒 Only <Text style={{ fontWeight: 'bold', color: COLORS.primary }}>@neu.edu.ph</Text> accounts can enter.
              </Text>
            </View>

          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1 },
  scrollContent: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 40 },
  imageContainer: { justifyContent: 'center', alignItems: 'center', marginBottom: -30, zIndex: 1 },
  mascot: { width: width * 0.65, height: width * 0.65 },
  formCard: { backgroundColor: 'white', width: width * 0.9, borderRadius: 35, padding: 25, elevation: 10 },
  title: { fontSize: 32, fontWeight: '900', color: COLORS.primary, textAlign: 'center' },
  subtitle: { fontSize: 13, fontWeight: '700', color: '#90A4AE', marginBottom: 20, textAlign: 'center' },
  labelCenter: { fontSize: 11, fontWeight: '900', color: '#B0BEC5', textAlign: 'center', marginBottom: 10 },
  roleContainer: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  roleButton: { flex: 1, marginHorizontal: 4, paddingVertical: 10, borderRadius: 12, borderWidth: 2, borderColor: '#F0F0F0', alignItems: 'center' },
  roleButtonText: { fontSize: 11, fontWeight: '900', color: '#B0BEC5' },
  inputGroup: { marginBottom: 15, width: '100%' },
  label: { fontSize: 11, fontWeight: '900', color: '#B0BEC5', marginBottom: 5, marginLeft: 5 },
  input: { backgroundColor: '#F7F7F7', padding: 14, borderRadius: 15, borderWidth: 2, borderColor: '#E5E5E5', fontSize: 14, color: '#4B4B4B' },
  passwordWrapper: { position: 'relative', justifyContent: 'center' },
  passwordInput: { paddingRight: 50 },
  eyeIcon: { position: 'absolute', right: 15, height: '100%', justifyContent: 'center' },
  buttonWrapper: { marginTop: 15 },
  signInButton: {
    backgroundColor: '#0288D1',
    paddingVertical: 16,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4
  },
  signInButtonText: { color: 'white', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 },
  domainNotice: { marginTop: 20, fontSize: 11, color: '#90A4AE', textAlign: 'center' }
});

export default LoginScreen;