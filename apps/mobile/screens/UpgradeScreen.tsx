import { useEffect, useState } from "react";
import { Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { createBillingCheckout, getMySubscription, type SubscriptionData } from "../utils/api";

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

  useEffect(() => {
    void loadSubscription();
  }, []);

  const handleUpgrade = async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await auth.getValidAccessToken();
      const res = await createBillingCheckout(token);
      setSub(res);
      if (res.checkoutUrl) {
        await Linking.openURL(res.checkoutUrl);
      } else if (res.warning) {
        setError(res.warning);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha ao iniciar checkout.");
    } finally {
      setLoading(false);
    }
  };

  const premiumActive = sub?.plan === "PREMIUM" && sub?.status === "ACTIVE";

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Premium</Text>
      <View style={styles.card}>
        <Text style={styles.label}>Plano atual</Text>
        <Text style={styles.metric}>{premiumActive ? "PREMIUM" : "FREE"}</Text>
        <Text style={styles.meta}>Status: {sub?.status ?? "INACTIVE"}</Text>
      </View>
      <View style={styles.card}>
        <Text style={styles.label}>Recursos Premium</Text>
        <Text style={styles.meta}>- Análise IA avançada</Text>
        <Text style={styles.meta}>- Prioridade em novas features</Text>
        <Text style={styles.meta}>- Insights extras (semana 4+)</Text>
      </View>
      <Pressable style={styles.btn} onPress={() => void handleUpgrade()} disabled={loading}>
        <Text style={styles.btnText}>{loading ? "Abrindo checkout..." : "Fazer upgrade"}</Text>
      </Pressable>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 20, gap: 12 },
  title: { color: "#f9fafb", fontSize: 26, fontWeight: "700" },
  card: { backgroundColor: "#1f2937", borderRadius: 12, padding: 14, gap: 6 },
  label: { color: "#9ca3af", fontSize: 12, textTransform: "uppercase" },
  metric: { color: "#34d399", fontSize: 22, fontWeight: "700" },
  meta: { color: "#d1d5db", fontSize: 14 },
  btn: { backgroundColor: "#10b981", borderRadius: 10, paddingVertical: 12, alignItems: "center" },
  btnText: { color: "#fff", fontWeight: "700" },
  error: { color: "#fca5a5", fontSize: 13 },
});

