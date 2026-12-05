"use client";

import { FormEvent, useEffect, useState } from "react";
import { Alert, Button, Card, Chip, Container, Group, PasswordInput, SegmentedControl, Stack, Text, TextInput, Title } from "@mantine/core";
import { api, errorMessage, tokenStore } from "@/lib/api";
import { ApiEnvelope, User } from "@/lib/types";

interface AuthResult {
  user: User;
  token: string;
}

type Mode = "login" | "register";

export default function AuthForm({ onLoggedIn }: { onLoggedIn: (user: User) => void }) {
  const [mode, setMode] = useState<Mode>("login");
  const [interests, setInterests] = useState<string[]>([]);
  const [chosen, setChosen] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // The interest list comes from the server, so the form always matches the backend
  useEffect(() => {
    api
      .get<ApiEnvelope<string[]>>("/auth/interests")
      .then(({ data }) => setInterests(data.result))
      .catch(() => setInterests([]));
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const body =
      mode === "login"
        ? { email: form.get("email"), password: form.get("password") }
        : { name: form.get("name"), email: form.get("email"), password: form.get("password"), interests: chosen };

    setBusy(true);
    setError("");
    try {
      const { data } = await api.post<ApiEnvelope<AuthResult>>(`/auth/${mode}`, body);
      tokenStore.set(data.result.token);
      onLoggedIn(data.result.user);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Container size="xs" mih="100vh" style={{ display: "flex", alignItems: "center" }}>
      <Card withBorder shadow="sm" padding="xl" radius="md" w="100%">
        <Stack gap="md">
          <div>
            <Title order={2}>NotePulse</Title>
            <Text c="dimmed" size="sm">
              {mode === "login" ? "Log in to your notes" : "Create your account"}
            </Text>
          </div>

          <SegmentedControl
            fullWidth
            value={mode}
            onChange={(value) => {
              setMode(value as Mode);
              setError("");
            }}
            data={[
              { label: "Log in", value: "login" },
              { label: "Register", value: "register" },
            ]}
          />

          <form onSubmit={submit}>
            <Stack gap="sm">
              {mode === "register" && <TextInput name="name" label="Name" required maxLength={100} />}
              <TextInput name="email" type="email" label="Email" required />
              <PasswordInput
                name="password"
                label="Password"
                required
                minLength={mode === "register" ? 8 : 1}
                description={mode === "register" ? "At least 8 characters" : undefined}
              />

              {mode === "register" && (
                <Stack gap={6}>
                  <Text size="sm" fw={500}>
                    Interests (optional)
                  </Text>
                  <Chip.Group multiple value={chosen} onChange={setChosen}>
                    <Group gap={6}>
                      {interests.map((interest) => (
                        <Chip key={interest} value={interest} size="xs">
                          {interest}
                        </Chip>
                      ))}
                    </Group>
                  </Chip.Group>
                </Stack>
              )}

              {error && (
                <Alert color="red" variant="light">
                  {error}
                </Alert>
              )}

              <Button type="submit" fullWidth loading={busy}>
                {mode === "login" ? "Log in" : "Create account"}
              </Button>
            </Stack>
          </form>
        </Stack>
      </Card>
    </Container>
  );
}
