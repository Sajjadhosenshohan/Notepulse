"use client";

import { useState } from "react";
import { ActionIcon, Badge, Button, Group, Modal, Table, Text, Title, Tooltip } from "@mantine/core";
import { modals } from "@mantine/modals";
import { notifications } from "@mantine/notifications";
import ListPagination from "@/components/common/ListPagination";
import UserForm from "@/components/admin/UserForm";
import { api, errorMessage, formatDate } from "@/lib/api";
import { usePagedList } from "@/lib/usePagedList";
import { User } from "@/lib/types";

export default function UsersSection({ currentUserId }: { currentUserId: string }) {
  const { items, meta, page, setPage, loading, error, reload } = usePagedList<User>("/users");
  // null = closed, "new" = create, or the user being edited
  const [editing, setEditing] = useState<User | "new" | null>(null);

  const remove = (user: User) =>
    modals.openConfirmModal({
      title: "Delete user",
      children: <Text size="sm">Delete {user.email}? Their notes and posts stay in the database.</Text>,
      labels: { confirm: "Delete", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: async () => {
        try {
          await api.delete(`/users/${user._id}`);
          notifications.show({ color: "teal", message: "User deleted" });
          reload();
        } catch (err) {
          notifications.show({ color: "red", message: errorMessage(err) });
        }
      },
    });

  return (
    <div>
      <Group justify="space-between" mb="md">
        <Title order={4}>Users ({meta.total})</Title>
        <Button onClick={() => setEditing("new")}>Add user</Button>
      </Group>

      <Table.ScrollContainer minWidth={640}>
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th>Email</Table.Th>
              <Table.Th>Role</Table.Th>
              <Table.Th>Interests</Table.Th>
              <Table.Th>Joined</Table.Th>
              <Table.Th />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {items.map((user) => (
              <Table.Tr key={user._id}>
                <Table.Td>{user.name}</Table.Td>
                <Table.Td>{user.email}</Table.Td>
                <Table.Td>
                  <Badge variant="light" color={user.role === "admin" ? "violet" : "gray"}>
                    {user.role}
                  </Badge>
                </Table.Td>
                <Table.Td>{user.interests?.join(", ") || "—"}</Table.Td>
                <Table.Td>{user.createdAt ? formatDate(user.createdAt) : "—"}</Table.Td>
                <Table.Td>
                  <Group gap={4} wrap="nowrap">
                    <Tooltip label="Edit">
                      <ActionIcon variant="subtle" aria-label="Edit user" onClick={() => setEditing(user)}>
                        ✎
                      </ActionIcon>
                    </Tooltip>
                    <Tooltip label={user._id === currentUserId ? "You cannot delete your own account" : "Delete"}>
                      <ActionIcon
                        variant="subtle"
                        color="red"
                        aria-label="Delete user"
                        disabled={user._id === currentUserId}
                        onClick={() => remove(user)}
                      >
                        ✕
                      </ActionIcon>
                    </Tooltip>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
            {!loading && items.length === 0 && (
              <Table.Tr>
                <Table.Td colSpan={6}>
                  <Text c="dimmed" ta="center">
                    {error || "No users."}
                  </Text>
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      <ListPagination meta={{ ...meta, page }} onChange={setPage} />

      <Modal
        opened={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === "new" || editing === null ? "Add user" : `Edit ${editing.email}`}
        size="lg"
      >
        {editing !== null && (
          <UserForm
            editing={editing === "new" ? null : editing}
            onSaved={() => {
              setEditing(null);
              reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
