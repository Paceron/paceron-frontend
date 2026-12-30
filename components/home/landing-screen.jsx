import { ScrollView, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useThemeColors } from '../../theme/colors.js';
import { useContentIsWide } from '../../hooks/use-content-is-wide.js';
import { PaceronBrand } from '../brand/paceron-brand.jsx';
import { Button } from '../shared/button.jsx';
import { AI_PANEL_CONTENT, AUDIENCE_CARDS, FEATURES, HERO_CONTENT } from './landing-content.js';

const ID = 'landing';
const CARD = 'rounded-2xl border border-line-light bg-surface-light dark:border-slate-800 dark:bg-surface';

function Item({ icon, title, description, className }) {
  const colors = useThemeColors();
  const id = `${ID}-item-${icon}`;
  return (
    <View className={`flex-row items-start gap-3.5 ${className}`} nativeID={id} testID={id}>
      <View className="h-11 w-11 items-center justify-center rounded-xl bg-tonal dark:bg-tonal-dark" nativeID={`${id}-icon`} testID={`${id}-icon`}>
        <MaterialCommunityIcons color={colors.accent} name={icon} size={22} />
      </View>
      <View className="min-w-0 flex-1" nativeID={`${id}-text`} testID={`${id}-text`}>
        <Text className="text-base font-bold text-on-light dark:text-white" nativeID={`${id}-title`} testID={`${id}-title`}>{title}</Text>
        <Text className="mt-1 text-sm leading-5 text-muted-light dark:text-slate-300" nativeID={`${id}-description`} testID={`${id}-description`}>{description}</Text>
      </View>
    </View>
  );
}

// Portada para quien todavía no entró, en la web y en la app.
export function LandingScreen() {
  const router = useRouter();
  const wide = useContentIsWide();
  return (
    <ScrollView className="flex-1 bg-paper dark:bg-ink" nativeID={ID} testID={ID}>
      <View className={`w-full max-w-[1080px] self-center px-4 pb-10 ${wide ? 'gap-6 pt-4' : 'gap-4 pt-2'}`} nativeID={`${ID}-content`} testID={`${ID}-content`}>
        <View className={`items-start rounded-2xl bg-hero ${wide ? 'px-14 py-16' : 'px-6 py-9'}`} nativeID={`${ID}-hero`} testID={`${ID}-hero`}>
          <PaceronBrand onDark size={wide ? 34 : 24} />
          <Text accessibilityRole="header" className={`mt-8 text-on-hero ${wide ? 'max-w-[720px] text-[42px] leading-[52px]' : 'text-[28px] leading-9'}`} nativeID={`${ID}-title`} style={{ fontFamily: 'Orbitron_700Bold' }} testID={`${ID}-title`}>{HERO_CONTENT.title}</Text>
          <Text className={`mt-4 max-w-[620px] text-on-hero ${wide ? 'text-lg leading-7' : 'text-base leading-6'}`} nativeID={`${ID}-description`} testID={`${ID}-description`}>{HERO_CONTENT.description}</Text>
          <View className={`mt-8 gap-3 ${wide ? 'flex-row' : 'w-full'}`} nativeID={`${ID}-actions`} testID={`${ID}-actions`}>
            <Button idPrefix={`${ID}-primary-cta`} label={HERO_CONTENT.primaryCta} level="primary" onPress={() => router.push('/register')} size="lg" />
            <Button idPrefix={`${ID}-secondary-cta`} label={HERO_CONTENT.secondaryCta} level="onHero" onPress={() => router.push('/login')} size="lg" />
          </View>
        </View>

        <View className={`${CARD} flex-row flex-wrap gap-y-7 ${wide ? 'px-4 py-8' : 'p-5'}`} nativeID={`${ID}-features`} testID={`${ID}-features`}>
          {FEATURES.map((feature) => <Item {...feature} className={wide ? 'w-1/3 px-4' : 'w-full'} key={feature.icon} />)}
        </View>

        <View className={`${CARD} ${wide ? 'px-8 py-8' : 'p-5'}`} nativeID={`${ID}-ai`} testID={`${ID}-ai`}>
          <Text className="text-[13px] font-bold text-accent-deep dark:text-primary" nativeID={`${ID}-ai-badge`} testID={`${ID}-ai-badge`}>{AI_PANEL_CONTENT.badge}</Text>
          <Text accessibilityRole="header" className="mt-1.5 text-2xl font-bold text-on-light dark:text-white" nativeID={`${ID}-ai-title`} testID={`${ID}-ai-title`}>{AI_PANEL_CONTENT.title}</Text>
          <Text className="mt-2 max-w-[720px] text-base leading-6 text-muted-light dark:text-slate-300" nativeID={`${ID}-ai-description`} testID={`${ID}-ai-description`}>{AI_PANEL_CONTENT.description}</Text>
        </View>

        <View className={wide ? 'flex-row gap-6' : 'gap-4'} nativeID={`${ID}-audiences`} testID={`${ID}-audiences`}>
          {AUDIENCE_CARDS.map((card) => <View className={`${CARD} p-5 ${wide ? 'flex-1' : ''}`} key={card.icon} nativeID={`${ID}-audience-${card.icon}`} testID={`${ID}-audience-${card.icon}`}><Item {...card} className="" /></View>)}
        </View>

        <Text className="pt-2 text-center text-sm text-muted-light dark:text-slate-400" nativeID={`${ID}-copyright`} testID={`${ID}-copyright`}>© 2026 Paceron</Text>
      </View>
    </ScrollView>
  );
}
