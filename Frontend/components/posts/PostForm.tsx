"use client";

import { FormEvent, useState } from "react";
import { Button, Group, Paper, Stack, TextInput, Textarea, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { api, errorMessage } from "@/lib/api";

export default function PostForm({ onPublished }: { onPublished: () => void }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post("/posts", { title, body });
      setTitle("");
      setBody("");
      notifications.show({ color: "teal", message: "Post published" });
      onPublished();
    } catch (err) {
      notifications.show({ color: "red", message: errorMessage(err) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Paper withBorder p="lg" radius="md">
      <form onSubmit={submit}>
        <Stack gap="sm">
          <Title order={4}>Write a post</Title>
          <TextInput label="Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} required maxLength={200} />
          <Textarea
            label="Body"
            value={body}
            onChange={(e) => setBody(e.currentTarget.value)}
            required
            autosize
            minRows={3}
            maxRows={10}
            maxLength={5000}
          />
          <Group justify="flex-end">
            <Button type="submit" loading={busy}>
              Publish
            </Button>
          </Group>
        </Stack>
      </form>
    </Paper>
  );
}
