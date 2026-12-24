import React, { useMemo, useState } from 'react';
import { Platform, View } from 'react-native';
import AppText from '../../components/AppText';
import { BackButton, PrimaryButton } from '../../components/Buttons';
import { ChipRow } from '../../components/Chips';
import { Card, Page } from '../../components/Layout';
import StickyBlock from '../../components/StickyBlock';
import Tap from '../../components/Tap';
import TextField from '../../components/TextField';
import { useApp } from '../../context/AppContext';
import { CHARGERS } from '../../data/chargerData';
import { useNav } from '../../navigation/NavContext';
import { colors } from '../../theme/colors';
import { distanceM } from '../../utils/geo';
import { fold } from '../../utils/text';
import ChargerCard from './ChargerCard';
import { MAP_AVAILABLE } from './mapAvailable';
import { useUserLocation } from './useUserLocation';

type Filter = 'all' | 'dc' | 'ac';
const FILTERS: Filter[] = ['all', 'dc', 'ac'];
const PAGE = 30;
// Kütüphane yalnızca native modül varsa yüklenir (eski build'de import hata verir).
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ChargerMap: typeof import('./ChargerMap').default | null = MAP_AVAILABLE ? require('./ChargerMap').default : null;
/** İlçe aramasında "çevrede" sayılan uzaklık. */
const NEARBY_M = 10_000;

/** Şarj noktaları: konuma göre sıralı liste, arama ve hızlı/yavaş filtresi; karta dokununca yol tarifi. */
export default function ChargingScreen() {
  const { t } = useApp();
  const nav = useNav();
  const { coords, place, status, request } = useUserLocation();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [limit, setLimit] = useState(PAGE);
  const [view, setView] = useState<'list' | 'map'>('list');
  const showMap = view === 'map' && !!ChargerMap;

  const rows = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    const pool = CHARGERS.filter((c) => filter === 'all' || (filter === 'dc' ? c.dc : !c.dc));
    const matches = pool.filter((c) => {
      const hay = fold(`${c.name} ${c.operator} ${c.district ?? ''} ${c.city ?? ''}`);
      return words.every((w) => hay.includes(w));
    });
    // İlçe araması: OSM verisinde ilçe içinde az kayıt olabildiği için ilçenin çevresindeki istasyonlar da eklenir.
    const q = words.join(' ');
    const inDistrict = q ? CHARGERS.filter((c) => c.district && fold(c.district) === q) : [];
    const center = inDistrict.length
      ? { lat: inDistrict.reduce((t, c) => t + c.lat, 0) / inDistrict.length, lon: inDistrict.reduce((t, c) => t + c.lon, 0) / inDistrict.length }
      : null;
    const nearby = center ? pool.filter((c) => !matches.includes(c) && distanceM(center, c) <= NEARBY_M) : [];
    const withDistance = (c: (typeof CHARGERS)[number]) => ({ c, d: coords ? distanceM(coords, c) : undefined });
    // Konum varsa yakından uzağa; yoksa hızlı şarj önce, sonra ada göre.
    const sorted = matches
      .map(withDistance)
      .sort((a, b) => (a.d !== undefined && b.d !== undefined ? a.d - b.d : Number(b.c.dc) - Number(a.c.dc) || a.c.name.localeCompare(b.c.name, 'tr')));
    // Çevredekiler, eşleşenlerin ardından ilçeye yakınlığa göre gelir.
    if (center) nearby.sort((a, b) => distanceM(center, a) - distanceM(center, b));
    return [...sorted, ...nearby.map(withDistance)];
  }, [query, filter, coords]);

  const hint = status === 'denied' ? t('charging.denied') : status === 'unavailable' ? t('charging.unavailable') : status === 'failed' ? t('charging.failed') : t('charging.locationHint');

  return (
    <Page top={6}>
      <StickyBlock>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <BackButton onPress={() => nav.go('home')} label={t('common.back')} />
          <AppText weight="extrabold" size={24} style={{ flex: 1, letterSpacing: -0.48 }}>{t('charging.title')}</AppText>
        </View>
        <View>
          <TextField value={query} onChangeText={(v) => { setQuery(v); setLimit(PAGE); }} placeholder={t('charging.search')} autoCorrect={false} returnKeyType="search" height={46} style={{ paddingRight: 44 }} />
          {query.length > 0 && (
            <Tap onPress={() => { setQuery(''); setLimit(PAGE); }} accessibilityLabel={t('vehicles.clear')} style={{ position: 'absolute', right: 0, top: 0, width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
              <AppText weight="bold" size={16} color={colors.muted}>✕</AppText>
            </Tap>
          )}
        </View>
        <ChipRow items={FILTERS.map((f) => ({ key: f, label: t(`charging.${f}`), active: filter === f, onPress: () => { setFilter(f); setLimit(PAGE); } }))} />
        {ChargerMap && (
          <ChipRow items={(['list', 'map'] as const).map((m) => ({ key: m, label: t(`charging.${m}`), active: view === m, onPress: () => setView(m) }))} />
        )}
      </StickyBlock>

      {coords ? (
        <Card style={{ borderRadius: 20, padding: 16, gap: 4, borderWidth: 1, borderColor: colors.lime }}>
          {!!place && (
            <>
              <AppText weight="semibold" size={12} color={colors.muted}>{t('charging.yourLocation')}</AppText>
              <AppText weight="extrabold" size={18}>{place}</AppText>
            </>
          )}
          <AppText size={13} color={colors.muted}>{t('charging.nearest')} · {t('charging.count', { n: rows.length })}</AppText>
        </Card>
      ) : (
        <Card style={{ borderRadius: 20, padding: 16, gap: 10 }}>
          <AppText size={13} color={colors.muted}>{hint}</AppText>
          {status !== 'unavailable' && (
            <View style={{ alignSelf: 'flex-start' }}>
              <PrimaryButton label={status === 'loading' ? t('charging.locating') : t('charging.useLocation')} height={44} fontSize={14} onPress={request}
                style={{ paddingHorizontal: 18, borderRadius: 12, opacity: status === 'loading' ? 0.7 : 1 }} />
            </View>
          )}
        </Card>
      )}

      {showMap && ChargerMap && <ChargerMap rows={rows} coords={coords} query={query} />}

      <View style={{ gap: 12, display: showMap ? 'none' : 'flex' }}>
        {rows.length === 0 && <AppText size={14} color={colors.muted} style={{ textAlign: 'center', paddingVertical: 24 }}>{t('charging.noResult')}</AppText>}
        {rows.slice(0, limit).map(({ c, d }) => <ChargerCard key={c.id} charger={c} distanceM={d} />)}
        {rows.length > limit && (
          <Tap onPress={() => setLimit((n) => n + PAGE)} pressedBg={colors.card2}
            style={{ height: 46, borderRadius: 14, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' }}>
            <AppText weight="bold" size={14}>{t('charging.more')}</AppText>
          </Tap>
        )}
      </View>

      {Platform.OS === 'ios' && <AppText size={11} color={colors.muted}>{t('charging.mapHint')}</AppText>}
      <AppText size={11} color={colors.muted}>{t('charging.credit')}</AppText>
    </Page>
  );
}
