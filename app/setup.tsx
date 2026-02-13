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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';

export default function SetupScreen() {
  const insets = useSafeAreaInsets();
  const { setupAccount } = useApp();
  const [step, setStep] = useState(0);
  const [businessName, setBusinessName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [error, setError] = useState('');

  const handleNext = async () => {
    if (step === 0) {
      if (!businessName.trim()) {
        setError('Enter your business name');
        return;
      }
      setError('');
      setStep(1);
    } else if (step === 1) {
      if (!ownerName.trim()) {
        setError('Enter your name');
        return;
      }
      setError('');
      setStep(2);
    } else if (step === 2) {
      if (pin.length !== 4) {
        setError('PIN must be 4 digits');
        return;
      }
      setError('');
      setStep(3);
    } else if (step === 3) {
      if (confirmPin !== pin) {
        setError('PINs do not match');
        return;
      }
      await setupAccount(businessName.trim(), ownerName.trim(), pin);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      router.replace('/home');
    }
  };

  const titles = ['Business Name', 'Your Name', 'Set a PIN', 'Confirm PIN'];
  const subtitles = [
    'What is your finance business called?',
    'What should we call you?',
    'Create a 4-digit PIN to secure your data',
    'Enter the same PIN again',
  ];

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        style={[styles.container]}
        contentContainerStyle={{
          flexGrow: 1,
          paddingTop: Platform.OS === 'web' ? insets.top + 67 : insets.top + 20,
          paddingBottom: insets.bottom + 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.progress}>
          {[0, 1, 2, 3].map(i => (
            <View key={i} style={[styles.progressDot, i <= step && styles.progressDotActive]} />
          ))}
        </View>

        <View style={styles.content}>
          <View style={styles.iconWrap}>
            <Ionicons
              name={step < 2 ? 'business' : 'key'}
              size={36}
              color={Colors.primary}
            />
          </View>
          <Text style={styles.title}>{titles[step]}</Text>
          <Text style={styles.subtitle}>{subtitles[step]}</Text>

          {step === 0 && (
            <TextInput
              style={styles.input}
              value={businessName}
              onChangeText={setBusinessName}
              placeholder="e.g. Sharma Finance"
              placeholderTextColor={Colors.textTertiary}
              autoFocus
              returnKeyType="next"
              onSubmitEditing={handleNext}
            />
          )}

          {step === 1 && (
            <TextInput
              style={styles.input}
              value={ownerName}
              onChangeText={setOwnerName}
              placeholder="e.g. Rajesh Sharma"
              placeholderTextColor={Colors.textTertiary}
              autoFocus
              returnKeyType="next"
              onSubmitEditing={handleNext}
            />
          )}

          {step === 2 && (
            <TextInput
              style={[styles.input, styles.pinInput]}
              value={pin}
              onChangeText={(t) => setPin(t.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="----"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              autoFocus
              textAlign="center"
            />
          )}

          {step === 3 && (
            <TextInput
              style={[styles.input, styles.pinInput]}
              value={confirmPin}
              onChangeText={(t) => setConfirmPin(t.replace(/[^0-9]/g, '').slice(0, 4))}
              placeholder="----"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="number-pad"
              maxLength={4}
              secureTextEntry
              autoFocus
              textAlign="center"
            />
          )}

          {!!error && <Text style={styles.error}>{error}</Text>}
        </View>

        <View style={styles.footer}>
          {step > 0 && (
            <Pressable
              style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
              onPress={() => { setStep(s => s - 1); setError(''); }}
            >
              <Ionicons name="arrow-back" size={22} color={Colors.textSecondary} />
            </Pressable>
          )}
          <Pressable
            style={({ pressed }) => [styles.nextBtn, pressed && { opacity: 0.9 }]}
            onPress={handleNext}
          >
            <Text style={styles.nextBtnText}>
              {step === 3 ? 'Get Started' : 'Continue'}
            </Text>
            <Ionicons name="arrow-forward" size={18} color="#fff" />
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  progress: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 48,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.border,
  },
  progressDotActive: {
    backgroundColor: Colors.primary,
    width: 24,
  },
  content: {
    flex: 1,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#E0F2F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginBottom: 32,
    lineHeight: 22,
  },
  input: {
    width: '100%',
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    fontSize: 17,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pinInput: {
    fontSize: 28,
    letterSpacing: 16,
    paddingVertical: 20,
  },
  error: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.danger,
    marginTop: 12,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 20,
    gap: 12,
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  nextBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
  },
  nextBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#fff',
  },
});
