import React, { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Alert, Platform, KeyboardAvoidingView, ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { supabase } from '../../src/lib/supabase';
import { useAuthStore } from '../../src/stores/auth-store';
import { useTicketsStore } from '../../src/stores/tickets-store';
import {
  COLORS, PRIORITY_LABELS, PRIORITY_COLORS, PRIORITY_BG_COLORS,
} from '../../src/lib/constants';

export default function CreateTicketScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const { sections, loadSections, createTicket } = useTicketsStore();

  const [sectionId, setSectionId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [images, setImages] = useState<any[]>([]);

  useEffect(() => {
    loadSections();
  }, []);

  const selectedSection = sections.find(s => s.id === sectionId);
  const categories = selectedSection?.categories || [];

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setImages([...images, ...result.assets]);
    }
  };

  const takePhoto = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Ошибка', 'Нужен доступ к камере');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({ quality: 0.8 });
    if (!result.canceled) {
      setImages([...images, ...result.assets]);
    }
  };

  const handleSubmit = async () => {
    if (!sectionId || !categoryId || !title || !description || !dueDate) {
      Alert.alert('Ошибка', 'Заполните все обязательные поля');
      return;
    }

    setLoading(true);

    const result = await createTicket({
      section_id: sectionId,
      category_id: categoryId,
      title,
      description,
      priority,
      due_date: dueDate,
      author_id: profile!.id,
    });

    if (result.error) {
      Alert.alert('Ошибка', result.error);
      setLoading(false);
      return;
    }

    // Upload images
    if (images.length > 0 && result.data) {
      for (const image of images) {
        const ext = image.uri.split('.').pop() || 'jpg';
        const fileName = `${Date.now()}.${ext}`;
        const filePath = `${profile!.id}/${result.data.id}/${fileName}`;

        const formData = new FormData();
        formData.append('file', {
          uri: image.uri,
          type: `image/${ext}`,
          name: fileName,
        } as any);

        await supabase.storage.from('attachments').upload(filePath, formData);

        const { data: { publicUrl } } = supabase.storage.from('attachments').getPublicUrl(filePath);

        await supabase.from('attachments').insert({
          ticket_id: result.data.id,
          file_name: fileName,
          file_url: publicUrl,
          file_size: image.fileSize || 0,
          file_type: `image/${ext}`,
          uploaded_by: profile!.id,
        });
      }
    }

    setLoading(false);
    Alert.alert('Успешно!', 'Заявка создана', [
      { text: 'OK', onPress: () => {
        // Reset form
        setSectionId(''); setCategoryId(''); setTitle('');
        setDescription(''); setPriority('medium'); setDueDate(''); setImages([]);
        router.push('/(tabs)/tickets');
      }},
    ]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>
        <Text style={styles.heading}>Новая заявка</Text>

        {/* Section */}
        <Text style={styles.label}>Раздел *</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.optionScroll}>
          {sections.map(s => (
            <TouchableOpacity
              key={s.id}
              style={[styles.optionChip, sectionId === s.id && styles.optionChipActive]}
              onPress={() => { setSectionId(s.id); setCategoryId(''); }}
            >
              <Text style={[styles.optionText, sectionId === s.id && styles.optionTextActive]}>
                {s.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Category */}
        {categories.length > 0 && (
          <>
            <Text style={styles.label}>Категория *</Text>
            <View style={styles.categoriesGrid}>
              {categories.map((c: any) => (
                <TouchableOpacity
                  key={c.id}
                  style={[styles.categoryChip, categoryId === c.id && styles.categoryChipActive]}
                  onPress={() => setCategoryId(c.id)}
                >
                  <Text style={[styles.categoryText, categoryId === c.id && styles.categoryTextActive]} numberOfLines={2}>
                    {c.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}

        {/* Title */}
        <Text style={styles.label}>Название *</Text>
        <TextInput
          style={styles.input}
          placeholder="Краткое описание проблемы"
          placeholderTextColor={COLORS.textMuted}
          value={title}
          onChangeText={setTitle}
          maxLength={500}
        />

        {/* Description */}
        <Text style={styles.label}>Описание *</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="Подробное описание..."
          placeholderTextColor={COLORS.textMuted}
          value={description}
          onChangeText={setDescription}
          multiline
          numberOfLines={4}
          textAlignVertical="top"
        />

        {/* Priority */}
        <Text style={styles.label}>Приоритет *</Text>
        <View style={styles.priorityRow}>
          {(['low', 'medium', 'high', 'critical'] as const).map(p => (
            <TouchableOpacity
              key={p}
              style={[
                styles.priorityBtn,
                { backgroundColor: priority === p ? PRIORITY_BG_COLORS[p] : '#fff', borderColor: priority === p ? PRIORITY_COLORS[p] : COLORS.border },
              ]}
              onPress={() => setPriority(p)}
            >
              <View style={[styles.priorityDot, { backgroundColor: PRIORITY_COLORS[p] }]} />
              <Text style={[styles.priorityText, { color: priority === p ? PRIORITY_COLORS[p] : COLORS.textSecondary }]}>
                {PRIORITY_LABELS[p]}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Due Date */}
        <Text style={styles.label}>Срок выполнения *</Text>
        <TextInput
          style={styles.input}
          placeholder="ГГГГ-ММ-ДД"
          placeholderTextColor={COLORS.textMuted}
          value={dueDate}
          onChangeText={setDueDate}
          keyboardType="numbers-and-punctuation"
        />

        {/* Photos */}
        <Text style={styles.label}>Фото / Файлы</Text>
        <View style={styles.photosRow}>
          <TouchableOpacity style={styles.photoBtn} onPress={takePhoto}>
            <Ionicons name="camera-outline" size={24} color={COLORS.primary} />
            <Text style={styles.photoBtnText}>Камера</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.photoBtn} onPress={pickImage}>
            <Ionicons name="images-outline" size={24} color={COLORS.primary} />
            <Text style={styles.photoBtnText}>Галерея</Text>
          </TouchableOpacity>
        </View>

        {images.length > 0 && (
          <ScrollView horizontal style={styles.imagesScroll}>
            {images.map((img, i) => (
              <View key={i} style={styles.imagePreview}>
                <TouchableOpacity
                  style={styles.imageRemove}
                  onPress={() => setImages(images.filter((_, idx) => idx !== i))}
                >
                  <Ionicons name="close-circle" size={20} color={COLORS.danger} />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}

        {/* Submit */}
        <TouchableOpacity
          style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
          onPress={handleSubmit}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitText}>Создать заявку</Text>
          )}
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  scroll: { flex: 1 },
  content: { padding: 20 },
  heading: { fontSize: 24, fontWeight: '700', color: COLORS.text, marginBottom: 20 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginTop: 16, marginBottom: 8 },
  input: {
    backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border,
    borderRadius: 12, paddingHorizontal: 16, paddingVertical: 14, fontSize: 15, color: COLORS.text,
  },
  textarea: { minHeight: 100, textAlignVertical: 'top' },
  optionScroll: { marginBottom: 4 },
  optionChip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: 20,
    backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border, marginRight: 8,
  },
  optionChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  optionText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  optionTextActive: { color: '#fff' },
  categoriesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  categoryChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10,
    backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border,
  },
  categoryChipActive: { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary },
  categoryText: { fontSize: 13, color: COLORS.textSecondary },
  categoryTextActive: { color: COLORS.primary, fontWeight: '600' },
  priorityRow: { flexDirection: 'row', gap: 8 },
  priorityBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4,
    paddingVertical: 10, borderRadius: 10, borderWidth: 1,
  },
  priorityDot: { width: 8, height: 8, borderRadius: 4 },
  priorityText: { fontSize: 11, fontWeight: '600' },
  photosRow: { flexDirection: 'row', gap: 12 },
  photoBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
    backgroundColor: '#fff', borderWidth: 1, borderColor: COLORS.border, borderStyle: 'dashed',
    borderRadius: 12, paddingVertical: 14,
  },
  photoBtnText: { fontSize: 14, color: COLORS.primary, fontWeight: '600' },
  imagesScroll: { marginTop: 12 },
  imagePreview: {
    width: 70, height: 70, borderRadius: 8, backgroundColor: COLORS.primaryLight,
    marginRight: 8, position: 'relative',
  },
  imageRemove: { position: 'absolute', top: -6, right: -6, zIndex: 1 },
  submitBtn: {
    backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16,
    alignItems: 'center', marginTop: 24,
    shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  submitBtnDisabled: { opacity: 0.7 },
  submitText: { fontSize: 16, fontWeight: '700', color: '#fff' },
});
