import type { Metadata } from "next";

import { LoginFormContainer } from "@/components/auth/LoginFormContainer";

export const metadata: Metadata = {
  title: "Sign in — FreshCart AI",
  description: "Sign in to your FreshCart AI account.",
};

export default function LoginPage() {
  return <LoginFormContainer />;
}
