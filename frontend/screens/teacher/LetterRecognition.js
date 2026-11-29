import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  SafeAreaView, StatusBar, Platform, TextInput, Alert
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { doc, getDoc, setDoc } from 'firebase/firestore';

import { db } from '../../services/firebaseConfig';
import { COLORS } from '../../theme';

// Generates recommended ABC pairs depending on which level is opened!
const getLevelDefaults = (lvl) => {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
  const startIndex = (lvl - 1) * 3;
  return [
    { uppercase: alphabet[startIndex % 26] || 'A', lowercase: (alphabet[startIndex % 26] || 'A').toLowerCase() },
    { uppercase: alphabet[(startIndex + 1) % 26] || 'B', lowercase: (alphabet[(startIndex + 1) % 26] || 'B').toLowerCase() },
    { uppercase: alphabet[(startIndex + 2) % 26] || 'C', lowercase: (alphabet[(startIndex + 2) % 26] || 'C').toLowerCase() },
  ];
};

const LetterRecognition = ({ route, navigation }) => {
  const { roomName = 'ROOM 1', levelId = 1 } = route.params ?? {};
  const [pairs, setPairs] = useState(getLevelDefaults(levelId));
  const [isPublished, setIsPublished] = useState(levelId === 1);

  // 1. Load saved pairs for this exact level from Firestore
  useEffect(() => {
    const loadLevelData = async () => {
      try {
        const cleanRoom = roomName.replace(/[^a-z0-9]/gi, '_');
        const docId = `letter_${cleanRoom}_lvl_${levelId}`;
        const snap = await getDoc(doc(db, 'levels', docId));

        if (snap.exists() && snap.data().pairs) {
          setPairs(snap.data().pairs);
          setIsPublished(Boolean(snap.data().isPublished));
        } else {
          // Use smart defaults for this level
          setPairs(getLevelDefaults(levelId));
        }
      } catch (e) {
        console.log("Using level defaults");
      }
    };
    loadLevelData();
  }, [roomName, levelId]);

  // Auto-pair lowercase when teacher types uppercase
  const handleUpdateLetter = (index, field, value) => {
    const updated = [...pairs];
    if (field === 'uppercase') {
      updated[index].uppercase = value.toUpperCase();
      if (!updated[index].lowercase || updated[index].lowercase === updated[index].uppercase.toLowerCase()) {
        updated[index].lowercase = value.toLowerCase();
      }
    } else {
      updated[index].lowercase = value.toLowerCase();
    }
    setPairs(updated);
  };

  const handleAddPair = () => {
    if (pairs.length >= 6) {
      Alert.alert("Max Pairs", "A level can have up to 6 letter pairs.");
      return;
    }
    setPairs([...pairs, { uppercase: '', lowercase: '' }]);
  };

  const handleRemovePair = (index) => {
    if (pairs.length <= 2) {
      Alert.alert("Min Pairs", "Each level must have at least 2 pairs.");
      return;
    }
    setPairs(pairs.filter((_, idx) => idx !== index));
  };

  // 2. Publish to Firestore Cloud (Unlocks on student's map immediately!)
  const handlePublishLevel = async () => {
    const cleanRoom = roomName.replace(/[^a-z0-9]/gi, '_');

    try {
      // A. Save the level's letters
      await setDoc(doc(db, 'levels', `letter_${cleanRoom}_lvl_${levelId}`), {
        roomName,
        levelId,
        moduleType: 'letter_recognition',
        pairs,
        isPublished: true,
        updatedAt: new Date().toISOString()
      });

      // B. Unlock this level on the student adventure map!
      await setDoc(doc(db, 'published_levels', `${cleanRoom}_level_${levelId}`), {
        roomName,
        level: levelId,
        isPublished: true,
        updatedAt: new Date().toISOString()
      });

      setIsPublished(true);
      Alert.alert(
        "Level " + levelId + " Published! 🚀", 
        `Students in ${roomName} can now open Level ${levelId} and play these letter pairs!`
      );
    } catch (e) {
      Alert.alert("Error", "Could not sync with the cloud.");
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />
      <LinearGradient colors={['#E1F5FE', '#FCE4EC']} style={StyleSheet.absoluteFill} />

      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={COLORS.text} />
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerSub}>{roomName} • LETTER RECOGNITION</Text>
            <Text style={styles.headerTitle}>Level {levelId} Setup</Text>
          </View>
          <View style={{ width: 45 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <View>
                <Text style={styles.cardTitle}>Letter Pairs for Level {levelId}</Text>
                <Text style={styles.cardSub}>
                  {levelId === 1 ? "Level 1 is your built-in template guide." : "Customize letters students will match."}
                </Text>
              </View>
              <View style={[styles.statusTag, isPublished ? styles.tagLive : styles.tagDraft]}>
                <Text style={[styles.statusTagText, isPublished ? {color: '#2E7D32'} : {color: '#546E7A'}]}>
                  {isPublished ? "LIVE 🟢" : "DRAFT 🔒"}
                </Text>
              </View>
            </View>

            {/* List of 3 Letter Pairs for this Level */}
            {pairs.map((pair, idx) => (
              <View key={idx} style={styles.pairRow}>
                <View style={styles.indexCircle}><Text style={styles.indexText}>{idx + 1}</Text></View>
                
                <View style={styles.inputWrap}>
                  <Text style={styles.inputLabel}>UPPERCASE</Text>
                  <TextInput
                    style={[styles.letterInput, styles.upperInput]}
                    maxLength={1}
                    value={pair.uppercase}
                    onChangeText={(t) => handleUpdateLetter(idx, 'uppercase', t)}
                    placeholder="A"
                    placeholderTextColor="#B0BEC5"
                    autoCapitalize="characters"
                  />
                </View>

                <Ionicons name="swap-horizontal" size={20} color="#90A4AE" style={{marginTop: 15}} />

                <View style={styles.inputWrap}>
                  <Text style={styles.inputLabel}>LOWERCASE</Text>
                  <TextInput
                    style={[styles.letterInput, styles.lowerInput]}
                    maxLength={1}
                    value={pair.lowercase}
                    onChangeText={(t) => handleUpdateLetter(idx, 'lowercase', t)}
                    placeholder="a"
                    placeholderTextColor="#B0BEC5"
                    autoCapitalize="none"
                  />
                </View>

                {pairs.length > 2 && (
                  <TouchableOpacity onPress={() => handleRemovePair(idx)} style={styles.trashBtn}>
                    <Ionicons name="trash-outline" size={18} color="#FF5252" />
                  </TouchableOpacity>
                )}
              </View>
            ))}

            <TouchableOpacity style={styles.addPairBtn} onPress={handleAddPair}>
              <Ionicons name="add-circle-outline" size={18} color={COLORS.primary} />
              <Text style={styles.addPairText}>Add Another Pair</Text>
            </TouchableOpacity>
          </View>

          {/* Student Live Game Preview */}
          <View style={styles.previewBox}>
            <Text style={styles.previewTitle}>HOW STUDENTS SEE LEVEL {levelId}</Text>
            <View style={styles.previewCard}>
              <Text style={styles.previewHint}>Tap uppercase to match lowercase:</Text>
              <View style={styles.bubblesRow}>
                {pairs.map((p, i) => (
                  <View key={i} style={styles.bubbleCol}>
                    <View style={styles.bubbleUpper}><Text style={styles.bText}>{p.uppercase || '?'}</Text></View>
                    <Ionicons name="arrow-down" size={12} color="#B0BEC5" style={{marginVertical: 4}} />
                    <View style={styles.bubbleLower}><Text style={styles.bTextLower}>{p.lowercase || '?'}</Text></View>
                  </View>
                ))}
              </View>
            </View>
          </View>

          <View style={{ height: 100 }} />
        </ScrollView>

        {/* Bottom Publish Button */}
        <View style={styles.bottomBar}>
          <TouchableOpacity style={styles.publishBtn} onPress={handlePublishLevel}>
            <LinearGradient colors={['#0288D1', '#01579B']} style={styles.publishGrad}>
              <Ionicons name="cloud-upload" size={20} color="white" style={{ marginRight: 8 }} />
              <Text style={styles.publishText}>PUBLISH LEVEL {levelId} TO CLASS</Text>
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
  card: { backgroundColor: 'white', borderRadius: 28, padding: 20, elevation: 4, marginBottom: 20 },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 },
  cardTitle: { fontSize: 18, fontWeight: '900', color: COLORS.text },
  cardSub: { fontSize: 11, color: COLORS.muted, fontWeight: '600', marginTop: 2 },
  statusTag: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 10 },
  tagLive: { backgroundColor: '#E8F5E9' },
  tagDraft: { backgroundColor: '#ECEFF1' },
  statusTagText: { fontSize: 10, fontWeight: '900' },
  pairRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 },
  indexCircle: { width: 26, height: 26, borderRadius: 13, backgroundColor: '#F5F5F5', justifyContent: 'center', alignItems: 'center', marginTop: 15 },
  indexText: { fontSize: 12, fontWeight: '900', color: '#90A4AE' },
  inputWrap: { flex: 1, marginHorizontal: 6, alignItems: 'center' },
  inputLabel: { fontSize: 9, fontWeight: '900', color: '#B0BEC5', marginBottom: 4 },
  letterInput: { width: '100%', height: 55, borderRadius: 18, fontSize: 24, fontWeight: '900', textAlign: 'center', borderWidth: 2 },
  upperInput: { backgroundColor: '#F0F8FF', borderColor: '#81D4FA', color: '#0288D1' },
  lowerInput: { backgroundColor: '#FDF2F4', borderColor: '#F48FB1', color: '#D81B60' },
  trashBtn: { padding: 6, marginTop: 15 },
  addPairBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 12, borderRadius: 14, borderWidth: 1.5, borderColor: COLORS.primary, borderStyle: 'dashed', marginTop: 5 },
  addPairText: { fontSize: 12, fontWeight: '800', color: COLORS.primary, marginLeft: 6 },
  previewBox: { marginBottom: 20 },
  previewTitle: { fontSize: 10, fontWeight: '900', color: '#90A4AE', letterSpacing: 1.2, marginBottom: 8, marginLeft: 4 },
  previewCard: { backgroundColor: 'white', borderRadius: 24, padding: 18, elevation: 3, alignItems: 'center' },
  previewHint: { fontSize: 12, fontWeight: '700', color: '#546E7A', marginBottom: 12 },
  bubblesRow: { flexDirection: 'row', justifyContent: 'space-around', width: '100%' },
  bubbleCol: { alignItems: 'center' },
  bubbleUpper: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#0288D1', justifyContent: 'center', alignItems: 'center', elevation: 2 },
  bText: { color: 'white', fontSize: 20, fontWeight: '900' },
  bubbleLower: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#D81B60', justifyContent: 'center', alignItems: 'center', elevation: 2 },
  bTextLower: { color: 'white', fontSize: 20, fontWeight: '900' },
  bottomBar: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'white', paddingHorizontal: 20, paddingVertical: 14, elevation: 12 },
  publishBtn: { borderRadius: 16, overflow: 'hidden' },
  publishGrad: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 15 },
  publishText: { color: 'white', fontWeight: '900', fontSize: 14, letterSpacing: 0.5 }
});

export default LetterRecognition;