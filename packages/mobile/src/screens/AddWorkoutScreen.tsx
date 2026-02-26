import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { workoutService } from '../services/api';

interface Exercise {
  name: string;
  sets: string;
  reps: string;
  weight: string;
}

interface Props {
  onSaved: () => void;
  onCancel: () => void;
}

export default function AddWorkoutScreen({ onSaved, onCancel }: Props) {
  const [name, setName] = useState('');
  const [notes, setNotes] = useState('');
  const [exercises, setExercises] = useState<Exercise[]>([{ name: '', sets: '', reps: '', weight: '' }]);
  const [loading, setLoading] = useState(false);

  const addExercise = () => {
    setExercises([...exercises, { name: '', sets: '', reps: '', weight: '' }]);
  };

  const updateExercise = (index: number, field: keyof Exercise, value: string) => {
    const updated = [...exercises];
    updated[index] = { ...updated[index], [field]: value };
    setExercises(updated);
  };

  const removeExercise = (index: number) => {
    if (exercises.length === 1) return;
    setExercises(exercises.filter((_, i) => i !== index));
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Workout name is required');
      return;
    }

    const parsedExercises = exercises.map((ex) => ({
      name: ex.name.trim(),
      sets: parseInt(ex.sets, 10),
      reps: parseInt(ex.reps, 10),
      weight: ex.weight ? parseFloat(ex.weight) : null,
    }));

    if (parsedExercises.some((ex) => !ex.name || isNaN(ex.sets) || isNaN(ex.reps))) {
      Alert.alert('Error', 'All exercises need a name, sets, and reps');
      return;
    }

    setLoading(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      await workoutService.create({
        date: today,
        name: name.trim(),
        notes: notes.trim() || undefined,
        exercises: parsedExercises,
      });
      onSaved();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error || 'Failed to save workout');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onCancel}>
          <Text style={styles.cancel}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>New Workout</Text>
        <TouchableOpacity onPress={handleSave} disabled={loading}>
          {loading ? <ActivityIndicator color="#2563eb" /> : <Text style={styles.save}>Save</Text>}
        </TouchableOpacity>
      </View>

      <TextInput
        style={styles.input}
        placeholder="Workout name (e.g. Push Day)"
        value={name}
        onChangeText={setName}
      />

      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Notes (optional)"
        value={notes}
        onChangeText={setNotes}
        multiline
        numberOfLines={3}
      />

      <Text style={styles.sectionLabel}>Exercises</Text>

      {exercises.map((ex, idx) => (
        <View key={idx} style={styles.exerciseCard}>
          <TextInput
            style={styles.input}
            placeholder="Exercise name"
            value={ex.name}
            onChangeText={(v) => updateExercise(idx, 'name', v)}
          />
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.smallInput]}
              placeholder="Sets"
              value={ex.sets}
              onChangeText={(v) => updateExercise(idx, 'sets', v)}
              keyboardType="numeric"
            />
            <TextInput
              style={[styles.input, styles.smallInput]}
              placeholder="Reps"
              value={ex.reps}
              onChangeText={(v) => updateExercise(idx, 'reps', v)}
              keyboardType="numeric"
            />
            <TextInput
              style={[styles.input, styles.smallInput]}
              placeholder="kg"
              value={ex.weight}
              onChangeText={(v) => updateExercise(idx, 'weight', v)}
              keyboardType="decimal-pad"
            />
          </View>
          {exercises.length > 1 && (
            <TouchableOpacity onPress={() => removeExercise(idx)}>
              <Text style={styles.remove}>Remove</Text>
            </TouchableOpacity>
          )}
        </View>
      ))}

      <TouchableOpacity style={styles.addExercise} onPress={addExercise}>
        <Text style={styles.addExerciseText}>+ Add Exercise</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 16, paddingBottom: 40 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: { fontSize: 18, fontWeight: 'bold', color: '#1a1a1a' },
  cancel: { color: '#888', fontSize: 16 },
  save: { color: '#2563eb', fontWeight: '600', fontSize: 16 },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    marginBottom: 10,
    fontSize: 15,
  },
  multiline: { minHeight: 72, textAlignVertical: 'top' },
  sectionLabel: { fontSize: 16, fontWeight: '600', color: '#1a1a1a', marginBottom: 10 },
  exerciseCard: {
    backgroundColor: '#f0f4ff',
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  row: { flexDirection: 'row', gap: 8 },
  smallInput: { flex: 1 },
  remove: { color: '#ef4444', fontSize: 13, textAlign: 'right', marginTop: 4 },
  addExercise: {
    borderWidth: 1,
    borderColor: '#2563eb',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  addExerciseText: { color: '#2563eb', fontWeight: '600' },
});
