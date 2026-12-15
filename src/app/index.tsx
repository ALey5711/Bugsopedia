import { useCallback, useState } from 'react';
import { View, Text, FlatList, Pressable, Image, StyleSheet, Alert, useWindowDimensions } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { loadCollection } from '../lib/collection';
import { colors } from '../lib/theme';
import type { CollectionEntry } from '../lib/types';

export default function Home() {
  const [items, setItems] = useState<CollectionEntry[]>([]);
  const { width } = useWindowDimensions();
  const cols = width >= 900 ? 5 : width >= 600 ? 4 : 2; // tablets get a denser grid

  useFocusEffect(useCallback(() => { loadCollection().then(setItems); }, []));

  async function scan(source: 'camera' | 'library') {
    const perm = source === 'camera'
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission needed', `Allow ${source} access in Settings to scan bugs.`);
      return;
    }
    const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.8 };
    const res = source === 'camera'
      ? await ImagePicker.launchCameraAsync(opts)
      : await ImagePicker.launchImageLibraryAsync(opts);
    if (!res.canceled) router.push({ pathname: '/result', params: { uri: res.assets[0].uri } });
  }

  return (
    <SafeAreaView style={s.root} edges={['bottom', 'left', 'right']}>
      <Text style={s.count}>{items.length} species discovered</Text>
      <FlatList
        key={cols}
        data={items}
        numColumns={cols}
        contentContainerStyle={{ padding: 8 }}
        ListEmptyComponent={<Text style={s.empty}>Nothing here yet. Snap your first bug!</Text>}
        renderItem={({ item }) => (
          <Pressable style={[s.card, { flex: 1 / cols }]} onPress={() => router.push(`/entry/${item.id}`)}>
            <Image source={{ uri: item.photoUri }} style={s.thumb} />
            <Text style={s.name} numberOfLines={1}>{item.commonName}</Text>
          </Pressable>
        )}
      />
      <View style={s.bar}>
        <Pressable style={s.btn} onPress={() => scan('camera')}><Text style={s.btnText}>📷 Scan a bug</Text></Pressable>
        <Pressable style={[s.btn, s.alt]} onPress={() => scan('library')}><Text style={s.btnText}>🖼 From photos</Text></Pressable>
      </View>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  count: { color: colors.muted, textAlign: 'center', paddingVertical: 10 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 60 },
  card: { margin: 6, backgroundColor: colors.panel, borderRadius: 14, overflow: 'hidden' },
  thumb: { width: '100%', aspectRatio: 1 },
  name: { color: colors.text, padding: 8, fontWeight: '600' },
  bar: { flexDirection: 'row', gap: 10, padding: 12 },
  btn: { flex: 1, backgroundColor: colors.accent, borderRadius: 14, padding: 16, alignItems: 'center' },
  alt: { backgroundColor: colors.panelAlt },
  btnText: { color: colors.text, fontWeight: '800', fontSize: 16 },
});
