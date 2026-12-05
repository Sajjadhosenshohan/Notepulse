"use client";

import { AppShell, Badge, Button, Container, Group, Tabs, Text, Title } from "@mantine/core";
import AdminPanel from "@/components/admin/AdminPanel";
import NotesPanel from "@/components/notes/NotesPanel";
import PostsPanel from "@/components/posts/PostsPanel";
import { User } from "@/lib/types";

interface AppLayoutProps {
  user: User;
  onLogout: () => void;
}

export default function AppLayout({ user, onLogout }: AppLayoutProps) {
  const isAdmin = user.role === "admin";

  return (
    <AppShell header={{ height: 64 }} padding="md">
      <AppShell.Header>
        <Container size="lg" h="100%">
          <Group h="100%" justify="space-between" wrap="nowrap">
            <Title order={3}>NotePulse</Title>
            <Group gap="sm" wrap="nowrap">
              <Text size="sm" visibleFrom="sm">
                {user.name}
              </Text>
              <Badge variant="light" color={isAdmin ? "violet" : "gray"}>
                {user.role}
              </Badge>
              <Button variant="default" size="xs" onClick={onLogout}>
                Log out
              </Button>
            </Group>
          </Group>
        </Container>
      </AppShell.Header>

      <AppShell.Main>
        <Container size="lg">
          <Tabs defaultValue="notes" keepMounted={false}>
            <Tabs.List mb="lg">
              <Tabs.Tab value="notes">My notes</Tabs.Tab>
              <Tabs.Tab value="posts">Posts</Tabs.Tab>
              {isAdmin && <Tabs.Tab value="admin">Admin</Tabs.Tab>}
            </Tabs.List>

            <Tabs.Panel value="notes">
              <NotesPanel />
            </Tabs.Panel>
            <Tabs.Panel value="posts">
              <PostsPanel />
            </Tabs.Panel>
            {isAdmin && (
              <Tabs.Panel value="admin">
                <AdminPanel currentUserId={user._id} />
              </Tabs.Panel>
            )}
          </Tabs>
        </Container>
      </AppShell.Main>
    </AppShell>
  );
}
