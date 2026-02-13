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
import type { Customer } from '@/lib/types';

export default function RenewLoanScreen() {
  const { customerId, areaId, villageId } = useLocalSearchParams<{
    customerId: string;
    areaId: string;
    villageId: string;
  }>();
  const { getCustomer, renewLoan } = useApp();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loanAmount, setLoanAmount] = useState('');
  const [payableAmount, setPayableAmount] = useState('');
  const [totalInstallments, setTotalInstallments] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      if (customerId) {
        const c = await getCustomer(customerId);
        setCustomer(c);
      }
      setLoading(false);
    })();
  }, [customerId]);

  const handleRenew = async () => {
    if (!loanAmount.trim()) { setError('Enter loan amount'); return; }
    if (!payableAmount.trim()) { setError('Enter payable amount'); return; }
    if (!totalInstallments.trim()) { setError('Enter installments'); return; }
    if (!customerId || !areaId || !villageId) return;

    const loan = parseFloat(loanAmount) || 0;
    const payable = parseFloat(payableAmount) || 0;

    if (payable < loan) {
      setError('Payable must be >= loan amount');
      return;
    }

    await renewLoan(
      customerId,
      areaId,
      villageId,
      loan,
      payable,
      parseInt(totalInstallments) || 0
    );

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
        <View style={styles.badge}>
          <Ionicons name="refresh" size={14} color="#7B1FA2" />
          <Text style={styles.badgeText}>Renewed Loan</Text>
        </View>
        <Text style={styles.title}>Renew Loan</Text>
        {customer && (
          <Text style={styles.subtitle}>For {customer.name}</Text>
        )}

        <View style={styles.field}>
          <Text style={styles.label}>Loan Amount Given</Text>
          <TextInput
            style={styles.input}
            value={loanAmount}
            onChangeText={setLoanAmount}
            placeholder="0"
            placeholderTextColor={Colors.textTertiary}
            keyboardType="numeric"
            autoFocus
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Total Payable</Text>
          <TextInput
            style={styles.input}
            value={payableAmount}
            onChangeText={setPayableAmount}
            placeholder="0"
            placeholderTextColor={Colors.textTertiary}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Total Installments</Text>
          <TextInput
            style={styles.input}
            value={totalInstallments}
            onChangeText={setTotalInstallments}
            placeholder="0"
            placeholderTextColor={Colors.textTertiary}
            keyboardType="numeric"
          />
        </View>

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          style={({ pressed }) => [styles.renewBtn, pressed && { opacity: 0.9 }]}
          onPress={handleRenew}
        >
          <Text style={styles.renewBtnText}>Renew Loan</Text>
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
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#F3E5F5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginBottom: 12,
  },
  badgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#7B1FA2',
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: Colors.textSecondary,
    marginBottom: 24,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: Colors.textSecondary,
    marginBottom: 6,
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
  error: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.danger,
    marginBottom: 16,
  },
  renewBtn: {
    backgroundColor: '#7B1FA2',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
  },
  renewBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#fff',
  },
});
