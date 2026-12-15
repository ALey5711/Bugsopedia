import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View, StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { identifyBug } from '../lib/identify';
import { addEntry } from '../lib/collection';
import { Facts } from '../components/EntryCard';
import { colors } from '../lib/theme';
import type { Identification } from '../lib/types';

export default function Result() {
  const { uri } = useLocalSearchParams<{ uri: string }>();
  const [bug, setBug] = useState<Identification | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setBug(null); setError(null);
    identifyBug(uri).then(setBug).catch((e) => setError(e.message));
  }, [uri, attempt]);

  async function keep() {
    if (!bug) return;
    await addEntry({ ...bug, id: String(Date.now()), photoUri: uri, caughtAt: new Date().toISOString() });
    router.back();
  }

  const lowConfidence = bug && bug.confidence < 0.5;

  return (
    <ScrollView contentContainerStyle={s.body}>
      <Image source={{ uri }} style={s.photo} />
      {!bug && !error && (
        <View style={s.center}><ActivityIndicator color={colors.accent} size="large" /><Text style={s.muted}>Identifying…</Text></View>
      )}
      {error && (
        <View style={s.center}>
          <Text style={s.err}>{error}</Text>
          <Pressable style={s.btn} onPress={() => setAttempt((n) => n + 1)}><Text style={s.btnText}>Try again</Text></Pressable>
        </View>
      )}
      {bug && !bug.isBug && (
        <View style={s.center}>
          <Text style={s.err}>That doesn't look like a bug.</Text>
          {bug.notes ? <Text style={s.muted}>{bug.notes}</Text> : null}
          <Pressable style={s.btn} onPress={() => router.back()}><Text style={s.btnText}>Back</Text></Pressable>
        </View>
      )}
      {bug?.isBug && (
        <>
          {lowConfidence && <Text style={s.warn}>Not sure about this one ({Math.round(bug.confidence * 100)}% confident). {bug.notes}</Text>}
          <Facts bug={bug} />
          <Pressable style={s.btn} onPress={keep}><Text style={s.btnText}>Add to my Bugsopedia</Text></Pressable>
        </>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  body: { padding: 16, maxWidth: 720, width: '100%', alignSelf: 'center' },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 16, marginBottom: 16 },
  center: { alignItems: 'center', gap: 12, paddingVertical: 24 },
  muted: { color: colors.muted },
  err: { color: colors.danger, fontSize: 16, textAlign: 'center' },
  warn: { color: colors.warn, marginBottom: 12 },
  btn: { backgroundColor: colors.accent, borderRadius: 14, padding: 16, alignItems: 'center', marginTop: 20, alignSelf: 'stretch' },
  btnText: { color: colors.bg, fontWeight: '800', fontSize: 16 },
});
