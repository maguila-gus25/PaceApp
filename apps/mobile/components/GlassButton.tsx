import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, StyleSheet, Text, type ViewStyle } from 'react-native';
import { colors, radius } from '../theme';

interface Props {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'ghost' | 'danger' | 'warning';
  style?: ViewStyle;
}

export function GlassButton({ label, onPress, disabled, loading, variant = 'primary', style }: Props) {
  if (variant === 'primary') {
    return (
      <Pressable onPress={onPress} disabled={disabled || loading} style={[styles.base, style]}>
        <LinearGradient
          colors={['#34D058', '#30D158', '#28B84C']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.gradient}
        >
          {loading
            ? <ActivityIndicator color="#000" />
            : <Text style={styles.labelDark}>{label}</Text>}
        </LinearGradient>
      </Pressable>
    );
  }

  if (variant === 'danger') {
    return (
      <Pressable onPress={onPress} disabled={disabled || loading} style={[styles.base, styles.danger, style]}>
        {loading
          ? <ActivityIndicator color="#fff" />
          : <Text style={styles.label}>{label}</Text>}
      </Pressable>
    );
  }

  if (variant === 'warning') {
    return (
      <Pressable onPress={onPress} disabled={disabled || loading} style={[styles.base, styles.warning, style]}>
        {loading
          ? <ActivityIndicator color="#000" />
          : <Text style={styles.labelDark}>{label}</Text>}
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} disabled={disabled || loading} style={[styles.base, styles.ghost, style]}>
      {loading
        ? <ActivityIndicator color={colors.textSecondary} />
        : <Text style={styles.labelGhost}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.full,
    overflow: 'hidden',
    minHeight: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gradient: {
    flex: 1,
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  danger: {
    backgroundColor: colors.danger,
    paddingHorizontal: 24,
  },
  warning: {
    backgroundColor: colors.warning,
    paddingHorizontal: 24,
  },
  ghost: {
    backgroundColor: colors.surface,
    borderWidth: 0.5,
    borderColor: colors.border,
    paddingHorizontal: 24,
  },
  label: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  labelDark: {
    color: '#000',
    fontSize: 17,
    fontWeight: '700',
  },
  labelGhost: {
    color: colors.textSecondary,
    fontSize: 17,
    fontWeight: '600',
  },
});
