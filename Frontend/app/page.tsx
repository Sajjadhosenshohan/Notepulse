"use client";

import { useEffect, useState } from "react";
import { Center, Loader } from "@mantine/core";
import AuthForm from "@/components/auth/AuthForm";
import AppLayout from "@/components/layout/AppLayout";
import { api, tokenStore } from "@/lib/api";
import { ApiEnvelope, User } from "@/lib/types";

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);

  // Restore the session from a saved token, if the server still accepts it
  useEffect(() => {
    if (!tokenStore.get()) {
      setChecking(false);
      return;
    }
    api
      .get<ApiEnvelope<User>>("/auth/me")
      .then(({ data }) => setUser(data.result))
      .catch(() => tokenStore.set(null))
      .finally(() => setChecking(false));
  }, []);

  const logout = () => {
    tokenStore.set(null);
    setUser(null);
  };

  if (checking) {
    return (
      <Center mih="100vh">
        <Loader />
      </Center>
    );
  }

  if (!user) return <AuthForm onLoggedIn={setUser} />;

  return <AppLayout user={user} onLogout={logout} />;
}
