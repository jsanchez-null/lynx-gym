import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const TOKEN_KEY = 'lynxgym.auth.token';

let memoryToken: string | null = null;

export async function getAuthToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return memoryToken;
  }

  if (memoryToken) {
    return memoryToken;
  }

  memoryToken = await SecureStore.getItemAsync(TOKEN_KEY);
  return memoryToken;
}

export async function saveAuthToken(token: string): Promise<void> {
  if (!token.trim()) {
    throw new Error('No se puede guardar un token vacío.');
  }

  memoryToken = token;

  if (Platform.OS !== 'web') {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  }
}

export async function clearAuthToken(): Promise<void> {
  memoryToken = null;

  if (Platform.OS !== 'web') {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  }
}
