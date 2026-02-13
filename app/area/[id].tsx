import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Platform,
  FlatList,
  TextInput,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { router, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import {
  formatCurrency,
  formatDate,
  formatDateTime,
  getEventLabel,
  getEventColor,
  todayDateString,
} from '@/lib/helpers';
import type { Area, Village, Customer, Loan, LedgerEvent, DashboardData } from '@/lib/types';

type Tab = 'dashboard' | 'customers' | 'history';

export default function AreaScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const app = useApp();

  const [tab, setTab] = useState<Tab>('dashboard');
  const [area, setArea] = useState<Area | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [villages, setVillages] = useState<Village[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loans, setLoans] = useState<Map<string, Loan | null>>(new Map());
  const [events, setEvents] = useState<LedgerEvent[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    if (!id) return;
    const foundArea = app.areas.find(a => a.id === id);
    setArea(foundArea || null);

    const [dash, vills, custs, evts] = await Promise.all([
      app.getDashboard(id),
      app.getVillages(id),
      app.getCustomers(id),
      app.getEvents(id),
    ]);

    setDashboard(dash);
    setVillages(vills);
    setCustomers(custs);
    setEvents(evts);

    const loanMap = new Map<string, Loan | null>();
    for (const c of custs) {
      const loan = await app.getActiveLoan(c.id);
      loanMap.set(c.id, loan);
    }
    setLoans(loanMap);
    setLoading(false);
  }, [id, app]);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const sortedCustomers = [...customers].sort((a, b) => {
    const loanA = loans.get(a.id);
    const loanB = loans.get(b.id);
    const remainA = loanA ? loanA.payableAmount - loanA.paidAmount : 0;
    const remainB = loanB ? loanB.payableAmount - loanB.paidAmount : 0;
    if (remainA > 0 && remainB <= 0) return -1;
    if (remainA <= 0 && remainB > 0) return 1;
    return a.serialNumber - b.serialNumber;
  });

  const filteredCustomers = search.trim()
    ? sortedCustomers.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        String(c.serialNumber).includes(search)
      )
    : sortedCustomers;

  const filteredEvents = filterType
    ? events.filter(e => e.type === filterType)
    : events;

  const handleDeleteVillage = (village: Village) => {
    const msg = `Delete "${village.name}"? All customers and their data will be removed permanently.`;
    if (Platform.OS === 'web') {
      if (confirm(msg)) app.deleteVillage(village.id).then(loadData);
      return;
    }
    Alert.alert('Delete Village', msg, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => app.deleteVillage(village.id).then(loadData) },
    ]);
  };

  if (loading || !area) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={Colors.primary} />
      </View>
    );
  }

  const eventTypes = ['NEW_LOAN', 'RENEW_LOAN', 'INSTALLMENT_PAYMENT', 'EXPENSE', 'CAPITAL_ADDED', 'ONBOARDING_BALANCE'];

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: Platform.OS === 'web' ? insets.top + 67 : insets.top + 8 }]}>
        <View style={styles.headerTop}>
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
            onPress={() => router.back()}
          >
            <Ionicons name="arrow-back" size={22} color={Colors.text} />
          </Pressable>
          <Text style={styles.headerTitle} numberOfLines={1}>{area.name}</Text>
          <View style={{ width: 36 }} />
        </View>

        <View style={styles.tabs}>
          {(['dashboard', 'customers', 'history'] as Tab[]).map(t => (
            <Pressable
              key={t}
              style={[styles.tab, tab === t && styles.tabActive]}
              onPress={() => setTab(t)}
            >
              <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
                {t === 'dashboard' ? 'Dashboard' : t === 'customers' ? 'Customers' : 'History'}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {tab === 'dashboard' && dashboard && (
        <ScrollView
          style={styles.content}
          contentContainerStyle={{ paddingBottom: Platform.OS === 'web' ? 34 + 16 : insets.bottom + 16 }}
          refreshControl={
            <RefreshControl refreshing={false} onRefresh={loadData} tintColor={Colors.primary} />
          }
        >
          <Text style={styles.dateLabel}>{formatDate(new Date().toISOString())}</Text>

          <View style={styles.dashCard}>
            <View style={styles.dashRow}>
              <Text style={styles.dashLabel}>Opening Balance (BF)</Text>
              <Text style={styles.dashValue}>{formatCurrency(dashboard.openingBalance)}</Text>
            </View>
            <View style={styles.dashDivider} />
            <View style={styles.dashRow}>
              <Text style={styles.dashLabel}>Total Given</Text>
              <Text style={[styles.dashValue, { color: Colors.danger }]}>- {formatCurrency(dashboard.totalGiven)}</Text>
            </View>
            <View style={styles.dashRow}>
              <Text style={styles.dashLabel}>VK (Margin)</Text>
              <Text style={[styles.dashValue, { color: Colors.info }]}>{formatCurrency(dashboard.vk)}</Text>
            </View>
            <View style={styles.dashDivider} />
            <View style={styles.dashRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.dashLabel}>Total Collected</Text>
                <View style={styles.collectedBreakdown}>
                  <View style={styles.collectedChip}>
                    <Ionicons name="phone-portrait" size={10} color={Colors.online} />
                    <Text style={[styles.collectedText, { color: Colors.online }]}>
                      {formatCurrency(dashboard.totalCollectedOnline)}
                    </Text>
                  </View>
                  <View style={styles.collectedChip}>
                    <Ionicons name="cash" size={10} color={Colors.offline} />
                    <Text style={[styles.collectedText, { color: Colors.offline }]}>
                      {formatCurrency(dashboard.totalCollectedOffline)}
                    </Text>
                  </View>
                </View>
              </View>
              <Text style={[styles.dashValue, { color: Colors.success }]}>+ {formatCurrency(dashboard.totalCollected)}</Text>
            </View>
            <View style={styles.dashDivider} />
            <View style={styles.dashRow}>
              <Text style={styles.dashLabel}>Expenses</Text>
              <Text style={[styles.dashValue, { color: Colors.danger }]}>- {formatCurrency(dashboard.expenses)}</Text>
            </View>
            <View style={styles.dashRow}>
              <Text style={styles.dashLabel}>Capital Added</Text>
              <Text style={[styles.dashValue, { color: Colors.accent }]}>+ {formatCurrency(dashboard.capitalAdded)}</Text>
            </View>
            <View style={styles.dashDivider} />
            <View style={[styles.dashRow, styles.closingRow]}>
              <Text style={styles.closingLabel}>Closing Balance</Text>
              <Text style={styles.closingValue}>{formatCurrency(dashboard.closingBalance)}</Text>
            </View>
          </View>

          <View style={styles.actionRow}>
            <Pressable
              style={[styles.actionBtn, { backgroundColor: Colors.dangerLight }]}
              onPress={() => router.push({ pathname: '/add-expense', params: { areaId: id } })}
            >
              <Ionicons name="remove-circle" size={20} color={Colors.danger} />
              <Text style={[styles.actionBtnText, { color: Colors.danger }]}>Expense</Text>
            </Pressable>
            <Pressable
              style={[styles.actionBtn, { backgroundColor: Colors.warningLight }]}
              onPress={() => router.push({ pathname: '/add-capital', params: { areaId: id } })}
            >
              <Ionicons name="arrow-up-circle" size={20} color={Colors.accent} />
              <Text style={[styles.actionBtnText, { color: Colors.accent }]}>Capital</Text>
            </Pressable>
          </View>
        </ScrollView>
      )}

      {tab === 'customers' && (
        <View style={{ flex: 1 }}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={18} color={Colors.textTertiary} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              placeholder="Search by name or serial #"
              placeholderTextColor={Colors.textTertiary}
            />
            {!!search && (
              <Pressable onPress={() => setSearch('')}>
                <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
              </Pressable>
            )}
          </View>

          <ScrollView
            style={styles.content}
            contentContainerStyle={{
              paddingBottom: Platform.OS === 'web' ? 34 + 90 : insets.bottom + 90,
            }}
            refreshControl={
              <RefreshControl refreshing={false} onRefresh={loadData} tintColor={Colors.primary} />
            }
          >
            {villages.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons name="home-outline" size={48} color={Colors.textTertiary} />
                <Text style={styles.emptyTitle}>No villages yet</Text>
                <Text style={styles.emptyText}>
                  Add a village to start adding customers
                </Text>
              </View>
            ) : (
              villages.map(village => {
                const villageCustomers = filteredCustomers.filter(c => c.villageId === village.id);
                return (
                  <View key={village.id} style={styles.villageSection}>
                    <Pressable
                      style={styles.villageHeader}
                      onLongPress={() => handleDeleteVillage(village)}
                    >
                      <Ionicons name="location" size={16} color={Colors.primary} />
                      <Text style={styles.villageName}>{village.name}</Text>
                      <Text style={styles.villageCount}>{villageCustomers.length}</Text>
                      <Pressable
                        onPress={() =>
                          router.push({
                            pathname: '/add-customer',
                            params: { villageId: village.id, areaId: id },
                          })
                        }
                      >
                        <Ionicons name="add-circle" size={22} color={Colors.primary} />
                      </Pressable>
                    </Pressable>

                    {villageCustomers.map(customer => {
                      const loan = loans.get(customer.id);
                      const remaining = loan ? loan.payableAmount - loan.paidAmount : 0;
                      const isPaid = !loan || remaining <= 0;
                      const progress = loan && loan.payableAmount > 0
                        ? loan.paidAmount / loan.payableAmount
                        : 1;

                      return (
                        <Pressable
                          key={customer.id}
                          style={({ pressed }) => [
                            styles.customerCard,
                            isPaid && styles.customerCardPaid,
                            pressed && { transform: [{ scale: 0.98 }] },
                          ]}
                          onPress={() => router.push({
                            pathname: '/customer/[id]',
                            params: { id: customer.id },
                          })}
                        >
                          <View style={styles.customerTop}>
                            <View style={[styles.serialBadge, isPaid && styles.serialBadgePaid]}>
                              <Text style={[styles.serialText, isPaid && styles.serialTextPaid]}>
                                #{customer.serialNumber}
                              </Text>
                            </View>
                            <View style={styles.customerInfo}>
                              <Text style={styles.customerName}>{customer.name}</Text>
                              {loan && (
                                <Text style={styles.customerLoanInfo}>
                                  {loan.isRenewal ? 'Renewed' : 'New'}{' '}
                                  {formatCurrency(loan.payableAmount)}
                                </Text>
                              )}
                            </View>
                            <View style={styles.customerRight}>
                              {isPaid ? (
                                <View style={styles.paidBadge}>
                                  <Ionicons name="checkmark-circle" size={14} color={Colors.success} />
                                  <Text style={styles.paidText}>Paid</Text>
                                </View>
                              ) : (
                                <Text style={styles.remainingAmount}>
                                  {formatCurrency(remaining)}
                                </Text>
                              )}
                            </View>
                          </View>

                          {loan && !isPaid && (
                            <View style={styles.progressBar}>
                              <View
                                style={[
                                  styles.progressFill,
                                  { width: `${Math.min(progress * 100, 100)}%` },
                                ]}
                              />
                            </View>
                          )}

                          {loan && !isPaid && (
                            <View style={styles.installmentInfo}>
                              <Text style={styles.installmentText}>
                                {loan.paidInstallments}/{loan.totalInstallments} installments
                              </Text>
                              <Pressable
                                style={styles.payBtn}
                                onPress={(e) => {
                                  e.stopPropagation();
                                  if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                                  router.push({
                                    pathname: '/add-payment',
                                    params: {
                                      customerId: customer.id,
                                      loanId: loan.id,
                                      areaId: id,
                                    },
                                  });
                                }}
                              >
                                <Ionicons name="cash" size={14} color="#fff" />
                                <Text style={styles.payBtnText}>Pay</Text>
                              </Pressable>
                            </View>
                          )}
                        </Pressable>
                      );
                    })}
                  </View>
                );
              })
            )}
          </ScrollView>

          <Pressable
            style={({ pressed }) => [
              styles.fab,
              { bottom: Platform.OS === 'web' ? 34 + 16 : insets.bottom + 16 },
              pressed && { transform: [{ scale: 0.95 }] },
            ]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              router.push({ pathname: '/add-village', params: { areaId: id } });
            }}
          >
            <Ionicons name="add" size={24} color="#fff" />
            <Text style={styles.fabText}>Village</Text>
          </Pressable>
        </View>
      )}

      {tab === 'history' && (
        <View style={{ flex: 1 }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filterBar}
            contentContainerStyle={styles.filterContent}
          >
            <Pressable
              style={[styles.filterChip, !filterType && styles.filterChipActive]}
              onPress={() => setFilterType(null)}
            >
              <Text style={[styles.filterChipText, !filterType && styles.filterChipTextActive]}>All</Text>
            </Pressable>
            {eventTypes.map(t => (
              <Pressable
                key={t}
                style={[styles.filterChip, filterType === t && styles.filterChipActive]}
                onPress={() => setFilterType(filterType === t ? null : t)}
              >
                <View style={[styles.filterDot, { backgroundColor: getEventColor(t) }]} />
                <Text style={[styles.filterChipText, filterType === t && styles.filterChipTextActive]}>
                  {getEventLabel(t)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>

          <FlatList
            data={filteredEvents}
            keyExtractor={item => item.id}
            contentContainerStyle={{
              padding: 16,
              paddingBottom: Platform.OS === 'web' ? 34 + 16 : insets.bottom + 16,
            }}
            renderItem={({ item }) => (
              <View style={styles.eventCard}>
                <View style={[styles.eventDot, { backgroundColor: getEventColor(item.type) }]} />
                <View style={styles.eventContent}>
                  <View style={styles.eventTop}>
                    <Text style={[styles.eventType, { color: getEventColor(item.type) }]}>
                      {getEventLabel(item.type)}
                    </Text>
                    <Text style={styles.eventTime}>{formatDateTime(item.timestamp)}</Text>
                  </View>
                  {item.data.customerName && (
                    <Text style={styles.eventCustomer}>{item.data.customerName as string}</Text>
                  )}
                  {item.type === 'INSTALLMENT_PAYMENT' && (
                    <View style={styles.eventPayment}>
                      <Text style={styles.eventAmount}>
                        {formatCurrency((item.data.totalAmount as number) || 0)}
                      </Text>
                      {((item.data.onlineAmount as number) > 0 && (item.data.offlineAmount as number) > 0) && (
                        <Text style={styles.eventBreakdown}>
                          Online: {formatCurrency(item.data.onlineAmount as number)} | Cash: {formatCurrency(item.data.offlineAmount as number)}
                        </Text>
                      )}
                    </View>
                  )}
                  {(item.type === 'NEW_LOAN' || item.type === 'RENEW_LOAN') && (
                    <Text style={styles.eventAmount}>
                      Given: {formatCurrency((item.data.loanAmount as number) || 0)} | Payable: {formatCurrency((item.data.payableAmount as number) || 0)}
                    </Text>
                  )}
                  {item.type === 'EXPENSE' && (
                    <View>
                      <Text style={styles.eventAmount}>
                        {formatCurrency((item.data.amount as number) || 0)}
                      </Text>
                      <Text style={styles.eventDescription}>{item.data.description as string}</Text>
                    </View>
                  )}
                  {item.type === 'CAPITAL_ADDED' && (
                    <Text style={styles.eventAmount}>
                      + {formatCurrency((item.data.amount as number) || 0)}
                    </Text>
                  )}
                </View>
              </View>
            )}
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Ionicons name="time-outline" size={48} color={Colors.textTertiary} />
                <Text style={styles.emptyTitle}>No events yet</Text>
                <Text style={styles.emptyText}>
                  Financial actions will appear here
                </Text>
              </View>
            }
            refreshControl={
              <RefreshControl refreshing={false} onRefresh={loadData} tintColor={Colors.primary} />
            }
          />
        </View>
      )}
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
    paddingBottom: 0,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: Colors.text,
    textAlign: 'center',
  },
  tabs: {
    flexDirection: 'row',
    gap: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomColor: Colors.primary,
  },
  tabText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  tabTextActive: {
    color: Colors.primary,
    fontFamily: 'Inter_600SemiBold',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  dateLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.textSecondary,
    marginBottom: 12,
    textAlign: 'center',
  },
  dashCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  dashRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  dashLabel: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
  },
  dashValue: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.text,
  },
  dashDivider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: 4,
  },
  collectedBreakdown: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  collectedChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  collectedText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
  },
  closingRow: {
    paddingVertical: 12,
  },
  closingLabel: {
    fontFamily: 'Inter_700Bold',
    fontSize: 16,
    color: Colors.text,
  },
  closingValue: {
    fontFamily: 'Inter_700Bold',
    fontSize: 20,
    color: Colors.primary,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  actionBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surface,
    margin: 16,
    marginBottom: 0,
    borderRadius: 12,
    paddingHorizontal: 12,
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
  },
  villageSection: {
    marginBottom: 20,
  },
  villageHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  villageName: {
    flex: 1,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.text,
  },
  villageCount: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.textTertiary,
    backgroundColor: Colors.background,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  customerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  customerCardPaid: {
    opacity: 0.6,
  },
  customerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  serialBadge: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#E3F2FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  serialBadgePaid: {
    backgroundColor: '#E8F5E9',
  },
  serialText: {
    fontFamily: 'Inter_700Bold',
    fontSize: 12,
    color: Colors.info,
  },
  serialTextPaid: {
    color: Colors.success,
  },
  customerInfo: {
    flex: 1,
  },
  customerName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: Colors.text,
  },
  customerLoanInfo: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 1,
  },
  customerRight: {
    alignItems: 'flex-end',
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  paidText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.success,
  },
  remainingAmount: {
    fontFamily: 'Inter_700Bold',
    fontSize: 15,
    color: Colors.danger,
  },
  progressBar: {
    height: 4,
    backgroundColor: Colors.borderLight,
    borderRadius: 2,
    marginTop: 10,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 2,
  },
  installmentInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  installmentText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textTertiary,
  },
  payBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.success,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  payBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#fff',
  },
  filterBar: {
    maxHeight: 48,
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  filterContent: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
    alignItems: 'center',
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: Colors.background,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  filterChipText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: '#fff',
  },
  filterDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  eventCard: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 12,
  },
  eventDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginTop: 6,
  },
  eventContent: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  eventTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  eventType: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.3,
  },
  eventTime: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.textTertiary,
  },
  eventCustomer: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
    color: Colors.text,
    marginBottom: 4,
  },
  eventPayment: {},
  eventAmount: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: Colors.text,
    marginBottom: 2,
  },
  eventBreakdown: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: Colors.textSecondary,
  },
  eventDescription: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: Colors.textSecondary,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 60,
    paddingHorizontal: 40,
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: Colors.text,
    marginTop: 16,
    marginBottom: 6,
  },
  emptyText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  fab: {
    position: 'absolute',
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 28,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },
  fabText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 14,
    color: '#fff',
  },
});
