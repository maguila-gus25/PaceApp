import { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useAuthSession } from "../providers/AuthSessionProvider";

export function AuthScreen() {
  const { isAuthenticated, login, register, logout } = useAuthSession();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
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

  const handleRegister = async () => {
    setLoading(true);
    setError(null);
    try {
      await register(name.trim(), email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Falha no cadastro");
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

      {!isAuthenticated ? (
        <View style={styles.modeRow}>
          <Pressable
            style={[styles.modeBtn, mode === "login" && styles.modeBtnActive]}
            onPress={() => setMode("login")}
          >
            <Text style={[styles.modeText, mode === "login" && styles.modeTextActive]}>Entrar</Text>
          </Pressable>
          <Pressable
            style={[styles.modeBtn, mode === "register" && styles.modeBtnActive]}
            onPress={() => setMode("register")}
          >
            <Text style={[styles.modeText, mode === "register" && styles.modeTextActive]}>
              Criar conta
            </Text>
          </Pressable>
        </View>
      ) : null}

      {!isAuthenticated && mode === "register" ? (
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="nome"
          placeholderTextColor="#6b7280"
          style={styles.input}
        />
      ) : null}
      {!isAuthenticated ? (
        <>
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
        </>
      ) : null}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {!isAuthenticated ? (
        <Pressable
          style={styles.btn}
          onPress={() => void (mode === "login" ? handleLogin() : handleRegister())}
          disabled={loading}
        >
          <Text style={styles.btnText}>
            {loading ? "Processando..." : mode === "login" ? "Entrar" : "Criar conta"}
          </Text>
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
  modeRow: {
    flexDirection: "row",
    gap: 8,
  },
  modeBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#374151",
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: "center",
  },
  modeBtnActive: {
    backgroundColor: "#065f46",
    borderColor: "#10b981",
  },
  modeText: {
    color: "#9ca3af",
    fontWeight: "600",
  },
  modeTextActive: {
    color: "#ecfdf5",
  },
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
