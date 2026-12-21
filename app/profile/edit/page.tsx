import { redirect } from "next/navigation";

// Name, phone and photo are edited in Account Settings.
export default function ProfileEditPage() {
  redirect("/profile/account-settings");
}
