"use client";

import { FormEvent, useState } from "react";
import { Button, Group, Paper, Stack, Text, TextInput, Textarea, Title } from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { api, errorMessage } from "@/lib/api";
import { Note } from "@/lib/types";

interface NoteFormProps {
  editing: Note | null;
  onSaved: () => void;
  onCancel: () => void;
}

export default function NoteForm({ editing, onSaved, onCancel }: NoteFormProps) {
  // The parent gives this form a new key per note, so the initial values are enough
  const [title, setTitle] = useState(editing?.title ?? "");
  const [content, setContent] = useState(editing?.content ?? "");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editing) {
        await api.patch(`/notes/${editing._id}`, { title, content });
      } else {
        await api.post("/notes", { title, content });
      }
      notifications.show({ color: "teal", message: editing ? "Note updated" : "Note created" });
      onSaved();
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
          <Title order={4}>{editing ? "Edit note" : "New note"}</Title>
          <TextInput label="Title" value={title} onChange={(e) => setTitle(e.currentTarget.value)} required maxLength={200} />
          <Textarea
            label="Content"
            value={content}
            onChange={(e) => setContent(e.currentTarget.value)}
            autosize
            minRows={4}
            maxRows={12}
            maxLength={10000}
          />
          <Group justify="flex-end">
            {editing && (
              <Button variant="default" onClick={onCancel}>
                Cancel
              </Button>
            )}
            <Button type="submit" loading={busy}>
              {editing ? "Save changes" : "Create note"}
            </Button>
          </Group>
          {!editing && (
            <Text size="xs" c="dimmed">
              Notes are private. Only you and admins can read them.
            </Text>
          )}
        </Stack>
      </form>
    </Paper>
  );
}
