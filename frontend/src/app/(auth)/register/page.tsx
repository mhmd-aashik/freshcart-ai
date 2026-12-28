import type { Metadata } from "next";

import { RegisterForm } from "@/components/auth/RegisterForm";

export const metadata: Metadata = {
  title: "Create account — FreshCart AI",
  description: "Create your FreshCart AI customer account.",
};

export default function RegisterPage() {
  return <RegisterForm />;
}
