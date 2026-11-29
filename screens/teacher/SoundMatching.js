import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, StatusBar, Platform, TextInput, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Speech from 'expo-speech';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

const getLevelSoundDefaults = (lvl) => [
  { id: '1', word: lvl === 1 ? 'Cat' : 'Dog', distractor1: 'Bat', distractor2: 'Rat' },
  { id: '2', word: lvl === 1 ? 'Sun' : 'Moon', distractor1: 'Fun', distractor2: 'Run' },
  { id: '3', word: lvl === 1 ? 'Pen' : 'Book', distractor1: 'Hen', distractor2: 'Ten' },
];

const SoundMatching = ({ route, navigation }) => {
  const { roomName = 'ROOM 1', levelId = 1 } = route.params ?? {};
  const [items, setItems] = useState(getLevelSoundDefaults(levelId));

  useEffect(() => {
    const loadSoundData = async () => {
      try {
        const cleanRoom = roomName.replace(/[^a-z0-9]/gi, '_');
        const snap = await getDoc(doc(db, 'levels', `sound_${cleanRoom}_lvl_${levelId}`));
        if (snap.exists() && snap.data().items) {
          setItems(snap.data().items);
        }
      } catch (e) {}
    };
    loadSoundData();
  }, [roomName, levelId]);

  const handleUpdate = (index, field, value) => {
    const updated = [...items];
    updated[index][field] = value;
    setItems(updated);
  };

  const testListen = (word) => {
    if (word) Speech.speak(word, { rate: 0.85, pitch: 1.0 });
  };

  // Only SAVES the activity (Publishing is done in the Room screen!)
  const handleSaveActivity = async () => {
    try {
      const cleanRoom = roomName.replace(/[^a-z0-9]/gi, '_');
      await setDoc(doc(db, 'levels', `sound_${cleanRoom}_lvl_${levelId}`), {
        roomName,
        levelId,
        moduleType: 'sound_matching',
        items,
        updatedAt: new Date().toISOString()
      });

      Alert.alert("Saved! 💾", `Sound Matching questions for Level ${levelId} saved.`);
      navigation.goBack();
    } catch (e) {
      Alert.alert("Error", "Could not save to cloud.");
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
            <Text style={styles.headerTitle}>Sound Matching Setup</Text>
          </View>
          <View style={{ width: 45 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <Text style={styles.infoText}>Set 3 target words for students to listen to and recognize:</Text>

          {items.map((item, idx) => (
            <View key={item.id} style={styles.card}>
              <View style={styles.cardTop}>
                <Text style={styles.itemTitle}>Word #{idx + 1}</Text>
                <TouchableOpacity style={styles.listenBtn} onPress={() => testListen(item.word)}>
                  <Ionicons name="volume-high" size={16} color="#7B1FA2" />
                  <Text style={styles.listenText}>Listen</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.label}>CORRECT WORD (AI WILL PRONOUNCE THIS)</Text>
              <TextInput
                style={[styles.input, styles.inputCorrect]}
                value={item.word}
                onChangeText={(t) => handleUpdate(idx, 'word', t)}
                placeholder="e.g. Cat"
                placeholderTextColor="#B0BEC5"
              />

              <Text style={styles.label}>DISTRACTOR 1 (WRONG CHOICE)</Text>
              <TextInput
                style={styles.input}
                value={item.distractor1}
                onChangeText={(t) => handleUpdate(idx, 'distractor1', t)}
                placeholder="e.g. Bat"
                placeholderTextColor="#B0BEC5"
              />

              <Text style={styles.label}>DISTRACTOR 2 (WRONG CHOICE)</Text>
              <TextInput
                style={styles.input}
                value={item.distractor2}
                onChangeText={(t) => handleUpdate(idx, 'distractor2', t)}
                placeholder="e.g. Rat"
                placeholderTextColor="#B0BEC5"
              />
            </View>
          ))}

          <View style={{ height: 100 }} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveActivity}>
            <LinearGradient colors={['#7B1FA2', '#4A148C']} style={styles.saveGrad}>
              <Ionicons name="save-outline" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={styles.saveText}>SAVE SOUND ACTIVITY</Text>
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
  card: { backgroundColor: 'white', borderRadius: 24, padding: 18, marginBottom: 15, elevation: 3 },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  itemTitle: { fontSize: 16, fontWeight: '900', color: COLORS.text },
  listenBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F3E5F5', paddingHorizontal: 10, paddingVertical: 6, borderRadius: 12 },
  listenText: { fontSize: 11, fontWeight: '800', color: '#7B1FA2' },
  label: { fontSize: 9, fontWeight: '900', color: '#B0BEC5', marginBottom: 4, marginTop: 8 },
  input: { height: 46, backgroundColor: '#F8FBFF', borderWidth: 1.5, borderColor: '#CFD8DC', borderRadius: 12, paddingHorizontal: 14, fontSize: 14, fontWeight: '700', color: COLORS.text },
  inputCorrect: { borderColor: '#7B1FA2', backgroundColor: '#F3E5F5' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 14, elevation: 12 },
  saveBtn: { borderRadius: 18, overflow: 'hidden' },
  saveGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15 },
  saveText: { color: 'white', fontWeight: '900', fontSize: 14 }
});

export default SoundMatching;