import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isValidToken, AUTH_COOKIE } from "@/lib/auth";
import AntiqueIdentifierBatch from "@/components/antique-identifier";

export default async function Home() {
  if (process.env.SITE_PASSWORD) {
    const cookieStore = await cookies();
    const auth = cookieStore.get(AUTH_COOKIE);
    if (!auth || !isValidToken(auth.value)) {
      redirect("/login");
    }
  }

  return <AntiqueIdentifierBatch />;
}
