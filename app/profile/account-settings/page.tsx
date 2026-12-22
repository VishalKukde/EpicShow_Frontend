"use client";


import { useEscapeKey } from "@/hooks/useEscapeKey";
import { useEffect, useMemo, useState } from "react";
import type { ComponentType } from "react";
import {
  Camera,
  Check,
  Loader2,
  Mail,
  PawPrint,
  Phone,
  Save,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import Image from "next/image";
import { useThemeStore } from "@/store/themeStore";
import { toast } from "@/lib/toast";
import PetPickerModal from "@/components/pet/PetPickerModal";

type FormState = {
  fullName: string;
  email: string;
  phone: string;
  // country: string;
  // language: string;
};

const presetAvatars = [
  "/assets/profiles/boy1.webp",
  "/assets/profiles/boy2.webp",
  "/assets/profiles/girl1.webp",
  "/assets/profiles/girl2.webp",
  "/assets/profiles/me.webp",
  "/assets/profiles/user.webp",
];

export default function AccountSettingsPage() {
  const { user, updateUser, loading } = useAuth();
  const mode = useThemeStore((s) => s.mode);
  const dark = mode === "dark";
  const [saving, setSaving] = useState(false);

  const [avatar, setAvatar] = useState("");
  const [avatarModalOpen, setAvatarModalOpen] = useState(false);
  const [petModalOpen, setPetModalOpen] = useState(false);


  const [form, setForm] = useState<FormState>({
    fullName: "",
    email: "",
    phone: "",
    // country: "India",
    // language: "English",
  });

  useEffect(() => {
    if (!user) return;
    setForm({
      fullName: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      // country: "India",
      // language: "English",
    });
    setAvatar(user.avatar || "");
  }, [user]);

  const nameError = useMemo(() => {
    const trimmed = form.fullName.trim();
    if (!trimmed) return "Name is required";
    if (!/^[A-Za-z\s]+$/.test(trimmed)) return "Only letters and spaces allowed";
    return null;
  }, [form.fullName]);

  const phoneError = useMemo(() => {
    if (!form.phone) return null;
    if (!/^\d{10}$/.test(form.phone)) return "Phone must be 10 digits";
    return null;
  }, [form.phone]);

  const onChange = (key: keyof FormState, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleSaveProfile = async () => {
    if (!user?.id) {
      const message = "Session expired. Please login again.";
      toast.error(message);
      return;
    }
    if (nameError || phoneError) {
      const message = nameError || phoneError || "Please review the form details.";
      toast.warning(message);
      return;
    }

    try {
      setSaving(true);
      const res = await apiFetch("/profile/update-profile", {
        method: "PUT",
        body: JSON.stringify({
          id: user.id,
          name: form.fullName.trim(),
          phone: form.phone || "",
          avatar: avatar || "",
        }),
      });

      updateUser({
        name: form.fullName.trim(),
        phone: form.phone,
        avatar: avatar,
      });

      toast.success(res?.message || "Profile updated successfully.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to update profile";
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };



  return (
    <div className="space-y-3 px-3 py-1 pb-4 select-none sm:px-4 lg:px-0">

      {/* Avatar card */}
      <section
        className={`rounded-3xl border p-4 sm:p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-4">
            <div className="relative shrink-0">
              {loading ? (
                <div className={`h-16 w-16 animate-pulse rounded-full ${dark ? "bg-white/10" : "bg-slate-200"}`} />
              ) : (
                <div className="relative">
                  <Image
                    src={avatar || "/assets/profiles/user.webp"}
                    alt="Profile avatar"
                    width={64}
                    height={64}
                    className={`h-16 w-16 rounded-full object-cover ring-2 ${dark ? "ring-white/15" : "ring-slate-200"}`}
                  />
                  <button
                    type="button"
                    onClick={() => setAvatarModalOpen(true)}
                    className="absolute -bottom-1 -right-1 grid h-6 w-6 cursor-pointer place-items-center rounded-full bg-indigo-600 text-white shadow transition hover:bg-indigo-700"
                    aria-label="Edit avatar"
                    title="Change Avatar"
                  >
                    <Camera className="h-3 w-3" />
                  </button>
                </div>
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className={`truncate text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>
                  {form.fullName || "User"}
                </p>
                {user?.membership === "pro" ? (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-700"}`}>
                    PRO Member
                  </span>
                ) : (
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "bg-white/8 text-zinc-400" : "bg-slate-100 text-slate-600"}`}>
                    Standard
                  </span>
                )}
              </div>
              <p className={`truncate text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
                {form.email || "No email set"}
              </p>
            </div>
          </div>

          {!loading && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setPetModalOpen(true)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${dark
                  ? "bg-white/8 text-zinc-100 hover:bg-white/12"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
              >
                <PawPrint className="h-3.5 w-3.5" />
                <span>Pets</span>
              </button>
              <button
                type="button"
                onClick={() => setAvatarModalOpen(true)}
                className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${dark
                  ? "bg-white/8 text-zinc-100 hover:bg-white/12"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Change Avatar</span>
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Details card */}
      <section
        className={`rounded-3xl border p-4 sm:p-5 ${dark ? "border-white/10 bg-zinc-900/50" : "border-slate-200 bg-white"}`}
      >
        <div className="mb-4">
          <h2 className={`text-sm font-semibold ${dark ? "text-zinc-50" : "text-slate-900"}`}>Personal details</h2>
          <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
            Your name and registered contact information.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Field
            label="Full Name"
            icon={UserRound}
            value={form.fullName}
            onChange={(v) => onChange("fullName", v)}
            error={nameError}
            loading={loading}
            dark={dark}
          />
          <Field
            label="Email Address"
            icon={Mail}
            value={form.email}
            disabled
            onChange={() => { }}
            loading={loading}
            dark={dark}
          />
          <Field
            label="Phone Number"
            icon={Phone}
            value={form.phone}
            onChange={(v) => onChange("phone", v.replace(/\D/g, "").slice(0, 10))}
            error={phoneError}
            loading={loading}
            dark={dark}
          />
        </div>

        <div className={`mt-5 flex items-center justify-end border-t pt-4 ${dark ? "border-white/8" : "border-slate-100"}`}>
          <button
            type="button"
            onClick={handleSaveProfile}
            disabled={saving}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{saving ? "Saving Changes..." : "Save Changes"}</span>
          </button>
        </div>
      </section>

      {/* Danger Zone */}
      <section
        className={`flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4 sm:p-5 ${dark ? "border-rose-500/20 bg-rose-500/5" : "border-rose-200 bg-rose-50/60"}`}
      >
        <div className="min-w-[14rem] flex-1">
          <h3 className={`text-sm font-semibold ${dark ? "text-rose-300" : "text-rose-700"}`}>Danger Zone</h3>
          <p className={`mt-0.5 text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
            Permanently removing your account cancels active bookings, deletes wallet balances, and removes saved preferences.
          </p>
        </div>
        <button
          disabled
          className={`cursor-not-allowed rounded-full px-4 py-2 text-xs font-semibold opacity-60 ${dark ? "bg-rose-500/15 text-rose-300" : "bg-rose-100 text-rose-700"}`}
          title="Account deletion is disabled for safety"
        >
          Delete Account (Restricted)
        </button>
      </section>

      <PetPickerModal open={petModalOpen} onClose={() => setPetModalOpen(false)} dark={dark} />

      <AvatarPickerModal
        key={`${avatarModalOpen}-${avatar}`}
        open={avatarModalOpen}
        currentAvatar={avatar}
        onClose={() => setAvatarModalOpen(false)}
        onSave={(value) => setAvatar(value)}
        dark={dark}
      />
    </div>
  );
}

function Field({
  label,
  icon: Icon,
  value,
  onChange,
  disabled,
  error,
  loading,
  dark,
}: {
  label: string;
  icon: ComponentType<{ className?: string }>;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string | null;
  loading?: boolean;
  dark?: boolean;
}) {
  return (
    <label className="block">
      <span className={`mb-1.5 flex items-center justify-between text-[11px] font-semibold ${dark ? "text-zinc-400" : "text-slate-500"}`}>
        <span className="flex items-center gap-1.5">
          <Icon className="h-3.5 w-3.5" />
          {label}
        </span>
        {disabled && (
          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "bg-emerald-500/15 text-emerald-300" : "bg-emerald-50 text-emerald-700"}`}>
            Verified
          </span>
        )}
      </span>
      {loading ? (
        <div className={`h-10 w-full animate-pulse rounded-xl ${dark ? "bg-white/10" : "bg-slate-200"}`} />
      ) : (
        <>
          <input
            value={value}
            disabled={disabled}
            onChange={(e) => onChange(e.target.value)}
            className={`h-10 w-full rounded-xl border px-3 text-sm outline-none transition focus:ring-2 focus:ring-indigo-500/40 ${error
              ? dark
                ? "border-rose-500/50 bg-rose-500/10 text-rose-200"
                : "border-rose-300 bg-rose-50 text-rose-700"
              : dark
                ? "border-white/10 bg-black/30 text-zinc-100 placeholder:text-zinc-500 focus:border-indigo-400"
                : "border-slate-200 bg-white text-slate-900 focus:border-indigo-400"
              } ${disabled ? "cursor-not-allowed opacity-70" : ""}`}
          />
          {error && <p className={`mt-1 text-[11px] font-semibold ${dark ? "text-rose-300" : "text-rose-600"}`}>{error}</p>}
        </>
      )}
    </label>
  );
}

function AvatarPickerModal({
  open,
  onClose,
  currentAvatar,
  onSave,
  dark,
}: {
  open: boolean;
  onClose: () => void;
  currentAvatar?: string;
  onSave: (avatar: string) => void;
  dark?: boolean;
}) {
  const [selectedAvatar, setSelectedAvatar] = useState(currentAvatar || "");
  useEscapeKey(open, onClose);
  const [aiPrompt, setAiPrompt] = useState("");
  const [generatedAiAvatar, setGeneratedAiAvatar] = useState<string | null>(null);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiGenerationsUsed, setAiGenerationsUsed] = useState(() => {
    if (typeof window === "undefined") return 0;

    try {
      const saved = window.localStorage.getItem("epicshow-ai-avatar-generations");
      return saved ? Math.min(Number(saved) || 0, 2) : 0;
    } catch {
      return 0;
    }
  });

  const maxAiGenerations = 2;

  useEffect(() => {
    setSelectedAvatar(currentAvatar || "");
    setGeneratedAiAvatar(null);
    setAiPrompt("");
    setIsGeneratingAi(false);
  }, [currentAvatar, open]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      window.localStorage.setItem("epicshow-ai-avatar-generations", String(aiGenerationsUsed));
    } catch {
      // ignore storage quota issues
    }
  }, [aiGenerationsUsed]);

  if (!open) return null;

  const handleFileUpload = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSelectedAvatar(reader.result);
        setGeneratedAiAvatar(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAiAvatar = async () => {
    if (aiGenerationsUsed >= maxAiGenerations) {
      toast.warning(`AI avatar generation limit reached. You have used all ${maxAiGenerations} images.`);
      return;
    }

    try {
      setIsGeneratingAi(true);
      const data = await apiFetch("/profile/generate-avatar", {
        method: "POST",
        body: JSON.stringify({ prompt: aiPrompt.trim() || "" }),
      });

      if (!data?.imageData) {
        throw new Error("No image was returned by the AI generator.");
      }

      setGeneratedAiAvatar(data.imageData);
      setAiGenerationsUsed((prev) => prev + 1);
      setAiPrompt("");
      toast.success("AI avatar ready. Please review and confirm.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to generate avatar image.";
      toast.error(message);
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const remainingAiGenerations = Math.max(maxAiGenerations - aiGenerationsUsed, 0);


  const secondaryBtn = dark
    ? "bg-white/8 text-zinc-100 hover:bg-white/12"
    : "bg-slate-100 text-slate-700 hover:bg-slate-200";

  return (
    <div
      onClick={onClose}
      className={`fixed inset-0 z-[70] flex items-center justify-center p-4 backdrop-blur-sm ${dark ? "bg-black/70" : "bg-slate-900/40"}`}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Choose an avatar"
        onClick={(e) => e.stopPropagation()}
        className={`max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-3xl border p-5 shadow-2xl sm:p-6 ${dark ? "border-white/10 bg-zinc-950 text-zinc-100" : "border-slate-200 bg-white text-slate-900"
          }`}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h3 className={`text-lg font-semibold tracking-tight ${dark ? "text-zinc-50" : "text-slate-900"}`}>
              Choose Avatar
            </h3>
            <p className={`text-xs ${dark ? "text-zinc-400" : "text-slate-500"}`}>
              Pick a preset, upload from your device, or generate with AI.
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className={`cursor-pointer rounded-full p-2 transition ${secondaryBtn}`}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mb-4 flex justify-center">
          {selectedAvatar ? (
            <Image
              src={selectedAvatar}
              alt="Selected avatar"
              width={96}
              height={96}
              className={`h-24 w-24 rounded-full object-cover ring-2 ${dark ? "ring-white/15" : "ring-slate-200"}`}
            />
          ) : (
            <div className={`flex h-24 w-24 items-center justify-center rounded-full ${dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-100 text-indigo-600"}`}>
              <UserRound className="h-10 w-10" />
            </div>
          )}
        </div>

        <div
          className={`mb-4 rounded-2xl border p-3.5 ${dark ? "border-white/10 bg-white/[0.03]" : "border-slate-200 bg-slate-50"}`}
        >
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <div className={`flex items-center gap-2 text-xs font-semibold ${dark ? "text-indigo-300" : "text-indigo-700"}`}>
              <Sparkles className="h-4 w-4" />
              Generate with AI
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.18em] ${dark ? "bg-indigo-500/15 text-indigo-300" : "bg-indigo-50 text-indigo-700"}`}
            >
              {remainingAiGenerations}/{maxAiGenerations} left
            </span>
          </div>

          <button
            type="button"
            onClick={handleGenerateAiAvatar}
            disabled={isGeneratingAi || aiGenerationsUsed >= maxAiGenerations}
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isGeneratingAi ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
            {isGeneratingAi ? "Generating Profile Picture..." : "Generate Profile Picture"}
          </button>
        </div>

        {generatedAiAvatar && (
          <div
            className={`mb-4 rounded-2xl border p-3.5 ${dark ? "border-emerald-500/20 bg-emerald-500/10" : "border-emerald-200 bg-emerald-50"}`}
          >
            <p className={`mb-2 text-xs font-semibold ${dark ? "text-emerald-300" : "text-emerald-700"}`}>
              AI preview ready
            </p>
            <div className="flex items-center justify-center">
              <Image
                src={generatedAiAvatar}
                alt="Generated avatar preview"
                width={128}
                height={128}
                className={`h-24 w-24 rounded-full object-cover ring-2 ${dark ? "ring-white/15" : "ring-emerald-200"}`}
              />
            </div>
            <div className="mt-3 flex justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedAvatar(generatedAiAvatar);
                  setGeneratedAiAvatar(null);
                }}
                className="cursor-pointer rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                Use this image
              </button>
              <button
                type="button"
                onClick={() => setGeneratedAiAvatar(null)}
                className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${secondaryBtn}`}
              >
                Try another
              </button>
            </div>
          </div>
        )}

        <label
          className={`mb-4 flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed px-4 py-3 text-xs font-semibold transition ${dark
            ? "border-white/15 text-zinc-300 hover:bg-white/5"
            : "border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
        >
          <Camera className="h-3.5 w-3.5" />
          Upload from device
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileUpload(e.target.files?.[0])}
          />
        </label>

        <div className="grid grid-cols-3 justify-items-center gap-3 sm:grid-cols-6">
          {presetAvatars.map((img) => (
            <button
              key={img}
              type="button"
              onClick={() => {
                setGeneratedAiAvatar(null);
                setSelectedAvatar(img);
              }}
              className={`relative flex aspect-square h-14 w-14 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 transition hover:scale-105 ${selectedAvatar === img
                ? "border-indigo-500 ring-2 ring-indigo-500/40"
                : dark ? "border-transparent hover:border-white/20" : "border-transparent hover:border-slate-300"
                }`}
            >
              <Image
                src={img}
                alt="Preset avatar"
                width={56}
                height={56}
                className="aspect-square h-full w-full rounded-full object-cover"
              />
            </button>
          ))}
        </div>

        <div className={`mt-5 flex justify-end gap-2 border-t pt-4 ${dark ? "border-white/8" : "border-slate-100"}`}>
          <button
            onClick={onClose}
            className={`cursor-pointer rounded-full px-4 py-2 text-xs font-semibold transition ${secondaryBtn}`}
          >
            Close
          </button>
          <button
            onClick={() => {
              onSave(selectedAvatar);
              onClose();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={!selectedAvatar}
          >
            <Check className="h-3.5 w-3.5" />
            Save Avatar
          </button>
        </div>
      </div>
    </div>
  );
}
