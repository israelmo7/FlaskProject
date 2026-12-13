import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Image,
  PanResponder,
  Text,
  View,
  type GestureResponderEvent,
  type PanResponderGestureState,
} from 'react-native';
import { isFemalePersona } from '@/constants/avatar';
import {
  catalogIdFromPieceId,
  nearestTurnYaw,
  resolveOutfitLook,
  turnBaseForPersona,
  type ResolvedOverlay,
} from '@/constants/avatarAssets';
import { SLOT_Z_INDEX } from '@/constants/overlayAnchors';
import { he } from '@/i18n/he';
import type { AvatarProfile, OutfitLayers } from '@/types';

/** סגנון שכבת בגד — Anchor Points על רשת Standard Fit */
function overlayLayerStyle(
  ov: ResolvedOverlay,
  width: number,
  height: number,
  flipX: number,
) {
  return {
    position: 'absolute' as const,
    width,
    height,
    opacity: 1,
    zIndex: ov.zIndex ?? SLOT_Z_INDEX[ov.slot] ?? 0,
    transform: [
      { translateX: (ov.translateX || 0) * width },
      { translateY: (ov.translateY || 0) * height },
      { scaleX: (ov.scaleX || 1) * flipX },
      { scaleY: ov.scaleY || 1 },
    ],
  };
}

type Props = {
  profile: AvatarProfile;
  layers: OutfitLayers;
  width: number;
  height: number;
  yaw?: number;
  onYawChange?: (yaw: number) => void;
  enablePan?: boolean;
  showHint?: boolean;
  /** תוצאת VTON (URL) — מחליפה את ה־Fitted Look */
  vtonHeroUri?: string | null;
};

function layersKey(layers: OutfitLayers): string {
  return [
    layers.top?.id,
    layers.bottom?.id,
    layers.outer?.id,
    layers.dress?.id,
    layers.shoes?.id,
    layers.hat?.id,
    layers.glasses?.id,
  ].join('|');
}

function hasOuterClothes(layers: OutfitLayers): boolean {
  const bottomId = layers.bottom
    ? catalogIdFromPieceId(layers.bottom.id)
    : null;
  const shoesId = layers.shoes ? catalogIdFromPieceId(layers.shoes.id) : null;
  const topId = layers.top ? catalogIdFromPieceId(layers.top.id) : null;
  const realBottom =
    layers.bottom &&
    bottomId !== 'p-underwear';
  const realShoes = layers.shoes && shoesId !== 'p-socks';
  return Boolean(
    layers.top ||
      layers.outer ||
      layers.dress ||
      layers.hat ||
      layers.glasses ||
      realBottom ||
      realShoes ||
      topId === 'p-bra' ||
      bottomId === 'p-boxers',
  );
}

/**
 * דמות משחק — Standard Fit + Anchor Points:
 * Fitted Look כשקיים; אחרת בסיס + overlays על רשת 480×900
 * (head / shoulders / hips / feet) עם zIndex אחיד לכל הקטלוג.
 */
