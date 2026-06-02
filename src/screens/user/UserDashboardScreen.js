import React, { useState, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, ActivityIndicator, Modal, TextInput, Alert
} from 'react-native';
import { usersAPI, getStore, clearStore } from '../../data/api';

export default function UserDashboardScreen({ navigation }) {
  const [stats, setStats] = useState({ active: 0, overdue: 0, totalFine: 0 });
  const [loading, setLoading] = useState(true);
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwdError, setPwdError] = useState('');
  const { user } = getStore();
  const displayName = (user?.name || '').replace(/\s*updated\s*/gi, '').trim() || 'User';

  useFocusEffect(
    useCallback(() => {
      fetchStats();
    }, [])
  );

  async function fetchStats() {
    try {
      const { token } = getStore();
      const data = await usersAPI.getStats(token);
      setStats(data);
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    clearStore();
    navigation.replace('Login');
  }

  async function handlePasswordChange() {
    setPwdError('');
    if (!currentPassword) return setPwdError('Current password is required');
    if (!newPassword || newPassword.length < 6) return setPwdError('New password must be at least 6 characters');
    if (!/[a-zA-Z]/.test(newPassword)) return setPwdError('New password must contain at least one letter');
    if (!/[0-9]/.test(newPassword)) return setPwdError('New password must contain at least one number');
    if (!confirmNewPassword) return setPwdError('Please confirm your new password');
    if (newPassword !== confirmNewPassword) return setPwdError('New passwords do not match');
    if (currentPassword === newPassword) return setPwdError('New password must be different from current password');
    try {
      const { token } = getStore();
      await usersAPI.changePassword(token, currentPassword, newPassword);
      Alert.alert('Success', 'Password changed successfully');
      setShowPwdModal(false);
      setCurrentPassword(''); setNewPassword(''); setConfirmNewPassword(''); setPwdError('');
    } catch (err) {
      setPwdError(err.message || 'Failed to change password');
    }
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {displayName} 👋</Text>
          <Text style={styles.subtitle}>Welcome to the library</Text>
        </View>
        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color="#1a1a2e" />
      ) : (
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: '#1a1a2e' }]}>
            <Text style={styles.statNumber}>{stats.active}</Text>
            <Text style={styles.statLabel}>Active Borrows</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#e63946' }]}>
            <Text style={styles.statNumber}>{stats.overdue}</Text>
            <Text style={styles.statLabel}>Overdue</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: '#2d6a4f' }]}>
            <Text style={styles.statNumber}>{stats.totalFine}</Text>
            <Text style={styles.statLabel}>Fine (Birr)</Text>
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate('Books')}>
          <Text style={styles.actionText}>Browse Books</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate('Borrowed')}>
          <Text style={styles.actionText}>My Borrowed Books</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton} onPress={() => setShowPwdModal(true)}>
          <Text style={styles.actionText}>Change Password</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={showPwdModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Change Password</Text>
            <TextInput style={styles.input} placeholder="Current Password" placeholderTextColor="#999" value={currentPassword} onChangeText={v => { setCurrentPassword(v); setPwdError(''); }} secureTextEntry />
            <TextInput style={styles.input} placeholder="New Password (min 6, letters + numbers)" placeholderTextColor="#999" value={newPassword} onChangeText={v => { setNewPassword(v); setPwdError(''); }} secureTextEntry />
            <TextInput style={styles.input} placeholder="Confirm New Password" placeholderTextColor="#999" value={confirmNewPassword} onChangeText={v => { setConfirmNewPassword(v); setPwdError(''); }} secureTextEntry />
            {pwdError ? <Text style={{ color: '#e63946', fontSize: 13, marginBottom: 10, textAlign: 'center' }}>{pwdError}</Text> : null}
            <TouchableOpacity style={styles.saveBtn} onPress={handlePasswordChange}>
              <Text style={styles.saveBtnText}>Change Password</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => { setShowPwdModal(false); setCurrentPassword(''); setNewPassword(''); setConfirmNewPassword(''); setPwdError(''); }}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#1a1a2e',
    padding: 24, paddingTop: 60, paddingBottom: 32,
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end',
  },
  greeting: { fontSize: 26, fontWeight: '700', color: '#fff', marginBottom: 4 },
  subtitle: { fontSize: 14, color: '#aaa' },
  logoutBtn: {
    backgroundColor: '#e63946', paddingHorizontal: 14,
    paddingVertical: 6, borderRadius: 8,
  },
  logoutText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  statsRow: { flexDirection: 'row', padding: 16, gap: 10 },
  statCard: { flex: 1, borderRadius: 12, padding: 14, alignItems: 'center' },
  statNumber: { fontSize: 24, fontWeight: '700', color: '#fff' },
  statLabel: { fontSize: 11, color: '#fff', opacity: 0.8, marginTop: 4, textAlign: 'center' },
  section: { padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: '600', color: '#1a1a2e', marginBottom: 12 },
  actionButton: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16,
    marginBottom: 10, borderWidth: 1, borderColor: '#e0e0e0',
  },
  actionText: { fontSize: 15, color: '#1a1a2e', fontWeight: '500' },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24 },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a2e', marginBottom: 20 },
  input: {
    backgroundColor: '#f5f5f5', borderRadius: 10, padding: 14, fontSize: 15,
    marginBottom: 12, color: '#1a1a2e', borderWidth: 1, borderColor: '#e0e0e0',
  },
  saveBtn: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 14, alignItems: 'center', marginBottom: 10 },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  cancelBtn: { alignItems: 'center', padding: 10 },
  cancelBtnText: { color: '#999', fontSize: 14 },
});
