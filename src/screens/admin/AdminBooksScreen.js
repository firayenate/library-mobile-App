import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, Modal, Alert, ActivityIndicator,
} from 'react-native';
import { booksAPI, getStore, validateName } from '../../data/api';

export default function AdminBooksScreen() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingBook, setEditingBook] = useState(null);
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('title');
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [category, setCategory] = useState('');
  const [description, setDescription] = useState('');
  const [publishDate, setPublishDate] = useState('');
  const [quantity, setQuantity] = useState('');
  const [selectedBook, setSelectedBook] = useState(null);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    fetchBooks();
  }, [search, sortBy]);

  async function fetchBooks() {
    try {
      setLoading(true);
      const { token } = getStore();
      // Backend handles 'title' sort; 'newest' is done client-side
      const apiSort = sortBy === 'newest' ? null : sortBy;
      const data = await booksAPI.getAll(token, search, null, apiSort);
      let list = Array.isArray(data) ? data : [];
      if (sortBy === 'newest') {
        list = [...list].sort((a, b) =>
          new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
        );
      }
      setBooks(list);
    } catch (err) {
      console.log(err.message);
    } finally {
      setLoading(false);
    }
  }

  function openAdd() {
    setEditingBook(null);
    setTitle(''); setAuthor(''); setCategory('');
    setDescription(''); setPublishDate(''); setQuantity('');
    setErrors({});
    setModalVisible(true);
  }

  function openEdit(book) {
    setEditingBook(book);
    setTitle(book.title); setAuthor(book.author); setCategory(book.category);
    setDescription(book.description); setPublishDate(book.publishDate);
    setQuantity(book.quantity.toString());
    setErrors({});
    setModalVisible(true);
  }

  async function handleSave() {
    const errs = {};
    if (!title.trim() || title.trim().length < 2) errs.title = 'Title must be at least 2 characters';
    if (!author.trim() || author.trim().length < 2) errs.author = 'Author must be at least 2 characters';
    if (!category.trim()) errs.category = 'Category is required';
    if (!description.trim() || description.trim().length < 5) errs.description = 'Description must be at least 5 characters';
    const qty = parseInt(quantity);
    if (!quantity.trim()) errs.quantity = 'Quantity is required';
    else if (isNaN(qty) || qty < 1) errs.quantity = 'Quantity must be a positive number';
    else if (qty > 9999) errs.quantity = 'Quantity seems too large';
    const year = publishDate ? parseInt(publishDate.slice(0, 4)) : NaN;
    if (publishDate && (isNaN(year) || year < 1000 || year > new Date().getFullYear() + 1))
      errs.publishDate = 'Enter a valid date (YYYY-MM-DD)';

    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    try {
      const { token } = getStore();
      const payload = { title: title.trim(), author: author.trim(), category: category.trim(), description: description.trim(), publishDate, quantity: qty };
      if (editingBook) {
        await booksAPI.update(token, editingBook._id, payload);
      } else {
        await booksAPI.add(token, payload);
      }
      setModalVisible(false);
      fetchBooks();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  async function handleDelete(id) {
    Alert.alert('Delete Book', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          try {
            const { token } = getStore();
            await booksAPI.delete(token, id);
            fetchBooks();
          } catch (err) {
            Alert.alert('Error', err.message);
          }
        }
      }
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <Text style={styles.title}>Books</Text>
          <TouchableOpacity style={styles.addBtn} onPress={openAdd}>
            <Text style={styles.addBtnText}>+ Add</Text>
          </TouchableOpacity>
        </View>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by title or author..."
          placeholderTextColor="#999"
          value={search}
          onChangeText={setSearch}
        />
        <View style={styles.sortRow}>
          <Text style={styles.sortLabel}>Sort:</Text>
          {['title', 'newest'].map(s => (
            <TouchableOpacity
              key={s}
              style={[styles.sortChip, sortBy === s && styles.sortChipActive]}
              onPress={() => setSortBy(s)}
            >
              <Text style={[styles.sortText, sortBy === s && styles.sortTextActive]}>
                {s === 'title' ? 'A–Z' : 'Newest'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} color="#1a1a2e" />
      ) : (
        <FlatList
          style={{ flex: 1 }}
          data={books}
          keyExtractor={item => String(item._id || item.id)}
          contentContainerStyle={{ padding: 16, flexGrow: 1 }}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={styles.cardInfo}>
                <Text style={styles.bookTitle}>{item.title}</Text>
                <Text style={styles.bookAuthor}>{item.author}</Text>
                <View style={styles.metaRow}>
                  <Text style={styles.categoryBadge}>{item.category}</Text>
                  <Text style={styles.copies}>{item.availableCopies}/{item.quantity} available</Text>
                </View>
              </View>
              <View style={styles.cardActions}>
                <TouchableOpacity style={styles.editBtn} onPress={() => openEdit(item)}>
                  <Text style={styles.editBtnText}>Edit</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.deleteBtn} onPress={() => handleDelete(item._id)}>
                  <Text style={styles.deleteBtnText}>Delete</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        />
      )}

      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>{editingBook ? 'Edit Book' : 'Add Book'}</Text>

            <TextInput style={[styles.input, errors.title && styles.inputError]} placeholder="Title *" placeholderTextColor="#999" value={title} onChangeText={v => { setTitle(v); setErrors(e => ({ ...e, title: undefined })); }} />
            {errors.title ? <Text style={styles.fieldError}>{errors.title}</Text> : null}

            <TextInput style={[styles.input, errors.author && styles.inputError]} placeholder="Author *" placeholderTextColor="#999" value={author} onChangeText={v => { setAuthor(v); setErrors(e => ({ ...e, author: undefined })); }} />
            {errors.author ? <Text style={styles.fieldError}>{errors.author}</Text> : null}

            <TextInput style={[styles.input, errors.category && styles.inputError]} placeholder="Category *" placeholderTextColor="#999" value={category} onChangeText={v => { setCategory(v); setErrors(e => ({ ...e, category: undefined })); }} />
            {errors.category ? <Text style={styles.fieldError}>{errors.category}</Text> : null}

            <TextInput style={[styles.input, errors.description && styles.inputError]} placeholder="Description (min 5 chars)" placeholderTextColor="#999" value={description} onChangeText={v => { setDescription(v); setErrors(e => ({ ...e, description: undefined })); }} multiline />
            {errors.description ? <Text style={styles.fieldError}>{errors.description}</Text> : null}

            <TextInput style={[styles.input, errors.publishDate && styles.inputError]} placeholder="Publish Date (YYYY-MM-DD)" placeholderTextColor="#999" value={publishDate} onChangeText={v => { setPublishDate(v); setErrors(e => ({ ...e, publishDate: undefined })); }} />
            {errors.publishDate ? <Text style={styles.fieldError}>{errors.publishDate}</Text> : null}

            <TextInput style={[styles.input, errors.quantity && styles.inputError]} placeholder="Quantity *" placeholderTextColor="#999" value={quantity} onChangeText={v => { setQuantity(v); setErrors(e => ({ ...e, quantity: undefined })); }} keyboardType="numeric" />
            {errors.quantity ? <Text style={styles.fieldError}>{errors.quantity}</Text> : null}

            <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
              <Text style={styles.saveBtnText}>Save</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    backgroundColor: '#1a1a2e', padding: 24, paddingTop: 60, paddingBottom: 24,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 },
  title: { fontSize: 26, fontWeight: '700', color: '#fff' },
  addBtn: { backgroundColor: '#e63946', borderRadius: 8, paddingHorizontal: 16, paddingVertical: 8 },
  addBtnText: { color: '#fff', fontWeight: '600' },
  searchInput: {
    backgroundColor: '#fff', borderRadius: 10, padding: 12, fontSize: 14, color: '#1a1a2e',
    marginBottom: 12,
  },
  sortRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap' },
  sortLabel: { fontSize: 13, color: '#aaa', marginRight: 4 },
  sortChip: {
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)', marginRight: 8,
  },
  sortChipActive: { backgroundColor: '#fff' },
  sortText: { fontSize: 13, color: '#fff', fontWeight: '600' },
  sortTextActive: { color: '#1a1a2e' },
  card: {
    backgroundColor: '#fff', borderRadius: 12, padding: 16, marginBottom: 10,
    borderWidth: 1, borderColor: '#e0e0e0',
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
  },
  cardInfo: { flex: 1, marginRight: 8 },
  bookTitle: { fontSize: 15, fontWeight: '600', color: '#1a1a2e' },
  bookAuthor: { fontSize: 12, color: '#666', marginTop: 2 },
  metaRow: { flexDirection: 'row', gap: 8, marginTop: 6, alignItems: 'center' },
  categoryBadge: {
    fontSize: 11, backgroundColor: '#e8f4fd', color: '#1a6ab1',
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6,
  },
  copies: { fontSize: 11, color: '#666' },
  cardActions: { flexDirection: 'row', gap: 8 },
  editBtn: { backgroundColor: '#e8f4fd', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  editBtnText: { color: '#1a6ab1', fontWeight: '600', fontSize: 13 },
  deleteBtn: { backgroundColor: '#ffe5e5', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 6 },
  deleteBtnText: { color: '#e63946', fontWeight: '600', fontSize: 13 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: {
    backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20,
    padding: 24, maxHeight: '90%',
  },
  modalTitle: { fontSize: 20, fontWeight: '700', color: '#1a1a2e', marginBottom: 20 },
  input: {
    backgroundColor: '#f5f5f5', borderRadius: 10, padding: 14, fontSize: 15,
    marginBottom: 12, color: '#1a1a2e', borderWidth: 1, borderColor: '#e0e0e0',
  },
  saveBtn: { backgroundColor: '#1a1a2e', borderRadius: 10, padding: 14, alignItems: 'center', marginBottom: 10 },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  cancelBtn: { alignItems: 'center', padding: 10 },
  cancelBtnText: { color: '#999', fontSize: 14 },
  inputError: { borderColor: '#e63946', borderWidth: 1.5 },
  fieldError: { color: '#e63946', fontSize: 12, marginTop: -8, marginBottom: 8, marginLeft: 2 },
});
