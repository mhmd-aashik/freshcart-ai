import type { Metadata } from "next";

import { RegisterFormContainer } from "@/components/auth/RegisterFormContainer";

export const metadata: Metadata = {
  title: "Create account — FreshCart AI",
  description: "Create your FreshCart AI customer account.",
};

export default function RegisterPage() {
  return <RegisterFormContainer />;
}
