"use client";

import { FormEvent, useEffect, useState } from "react";
import { Button, Chip, Group, Select, Stack, PasswordInput, TextInput, Text } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { api, errorMessage } from "@/lib/api";
import { ApiEnvelope, Role, User } from "@/lib/types";

interface UserFormProps {
  editing: User | null;
  onSaved: () => void;
}

// Create or edit a user. Used inside a modal.
export default function UserForm({ editing, onSaved }: UserFormProps) {
  const [name, setName] = useState(editing?.name ?? "");
  const [email, setEmail] = useState(editing?.email ?? "");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>(editing?.role ?? "user");
  const [chosen, setChosen] = useState<string[]>(editing?.interests ?? []);
  // Fixed choices from the server. Older free-text interests are added too, so they can be unchecked.
  const [options, setOptions] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api
      .get<ApiEnvelope<string[]>>("/auth/interests")
      .then(({ data }) => {
        const extra = (editing?.interests ?? []).filter((i) => !data.result.includes(i));
        setOptions([...data.result, ...extra]);
      })
      .catch(() => setOptions(editing?.interests ?? []));
  }, [editing]);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        // Send only filled fields. An empty password keeps the current one.
        const body: Record<string, unknown> = { name, email, role, interests: chosen };
        if (password) body.password = password;
        await api.patch(`/users/${editing._id}`, body);
      } else {
        await api.post("/users", { name, email, password, role, interests: chosen });
      }
      notifications.show({ color: "teal", message: editing ? "User updated" : "User created" });
      onSaved();
    } catch (err) {
      notifications.show({ color: "red", message: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit}>
      <Stack gap="sm">
        <TextInput label="Name" value={name} onChange={(e) => setName(e.currentTarget.value)} required maxLength={100} />
        <TextInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.currentTarget.value)} required />
        <PasswordInput
          label={editing ? "New password" : "Password"}
          description={editing ? "Leave empty to keep the current password" : "At least 8 characters"}
          value={password}
          onChange={(e) => setPassword(e.currentTarget.value)}
          required={!editing}
          minLength={editing ? undefined : 8}
        />
        <Select
          label="Role"
          value={role}
          onChange={(value) => setRole((value as Role) ?? "user")}
          data={[
            { value: "user", label: "User" },
            { value: "admin", label: "Admin" },
          ]}
          allowDeselect={false}
        />
        <Stack gap={6}>
          <Text size="sm" fw={500}>
            Interests
          </Text>
          <Chip.Group multiple value={chosen} onChange={setChosen}>
            <Group gap={6}>
              {options.map((interest) => (
                <Chip key={interest} value={interest} size="xs">
                  {interest}
                </Chip>
              ))}
            </Group>
          </Chip.Group>
        </Stack>
        <Group justify="flex-end" mt="xs">
          <Button type="submit" loading={busy}>
            {editing ? "Save changes" : "Create user"}
          </Button>
        </Group>
      </Stack>
    </form>
  );
}
