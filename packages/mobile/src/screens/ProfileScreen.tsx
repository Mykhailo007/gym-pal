import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { billingService } from '../services/api';
import { useAuth } from '../hooks/useAuth';

export default function ProfileScreen() {
  const { user, logout } = useAuth();
  const [subStatus, setSubStatus] = useState<{ active: boolean; status?: string } | null>(null);
  const [loadingSub, setLoadingSub] = useState(true);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    billingService.getStatus()
      .then(setSubStatus)
      .catch(() => {})
      .finally(() => setLoadingSub(false));
  }, []);

  const handleSubscribe = async () => {
    setSubscribing(true);
    try {
      const { url } = await billingService.createCheckoutSession();
      if (url) await Linking.openURL(url);
    } catch {
      Alert.alert('Error', 'Failed to start checkout');
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{user?.display_name || user?.email}</Text>
      <Text style={styles.email}>{user?.email}</Text>
      {user?.bio ? <Text style={styles.bio}>{user.bio}</Text> : null}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Subscription</Text>
        {loadingSub ? (
          <ActivityIndicator color="#2563eb" />
        ) : subStatus?.active ? (
          <Text style={styles.activeLabel}>✓ Active ({subStatus.status})</Text>
        ) : (
          <TouchableOpacity style={styles.button} onPress={handleSubscribe} disabled={subscribing}>
            {subscribing ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Subscribe to GymPal Pro</Text>
            )}
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={logout}>
        <Text style={styles.logoutText}>Log Out</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, backgroundColor: '#f5f5f5' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#1a1a1a', marginTop: 32 },
  email: { fontSize: 16, color: '#888', marginTop: 4 },
  bio: { fontSize: 15, color: '#444', marginTop: 12, lineHeight: 22 },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginTop: 24,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1a1a1a', marginBottom: 12 },
  activeLabel: { fontSize: 15, color: '#16a34a', fontWeight: '500' },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
  },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  logoutButton: {
    marginTop: 32,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ef4444',
    alignItems: 'center',
  },
  logoutText: { color: '#ef4444', fontWeight: '600', fontSize: 15 },
});
