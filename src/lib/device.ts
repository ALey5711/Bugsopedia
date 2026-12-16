import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'bugsopedia:device-id:v1';
let cached: string | null = null;

/** Anonymous random id, created once per install. Used only for the daily scan limit. */
export async function getDeviceId(): Promise<string> {
  if (cached) return cached;
  let id = await AsyncStorage.getItem(KEY);
  if (!id) {
    id = Array.from({ length: 4 }, () => Math.random().toString(36).slice(2, 10)).join('-');
    await AsyncStorage.setItem(KEY, id);
  }
  cached = id;
  return id;
}
