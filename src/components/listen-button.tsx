import { useAudioPlayer, useAudioPlayerStatus, type AudioSource } from 'expo-audio';
import { SymbolView } from 'expo-symbols';
import { useEffect } from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useT } from '@/i18n';
import { duckMusic, narrationMode } from '@/lib/sounds';

/**
 * Reads today's passage aloud (a bundled recording, src/lib/wisdom-audio.ts). Starts from the beginning on
 * each tap; tapping again stops it. The opening music, if on, steps back while it plays.
 */
export function ListenButton({ source }: { source: AudioSource }) {
  const theme = useTheme();
  const t = useT();
  const player = useAudioPlayer(source);
  const { playing } = useAudioPlayerStatus(player);

  useEffect(() => {
    if (!playing) return;
    duckMusic(true);
    return () => {
      duckMusic(false);
      narrationMode(false);
    };
  }, [playing]);

  const toggle = () => {
    if (playing) {
      player.pause();
      return;
    }
    // Before play(), so iOS lets it through the silent switch: they asked to hear it.
    narrationMode(true);
    player.seekTo(0).catch(() => {});
    player.play();
  };

  return (
    <Pressable
      // A switch (on while it reads), like the sound toggle: on web a "button" would nest inside the
      // opening sequence's tap-anywhere button, which HTML doesn't allow.
      accessibilityRole="switch"
      accessibilityLabel={t.wisdom.listenA11y}
      aria-checked={playing}
      onPress={toggle}
      hitSlop={8}
      style={[styles.btn, { borderColor: playing ? theme.accent : theme.line }]}>
      <SymbolView
        name={
          playing
            ? { ios: 'stop.fill', android: 'stop', web: 'stop' }
            : { ios: 'play.fill', android: 'play_arrow', web: 'play_arrow' }
        }
        size={12}
        tintColor={theme.accent}
      />
      <ThemedText type="small" themeColor="accent">
        {playing ? t.wisdom.stopListening : t.wisdom.listen}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: 999,
    paddingVertical: 5,
    paddingHorizontal: 12,
  },
});
