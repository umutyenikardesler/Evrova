import Constants from 'expo-constants';
import { Platform, TurboModuleRegistry } from 'react-native';

/**
 * Harita görünümü gösterilebilir mi? react-native-maps native modülü bu build'de olmalı
 * (yoksa kütüphaneyi yüklemek hata verir); Android'de ayrıca Google Maps API anahtarı gerekir (yoksa uygulama çöker).
 */
export const MAP_AVAILABLE =
  Platform.OS !== 'web' &&
  TurboModuleRegistry.get('RNMapsAirModule') != null &&
  (Platform.OS === 'ios' || !!Constants.expoConfig?.extra?.androidMaps);
