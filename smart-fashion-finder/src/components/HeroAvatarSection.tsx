import { useState } from 'react';
import { Alert, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { DressableFigure } from '@/components/DressableFigure';
import { he } from '@/i18n/he';
import type { AvatarProfile, OutfitLayers, OutfitPiece } from '@/types';

type Props = {
  profile: AvatarProfile;
  layers: OutfitLayers;
  onRemovePiece?: (piece: OutfitPiece) => void;
  onFindNearMe?: () => void;
  onSaveLook?: () => number;
  /** ניקוי כל הבגדים מהבובה */
  onClearOutfit?: () => void;
  /** גלילה / מיקוד לקטלוג להלבשה */
  onDressCta?: () => void;
  vtonHeroUri?: string | null;
  vtonStatus?: string | null;
};

/** גיבור בית — במה לבובה + פעולות ברורות */
export function HeroAvatarSection({
  profile,
  layers,
  onRemovePiece,
  onFindNearMe,
  onSaveLook,
  onClearOutfit,
  onDressCta,
  vtonHeroUri = null,
  vtonStatus = null,
}: Props) {
  const { width } = useWindowDimensions();
  const compact = width < 360;
  const [expandSignal, setExpandSignal] = useState(0);

  const onSave = () => {
    if (!onSaveLook) return;
    const count = onSaveLook();
    if (count === 0) {
      Alert.alert(he.saveLookEmpty);
      return;
    }
    Alert.alert(he.saveLookDone, he.saveLookDoneHint.replace('{n}', String(count)));
  };

  const onRotate = () => setExpandSignal((n) => n + 1);

  return (
    <LinearGradient
      colors={['#F7F1E8', '#EFE6DA', '#E8DFD2']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        marginHorizontal: 12,
        marginTop: 12,
        borderRadius: 24,
        paddingHorizontal: 14,
        paddingTop: 14,
        paddingBottom: 16,
        overflow: 'hidden',
      }}
    >
      <Text className="mb-2 text-right font-bodyMedium text-[11px] text-ink-muted">
        {he.homeDressHint}
      </Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'flex-start',
          direction: 'ltr',
        }}
      >
        <DressableFigure
          compact={compact}
          profile={profile}
          layers={layers}
          onRemovePiece={onRemovePiece}
          hideMeta
          vtonHeroUri={vtonHeroUri}
          expandSignal={expandSignal}
        />

        <View
          style={{
            flex: 1,
            marginLeft: 12,
            marginBottom: 12,
            gap: 8,
            alignItems: 'flex-start',
          }}
        >
          {/* מקשים ראשיים: סיבוב / ניקוי / הלבשה */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <KeyBtn
              icon="sync-outline"
              label={he.rotateShort}
              onPress={onRotate}
              tone="light"
            />
            <KeyBtn
              icon="trash-outline"
              label={he.clearShort}
              onPress={onClearOutfit}
              tone="light"
            />
            <KeyBtn
              icon="shirt-outline"
              label={he.dressShort}
              onPress={onDressCta}
              tone="dark"
            />
          </View>

          <Pressable
            onPress={onSave}
            className="rounded-2xl bg-ink px-6 py-3"
            style={{ minWidth: 148 }}
            accessibilityLabel={he.saveLook}
          >
            <Text className="text-center font-bodyBold text-[14px] text-white">
              {he.saveLook}
            </Text>
          </Pressable>
          <Pressable
            onPress={onFindNearMe}
            className="rounded-2xl bg-[#E07A4F] px-6 py-3"
            style={{ minWidth: 148 }}
            accessibilityLabel={he.findNearMe}
          >
            <Text className="text-center font-bodyBold text-[14px] text-white">
              {he.findNearMe}
            </Text>
          </Pressable>
          {vtonStatus ? (
            <Text className="mt-1 max-w-[160px] text-left font-body text-[10px] text-ink-muted">
              {vtonStatus}
            </Text>
          ) : null}
        </View>
      </View>
    </LinearGradient>
  );
}

function KeyBtn({
  icon,
  label,
  onPress,
  tone,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress?: () => void;
  tone: 'light' | 'dark';
}) {
  const dark = tone === 'dark';
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderRadius: 14,
        paddingHorizontal: 10,
        paddingVertical: 8,
        backgroundColor: dark ? '#1A1A1A' : '#FFFFFF',
        borderWidth: dark ? 0 : 1,
        borderColor: 'rgba(40,30,20,0.12)',
        opacity: onPress ? 1 : 0.45,
      }}
    >
      <Ionicons name={icon} size={14} color={dark ? '#fff' : '#1A1A1A'} />
      <Text
        style={{
          fontFamily: 'DMSans_600SemiBold',
          fontSize: 12,
          color: dark ? '#fff' : '#1A1A1A',
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}
