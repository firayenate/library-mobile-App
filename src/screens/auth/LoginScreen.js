import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert, ActivityIndicator,
} from 'react-native';
import { authAPI, setStore, validateEmail } from '../../data/api';

export default function LoginScreen({ navigation, route }) {
  const isAdmin = route?.params?.admin === true;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function validateField(field, value) {
    const newErrors = { ...errors };
    if (field === 'email') {
      if (!value.trim()) newErrors.email = 'Email is required';
      else if (!validateEmail(value)) newErrors.email = 'Enter a valid email address';
      else delete newErrors.email;
    }
    if (field === 'password') {
      if (!value) newErrors.password = 'Password is required';
      else if (value.length < 6) newErrors.password = 'Password must be at least 6 characters';
      else delete newErrors.password;
    }
    setErrors(newErrors);
  }

  async function handleLogin() {
    const newErrors = {};
    if (!email.trim()) newErrors.email = 'Email is required';
    else if (!validateEmail(email)) newErrors.email = 'Enter a valid email address';
    if (!password) newErrors.password = 'Password is required';
    else if (password.length < 6) newErrors.password = 'Password must be at least 6 characters';

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setLoading(true);
      const data = await authAPI.login(email, password);
      if (isAdmin && data.user.role !== 'admin') {
        Alert.alert('Access Denied', 'This portal is for administrators only.');
        return;
      }
      if (!isAdmin && data.user.role === 'admin') {
        Alert.alert('Admin Account', 'Please use the Admin Login portal.');
        return;
      }
      setStore(data.token, data.user);
      navigation.replace(isAdmin ? 'AdminApp' : 'UserApp');
    } catch (err) {
      Alert.alert('Login Failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  const accentColor = isAdmin ? '#e63946' : '#1a1a2e';

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={styles.inner}>
        <Text style={[styles.title, { color: accentColor }]}>
          {isAdmin ? 'Admin Portal' : 'Library App'}
        </Text>
        <Text style={styles.subtitle}>
          {isAdmin ? 'Sign in to manage the library' : 'Sign in to continue'}
        </Text>

        <View style={styles.fieldWrap}>
          <TextInput
            style={[styles.input, errors.email && styles.inputError]}
            placeholder={isAdmin ? 'Admin Email' : 'Email'}
            placeholderTextColor="#999"
            value={email}
            onChangeText={v => { setEmail(v); validateField('email', v); }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          {errors.email ? <Text style={styles.fieldError}>{errors.email}</Text> : null}
        </View>

        <View style={styles.fieldWrap}>
          <TextInput
            style={[styles.input, errors.password && styles.inputError]}
            placeholder="Password"
            placeholderTextColor="#999"
            value={password}
            onChangeText={v => { setPassword(v); validateField('password', v); }}
            secureTextEntry
          />
          {errors.password ? <Text style={styles.fieldError}>{errors.password}</Text> : null}
        </View>

        <TouchableOpacity
          style={[styles.button, { backgroundColor: accentColor }]}
          onPress={handleLogin}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>{isAdmin ? 'Login as Admin' : 'Login'}</Text>
          }
        </TouchableOpacity>

        {isAdmin ? (
          <TouchableOpacity style={styles.switchBtn} onPress={() => navigation.navigate('Login')}>
            <Text style={styles.switchBtnText}>Go to User Login</Text>
          </TouchableOpacity>
        ) : (
          <>
            <TouchableOpacity
              style={styles.adminBtn}
              onPress={() => navigation.navigate('Login', { admin: true })}
            >
              <Text style={styles.adminBtnText}>Admin Login</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => navigation.navigate('Register')} style={styles.registerBtn}>
              <Text style={styles.registerText}>Don't have an account? Register</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  inner: { flex: 1, justifyContent: 'center', paddingHorizontal: 24 },
  title: { fontSize: 32, fontWeight: '700', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 32 },
  fieldWrap: { marginBottom: 4 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 4,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    color: '#1a1a2e',
  },
  inputError: { borderColor: '#e63946', borderWidth: 1.5 },
  fieldError: { color: '#e63946', fontSize: 12, marginBottom: 8, marginLeft: 4 },
  button: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '600' },
  registerBtn: { marginBottom: 12, alignItems: 'center' },
  registerText: { color: '#1a1a2e', textAlign: 'center', fontSize: 14 },
  adminBtn: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#e63946',
  },
  adminBtnText: { color: '#e63946', fontSize: 16, fontWeight: '600' },
  switchBtn: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#e63946',
  },
  switchBtnText: { color: '#e63946', fontSize: 16, fontWeight: '600' },
});
