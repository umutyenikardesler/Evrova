import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useWindowDimensions, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';
import { swipeLockProps } from '../../navigation/swipeLock';
import { useTheme } from '../../theme/ThemeContext';
import { colors } from '../../theme/colors';
import type { Charger } from '../../types';
import { distanceM } from '../../utils/geo';
import ChargerCard from './ChargerCard';
import type { Coords } from './useUserLocation';

/** Aynı anda çizilen en fazla işaret (tümünü çizmek haritayı yavaşlatır). */
const MAX_MARKERS = 150;
const TURKEY: Region = { latitude: 39, longitude: 35, latitudeDelta: 12, longitudeDelta: 20 };
const around = (lat: number, lon: number): Region => ({ latitude: lat, longitude: lon, latitudeDelta: 0.08, longitudeDelta: 0.08 });

type Props = {
  /** Arama ve filtreden geçen istasyonlar (listedeki sırayla). */
  rows: { c: Charger; d?: number }[];
  coords: Coords | null;
  query: string;
};

/** Şarj noktaları harita görünümü: DC yeşil, AC mavi işaret; işarete dokununca istasyon kartı altta açılır. */
export default function ChargerMap({ rows, coords, query }: Props) {
  const { scheme } = useTheme();
  const { height } = useWindowDimensions();
  const map = useRef<MapView>(null);
  const [region, setRegion] = useState<Region>(() => (coords ? around(coords.lat, coords.lon) : TURKEY));
  const [selected, setSelected] = useState<string | null>(null);

  // Konum gelince oraya git.
  useEffect(() => {
    if (coords && !query) map.current?.animateToRegion(around(coords.lat, coords.lon), 400);
  }, [coords, query]);

  // Arama yapılınca ilk sonuçları ekrana sığdır. (rows her aramada değişir; yalnızca metne tepki verilir.)
  const firstRows = useRef(rows);
  useEffect(() => { firstRows.current = rows; }, [rows]);
  useEffect(() => {
    if (!query.trim()) return;
    const timer = setTimeout(() => {
      const points = firstRows.current.slice(0, 20).map(({ c }) => ({ latitude: c.lat, longitude: c.lon }));
      if (points.length === 1) map.current?.animateToRegion(around(points[0].latitude, points[0].longitude), 400);
      else if (points.length) map.current?.fitToCoordinates(points, { edgePadding: { top: 60, right: 40, bottom: 40, left: 40 }, animated: true });
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  // Yalnızca görünen bölgedekiler; fazlaysa merkeze en yakın olanlar.
  const visible = useMemo(() => {
    const center = { lat: region.latitude, lon: region.longitude };
    const inside = rows.filter(({ c }) =>
      Math.abs(c.lat - region.latitude) <= region.latitudeDelta / 2 && Math.abs(c.lon - region.longitude) <= region.longitudeDelta / 2);
    return inside.length > MAX_MARKERS
      ? inside.map((r) => ({ r, x: distanceM(center, r.c) })).sort((a, b) => a.x - b.x).slice(0, MAX_MARKERS).map((v) => v.r)
      : inside;
  }, [rows, region]);

  const current = rows.find((r) => r.c.id === selected);

  return (
    <View style={{ gap: 12 }}>
      <View {...swipeLockProps} style={{ height: Math.min(height * 0.52, 480), borderRadius: 20, overflow: 'hidden', backgroundColor: colors.card }}>
        <MapView
          ref={map}
          style={{ flex: 1 }}
          initialRegion={region}
          onRegionChangeComplete={setRegion}
          onPress={(e) => { if (e.nativeEvent.action !== 'marker-press') setSelected(null); }}
          showsUserLocation={!!coords}
          userInterfaceStyle={scheme}
          toolbarEnabled={false}
        >
          {visible.map(({ c }) => (
            <Marker
              key={`${c.id}-${c.id === selected}`}
              coordinate={{ latitude: c.lat, longitude: c.lon }}
              pinColor={c.id === selected ? 'red' : c.dc ? 'green' : 'blue'}
              onPress={() => setSelected(c.id)}
              tracksViewChanges={false}
            />
          ))}
        </MapView>
      </View>
      {current && <ChargerCard charger={current.c} distanceM={current.d} />}
    </View>
  );
}
