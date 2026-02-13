import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/helpers';
import type { Customer, Loan, Payment, Village } from '@/lib/types';

export default function CustomerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const app = useApp();

  const [customer, setCustomer] = useState<Customer | null>(null);
  const [activeLoan, setActiveLoan] = useState<Loan | null>(null);
  const [allLoans, setAllLoans] = useState<Loan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [village, setVillage] = useState<Village | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!id) return;
    const [c, active, loans, pays] = await Promise.all([
      app.getCustomer(id),
      app.getActiveLoan(id),
      app.getAllLoans(id),
      app.getPayments(id),
    ]);
    setCustomer(c);
    setActiveLoan(active);
    setAllLoans(loans);
    setPayments(pays);
    if (c) {
      const v = await app.getVillageById(c.villageId);
      setVillage(v);
    }
    setLoading(false);
  }, [id, app]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleDelete = () => {
    if (!customer) return;
    const msg = `Delete "${customer.name}"? All loan and payment data will be permanently removed.`;
    if (Platform.OS === 'web') {
      if (confirm(msg)) {
        app.deleteCustomer(customer.id).then(() => router.back());
      }
      return;
    }
    Alert.alert('Delete Customer', msg, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => app.deleteCustomer(customer.id).then(() => router.back()),
      },
    ]);
  };

  if (loading || !customer) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const remaining = activeLoan ? activeLoan.payableAmount - activeLoan.paidAmount : 0;
  const progress = activeLoan && activeLoan.payableAmount > 0
    ? activeLoan.paidAmount / activeLoan.payableAmount
    : 1;
  const canRenew = !activeLoan || activeLoan.isCompleted;

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Platform.OS === 'web' ? insets.top + 67 : insets.top + 8 }]}>
        <Pressable
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={22} color={Colors.text} />
        </Pressable>
        <View style={{ flex: 1 }} />
        <Pressable
          style={({ pressed }) => [styles.deleteBtn, pressed && { opacity: 0.7 }]}
          onPress={handleDelete}
        >
          <Ionicons name="trash-outline" size={20} color={Colors.danger} />
        </Pressable>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: 16,
          paddingBottom: Platform.OS === 'web' ? 34 + 16 : insets.bottom + 16,
        }}
      >
        <View style={styles.profileSection}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>
              {customer.name.charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.customerName}>{customer.name}</Text>
          <View style={styles.metaRow}>
            <View style={styles.metaChip}>
              <Ionicons name="call" size={12} color={Colors.textSecondary} />
              <Text style={styles.metaText}>{customer.phone || 'No phone'}</Text>
            </View>
            <View style={styles.metaChip}>
              <Ionicons name="location" size={12} color={Colors.textSecondary} />
              <Text style={styles.metaText}>{village?.name || ''}</Text>
            </View>
            <View style={styles.metaChip}>
              <Text style={styles.metaText}>#{customer.serialNumber}</Text>
            </View>
          </View>
        </View>

        {activeLoan && !activeLoan.isCompleted && (
          <View style={styles.loanCard}>
            <View style={styles.loanHeader}>
              <View style={[styles.loanBadge, activeLoan.isRenewal && styles.loanBadgeRenew]}>
                <Text style={[styles.loanBadgeText, activeLoan.isRenewal && styles.loanBadgeTextRenew]}>
                  {activeLoan.isRenewal ? 'Renewed Loan' : 'New Loan'}
                </Text>
              </View>
              <Text style={styles.loanDate}>{formatDate(activeLoan.createdAt)}</Text>
            </View>

            <View style={styles.loanStats}>
              <View style={styles.loanStat}>
                <Text style={styles.loanStatLabel}>Given</Text>
                <Text style={styles.loanStatValue}>{formatCurrency(activeLoan.loanAmount)}</Text>
              </View>
              <View style={styles.loanStatDivider} />
              <View style={styles.loanStat}>
                <Text style={styles.loanStatLabel}>Payable</Text>
                <Text style={styles.loanStatValue}>{formatCurrency(activeLoan.payableAmount)}</Text>
              </View>
              <View style={styles.loanStatDivider} />
              <View style={styles.loanStat}>
                <Text style={styles.loanStatLabel}>Remaining</Text>
                <Text style={[styles.loanStatValue, { color: Colors.danger }]}>
                  {formatCurrency(remaining)}
                </Text>
              </View>
            </View>

            <View style={styles.progressSection}>
              <View style={styles.progressBar}>
                <View
                  style={[
                    styles.progressFill,
                    { width: `${Math.min(progress * 100, 100)}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>
                {activeLoan.paidInstallments}/{activeLoan.totalInstallments} installments
              </Text>
            </View>

            <Pressable
              style={({ pressed }) => [styles.payButton, pressed && { opacity: 0.9 }]}
              onPress={() => {
                if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push({
                  pathname: '/add-payment',
                  params: {
                    customerId: customer.id,
                    loanId: activeLoan.id,
                    areaId: customer.areaId,
                  },
                });
              }}
            >
              <Ionicons name="cash" size={20} color="#fff" />
              <Text style={styles.payButtonText}>Record Payment</Text>
            </Pressable>
          </View>
        )}

        {canRenew && (
          <Pressable
            style={({ pressed }) => [styles.renewCard, pressed && { opacity: 0.9 }]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push({
                pathname: '/renew-loan',
                params: {
                  customerId: customer.id,
                  areaId: customer.areaId,
                  villageId: customer.villageId,
                },
              });
            }}
          >
            <Ionicons name="refresh" size={22} color="#7B1FA2" />
            <View style={{ flex: 1 }}>
              <Text style={styles.renewTitle}>Renew Loan</Text>
              <Text style={styles.renewSubtitle}>Start a new loan cycle</Text>
            </View>
            <Ionicons name="arrow-forward" size={20} color="#7B1FA2" />
          </Pressable>
        )}

        {payments.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment History</Text>
            {payments.map(p => (
              <View key={p.id} style={styles.paymentRow}>
                <View style={styles.paymentLeft}>
                  <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
                  <View>
                    <Text style={styles.paymentAmount}>{formatCurrency(p.totalAmount)}</Text>
                    {(p.onlineAmount > 0 && p.offlineAmount > 0) && (
                      <Text style={styles.paymentBreakdown}>
                        Online {formatCurrency(p.onlineAmount)} + Cash {formatCurrency(p.offlineAmount)}
                      </Text>
                    )}
                    {p.onlineAmount > 0 && p.offlineAmount === 0 && (
                      <Text style={[styles.paymentMode, { color: Colors.online }]}>Online</Text>
                    )}
                    {p.offlineAmount > 0 && p.onlineAmount === 0 && (
                      <Text style={[styles.paymentMode, { color: Colors.offline }]}>Cash</Text>
                    )}
                  </View>
                </View>
                <View style={styles.paymentRight}>
                  <Text style={styles.paymentDate}>{formatDate(p.timestamp)}</Text>
                  <Text style={styles.paymentInstallment}>#{p.installmentNumber}</Text>
                </View>
              </View>
            ))}
          </View>
        )}

        {allLoans.length > 1 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Loan History</Text>
            {allLoans.slice(1).map(loan => (
              <View key={loan.id} style={styles.loanHistoryRow}>
                <View style={[styles.loanBadge, loan.isRenewal && styles.loanBadgeRenew]}>
                  <Text style={[styles.loanBadgeText, loan.isRenewal && styles.loanBadgeTextRenew]}>
                    {loan.isRenewal ? 'Renewed' : 'New'}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.loanHistoryAmount}>
                    {formatCurrency(loan.loanAmount)} / {formatCurrency(loan.payableAmount)}
                  </Text>
                  <Text style={styles.loanHistoryDate}>{formatDate(loan.createdAt)}</Text>
                </View>
                <View style={styles.completedBadge}>
                  <Ionicons name="checkmark" size={12} color={Colors.success} />
                  <Text style={styles.completedText}>Completed</Text>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileSection: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  avatarText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 26,
    color: '#fff',
  },
  customerName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    color: Colors.text,
    marginBottom: 8,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 10,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metaText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.textSecondary,
  },
  loanCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  loanHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  loanBadge: {
    backgroundColor: '#E3F2FD',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  loanBadgeRenew: {
    backgroundColor: '#F3E5F5',
  },
  loanBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 11,
    color: Colors.info,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  loanBadgeTextRenew: {
    color: '#7B1FA2',
  },
  loanDate: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
  },
  loanStats: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  loanStat: {
    flex: 1,
    alignItems: 'center',
  },
  loanStatLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.textSecondary,
    marginBottom: 4,
  },
  loanStatValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: Colors.text,
  },
  loanStatDivider: {
    width: 1,
    backgroundColor: Colors.borderLight,
  },
  progressSection: {
    marginBottom: 16,
  },
  progressBar: {
    height: 6,
    backgroundColor: Colors.borderLight,
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 3,
  },
  progressText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
    textAlign: 'right',
  },
  payButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.success,
    paddingVertical: 14,
    borderRadius: 12,
  },
  payButtonText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#fff',
  },
  renewCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#F3E5F5',
    borderRadius: 14,
    padding: 16,
    marginBottom: 16,
  },
  renewTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#7B1FA2',
  },
  renewSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: '#9C27B0',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: Colors.text,
    marginBottom: 12,
  },
  paymentRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  paymentLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  paymentAmount: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.text,
  },
  paymentBreakdown: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  paymentMode: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    marginTop: 2,
  },
  paymentRight: {
    alignItems: 'flex-end',
  },
  paymentDate: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textSecondary,
  },
  paymentInstallment: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: Colors.textTertiary,
    marginTop: 2,
  },
  loanHistoryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  loanHistoryAmount: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: Colors.text,
  },
  loanHistoryDate: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  completedText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: Colors.success,
  },
});
