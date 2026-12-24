import AsyncStorage from '@react-native-async-storage/async-storage';
import { ActionSheetIOS, Linking, Platform } from 'react-native';
import type { Charger } from '../types';

/** iOS'ta seçilen harita uygulaması (kimliği) burada saklanır. */
const KEY = 'evrova.mapApp';

type MapApp = { id: string; name: string; scheme?: string; url: (c: Charger) => string };

// Buradaki şemalar app.json > ios.infoPlist.LSApplicationQueriesSchemes içinde de olmalı; yoksa uygulama "yüklü değil" görünür.
const IOS_APPS: MapApp[] = [
  { id: 'apple', name: 'Apple Maps', url: (c) => `http://maps.apple.com/?ll=${c.lat},${c.lon}&q=${encodeURIComponent(c.name)}` },
  { id: 'google', name: 'Google Maps', scheme: 'comgooglemaps://', url: (c) => `comgooglemaps://?daddr=${c.lat},${c.lon}&directionsmode=driving` },
  { id: 'yandexmaps', name: 'Yandex Maps', scheme: 'yandexmaps://', url: (c) => `yandexmaps://maps.yandex.com/?rtext=~${c.lat},${c.lon}&rtt=auto` },
  { id: 'yandexnavi', name: 'Yandex Navi', scheme: 'yandexnavi://', url: (c) => `yandexnavi://build_route_on_map?lat_to=${c.lat}&lon_to=${c.lon}` },
  { id: 'waze', name: 'Waze', scheme: 'waze://', url: (c) => `waze://?ll=${c.lat},${c.lon}&navigate=yes` },
];

const open = (url: string) => Linking.openURL(url).catch(() => {});

/**
 * İstasyonu harita uygulamasında açar.
 * iOS: birden fazla harita uygulaması yüklüyse ilk seferde sorar ve seçimi hatırlar; `choose` true ise yeniden sorar.
 * Android: `geo:` adresi sistemin kendi "uygulama seç" penceresini açar.
 */
export async function openInMaps(c: Charger, labels: { title: string; cancel: string }, choose = false) {
  const point = `${c.lat},${c.lon}`;
  if (Platform.OS !== 'ios') {
    const web = `https://www.google.com/maps/search/?api=1&query=${point}`;
    if (Platform.OS !== 'android') return open(web);
    return Linking.openURL(`geo:${point}?q=${point}(${encodeURIComponent(c.name)})`).catch(() => open(web));
  }

  const found = await Promise.all(IOS_APPS.map((a) => (a.scheme ? Linking.canOpenURL(a.scheme).catch(() => false) : true)));
  const apps = IOS_APPS.filter((_, i) => found[i]);
  const saved = await AsyncStorage.getItem(KEY).catch(() => null);
  const preferred = apps.length === 1 ? apps[0] : apps.find((a) => a.id === saved);
  if (preferred && !choose) return open(preferred.url(c));

  ActionSheetIOS.showActionSheetWithOptions(
    { title: labels.title, options: [...apps.map((a) => a.name), labels.cancel], cancelButtonIndex: apps.length },
    (i) => {
      const app = apps[i];
      if (!app) return;
      AsyncStorage.setItem(KEY, app.id).catch(() => {});
      open(app.url(c));
    },
  );
}
