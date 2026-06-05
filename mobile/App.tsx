import DateTimePicker, { DateTimePickerEvent } from "@react-native-community/datetimepicker";
import { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View
} from "react-native";

import {
  createLetter,
  getLetter,
  LetterDetail,
  LetterListItem,
  listLetters,
  login,
  register
} from "./src/api/client";

type Mode = "login" | "register" | "write";
type AppSection = "write" | "letters";
type PickerMode = "date" | "time";

function getDefaultUnlockAt() {
  const nextDay = new Date();
  nextDay.setDate(nextDay.getDate() + 1);
  nextDay.setMinutes(0, 0, 0);
  return nextDay;
}

function formatUnlockAt(value: Date) {
  return new Intl.DateTimeFormat(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(value);
}

export default function App() {
  const [mode, setMode] = useState<Mode>("login");
  const [token, setToken] = useState<string | null>(null);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [unlockAt, setUnlockAt] = useState(getDefaultUnlockAt);
  const [pickerMode, setPickerMode] = useState<PickerMode | null>(null);
  const [section, setSection] = useState<AppSection>("write");
  const [letters, setLetters] = useState<LetterListItem[]>([]);
  const [selectedLetter, setSelectedLetter] = useState<LetterDetail | null>(null);
  const [busy, setBusy] = useState(false);

  const loadLetters = useCallback(async () => {
    if (!token) {
      return;
    }
    setBusy(true);
    try {
      const nextLetters = await listLetters(token);
      setLetters(nextLetters);
      if (selectedLetter) {
        const stillExists = nextLetters.some((letter) => letter.id === selectedLetter.id);
        if (!stillExists) {
          setSelectedLetter(null);
        }
      }
    } catch (error) {
      Alert.alert("Could not load letters", error instanceof Error ? error.message : "Unknown error");
    } finally {
      setBusy(false);
    }
  }, [selectedLetter, token]);

  useEffect(() => {
    if (mode === "write" && section === "letters" && token) {
      void loadLetters();
    }
  }, [loadLetters, mode, section, token]);

  async function handleLogin() {
    setBusy(true);
    try {
      const response = await login({ username, password });
      setToken(response.access_token);
      setMode("write");
      setSection("letters");
    } catch (error) {
      Alert.alert("Login failed", error instanceof Error ? error.message : "Unknown error");
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister() {
    setBusy(true);
    try {
      await register({ username, password, name, phone, email });
      const response = await login({ username, password });
      setToken(response.access_token);
      setMode("write");
      setSection("write");
    } catch (error) {
      Alert.alert("Register failed", error instanceof Error ? error.message : "Unknown error");
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateLetter() {
    if (!token) {
      return;
    }
    if (unlockAt <= new Date()) {
      Alert.alert("Choose a future time", "The letter must unlock later than now.");
      return;
    }
    setBusy(true);
    try {
      await createLetter(token, { title, body, unlock_at: unlockAt.toISOString() });
      setTitle("");
      setBody("");
      setUnlockAt(getDefaultUnlockAt());
      Alert.alert("Saved", "Your letter is locked until the selected time.");
      await loadLetters();
      setSection("letters");
    } catch (error) {
      Alert.alert("Save failed", error instanceof Error ? error.message : "Unknown error");
    } finally {
      setBusy(false);
    }
  }

  async function openLetter(letterId: string) {
    if (!token) {
      return;
    }
    setBusy(true);
    try {
      const detail = await getLetter(token, letterId);
      setSelectedLetter(detail);
    } catch (error) {
      Alert.alert("Could not open letter", error instanceof Error ? error.message : "Unknown error");
    } finally {
      setBusy(false);
    }
  }

  function handleUnlockAtChange(event: DateTimePickerEvent, selected?: Date) {
    if (Platform.OS === "android") {
      setPickerMode(null);
    }
    if (event.type === "dismissed" || !selected) {
      return;
    }
    setUnlockAt(selected);
  }

  return (
    <SafeAreaView style={styles.root}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.brand}>Time Letter</Text>
        <Text style={styles.subtitle}>Write to your future self. Open it only when the time arrives.</Text>

        {mode !== "write" ? (
          <View style={styles.panel}>
            <View style={styles.tabs}>
              <Pressable
                style={[styles.tab, mode === "login" && styles.activeTab]}
                onPress={() => setMode("login")}
              >
                <Text style={[styles.tabText, mode === "login" && styles.activeTabText]}>Login</Text>
              </Pressable>
              <Pressable
                style={[styles.tab, mode === "register" && styles.activeTab]}
                onPress={() => setMode("register")}
              >
                <Text style={[styles.tabText, mode === "register" && styles.activeTabText]}>
                  Register
                </Text>
              </Pressable>
            </View>

            <Field label="Username" value={username} onChangeText={setUsername} />
            <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry />

            {mode === "register" ? (
              <>
                <Field label="Name" value={name} onChangeText={setName} />
                <Field label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
                <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" />
              </>
            ) : null}

            <PrimaryButton
              label={mode === "login" ? "Login" : "Create account"}
              disabled={busy}
              onPress={mode === "login" ? handleLogin : handleRegister}
            />
          </View>
        ) : (
          <View style={styles.panel}>
            <View style={styles.tabs}>
              <Pressable
                style={[styles.tab, section === "write" && styles.activeTab]}
                onPress={() => setSection("write")}
              >
                <Text style={[styles.tabText, section === "write" && styles.activeTabText]}>Write</Text>
              </Pressable>
              <Pressable
                style={[styles.tab, section === "letters" && styles.activeTab]}
                onPress={() => setSection("letters")}
              >
                <Text style={[styles.tabText, section === "letters" && styles.activeTabText]}>Letters</Text>
              </Pressable>
            </View>

            {section === "write" ? (
              <>
                <Text style={styles.sectionTitle}>New letter</Text>
                <Field label="Title" value={title} onChangeText={setTitle} />
                <View style={styles.field}>
                  <Text style={styles.label}>Unlock time</Text>
                  <View style={styles.unlockSummary}>
                    <Text style={styles.unlockDate}>{formatUnlockAt(unlockAt)}</Text>
                    <Text style={styles.unlockHint}>Locked until this moment</Text>
                  </View>
                  <View style={styles.pickerActions}>
                    <SecondaryButton label="Choose date" onPress={() => setPickerMode("date")} />
                    <SecondaryButton label="Choose time" onPress={() => setPickerMode("time")} />
                  </View>
                  {pickerMode ? (
                    <DateTimePicker
                      value={unlockAt}
                      mode={pickerMode}
                      display={Platform.OS === "ios" ? "spinner" : "default"}
                      minimumDate={new Date()}
                      onChange={handleUnlockAtChange}
                    />
                  ) : null}
                </View>
                <TextInput
                  style={[styles.input, styles.bodyInput]}
                  value={body}
                  onChangeText={setBody}
                  placeholder="Write what future you needs to hear."
                  multiline
                  textAlignVertical="top"
                />
                <PrimaryButton label="Lock letter" disabled={busy} onPress={handleCreateLetter} />
              </>
            ) : (
              <>
                <View style={styles.listHeader}>
                  <Text style={styles.sectionTitle}>My letters</Text>
                  <Pressable style={styles.refreshButton} onPress={loadLetters} disabled={busy}>
                    <Text style={styles.refreshButtonText}>{busy ? "Loading" : "Refresh"}</Text>
                  </Pressable>
                </View>

                {letters.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Text style={styles.emptyTitle}>No letters yet</Text>
                    <Text style={styles.emptyText}>Write one and it will appear here.</Text>
                  </View>
                ) : (
                  <View style={styles.letterList}>
                    {letters.map((letter) => (
                      <Pressable
                        key={letter.id}
                        style={styles.letterRow}
                        onPress={() => openLetter(letter.id)}
                      >
                        <View style={styles.letterRowText}>
                          <Text style={styles.letterTitle}>{letter.title}</Text>
                          <Text style={styles.letterMeta}>
                            {formatUnlockAt(new Date(letter.unlock_at))}
                          </Text>
                        </View>
                        <Text
                          style={[
                            styles.statusPill,
                            letter.is_unlocked ? styles.unlockedPill : styles.lockedPill
                          ]}
                        >
                          {letter.is_unlocked ? "Open" : "Locked"}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                {selectedLetter ? (
                  <View style={styles.detailPanel}>
                    <Text style={styles.detailTitle}>{selectedLetter.title}</Text>
                    <Text style={styles.detailMeta}>
                      Opens {formatUnlockAt(new Date(selectedLetter.unlock_at))}
                    </Text>
                    {selectedLetter.is_unlocked ? (
                      <Text style={styles.letterBody}>{selectedLetter.body}</Text>
                    ) : (
                      <Text style={styles.lockedBody}>This letter is still locked.</Text>
                    )}
                  </View>
                ) : null}
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address" | "phone-pad";
};

function Field(props: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={styles.input}
        value={props.value}
        onChangeText={props.onChangeText}
        placeholder={props.placeholder}
        secureTextEntry={props.secureTextEntry}
        keyboardType={props.keyboardType ?? "default"}
        autoCapitalize="none"
      />
    </View>
  );
}

type ButtonProps = {
  label: string;
  disabled?: boolean;
  onPress: () => void;
};

function PrimaryButton({ label, disabled, onPress }: ButtonProps) {
  return (
    <Pressable style={[styles.button, disabled && styles.disabledButton]} onPress={onPress} disabled={disabled}>
      <Text style={styles.buttonText}>{disabled ? "Working..." : label}</Text>
    </Pressable>
  );
}

function SecondaryButton({ label, onPress }: ButtonProps) {
  return (
    <Pressable style={styles.secondaryButton} onPress={onPress}>
      <Text style={styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#f7f4ee"
  },
  content: {
    flexGrow: 1,
    padding: 20,
    justifyContent: "center"
  },
  brand: {
    color: "#1f2933",
    fontSize: 38,
    fontWeight: "800",
    letterSpacing: 0,
    marginBottom: 8
  },
  subtitle: {
    color: "#52616b",
    fontSize: 16,
    lineHeight: 23,
    marginBottom: 24
  },
  panel: {
    backgroundColor: "#ffffff",
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: "#e2ddd2"
  },
  tabs: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 16
  },
  tab: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef2f4"
  },
  activeTab: {
    backgroundColor: "#2f4858"
  },
  tabText: {
    color: "#52616b",
    fontWeight: "700"
  },
  activeTabText: {
    color: "#ffffff"
  },
  sectionTitle: {
    color: "#1f2933",
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 12
  },
  field: {
    marginBottom: 12
  },
  label: {
    color: "#394b59",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 6
  },
  input: {
    minHeight: 46,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#cdd6dd",
    paddingHorizontal: 12,
    color: "#1f2933",
    backgroundColor: "#ffffff"
  },
  unlockSummary: {
    minHeight: 68,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#cdd6dd",
    backgroundColor: "#f8fafb",
    justifyContent: "center",
    paddingHorizontal: 12,
    marginBottom: 10
  },
  unlockDate: {
    color: "#1f2933",
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 3
  },
  unlockHint: {
    color: "#64727d",
    fontSize: 13
  },
  pickerActions: {
    flexDirection: "row",
    gap: 8
  },
  bodyInput: {
    minHeight: 180,
    paddingTop: 12,
    marginBottom: 14
  },
  listHeader: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 10
  },
  refreshButton: {
    minHeight: 36,
    borderRadius: 8,
    paddingHorizontal: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#eef2f4"
  },
  refreshButtonText: {
    color: "#2f4858",
    fontWeight: "800"
  },
  emptyState: {
    minHeight: 112,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d8e0e5",
    backgroundColor: "#f8fafb",
    justifyContent: "center",
    paddingHorizontal: 14,
    marginBottom: 12
  },
  emptyTitle: {
    color: "#1f2933",
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 4
  },
  emptyText: {
    color: "#64727d",
    fontSize: 14
  },
  letterList: {
    gap: 8,
    marginBottom: 12
  },
  letterRow: {
    minHeight: 72,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#d8e0e5",
    backgroundColor: "#ffffff",
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10
  },
  letterRowText: {
    flex: 1
  },
  letterTitle: {
    color: "#1f2933",
    fontSize: 16,
    fontWeight: "800",
    marginBottom: 4
  },
  letterMeta: {
    color: "#64727d",
    fontSize: 13
  },
  statusPill: {
    minWidth: 66,
    overflow: "hidden",
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "800"
  },
  lockedPill: {
    color: "#8a4b2f",
    backgroundColor: "#f7e5dc"
  },
  unlockedPill: {
    color: "#23614b",
    backgroundColor: "#dff2e9"
  },
  detailPanel: {
    borderTopWidth: 1,
    borderTopColor: "#e2ddd2",
    paddingTop: 14,
    marginTop: 2
  },
  detailTitle: {
    color: "#1f2933",
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 4
  },
  detailMeta: {
    color: "#64727d",
    fontSize: 13,
    marginBottom: 12
  },
  letterBody: {
    color: "#25313a",
    fontSize: 15,
    lineHeight: 22
  },
  lockedBody: {
    minHeight: 56,
    borderRadius: 8,
    backgroundColor: "#f8fafb",
    color: "#64727d",
    fontSize: 15,
    paddingHorizontal: 12,
    paddingVertical: 16
  },
  button: {
    minHeight: 48,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#d95f43",
    marginTop: 4
  },
  disabledButton: {
    opacity: 0.6
  },
  buttonText: {
    color: "#ffffff",
    fontSize: 16,
    fontWeight: "800"
  },
  secondaryButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#2f4858"
  },
  secondaryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "800"
  }
});
