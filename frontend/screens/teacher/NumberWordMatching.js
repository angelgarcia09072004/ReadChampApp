import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, SafeAreaView, StatusBar, Platform, TextInput, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

const NumberWordMatching = ({ route, navigation }) => {
  const { roomName = 'ROOM 1', levelId = 1 } = route.params ?? {};
  
  const [pairs, setPairs] = useState([
    { num: '1', word: 'One' },
    { num: '2', word: 'Two' },
    { num: '3', word: 'Three' }
  ]);

  useEffect(() => {
    const loadData = async () => {
      try {
        const cleanRoom = roomName.replace(/[^a-z0-9]/gi, '_');
        const snap = await getDoc(doc(db, 'levels', `number_${cleanRoom}_lvl_${levelId}`));
        if (snap.exists() && snap.data().pairs) {
          setPairs(snap.data().pairs);
        }
      } catch (e) {}
    };
    loadData();
  }, [roomName, levelId]);

  const handleUpdate = (index, field, value) => {
    const updated = [...pairs];
    updated[index][field] = value;
    setPairs(updated);
  };

  const handleSave = async () => {
    try {
      const cleanRoom = roomName.replace(/[^a-z0-9]/gi, '_');
      await setDoc(doc(db, 'levels', `number_${cleanRoom}_lvl_${levelId}`), {
        roomName,
        levelId,
        moduleType: 'number_matching',
        pairs,
        updatedAt: new Date().toISOString()
      });
      Alert.alert("Saved! 💾", `Number Matching pairs for Level ${levelId} saved.`);
      navigation.goBack();
    } catch (e) {
      Alert.alert("Error", "Could not save.");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />

      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerSub}>{roomName} • LEVEL {levelId}</Text>
            <Text style={styles.headerTitle}>Number + Word</Text>
          </View>
          <View style={{ width: 45 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.infoText}>Set 3 Number-to-Word pairs for Level {levelId}:</Text>

          {pairs.map((pair, idx) => (
            <View key={idx} style={styles.card}>
              <View style={styles.pairRow}>
                <View style={styles.inputWrap}>
                  <Text style={styles.label}>DIGIT</Text>
                  <TextInput
                    style={[styles.input, { fontSize: 20, textAlign: 'center' }]}
                    value={pair.num}
                    keyboardType="number-pad"
                    onChangeText={(t) => handleUpdate(idx, 'num', t)}
                    placeholder="1"
                  />
                </View>

                <Ionicons name="swap-horizontal" size={22} color="#90A4AE" style={{ marginTop: 15 }} />

                <View style={[styles.inputWrap, { flex: 2 }]}>
                  <Text style={styles.label}>WORD FORM</Text>
                  <TextInput
                    style={styles.input}
                    value={pair.word}
                    onChangeText={(t) => handleUpdate(idx, 'word', t)}
                    placeholder="One"
                    placeholderTextColor="#B0BEC5"
                  />
                </View>
              </View>
            </View>
          ))}
          <View style={{ height: 80 }} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
            <LinearGradient colors={['#FB8C00', '#EF6C00']} style={styles.saveGrad}>
              <Ionicons name="save-outline" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={styles.saveText}>SAVE NUMBER ACTIVITY</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  safeArea: { flex: 1, paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight + 5 : 0 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 10 },
  backBtn: { backgroundColor: 'white', padding: 10, borderRadius: 15, elevation: 3 },
  headerCenter: { alignItems: 'center' },
  headerSub: { fontSize: 10, fontWeight: '800', color: COLORS.muted, letterSpacing: 1.5 },
  headerTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text, marginTop: 2 },
  scroll: { padding: 20 },
  infoText: { fontSize: 12, fontWeight: '700', color: '#546E7A', marginBottom: 15 },
  card: { backgroundColor: 'white', borderRadius: 22, padding: 16, marginBottom: 12, elevation: 3 },
  pairRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  inputWrap: { flex: 1 },
  label: { fontSize: 9, fontWeight: '900', color: '#B0BEC5', marginBottom: 4 },
  input: { height: 50, backgroundColor: '#F8FBFF', borderWidth: 1.5, borderColor: '#CFD8DC', borderRadius: 12, paddingHorizontal: 12, fontSize: 15, fontWeight: '700', color: COLORS.text },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 14, elevation: 12 },
  saveBtn: { borderRadius: 18, overflow: 'hidden' },
  saveGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15 },
  saveText: { color: 'white', fontWeight: '900', fontSize: 14 }
});

export default NumberWordMatching;