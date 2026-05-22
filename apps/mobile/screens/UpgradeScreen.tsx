import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect, useState } from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { GlassButton } from "../components/GlassButton";
import { GlassCard } from "../components/GlassCard";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { colors, radius, spacing } from "../theme";
import { createBillingCheckout, getMySubscription, type SubscriptionData } from "../utils/api";

const FEATURES = [
  { icon: "sparkles", label: "Análise IA avançada por corrida" },
  { icon: "trending-up", label: "Insights de performance semanais" },
  { icon: "trophy", label: "Prioridade em novas features" },
];

export function UpgradeScreen() {
  const auth = useAuthSession();
  const [sub, setSub] = useState<SubscriptionData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadSubscription = async () => {
    try {
      const token = await auth.getValidAccessToken();
      setSub(await getMySubscription(token));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao carregar assinatura.");
    }
  };

  useEffect(() => { void loadSubscription(); }, []);

  const handleUpgrade = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await auth.getValidAccessToken();
      const res = await createBillingCheckout(token);
      setSub(res);
      if (res.checkoutUrl) await Linking.openURL(res.checkoutUrl);
      else if (res.warning) setError(res.warning);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao iniciar checkout.");
    } finally {
      setLoading(false);
    }
  };

  const isPremium = sub?.plan === "PREMIUM" && sub?.status === "ACTIVE";

  return (
    <ScrollView style={styles.root} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Premium</Text>

      {/* Plan card */}
      <View style={styles.planCard}>
        <LinearGradient
          colors={
            isPremium
              ? ["rgba(255,159,10,0.2)", "rgba(255,159,10,0.05)"]
              : ["rgba(255,255,255,0.06)", "rgba(255,255,255,0.02)"]
          }
          style={StyleSheet.absoluteFill}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        />
        <View style={styles.planHeader}>
          <View style={[styles.planBadge, isPremium && styles.planBadgePremium]}>
            <Ionicons
              name={isPremium ? "star" : "star-outline"}
              size={14}
              color={isPremium ? "#000" : colors.textTertiary}
            />
            <Text style={[styles.planBadgeText, isPremium && styles.planBadgeTextPremium]}>
              {isPremium ? "PREMIUM" : "FREE"}
            </Text>
          </View>
          <Text style={styles.planStatus}>{sub?.status ?? "INACTIVE"}</Text>
        </View>
        {isPremium ? (
          <Text style={styles.planMessage}>Você tem acesso a todos os recursos.</Text>
        ) : (
          <Text style={styles.planMessage}>Faça upgrade para desbloquear tudo.</Text>
        )}
      </View>

      {/* Features */}
      <GlassCard style={styles.featuresCard}>
        <Text style={styles.featuresTitle}>O que está incluído</Text>
        <View style={styles.featuresList}>
          {FEATURES.map((f) => (
            <View key={f.label} style={styles.featureRow}>
              <View style={styles.featureIcon}>
                <Ionicons name={f.icon as any} size={16} color={colors.accent} />
              </View>
              <Text style={styles.featureLabel}>{f.label}</Text>
            </View>
          ))}
        </View>
      </GlassCard>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!isPremium && (
        <GlassButton
          label="Fazer upgrade"
          onPress={() => void handleUpgrade()}
          loading={loading}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, gap: spacing.md, paddingBottom: spacing.xl },
  title: {
    color: colors.textPrimary,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  planCard: {
    borderRadius: radius.xl,
    overflow: "hidden",
    borderWidth: 0.5,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  planHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  planBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: colors.surface,
    borderRadius: radius.full,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  planBadgePremium: {
    backgroundColor: colors.warning,
    borderColor: colors.warning,
  },
  planBadgeText: {
    color: colors.textSecondary,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.5,
  },
  planBadgeTextPremium: { color: "#000" },
  planStatus: { color: colors.textTertiary, fontSize: 12 },
  planMessage: { color: colors.textSecondary, fontSize: 15 },
  featuresCard: { gap: spacing.md },
  featuresTitle: {
    color: colors.textPrimary,
    fontSize: 16,
    fontWeight: "600",
  },
  featuresList: { gap: spacing.sm },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  featureIcon: {
    width: 30,
    height: 30,
    borderRadius: radius.sm,
    backgroundColor: colors.accentDim,
    alignItems: "center",
    justifyContent: "center",
  },
  featureLabel: { color: colors.textSecondary, fontSize: 15, flex: 1 },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
});
