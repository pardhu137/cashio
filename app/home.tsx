import React, { useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Platform,
  Alert,
  RefreshControl,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/lib/context';
import { formatCurrency, formatDate } from '@/lib/helpers';
import type { Area } from '@/lib/types';

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const { account, areas, refreshAreas, logout, deleteArea } = useApp();

  useFocusEffect(
    useCallback(() => {
      refreshAreas();
    }, [refreshAreas])
  );

  const handleDeleteArea = (area: Area) => {
    if (Platform.OS === 'web') {
      if (confirm(`Delete "${area.name}"? This will remove all data including villages, customers, loans, and payments. This cannot be undone.`)) {
        deleteArea(area.id);
      }
      return;
    }
    Alert.alert(
      'Delete Area',
      `Delete "${area.name}"? This will remove all data including villages, customers, loans, and payments. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteArea(area.id),
        },
      ]
    );
  };

  const renderArea = ({ item }: { item: Area }) => (
    <Pressable
      style={({ pressed }) => [styles.areaCard, pressed && { transform: [{ scale: 0.98 }] }]}
      onPress={() => router.push({ pathname: '/area/[id]', params: { id: item.id } })}
      onLongPress={() => handleDeleteArea(item)}
    >
      <View style={styles.areaCardTop}>
        <View style={styles.areaIcon}>
          <Ionicons name="location" size={22} color={Colors.primary} />
        </View>
        <View style={styles.areaInfo}>
          <Text style={styles.areaName}>{item.name}</Text>
          <Text style={styles.areaDate}>Since {formatDate(item.createdAt)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
      </View>
      {item.isExisting && item.openingBalance > 0 && (
        <View style={styles.balanceBadge}>
          <Text style={styles.balanceBadgeText}>
            BF: {formatCurrency(item.openingBalance)}
          </Text>
        </View>
      )}
    </Pressable>
  );

  const ListEmpty = () => (
    <View style={styles.emptyState}>
      <View style={styles.emptyIcon}>
        <Ionicons name="map-outline" size={48} color={Colors.textTertiary} />
      </View>
      <Text style={styles.emptyTitle}>No areas yet</Text>
      <Text style={styles.emptyText}>
        Create your first area to start tracking collections and loans
      </Text>
    </View>
  );

  return (
    <View style={[styles.container]}>
      <View style={[styles.header, { paddingTop: Platform.OS === 'web' ? insets.top + 67 : insets.top + 12 }]}>
        <View>
          <Text style={styles.headerSubtitle}>{account?.name}</Text>
          <Text style={styles.headerTitle}>Your Areas</Text>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.7 }]}
            onPress={() => {
              if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              logout().then(() => router.replace('/'));
            }}
          >
            <Ionicons name="log-out-outline" size={22} color={Colors.textSecondary} />
          </Pressable>
        </View>
      </View>

      <FlatList
        data={areas}
        keyExtractor={item => item.id}
        renderItem={renderArea}
        contentContainerStyle={[
          styles.list,
          { paddingBottom: Platform.OS === 'web' ? 34 + 80 : insets.bottom + 80 },
        ]}
        ListEmptyComponent={ListEmpty}
        refreshControl={
          <RefreshControl
            refreshing={false}
            onRefresh={refreshAreas}
            tintColor={Colors.primary}
          />
        }
        showsVerticalScrollIndicator={false}
      />

      <Pressable
        style={({ pressed }) => [
          styles.fab,
          { bottom: Platform.OS === 'web' ? 34 + 16 : insets.bottom + 16 },
          pressed && { transform: [{ scale: 0.95 }] },
        ]}
        onPress={() => {
          if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push('/add-area');
        }}
      >
        <Ionicons name="add" size={28} color="#fff" />
        <Text style={styles.fabText}>New Area</Text>
      </Pressable>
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
    paddingHorizontal: 20,
    paddingBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerSubtitle: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    color: Colors.primary,
    marginBottom: 2,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 28,
    color: Colors.text,
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  headerBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    padding: 16,
    gap: 12,
  },
  areaCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  areaCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  areaIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#E0F2F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  areaInfo: {
    flex: 1,
  },
  areaName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 17,
    color: Colors.text,
    marginBottom: 2,
  },
  areaDate: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: Colors.textSecondary,
  },
  balanceBadge: {
    marginTop: 10,
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  balanceBadgeText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: Colors.success,
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 40,
  },
  emptyIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: Colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    color: Colors.text,
    marginBottom: 8,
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
    gap: 8,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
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
    fontSize: 15,
    color: '#fff',
  },
});
