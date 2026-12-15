import { useEffect, useState } from 'react';
import { Image, Pressable, ScrollView, Text, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { loadCollection, removeEntry } from '../../lib/collection';
import { Facts } from '../../components/EntryCard';
import { colors } from '../../lib/theme';
import type { CollectionEntry } from '../../lib/types';

export default function Entry() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [entry, setEntry] = useState<CollectionEntry | null>(null);

  useEffect(() => { loadCollection().then((l) => setEntry(l.find((e) => e.id === id) ?? null)); }, [id]);
  if (!entry) return null;

  return (
    <ScrollView contentContainerStyle={s.body}>
      <Image source={{ uri: entry.photoUri }} style={s.photo} />
      <Facts bug={entry} />
      <Text style={s.date}>Caught {new Date(entry.caughtAt).toLocaleDateString()}</Text>
      <Pressable onPress={async () => { await removeEntry(entry.id); router.back(); }}>
        <Text style={s.del}>Remove from collection</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { padding: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, marginBottom: 16 },
  date: { color: colors.muted, marginTop: 20 },
  del: { color: colors.danger, marginTop: 16 },
});
