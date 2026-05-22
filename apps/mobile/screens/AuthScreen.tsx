import { LinearGradient } from "expo-linear-gradient";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { GlassButton } from "../components/GlassButton";
import { GlassCard } from "../components/GlassCard";
import { useAuthSession } from "../providers/AuthSessionProvider";
import { colors, radius, spacing } from "../theme";

export function AuthScreen() {
  const { isAuthenticated, login, register, logout } = useAuthSession();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setLoading(true);
    setError(null);
    try {
      if (mode === "login") await login(email.trim(), password);
      else await register(name.trim(), email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha na autenticação");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    try { await logout(); } finally { setLoading(false); }
  };

  return (
    <LinearGradient colors={["#0a0a0a", "#000000", "#0a0f0a"]} style={styles.root}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.kav}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.logoWrap}>
              <Text style={styles.logoIcon}>⚡</Text>
            </View>
            <Text style={styles.appName}>PaceApp</Text>
            <Text style={styles.tagline}>Corra. Evolua. Supere.</Text>
          </View>

          {isAuthenticated ? (
            <GlassCard style={styles.card}>
              <Text style={styles.cardTitle}>Você está logado</Text>
              <Text style={styles.cardSub}>Pronto para correr?</Text>
              <GlassButton
                label="Sair da conta"
                onPress={() => void handleLogout()}
                variant="ghost"
                loading={loading}
                style={styles.btn}
              />
            </GlassCard>
          ) : (
            <GlassCard style={styles.card}>
              <View style={styles.modeRow}>
                <Pressable
                  style={[styles.modeBtn, mode === "login" && styles.modeBtnActive]}
                  onPress={() => { setMode("login"); setError(null); }}
                >
                  <Text style={[styles.modeBtnText, mode === "login" && styles.modeBtnTextActive]}>
                    Entrar
                  </Text>
                </Pressable>
                <Pressable
                  style={[styles.modeBtn, mode === "register" && styles.modeBtnActive]}
                  onPress={() => { setMode("register"); setError(null); }}
                >
                  <Text style={[styles.modeBtnText, mode === "register" && styles.modeBtnTextActive]}>
                    Criar conta
                  </Text>
                </Pressable>
              </View>

              <View style={styles.fields}>
                {mode === "register" && (
                  <TextInput
                    value={name}
                    onChangeText={setName}
                    placeholder="Nome"
                    placeholderTextColor={colors.textTertiary}
                    style={styles.input}
                  />
                )}
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  placeholder="E-mail"
                  placeholderTextColor={colors.textTertiary}
                  style={styles.input}
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  placeholder="Senha"
                  placeholderTextColor={colors.textTertiary}
                  style={styles.input}
                />
              </View>

              {error ? <Text style={styles.error}>{error}</Text> : null}

              <GlassButton
                label={mode === "login" ? "Entrar" : "Criar conta"}
                onPress={() => void handleSubmit()}
                loading={loading}
                style={styles.btn}
              />
            </GlassCard>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  kav: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.lg,
  },
  hero: {
    alignItems: "center",
    gap: spacing.sm,
    paddingVertical: spacing.xl,
  },
  logoWrap: {
    width: 72,
    height: 72,
    borderRadius: radius.xl,
    backgroundColor: colors.accentDim,
    borderWidth: 0.5,
    borderColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
  },
  logoIcon: { fontSize: 36 },
  appName: {
    color: colors.textPrimary,
    fontSize: 34,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  tagline: { color: colors.textSecondary, fontSize: 15 },
  card: { gap: spacing.md },
  cardTitle: { color: colors.textPrimary, fontSize: 20, fontWeight: "600" },
  cardSub: { color: colors.textSecondary, fontSize: 15 },
  modeRow: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderRadius: radius.full,
    padding: 3,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: 8,
    alignItems: "center",
    borderRadius: radius.full,
  },
  modeBtnActive: {
    backgroundColor: colors.surface,
    borderWidth: 0.5,
    borderColor: colors.border,
  },
  modeBtnText: { color: colors.textTertiary, fontSize: 14, fontWeight: "600" },
  modeBtnTextActive: { color: colors.textPrimary },
  fields: { gap: spacing.sm },
  input: {
    backgroundColor: "rgba(255,255,255,0.07)",
    borderWidth: 0.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    color: colors.textPrimary,
    fontSize: 16,
  },
  error: { color: colors.danger, fontSize: 13, textAlign: "center" },
  btn: { marginTop: spacing.xs },
});
