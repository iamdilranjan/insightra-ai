import { Suspense } from "react";
import Auth from "@/components/Auth";

export const dynamic = "force-dynamic";

export default function RegisterPage() {
  return (
    <Suspense fallback={null}>
      <Auth mode="register" />
    </Suspense>
  );
}
