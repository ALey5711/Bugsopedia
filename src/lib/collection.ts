import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CollectionEntry } from './types';

const KEY = 'bugsopedia:collection:v1';

export async function loadCollection(): Promise<CollectionEntry[]> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? (JSON.parse(raw) as CollectionEntry[]) : [];
}

async function save(list: CollectionEntry[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
}

/** Adds a catch. Same species caught again updates the existing entry instead of duplicating it. */
export async function addEntry(entry: CollectionEntry): Promise<{ isNew: boolean }> {
  const list = await loadCollection();
  const i = list.findIndex(
    (e) => e.scientificName.toLowerCase() === entry.scientificName.toLowerCase(),
  );
  if (i >= 0) {
    list[i] = { ...entry, id: list[i].id, caughtAt: list[i].caughtAt };
  } else {
    list.unshift(entry);
  }
  await save(list);
  return { isNew: i < 0 };
}

export async function removeEntry(id: string) {
  await save((await loadCollection()).filter((e) => e.id !== id));
}
