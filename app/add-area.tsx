import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';

export default function AddAreaScreen() {
  const { createArea } = useApp();
  const [name, setName] = useState('');
  const [isExisting, setIsExisting] = useState(false);
  const [openingBalance, setOpeningBalance] = useState('');
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) {
      setError('Enter area name');
      return;
    }
    if (isExisting && !openingBalance.trim()) {
      setError('Enter opening balance');
      return;
    }

    await createArea(
      name.trim(),
      isExisting,
      isExisting ? parseFloat(openingBalance) || 0 : 0
    );

    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.title}>New Area</Text>
        <Text style={styles.subtitle}>Each area is an independent finance unit</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Area Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="e.g. Sector 12"
            placeholderTextColor={Colors.textTertiary}
            autoFocus
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Type</Text>
          <View style={styles.segmented}>
            <Pressable
              style={[styles.segment, !isExisting && styles.segmentActive]}
              onPress={() => setIsExisting(false)}
            >
              <Ionicons
                name="sparkles"
                size={16}
                color={!isExisting ? '#fff' : Colors.textSecondary}
              />
              <Text style={[styles.segmentText, !isExisting && styles.segmentTextActive]}>
                Fresh Finance
              </Text>
            </Pressable>
            <Pressable
              style={[styles.segment, isExisting && styles.segmentActive]}
              onPress={() => setIsExisting(true)}
            >
              <Ionicons
                name="folder-open"
                size={16}
                color={isExisting ? '#fff' : Colors.textSecondary}
              />
              <Text style={[styles.segmentText, isExisting && styles.segmentTextActive]}>
                Existing Finance
              </Text>
            </Pressable>
          </View>
        </View>

        {isExisting && (
          <View style={styles.field}>
            <Text style={styles.label}>Opening Balance (BF)</Text>
            <TextInput
              style={styles.input}
              value={openingBalance}
              onChangeText={setOpeningBalance}
              placeholder="0"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="numeric"
            />
            <Text style={styles.hint}>
              This becomes the base for all future calculations
            </Text>
          </View>
        )}

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.9 }]}
          onPress={handleCreate}
        >
          <Text style={styles.createBtnText}>Create Area</Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    padding: 24,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
    marginBottom: 28,
  },
  field: {
    marginBottom: 20,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  hint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 6,
  },
  segmented: {
    flexDirection: 'row',
    gap: 8,
  },
  segment: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segmentActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  segmentText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.textSecondary,
  },
  segmentTextActive: {
    color: '#fff',
  },
  error: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.danger,
    marginBottom: 16,
  },
  createBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  createBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#fff',
  },
});
