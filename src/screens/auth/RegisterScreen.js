import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity,
  StyleSheet, KeyboardAvoidingView, Platform, Alert,
  ActivityIndicator, ScrollView,
} from 'react-native';
import { authAPI, validateEmail, validatePassword, validateName } from '../../data/api';

const NAME_REGEX = /^[a-zA-Z\s'-]+$/;

function FieldError({ msg }) {
  if (!msg) return null;
  return <Text style={styles.fieldError}>{msg}</Text>;
}

export default function RegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});

  function touch(field) {
    setTouched(prev => ({ ...prev, [field]: true }));
  }

  function validateField(field, value, allValues = {}) {
    const errs = { ...errors };

    if (field === 'name') {
      if (!value.trim()) errs.name = 'Full name is required';
      else if (value.trim().length < 2) errs.name = 'Name must be at least 2 characters';
      else if (value.trim().length > 50) errs.name = 'Name must be under 50 characters';
      else if (!NAME_REGEX.test(value.trim())) errs.name = 'Name can only contain letters and spaces';
      else delete errs.name;
    }

    if (field === 'email') {
      if (!value.trim()) errs.email = 'Email is required';
      else if (!validateEmail(value)) errs.email = 'Enter a valid email (e.g. user@example.com)';
      else delete errs.email;
    }

    if (field === 'password') {
      if (!value) errs.password = 'Password is required';
      else if (value.length < 6) errs.password = 'Password must be at least 6 characters';
      else if (value.length > 72) errs.password = 'Password is too long';
      else if (!/[a-zA-Z]/.test(value)) errs.password = 'Password must contain at least one letter';
      else if (!/[0-9]/.test(value)) errs.password = 'Password must contain at least one number';
      else delete errs.password;
      // re-validate confirm when password changes
      const confirm = allValues.confirmPassword ?? confirmPassword;
      if (touched.confirmPassword || confirm) {
        if (confirm !== value) errs.confirmPassword = 'Passwords do not match';
        else delete errs.confirmPassword;
      }
    }

    if (field === 'confirmPassword') {
      const pw = allValues.password ?? password;
      if (!value) errs.confirmPassword = 'Please confirm your password';
      else if (value !== pw) errs.confirmPassword = 'Passwords do not match';
      else delete errs.confirmPassword;
    }

    setErrors(errs);
    return errs;
  }

  function validateAll() {
    let errs = {};
    errs = { ...errs, ...validateField('name', name, {}) };
    errs = { ...errs, ...validateField('email', email, {}) };
    errs = { ...errs, ...validateField('password', password, { confirmPassword }) };
    errs = { ...errs, ...validateField('confirmPassword', confirmPassword, { password }) };
    // also set all touched
    setTouched({ name: true, email: true, password: true, confirmPassword: true });
    return errs;
  }

  async function handleRegister() {
    const errs = validateAll();
    const errObj = {};
    if (!name.trim()) errObj.name = 'Full name is required';
    else if (name.trim().length < 2) errObj.name = 'Name must be at least 2 characters';
    else if (!NAME_REGEX.test(name.trim())) errObj.name = 'Name can only contain letters and spaces';
    if (!email.trim()) errObj.email = 'Email is required';
    else if (!validateEmail(email)) errObj.email = 'Enter a valid email address';
    if (!password) errObj.password = 'Password is required';
    else if (password.length < 6) errObj.password = 'Password must be at least 6 characters';
    else if (!/[a-zA-Z]/.test(password)) errObj.password = 'Password must contain at least one letter';
    else if (!/[0-9]/.test(password)) errObj.password = 'Password must contain at least one number';
    if (!confirmPassword) errObj.confirmPassword = 'Please confirm your password';
    else if (confirmPassword !== password) errObj.confirmPassword = 'Passwords do not match';

    if (Object.keys(errObj).length > 0) {
      setErrors(errObj);
      setTouched({ name: true, email: true, password: true, confirmPassword: true });
      return;
    }

    try {
      setLoading(true);
      await authAPI.register(name.trim(), email.trim().toLowerCase(), password);
      Alert.alert('Success! 🎉', 'Your account has been created. Please log in.', [
        { text: 'Go to Login', onPress: () => navigation.navigate('Login') },
      ]);
    } catch (err) {
      if (err.message?.toLowerCase().includes('email')) {
        setErrors(prev => ({ ...prev, email: 'This email is already registered' }));
      } else {
        Alert.alert('Registration Failed', err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  const strengthScore = (() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 6) s++;
    if (password.length >= 10) s++;
    if (/[A-Z]/.test(password)) s++;
    if (/[0-9]/.test(password)) s++;
    if (/[^a-zA-Z0-9]/.test(password)) s++;
    return s;
  })();
  const strengthLabel = ['', 'Weak', 'Fair', 'Good', 'Strong', 'Very Strong'][strengthScore];
  const strengthColor = ['', '#e63946', '#f4a261', '#2a9d8f', '#1a6ab1', '#2d6a4f'][strengthScore];

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.subtitle}>Join the library today</Text>

        {/* Full Name */}
        <View style={styles.fieldWrap}>
          <Text style={styles.label}>Full Name</Text>
          <TextInput
            style={[styles.input, errors.name && styles.inputError, touched.name && !errors.name && styles.inputValid]}
            placeholder="e.g. John Smith"
            placeholderTextColor="#bbb"
            value={name}
            onChangeText={v => { setName(v); validateField('name', v); }}
            onBlur={() => { touch('name'); validateField('name', name); }}
            autoCapitalize="words"
            autoCorrect={false}
          />
          <FieldError msg={errors.name} />
        </View>

        {/* Email */}
        <View style={styles.fieldWrap}>
          <Text style={styles.label}>Email Address</Text>
          <TextInput
            style={[styles.input, errors.email && styles.inputError, touched.email && !errors.email && styles.inputValid]}
            placeholder="e.g. john@example.com"
            placeholderTextColor="#bbb"
            value={email}
            onChangeText={v => { setEmail(v); validateField('email', v); }}
            onBlur={() => { touch('email'); validateField('email', email); }}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />
          <FieldError msg={errors.email} />
        </View>

        {/* Password */}
        <View style={styles.fieldWrap}>
          <Text style={styles.label}>Password</Text>
          <TextInput
            style={[styles.input, errors.password && styles.inputError, touched.password && !errors.password && styles.inputValid]}
            placeholder="Min 6 chars, include letters & numbers"
            placeholderTextColor="#bbb"
            value={password}
            onChangeText={v => { setPassword(v); validateField('password', v, { confirmPassword }); }}
            onBlur={() => { touch('password'); validateField('password', password, { confirmPassword }); }}
            secureTextEntry
          />
          {password.length > 0 && (
            <View style={styles.strengthRow}>
              {[1,2,3,4,5].map(i => (
                <View key={i} style={[styles.strengthBar, { backgroundColor: i <= strengthScore ? strengthColor : '#e0e0e0' }]} />
              ))}
              <Text style={[styles.strengthLabel, { color: strengthColor }]}>{strengthLabel}</Text>
            </View>
          )}
          <FieldError msg={errors.password} />
        </View>

        {/* Confirm Password */}
        <View style={styles.fieldWrap}>
          <Text style={styles.label}>Confirm Password</Text>
          <TextInput
            style={[styles.input, errors.confirmPassword && styles.inputError, touched.confirmPassword && !errors.confirmPassword && confirmPassword && styles.inputValid]}
            placeholder="Re-enter your password"
            placeholderTextColor="#bbb"
            value={confirmPassword}
            onChangeText={v => { setConfirmPassword(v); validateField('confirmPassword', v, { password }); }}
            onBlur={() => { touch('confirmPassword'); validateField('confirmPassword', confirmPassword, { password }); }}
            secureTextEntry
          />
          {touched.confirmPassword && !errors.confirmPassword && confirmPassword ? (
            <Text style={styles.matchText}>✓ Passwords match</Text>
          ) : null}
          <FieldError msg={errors.confirmPassword} />
        </View>

        <TouchableOpacity
          style={[styles.button, loading && { opacity: 0.7 }]}
          onPress={handleRegister}
          disabled={loading}
        >
          {loading
            ? <ActivityIndicator color="#fff" />
            : <Text style={styles.buttonText}>Create Account</Text>
          }
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')} style={styles.loginLink}>
          <Text style={styles.loginLinkText}>Already have an account? <Text style={styles.loginLinkBold}>Sign In</Text></Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  inner: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, paddingVertical: 40 },
  title: { fontSize: 32, fontWeight: '700', color: '#1a1a2e', marginBottom: 8 },
  subtitle: { fontSize: 16, color: '#666', marginBottom: 32 },
  label: { fontSize: 13, fontWeight: '600', color: '#555', marginBottom: 6, marginLeft: 2 },
  fieldWrap: { marginBottom: 16 },
  input: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    color: '#1a1a2e',
  },
  inputError: { borderColor: '#e63946', borderWidth: 1.5 },
  inputValid: { borderColor: '#2d6a4f', borderWidth: 1.5 },
  fieldError: { color: '#e63946', fontSize: 12, marginTop: 4, marginLeft: 4 },
  matchText: { color: '#2d6a4f', fontSize: 12, marginTop: 4, marginLeft: 4, fontWeight: '600' },
  strengthRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 4 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2 },
  strengthLabel: { fontSize: 12, fontWeight: '600', marginLeft: 4, minWidth: 70 },
  button: {
    backgroundColor: '#1a1a2e',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 16,
  },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  loginLink: { alignItems: 'center', paddingVertical: 8 },
  loginLinkText: { color: '#666', fontSize: 14 },
  loginLinkBold: { color: '#1a1a2e', fontWeight: '700' },
});
