import * as ImageManipulator from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { getDeviceId } from './device';
import type { Identification } from './types';

const API_URL = process.env.EXPO_PUBLIC_API_URL;

/** Shrinks the photo (smaller upload, cheaper vision call) and returns base64 JPEG. */
async function prepare(uri: string): Promise<string> {
  const out = await ImageManipulator.manipulateAsync(uri, [{ resize: { width: 1024 } }], {
    compress: 0.7,
    format: ImageManipulator.SaveFormat.JPEG,
  });
  return FileSystem.readAsStringAsync(out.uri, { encoding: FileSystem.EncodingType.Base64 });
}

export async function identifyBug(uri: string): Promise<Identification> {
  if (!API_URL) {
    throw new Error('Backend not configured. Set EXPO_PUBLIC_API_URL (see README).');
  }
  const image = await prepare(uri);
  const res = await fetch(`${API_URL}/identify`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-device-id': await getDeviceId() },
    body: JSON.stringify({ image, mediaType: 'image/jpeg' }),
  });
  if (res.status === 429 || res.status === 503) {
    const body = (await res.json().catch(() => ({}))) as { message?: string };
    throw new Error(body.message ?? 'Scanning is unavailable right now. Try again later.');
  }
  if (!res.ok) throw new Error(`Identification failed (${res.status}). Try again.`);
  return (await res.json()) as Identification;
}
