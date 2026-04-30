import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuthSession } from "../providers/AuthSessionProvider";

export function AuthScreen() {
  const { isAuthenticated, login, logout } = useAuthSession();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await login(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha no login");
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    setLoading(true);
    setError(null);
    try {
      await logout();
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.root}>
      <Text style={styles.title}>Conta</Text>
      <Text style={styles.status}>Status: {isAuthenticated ? "logado" : "deslogado"}</Text>

      <TextInput
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
        placeholder="email"
        placeholderTextColor="#6b7280"
        style={styles.input}
      />
      <TextInput
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        placeholder="senha"
        placeholderTextColor="#6b7280"
        style={styles.input}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!isAuthenticated ? (
        <Pressable style={styles.btn} onPress={() => void handleLogin()} disabled={loading}>
          <Text style={styles.btnText}>{loading ? "Entrando..." : "Entrar"}</Text>
        </Pressable>
      ) : (
        <Pressable style={[styles.btn, styles.btnLogout]} onPress={() => void handleLogout()} disabled={loading}>
          <Text style={styles.btnText}>{loading ? "Saindo..." : "Sair"}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, padding: 20, gap: 12 },
  title: { color: "#f9fafb", fontSize: 26, fontWeight: "700" },
  status: { color: "#9ca3af", fontSize: 14 },
  input: {
    backgroundColor: "#1f2937",
    color: "#e5e7eb",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  error: { color: "#fca5a5", fontSize: 13 },
  btn: {
    marginTop: 6,
    backgroundColor: "#10b981",
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: "center",
  },
  btnLogout: { backgroundColor: "#ef4444" },
  btnText: { color: "#fff", fontWeight: "700", fontSize: 16 },
});
