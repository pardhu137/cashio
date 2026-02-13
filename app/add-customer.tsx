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
  Switch,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';

export default function AddCustomerScreen() {
  const { villageId, areaId } = useLocalSearchParams<{ villageId: string; areaId: string }>();
  const { createCustomer } = useApp();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loanAmount, setLoanAmount] = useState('');
  const [payableAmount, setPayableAmount] = useState('');
  const [totalInstallments, setTotalInstallments] = useState('');
  const [isOnboarding, setIsOnboarding] = useState(false);
  const [paidInstallments, setPaidInstallments] = useState('');
  const [paidAmount, setPaidAmount] = useState('');
  const [error, setError] = useState('');

  const handleCreate = async () => {
    if (!name.trim()) { setError('Enter customer name'); return; }
    if (!loanAmount.trim()) { setError('Enter loan amount'); return; }
    if (!payableAmount.trim()) { setError('Enter payable amount'); return; }
    if (!totalInstallments.trim()) { setError('Enter total installments'); return; }
    if (!villageId || !areaId) return;

    const loan = parseFloat(loanAmount) || 0;
    const payable = parseFloat(payableAmount) || 0;
    const installments = parseInt(totalInstallments) || 0;

    if (payable < loan) {
      setError('Payable amount must be >= loan amount');
      return;
    }

    const alreadyPaid = isOnboarding ? (parseInt(paidInstallments) || 0) : 0;
    const alreadyPaidAmt = isOnboarding ? (parseFloat(paidAmount) || 0) : 0;

    await createCustomer(
      villageId,
      areaId,
      name.trim(),
      phone.trim(),
      loan,
      payable,
      installments,
      alreadyPaid,
      alreadyPaidAmt,
      isOnboarding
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
        <Text style={styles.title}>New Customer</Text>

        <View style={styles.field}>
          <Text style={styles.label}>Name</Text>
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={setName}
            placeholder="Customer name"
            placeholderTextColor={Colors.textTertiary}
            autoFocus
          />
        </View>

        <View style={styles.field}>
          <Text style={styles.label}>Phone</Text>
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={setPhone}
            placeholder="Phone number"
            placeholderTextColor={Colors.textTertiary}
            keyboardType="phone-pad"
          />
        </View>

        <View style={styles.row}>
          <View style={[styles.field, { flex: 1 }]}>
            <Text style={styles.label}>Loan Given</Text>
            <TextInput
              style={styles.input}
              value={loanAmount}
              onChangeText={setLoanAmount}
              placeholder="0"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="numeric"
            />
          </View>
          <View style={[styles.field, { flex: 1 }]}>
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

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.switchLabel}>Onboarding existing customer?</Text>
            <Text style={styles.switchHint}>
              Has this customer already made some payments?
            </Text>
          </View>
          <Switch
            value={isOnboarding}
            onValueChange={setIsOnboarding}
            trackColor={{ false: Colors.border, true: Colors.primaryLight }}
            thumbColor={isOnboarding ? Colors.primary : '#f4f3f4'}
          />
        </View>

        {isOnboarding && (
          <View style={styles.onboardingSection}>
            <View style={styles.row}>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>Installments Paid</Text>
                <TextInput
                  style={styles.input}
                  value={paidInstallments}
                  onChangeText={setPaidInstallments}
                  placeholder="0"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="numeric"
                />
              </View>
              <View style={[styles.field, { flex: 1 }]}>
                <Text style={styles.label}>Amount Paid</Text>
                <TextInput
                  style={styles.input}
                  value={paidAmount}
                  onChangeText={setPaidAmount}
                  placeholder="0"
                  placeholderTextColor={Colors.textTertiary}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>
        )}

        {!!error && <Text style={styles.error}>{error}</Text>}

        <Pressable
          style={({ pressed }) => [styles.createBtn, pressed && { opacity: 0.9 }]}
          onPress={handleCreate}
        >
          <Text style={styles.createBtnText}>Add Customer</Text>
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
    paddingBottom: 40,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 24,
    color: Colors.text,
    marginBottom: 20,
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
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  switchLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: Colors.text,
  },
  switchHint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  onboardingSection: {
    backgroundColor: '#FFF8E1',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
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
    marginTop: 4,
  },
  createBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#fff',
  },
});
