import type { Metadata } from "next";

import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Sign in — FreshCart AI",
  description: "Sign in to your FreshCart AI account.",
};

export default function LoginPage() {
  return <LoginForm />;
}