export function GameFashionAvatar({
  profile,
  layers,
  width,
  height,
  yaw: controlledYaw,
  onYawChange,
  enablePan = true,
  showHint = true,
  vtonHeroUri = null,
}: Props) {
  const female = isFemalePersona(profile.persona);
  const controlled = typeof controlledYaw === 'number';

  const [internalYaw, setInternalYaw] = useState(0);
  const yaw = controlled ? controlledYaw! : internalYaw;
  const yawRef = useRef(yaw);
  const startYaw = useRef(0);
  const onYawChangeRef = useRef(onYawChange);
  const controlledRef = useRef(controlled);
  const outfitKey = layersKey(layers);
  const clothed = hasOuterClothes(layers);

  useEffect(() => {
    onYawChangeRef.current = onYawChange;
    controlledRef.current = controlled;
  }, [onYawChange, controlled]);

  useEffect(() => {
    yawRef.current = yaw;
  }, [yaw]);

  const applyYaw = (next: number) => {
    const clamped = Math.max(0, Math.min(180, next));
    yawRef.current = clamped;
    if (controlledRef.current) onYawChangeRef.current?.(clamped);
    else setInternalYaw(clamped);
  };

  useEffect(() => {
    if (!controlled) {
      yawRef.current = 0;
      setInternalYaw(0);
    }
  }, [outfitKey, profile.persona, controlled]);

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => enablePan,
        onStartShouldSetPanResponderCapture: () => enablePan,
        onMoveShouldSetPanResponder: (_e, g) =>
          enablePan && Math.abs(g.dx) > 2,
        onMoveShouldSetPanResponderCapture: (_e, g) =>
          enablePan && Math.abs(g.dx) > 2,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startYaw.current = yawRef.current;
        },
        onPanResponderMove: (
          _e: GestureResponderEvent,
          g: PanResponderGestureState,
        ) => {
          if (!enablePan) return;
          applyYaw(startYaw.current + g.dx * 0.7);
        },
        onPanResponderRelease: () => {
          if (!enablePan) return;
          applyYaw(nearestTurnYaw(yawRef.current));
        },
      }),
    [enablePan],
  );

  const resolved = useMemo(
    () =>
      resolveOutfitLook(
        layers,
        yaw,
        female,
        profile.heightCm,
        profile.persona,
      ),
    [layers, yaw, female, profile.heightCm, profile.persona],
  );

  const facingBack = yaw > 90;
  const frame = nearestTurnYaw(yaw);

  const useVton = Boolean(vtonHeroUri);
  const useFittedHero =
    useVton || Boolean(resolved.hero && !resolved.overlayOnly);

  /**
   * P0A: cutouts מצוירים לחזית על רשת 480×900.
   * כשאין Fitted/turn hero — לא מסובבים את בסיס הגוף מתחת לבגד חזית
   * (נראה כבגד שקוף/שבור על גב). משאירים חזית מלאה; פריימי סיבוב מצוירים
   * מכסים את הלוקים המרכזיים.
   */
  const lockFrontOverlayStack =
    clothed && resolved.overlayOnly && !useVton && !resolved.heroTracksYaw;
  const baseYaw = lockFrontOverlayStack ? 0 : yaw;
  const baseSrc = turnBaseForPersona(profile.persona, baseYaw);
  const viewLabel =
    facingBack && !lockFrontOverlayStack && resolved.heroTracksYaw
      ? he.backViewHint
      : facingBack && !resolved.heroTracksYaw
        ? he.backViewHint
        : '';

  const heroSource = useVton
    ? { uri: vtonHeroUri! }
    : resolved.hero
      ? resolved.hero
      : null;

  // תמיד מציגים overlays כשיש בגדים — גם מעל Fitted וגם על בסיס (מונע העלמה)
  const clothingOverlays =
    clothed && !useVton
      ? [...resolved.overlays].sort(
          (a, b) => (a.zIndex ?? 0) - (b.zIndex ?? 0),
        )
      : [];
  // לא משקפים cutouts — הם חזית; Fitted/turn hero מטפל בסיבוב
  const clothingFlip = 1;
  /** Hero shoeless + cutout נעליים — מסתירים כפות רגליים חשופות מתחת לנעל (מונע double-feet) */
  const hasShoeOverlay = clothingOverlays.some((o) => o.slot === 'shoes');

  return (
    <View
      collapsable={false}
      style={{ width, height, minHeight: 160 }}
      {...(enablePan ? pan.panHandlers : {})}
    >
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          bottom: height * 0.015,
          left: width * 0.18,
          width: width * 0.64,
          height: height * 0.03,
          borderRadius: 999,
          backgroundColor: 'rgba(40,30,20,0.12)',
        }}
      />

      <View collapsable={false} style={{ width, height }}>
        {useFittedHero && heroSource ? (
          <Image
            key={`hero-${useVton ? 'vton' : 'fit'}-${profile.persona}-${frame}`}
            source={heroSource}
            resizeMode="contain"
            style={{ position: 'absolute', width, height, opacity: 1 }}
          />
        ) : (
          <Image
            key={`base-${profile.persona}-${frame}`}
            source={baseSrc}
            resizeMode="contain"
            style={{ position: 'absolute', width, height, opacity: 1 }}
          />
        )}

        {hasShoeOverlay ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              // כיסוי כפות רגליים מצוירות ב־hero לפני שכבת הנעליים
              // אישה: רגליים מעט גבוהות יותר ביחס למסגרת — כיסוי רחב/גבוה יותר
              bottom: height * (female ? 0.008 : 0.01),
              left: width * (female ? 0.22 : 0.26),
              width: width * (female ? 0.56 : 0.48),
              height: height * (female ? 0.14 : 0.115),
              borderRadius: width * 0.14,
              backgroundColor: '#F0E8DC',
            }}
          />
        ) : null}

        {clothingOverlays.map((ov, i) => (
          <Image
            key={`ov-${ov.key}-${i}-${frame}-${useFittedHero ? 'fit' : 'base'}`}
            source={ov.src}
            resizeMode="contain"
            style={overlayLayerStyle(ov, width, height, clothingFlip)}
          />
        ))}
      </View>

      {showHint ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            bottom: 4,
            left: 0,
            right: 0,
            alignItems: 'center',
          }}
        >
          <Text
            style={{
              fontSize: 10,
              color: 'rgba(40,30,20,0.45)',
              fontFamily: 'DMSans_500Medium',
            }}
          >
            {viewLabel || he.rotateAvatarHint}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
