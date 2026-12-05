"use client";

import { Tabs } from "@mantine/core";
import GroupsSection from "@/components/admin/GroupsSection";
import NotesSection from "@/components/admin/NotesSection";
import UsersSection from "@/components/admin/UsersSection";

// Vertical tabs act as the admin sidebar
export default function AdminPanel({ currentUserId }: { currentUserId: string }) {
  return (
    <Tabs defaultValue="users" orientation="vertical" variant="pills">
      <Tabs.List w={180}>
        <Tabs.Tab value="users">Users</Tabs.Tab>
        <Tabs.Tab value="notes">All notes</Tabs.Tab>
        <Tabs.Tab value="groups">Interest groups</Tabs.Tab>
      </Tabs.List>

      <Tabs.Panel value="users" pl="lg" style={{ flex: 1, minWidth: 0 }}>
        <UsersSection currentUserId={currentUserId} />
      </Tabs.Panel>
      <Tabs.Panel value="notes" pl="lg" style={{ flex: 1, minWidth: 0 }}>
        <NotesSection />
      </Tabs.Panel>
      <Tabs.Panel value="groups" pl="lg" style={{ flex: 1, minWidth: 0 }}>
        <GroupsSection />
      </Tabs.Panel>
    </Tabs>
  );
}
