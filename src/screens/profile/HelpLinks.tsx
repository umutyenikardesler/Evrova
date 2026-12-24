import React, { useState } from 'react';
import { View } from 'react-native';
import AppText from '../../components/AppText';
import Icon from '../../components/Icon';
import { Card } from '../../components/Layout';
import Tap from '../../components/Tap';
import { useApp } from '../../context/AppContext';
import type { LegalDocId } from '../../i18n/legal';
import { colors } from '../../theme/colors';
import LegalSheet from '../auth/LegalSheet';

const DOCS = [
  { id: 'privacy', label: 'profile.privacy' },
  { id: 'terms', label: 'profile.terms' },
  { id: 'support', label: 'profile.support' },
  { id: 'delete-account', label: 'profile.deletionInfo' },
] as const;

/** "Sözleşmelerim": gizlilik, koşullar, destek ve hesap silme metinleri uygulama içinde panelde açılır. */
export default function HelpLinks() {
  const { t } = useApp();
  const [doc, setDoc] = useState<LegalDocId | null>(null);
  return (
    <View style={{ gap: 8 }}>
      <AppText weight="extrabold" size={17}>{t('profile.agreements')}</AppText>
      <Card style={{ paddingVertical: 2, paddingHorizontal: 16 }}>
        {DOCS.map((d, i) => (
          <Tap key={d.id} accessibilityRole="button" onPress={() => setDoc(d.id)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderTopWidth: i ? 1 : 0, borderTopColor: colors.line }}>
            <AppText weight="bold" size={14} style={{ flex: 1 }}>{t(d.label)}</AppText>
            <Icon name="chevron" size={18} color={colors.muted} />
          </Tap>
        ))}
      </Card>
      <LegalSheet doc={doc} onClose={() => setDoc(null)} />
    </View>
  );
}
