"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  FolderIcon,
  LogOutIcon,
  UserIcon,
  WalletCardsIcon,
} from "lucide-react";

import { AppCard } from "@/components/layout/app-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { PushNotificationControl } from "@/components/ui/push-notification-control";
import { signOutFromDevice } from "@/features/auth/hooks/sign-out-from-device";
import { PasswordCard } from "@/features/auth/components/password-card";
import { YourDataCard } from "@/features/auth/components/your-data-card";
import { FeedbackCard } from "@/features/feedback/components/feedback-card";
import { DeviceManagement } from "@/features/scheduler/components/device-management";
import { fetchJson } from "@/lib/query/use-indexed-query";

type AuthUser = {
  email: string | null;
  id: string | null;
  hasPassword?: boolean;
};

export function SettingsView() {
  const user = useQuery({
    queryKey: ["auth", "user"],
    queryFn: () => fetchJson<AuthUser>("/api/auth/user"),
    retry: 1,
  });
  const email = user.data?.email ?? "Signed in";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-normal">Settings</h1>
        <p className="text-muted-foreground text-sm">
          Keep the app quiet and focused.
        </p>
      </div>
      <Card className="shadow-sm shadow-black/5">
        <CardHeader>
          <CardTitle className="text-base">Profile</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-secondary flex size-10 items-center justify-center rounded-lg">
              <UserIcon />
            </div>
            <div>
              <p className="text-sm font-medium">{email}</p>
              <p className="text-muted-foreground text-xs">
                INR / India formatting
              </p>
            </div>
          </div>
          <Separator />
          <PushNotificationControl />
          <DeviceManagement />
          <Separator />
          <Button asChild className="justify-start" variant="ghost">
            <Link href="/accounts">
              <WalletCardsIcon data-icon="inline-start" />
              Accounts
            </Link>
          </Button>
          <Button asChild className="justify-start" variant="ghost">
            <Link href="/categories">
              <FolderIcon data-icon="inline-start" />
              Categories
            </Link>
          </Button>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await signOutFromDevice();
            }}
          >
            <Button
              className="w-full justify-start"
              type="submit"
              variant="ghost"
            >
              <LogOutIcon data-icon="inline-start" />
              Log out
            </Button>
          </form>
        </CardContent>
      </Card>
      <AppCard />
      <PasswordCard hasPassword={user.data?.hasPassword} />
      <FeedbackCard />
      <YourDataCard />
    </div>
  );
}
