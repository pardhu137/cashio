import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Pressable,
  Platform,
  ScrollView,
  KeyboardAvoidingView,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { formatCurrency } from '@/lib/helpers';
import type { Customer, Loan } from '@/lib/types';

export default function AddPaymentScreen() {
  const { customerId, loanId, areaId } = useLocalSearchParams<{
    customerId: string;
    loanId: string;
    areaId: string;
  }>();
  const { getCustomer, getActiveLoan, recordPayment } = useApp();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loan, setLoan] = useState<Loan | null>(null);
  const [mode, setMode] = useState<'online' | 'offline' | 'mixed'>('offline');
  const [onlineAmount, setOnlineAmount] = useState('');
  const [offlineAmount, setOfflineAmount] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (customerId) {
        const c = await getCustomer(customerId);
        setCustomer(c);
        const l = await getActiveLoan(customerId);
        setLoan(l);
      }
      setLoading(false);
    })();
  }, [customerId]);

  const remaining = loan ? loan.payableAmount - loan.paidAmount : 0;
  const installmentAmount = loan && loan.totalInstallments > 0
    ? Math.ceil(loan.payableAmount / loan.totalInstallments)
    : 0;

  const handleRecord = async () => {
    if (!loan || !customerId || !areaId) return;

    let online = 0;
    let offline = 0;

    if (mode === 'online') {
      online = parseFloat(onlineAmount) || 0;
      if (online <= 0) { setError('Enter payment amount'); return; }
    } else if (mode === 'offline') {
      offline = parseFloat(offlineAmount) || 0;
      if (offline <= 0) { setError('Enter payment amount'); return; }
    } else {
      online = parseFloat(onlineAmount) || 0;
      offline = parseFloat(offlineAmount) || 0;
      if (online + offline <= 0) { setError('Enter payment amount'); return; }
    }

    await recordPayment(loan.id, customerId, areaId, online, offline);

    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    router.back();
  };

  if (loading) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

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
        <Text style={styles.title}>Record Payment</Text>

        {customer && loan && (
          <View style={styles.infoCard}>
            <Text style={styles.customerName}>{customer.name}</Text>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Remaining</Text>
              <Text style={styles.infoValue}>{formatCurrency(remaining)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Per Installment</Text>
              <Text style={styles.infoValue}>{formatCurrency(installmentAmount)}</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Installments Left</Text>
              <Text style={styles.infoValue}>
                {loan.totalInstallments - loan.paidInstallments}
              </Text>
            </View>
          </View>
        )}

        <View style={styles.modeSection}>
          <Text style={styles.label}>Payment Mode</Text>
          <View style={styles.modes}>
            {(['offline', 'online', 'mixed'] as const).map(m => (
              <Pressable
                key={m}
                style={[styles.modeBtn, mode === m && styles.modeBtnActive]}
                onPress={() => setMode(m)}
              >
                <Ionicons
                  name={m === 'online' ? 'phone-portrait' : m === 'offline' ? 'cash' : 'swap-horizontal'}
                  size={16}
                  color={mode === m ? '#fff' : Colors.textSecondary}
                />
                <Text style={[styles.modeBtnText, mode === m && styles.modeBtnTextActive]}>
                  {m === 'online' ? 'Online' : m === 'offline' ? 'Cash' : 'Mixed'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {(mode === 'online' || mode === 'mixed') && (
          <View style={styles.field}>
            <Text style={styles.label}>Online Amount</Text>
            <TextInput
              style={[styles.input, styles.inputOnline]}
              value={onlineAmount}
              onChangeText={setOnlineAmount}
              placeholder={installmentAmount ? String(installmentAmount) : '0'}
              placeholderTextColor={Colors.textTertiary}
              keyboardType="numeric"
              autoFocus={mode === 'online'}
            />
          </View>
        )}

        {(mode === 'offline' || mode === 'mixed') && (
          <View style={styles.field}>
            <Text style={styles.label}>Cash Amount</Text>
            <TextInput
              style={[styles.input, styles.inputOffline]}
              value={offlineAmount}
              onChangeText={setOfflineAmount}
              placeholder={installmentAmount ? String(installmentAmount) : '0'}
              placeholderTextColor={Colors.textTertiary}
              keyboardType="numeric"
              autoFocus={mode === 'offline'}
            />
          </View>
        )}

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          style={({ pressed }) => [styles.recordBtn, pressed && { opacity: 0.9 }]}
          onPress={handleRecord}
        >
          <Ionicons name="checkmark-circle" size={20} color="#fff" />
          <Text style={styles.recordBtnText}>Record Payment</Text>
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
    marginBottom: 16,
  },
  infoCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  customerName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 17,
    color: Colors.text,
    marginBottom: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  infoLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  infoValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.text,
  },
  modeSection: {
    marginBottom: 20,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modes: {
    flexDirection: 'row',
    gap: 8,
  },
  modeBtn: {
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
  modeBtnActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  modeBtnText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.textSecondary,
  },
  modeBtnTextActive: {
    color: '#fff',
  },
  field: {
    marginBottom: 16,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    fontSize: 20,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    borderWidth: 2,
    textAlign: 'center',
  },
  inputOnline: {
    borderColor: Colors.online,
  },
  inputOffline: {
    borderColor: Colors.offline,
  },
  error: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.danger,
    marginBottom: 16,
  },
  recordBtn: {
    backgroundColor: Colors.success,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  recordBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#fff',
  },
});
