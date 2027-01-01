"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  type User,
} from "firebase/auth";
import { getFirebaseAuth, isFirebaseConfigured } from "@/lib/firebase";
import { adminFetch, setAdminActorName } from "@/lib/admin-fetch";
import type {
  CmsDatabase,
  CmsFaq,
  CmsProject,
  CmsService,
  CmsTeamMember,
  CmsTechnology,
  CmsTestimonial,
  MessageStatus,
  WebsiteContent,
  WebsiteSettings,
} from "@/lib/cms-types";
import ServiceFormModal from "./ServiceFormModal";
import ServicePageEditorModal from "./ServicePageEditorModal";
import ImagePickerField from "./ImagePickerField";

type AdminView =
  | "overview"
  | "website-content"
  | "services"
  | "projects"
  | "technologies"
  | "team"
  | "faqs"
  | "messages"
  | "testimonials"
  | "media-library"
  | "website-settings"
  | "admins"
  | "activity-logs";

const VIEW_TITLES: Record<AdminView, string> = {
  overview: "DASHBOARD OVERVIEW",
  "website-content": "WEBSITE CONTENT",
  services: "SERVICES MANAGEMENT",
  projects: "PROJECTS MANAGEMENT",
  technologies: "TECHNOLOGY MANAGEMENT",
  team: "TEAM MANAGEMENT",
  faqs: "FAQ MANAGEMENT",
  messages: "CONTACT MESSAGES",
  testimonials: "TESTIMONIALS",
  "media-library": "MEDIA LIBRARY",
  "website-settings": "WEBSITE SETTINGS",
  admins: "ADMINS",
  "activity-logs": "ACTIVITY LOGS",
};

const NAV_GROUPS: {
  group: string;
  items: { id: AdminView; label: string; icon: string; badge?: boolean }[];
}[] = [
  {
    group: "Core",
    items: [
      { id: "overview", label: "Overview", icon: "dashboard" },
      { id: "website-content", label: "Website Content", icon: "edit_note" },
    ],
  },
  {
    group: "Collections",
    items: [
      { id: "services", label: "Services", icon: "design_services" },
      { id: "projects", label: "Projects", icon: "work" },
      { id: "technologies", label: "Technologies", icon: "memory" },
      { id: "team", label: "Team", icon: "group" },
      { id: "faqs", label: "FAQs", icon: "help_outline" },
      { id: "testimonials", label: "Testimonials", icon: "format_quote" },
    ],
  },
  {
    group: "Engagement & Assets",
    items: [
      { id: "messages", label: "Messages", icon: "inbox", badge: true },
      { id: "media-library", label: "Media Library", icon: "perm_media" },
    ],
  },
  {
    group: "System",
    items: [
      { id: "website-settings", label: "Website Settings", icon: "settings" },
      { id: "admins", label: "Admins", icon: "manage_accounts" },
      { id: "activity-logs", label: "Activity Logs", icon: "history" },
    ],
  },
];

interface ToastItem {
  id: number;
  message: string;
  type: "success" | "error";
}

export default function AdminDashboardClient({ initialDb }: { initialDb: CmsDatabase }) {
  const [db, setDb] = useState<CmsDatabase>(initialDb);
  const [activeView, setActiveView] = useState<AdminView>("overview");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // Firebase Authentication gate (starts on login page until signed in)
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(true);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [firestoreStatus, setFirestoreStatus] = useState<
    "idle" | "syncing" | "synced" | "error"
  >("idle");

  async function syncToFirestore(
    mode: "seed-if-empty" | "push-all",
    silent = false
  ) {
    setFirestoreStatus("syncing");
    setSyncing(true);
    try {
      const res = await adminFetch("/api/cms/sync-firestore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFirestoreStatus("error");
        if (!silent) {
          showToast(data.error || "Firestore sync failed", "error");
        }
        return;
      }
      if (data.db) {
        setDb(data.db as CmsDatabase);
        setContentDraft((data.db as CmsDatabase).content);
        setSettingsDraft((data.db as CmsDatabase).settings);
      }
      setFirestoreStatus("synced");
      if (data.seeded) {
        showToast(
          `Synced ${data.uploaded} documents to Cloud Firestore`
        );
      } else if (!silent) {
        showToast("Cloud Firestore is up to date");
      }
    } catch {
      setFirestoreStatus("error");
      if (!silent) {
        showToast("Network error syncing with Cloud Firestore", "error");
      }
    } finally {
      setSyncing(false);
    }
  }

  useEffect(() => {
    if (!isFirebaseConfigured) {
      setAuthChecking(false);
      setLoginError(
        "Firebase environment variables (NEXT_PUBLIC_FIREBASE_*) are missing. Add them in .env.local or Vercel Project Settings."
      );
      return;
    }
    const auth = getFirebaseAuth();
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthChecking(false);
      if (user) {
        syncToFirestore("seed-if-empty", true);
      } else {
        setFirestoreStatus("idle");
      }
    });
    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const mapFirebaseAuthError = (err: unknown): string => {
    const code =
      typeof err === "object" && err !== null && "code" in err
        ? String((err as { code?: unknown }).code || "")
        : "";
    switch (code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "Invalid email or password. Verify your credentials in Firebase Authentication.";
      case "auth/invalid-email":
        return "Please enter a valid email address.";
      case "auth/user-disabled":
        return "This administrator account has been disabled in Firebase Authentication.";
      case "auth/too-many-requests":
        return "Too many failed sign-in attempts. Wait a moment before trying again.";
      case "auth/operation-not-allowed":
        return "Email/Password sign-in is disabled. Enable Email/Password under Firebase Console → Authentication → Sign-in method.";
      case "auth/network-request-failed":
        return "Network error reaching Firebase Authentication. Check your internet connection.";
      default:
        return err instanceof Error && err.message
          ? err.message
          : "Firebase Authentication failed.";
    }
  };

  const handleFirebaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setResetMessage(null);
    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail || !loginPassword) {
      setLoginError("Enter both your administrator email and password.");
      return;
    }
    setLoginSubmitting(true);
    try {
      const auth = getFirebaseAuth();
      await signInWithEmailAndPassword(auth, trimmedEmail, loginPassword);
      setLoginPassword("");
      showToast("Signed in via Firebase Authentication");
    } catch (err) {
      setLoginError(mapFirebaseAuthError(err));
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handlePasswordReset = async () => {
    setLoginError(null);
    setResetMessage(null);
    const trimmedEmail = loginEmail.trim();
    if (!trimmedEmail) {
      setLoginError("Enter your administrator email address first to send a reset link.");
      return;
    }
    setLoginSubmitting(true);
    try {
      const auth = getFirebaseAuth();
      await sendPasswordResetEmail(auth, trimmedEmail);
      setResetMessage(`Password reset email sent to ${trimmedEmail}. Check your inbox.`);
    } catch (err) {
      setLoginError(mapFirebaseAuthError(err));
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleFirebaseLogout = async () => {
    try {
      await signOut(getFirebaseAuth());
      setMobileDrawerOpen(false);
      setLoginPassword("");
      setLoginError(null);
      setResetMessage(null);
    } catch {
      showToast("Failed to sign out cleanly", "error");
    }
  };

  const matchedAdminRecord = firebaseUser?.email
    ? db.admins.find(
        (a) => a.email.toLowerCase() === firebaseUser.email?.toLowerCase()
      )
    : undefined;
  const activeAdminName =
    matchedAdminRecord?.name ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split("@")[0] ||
    "Administrator";
  const activeAdminRole =
    matchedAdminRecord?.role || firebaseUser?.email || "Authenticated Admin";
  const activeAdminInitials = activeAdminName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");

  const [myAdminNameDraft, setMyAdminNameDraft] = useState(activeAdminName);
  const [savingAdminName, setSavingAdminName] = useState(false);

  useEffect(() => {
    setMyAdminNameDraft(activeAdminName);
    setAdminActorName(activeAdminName);
  }, [activeAdminName]);

  async function handleSaveMyAdminName(e: React.FormEvent) {
    e.preventDefault();
    if (!firebaseUser?.email) return;
    const trimmed = myAdminNameDraft.trim();
    if (!trimmed) {
      showToast("Name cannot be empty", "error");
      return;
    }
    setSavingAdminName(true);
    setSyncing(true);
    try {
      await updateProfile(firebaseUser, { displayName: trimmed }).catch(() => undefined);
      setAdminActorName(trimmed);
      const res = await adminFetch("/api/cms/admin-profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmed }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to update admin name");
      }
      await refreshDb();
      showToast(`Saved display name as "${trimmed}"`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save admin name",
        "error"
      );
    } finally {
      setSavingAdminName(false);
      setSyncing(false);
    }
  }

  // Confirm delete modal
  const [confirmState, setConfirmState] = useState<{
    message: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  // Website content editor
  const [contentTab, setContentTab] = useState<
    "hero" | "services-intro" | "why-us" | "process" | "values" | "footer"
  >("hero");
  const [contentDraft, setContentDraft] = useState<WebsiteContent>(initialDb.content);
  const [heroError, setHeroError] = useState(false);

  // Settings editor
  const [settingsDraft, setSettingsDraft] = useState<WebsiteSettings>(initialDb.settings);

  // Services filters & modals
  const [svcSearch, setSvcSearch] = useState("");
  const [svcFilter, setSvcFilter] = useState<
    "all" | "Published" | "Draft" | "Unpublished"
  >("all");
  const [serviceFormState, setServiceFormState] = useState<{
    open: boolean;
    service: CmsService | null;
  }>({ open: false, service: null });
  const [speState, setSpeState] = useState<{ open: boolean; service: CmsService | null }>({
    open: false,
    service: null,
  });

  // Projects filters & modal
  const [projSearch, setProjSearch] = useState("");
  const [projStatusFilter, setProjStatusFilter] = useState("all");
  const [projModalOpen, setProjModalOpen] = useState(false);
  const [editingProjId, setEditingProjId] = useState<number | null>(null);
  const [projOrder, setProjOrder] = useState(1);
  const [projTitle, setProjTitle] = useState("");
  const [projCat, setProjCat] = useState("");
  const [projDescription, setProjDescription] = useState("");
  const [projTech, setProjTech] = useState("");
  const [projUrl, setProjUrl] = useState("");
  const [projThumb, setProjThumb] = useState("/images/project_core_comet.png");
  const [projStatus, setProjStatus] = useState<"Published" | "Draft">("Published");
  const [projFeatured, setProjFeatured] = useState(false);
  const [projError, setProjError] = useState(false);

  // Messages inbox
  const [msgFilter, setMsgFilter] = useState<"all" | MessageStatus>("all");
  const [msgSearch, setMsgSearch] = useState("");
  const [selectedMsgId, setSelectedMsgId] = useState<number>(
    initialDb.messages[0]?.id ?? 0
  );
  const [replyText, setReplyText] = useState("");

  // Media library
  const [mediaSearch, setMediaSearch] = useState("");
  const [mediaFilter, setMediaFilter] = useState<
    "all" | "project" | "team" | "general" | "cloudinary"
  >("all");
  const [mediaModalOpen, setMediaModalOpen] = useState(false);
  const [mediaFiles, setMediaFiles] = useState<File[]>([]);
  const [mediaUploadType, setMediaUploadType] = useState<
    "project" | "team" | "general"
  >("project");
  const [mediaUploading, setMediaUploading] = useState(false);
  const [cloudinaryStatus, setCloudinaryStatus] = useState<
    "checking" | "connected" | "unconfigured"
  >("checking");

  // Logs search
  const [logsSearch, setLogsSearch] = useState("");

  // Collection Create / Edit Modals (Tech / Team / FAQ / Testimonial)
  const [quickModal, setQuickModal] = useState<
    null | "technologies" | "team" | "faqs" | "testimonials"
  >(null);
  const [editingCollectionId, setEditingCollectionId] = useState<number | string | null>(null);
  const [qField1, setQField1] = useState("");
  const [qField2, setQField2] = useState("");
  const [qField3, setQField3] = useState("");
  const [qField4, setQField4] = useState("");
  const [qSelect, setQSelect] = useState("1");
  const [qBool, setQBool] = useState(true);
  const [qTeamLinks, setQTeamLinks] = useState<Array<{ label: string; href: string }>>([]);

  function showToast(message: string, type: "success" | "error" = "success") {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }

  async function refreshDb() {
    const res = await adminFetch("/api/cms", { cache: "no-store" });
    if (res.ok) {
      const fresh = (await res.json()) as CmsDatabase;
      setDb(fresh);
      setContentDraft(fresh.content);
      setSettingsDraft(fresh.settings);
    }
  }

  function switchView(viewId: AdminView) {
    setActiveView(viewId);
    setMobileDrawerOpen(false);
  }

  const unreadCount = db.messages.filter((m) => m.status === "New").length;

  // --- WEBSITE CONTENT SAVE/PUBLISH ---
  async function saveWebsiteContent(status: "Draft" | "Published") {
    if (!contentDraft.heroHeadlineLine1.trim() || !contentDraft.heroDescription.trim()) {
      setHeroError(true);
      showToast("Hero headline cannot be empty", "error");
      return;
    }
    setHeroError(false);
    setSyncing(true);
    try {
      const res = await adminFetch("/api/cms/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...contentDraft, status }),
      });
      if (!res.ok) throw new Error();
      await refreshDb();
      showToast(
        status === "Draft"
          ? "Website content draft saved"
          : "Changes published to live site"
      );
    } catch {
      showToast("Failed to save website content", "error");
    } finally {
      setSyncing(false);
    }
  }

  // --- SETTINGS SAVE ---
  async function saveWebsiteSettings() {
    setSyncing(true);
    try {
      const res = await adminFetch("/api/cms/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settingsDraft),
      });
      if (!res.ok) throw new Error();
      await refreshDb();
      showToast("Website settings updated");
    } catch {
      showToast("Failed to save settings", "error");
    } finally {
      setSyncing(false);
    }
  }

  // --- SERVICES ACTIONS ---
  const filteredServices = [...db.services]
    .sort((a, b) => (a.displayOrder || 99) - (b.displayOrder || 99))
    .filter((s) => {
      const st = s.status || (s.isPublished ? "Published" : "Unpublished");
      const matchStatus = svcFilter === "all" || st === svcFilter;
      const q = svcSearch.toLowerCase();
      const matchQ =
        s.name.toLowerCase().includes(q) ||
        s.slug.toLowerCase().includes(q) ||
        s.shortDescription.toLowerCase().includes(q);
      return matchStatus && matchQ;
    });

  async function toggleServicePublish(s: CmsService) {
    const nextPub = !s.isPublished;
    setSyncing(true);
    try {
      const res = await adminFetch(`/api/cms/services/${encodeURIComponent(s.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          isPublished: nextPub,
          status: nextPub ? "Published" : "Unpublished",
        }),
      });
      if (!res.ok) throw new Error();
      await refreshDb();
      showToast(`${s.name} ${nextPub ? "published" : "unpublished"}`);
    } catch {
      showToast("Failed to update service status", "error");
    } finally {
      setSyncing(false);
    }
  }

  async function duplicateService(s: CmsService) {
    setSyncing(true);
    try {
      const res = await adminFetch("/api/cms/services", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ duplicateFromId: s.id }),
      });
      if (!res.ok) throw new Error();
      await refreshDb();
      showToast(`Duplicated "${s.name}" as Draft`);
    } catch {
      showToast("Failed to duplicate service", "error");
    } finally {
      setSyncing(false);
    }
  }

  // --- PROJECTS ACTIONS ---
  const filteredProjects = db.projects.filter((p) => {
    const q = projSearch.toLowerCase();
    const matchQ =
      p.title.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tech.toLowerCase().includes(q);
    const matchS = projStatusFilter === "all" || p.status === projStatusFilter;
    return matchQ && matchS;
  });

  function openProjectModal(project?: CmsProject) {
    setProjError(false);
    if (project) {
      setEditingProjId(project.id);
      setProjOrder(project.order || 1);
      setProjTitle(project.title);
      setProjCat(project.category);
      setProjDescription(project.description || "");
      setProjTech(project.tech || "");
      setProjUrl(project.url || "");
      setProjThumb(project.thumb || "/images/project_core_comet.png");
      setProjStatus(project.status);
      setProjFeatured(Boolean(project.featured));
    } else {
      setEditingProjId(null);
      setProjOrder(db.projects.length + 1);
      setProjTitle("");
      setProjCat("");
      setProjDescription("");
      setProjTech("");
      setProjUrl("");
      setProjThumb("/images/project_core_comet.png");
      setProjStatus("Published");
      setProjFeatured(false);
    }
    setProjModalOpen(true);
  }

  async function handleAddProject(e: React.FormEvent) {
    e.preventDefault();
    if (!projTitle.trim() || !projCat.trim()) {
      setProjError(true);
      return;
    }
    setProjError(false);
    setSyncing(true);
    try {
      const res = await adminFetch("/api/cms/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingProjId ?? undefined,
          order: Number(projOrder) || db.projects.length + 1,
          title: projTitle.trim(),
          category: projCat.trim(),
          description: projDescription.trim() || undefined,
          tech: projTech.trim() || "Next.js, Tailwind CSS",
          url: projUrl.trim() || "https://fluxifydev.com",
          thumb: projThumb,
          featured: projFeatured,
          status: projStatus,
        }),
      });
      if (!res.ok) throw new Error();
      await refreshDb();
      setProjModalOpen(false);
      showToast(
        editingProjId
          ? `Updated project "${projTitle.trim()}"`
          : `Added project "${projTitle.trim()}"`
      );
    } catch {
      showToast("Failed to save project", "error");
    } finally {
      setSyncing(false);
    }
  }

  // --- MESSAGES ACTIONS ---
  const filteredMessages = db.messages.filter((m) => {
    const matchStatus = msgFilter === "all" || m.status === msgFilter;
    const q = msgSearch.toLowerCase();
    const matchQ =
      m.name.toLowerCase().includes(q) ||
      m.company.toLowerCase().includes(q) ||
      m.body.toLowerCase().includes(q);
    return matchStatus && matchQ;
  });

  const activeMessage =
    db.messages.find((m) => m.id === selectedMsgId) || db.messages[0] || null;

  async function updateMessageStatus(id: number, status: MessageStatus) {
    setSyncing(true);
    try {
      const res = await adminFetch(`/api/cms/messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error();
      await refreshDb();
      showToast(`Status updated to ${status}`);
    } catch {
      showToast("Failed to update status", "error");
    } finally {
      setSyncing(false);
    }
  }

  async function handleSendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeMessage || !replyText.trim()) return;
    setSyncing(true);
    try {
      const res = await adminFetch(`/api/cms/messages/${activeMessage.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ replyText: replyText.trim() }),
      });
      if (!res.ok) throw new Error();
      setReplyText("");
      await refreshDb();
      showToast(`Reply logged for ${activeMessage.email}`);
    } catch {
      showToast("Failed to send reply", "error");
    } finally {
      setSyncing(false);
    }
  }

  // --- COLLECTIONS ADD / EDIT / DELETE ---
  function openCollectionModal(
    type: "technologies" | "team" | "faqs" | "testimonials",
    existing?:
      | CmsTechnology
      | CmsTeamMember
      | CmsFaq
      | CmsTestimonial
  ) {
    setQuickModal(type);
    if (!existing) {
      setEditingCollectionId(null);
      setQField1("");
      setQField2("");
      setQField3(type === "technologies" ? "display" : "");
      setQField4(type === "team" ? "/images/team_nazal_rahman.png" : "");
      setQSelect(type === "technologies" ? "1" : "");
      setQBool(true);
      setQTeamLinks(
        type === "team"
          ? [
              { label: "GITHUB", href: "" },
              { label: "LINKEDIN", href: "" },
            ]
          : []
      );
      return;
    }

    setEditingCollectionId(existing.id);
    if (type === "technologies") {
      const t = existing as CmsTechnology;
      setQField1(t.name);
      setQField2(t.category);
      const inferredFont =
        t.fontType ||
        (t.row === 2
          ? t.order === 5 || t.id === 5
            ? "display"
            : t.accent
            ? "display"
            : "headline"
          : t.accent
          ? "display"
          : "headline");
      setQField3(inferredFont);
      setQField4("");
      setQSelect(String(t.row || 1));
      setQBool(Boolean(t.accent));
    } else if (type === "team") {
      const m = existing as CmsTeamMember;
      setQField1(m.name);
      setQField2(m.role);
      setQField3(m.bio);
      setQField4(m.photo);
      setQSelect("");
      setQTeamLinks(
        Array.isArray(m.links) && m.links.length > 0
          ? m.links.map((l) => ({ label: l.label || "", href: l.href || "" }))
          : [{ label: "", href: "" }]
      );
      setQBool(true);
    } else if (type === "faqs") {
      const f = existing as CmsFaq;
      setQField1(f.q);
      setQField2(f.a);
      setQField3("");
      setQField4("");
    } else if (type === "testimonials") {
      const tm = existing as CmsTestimonial;
      setQField1(tm.client);
      setQField2(tm.company);
      setQField3(tm.quote);
      setQField4("");
      setQBool(tm.published !== false);
    }
  }

  async function handleQuickCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!quickModal || !qField1.trim()) return;
    setSyncing(true);
    const payloadMap = {
      technologies: {
        name: qField1.trim(),
        category: qField2.trim() || "Tooling",
        fontType: qField3 === "headline" ? "headline" : "display",
        row: Number(qSelect) === 2 ? 2 : 1,
        accent: qBool,
      },
      team: {
        name: qField1.trim(),
        role: qField2.trim() || "Specialist",
        bio: qField3.trim() || "Creative digital specialist at FLUXIFYDEV.",
        photo: qField4 || "/images/team_nazal_rahman.png",
        links: qTeamLinks
          .map((lnk) => ({ label: lnk.label.trim(), href: lnk.href.trim() }))
          .filter((lnk) => lnk.label && lnk.href),
      },
      faqs: {
        q: qField1.trim(),
        a: qField2.trim() || "Contact our team for full details.",
      },
      testimonials: {
        client: qField1.trim(),
        company: qField2.trim() || "Partner Co.",
        quote: qField3.trim() || "Great digital delivery.",
        published: qBool,
      },
    };

    try {
      const isEdit = editingCollectionId !== null;
      const res = await adminFetch("/api/cms/collections", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isEdit
            ? {
                collection: quickModal,
                id: editingCollectionId,
                item: payloadMap[quickModal],
              }
            : {
                collection: quickModal,
                item: payloadMap[quickModal],
              }
        ),
      });
      if (!res.ok) throw new Error();
      await refreshDb();
      setQuickModal(null);
      setEditingCollectionId(null);
      setQField1("");
      setQField2("");
      setQField3("");
      setQField4("");
      showToast(
        isEdit ? `Updated item in ${quickModal}` : `Added item to ${quickModal}`
      );
    } catch {
      showToast("Failed to save item", "error");
    } finally {
      setSyncing(false);
    }
  }

  async function deleteCollectionItem(collection: string, id: string | number, label: string) {
    setSyncing(true);
    try {
      const res = await adminFetch(
        `/api/cms/collections?collection=${encodeURIComponent(collection)}&id=${encodeURIComponent(
          String(id)
        )}`,
        { method: "DELETE" }
      );
      if (!res.ok) throw new Error();
      await refreshDb();
      showToast(`Removed ${label}`);
    } catch {
      showToast("Failed to remove item", "error");
    } finally {
      setSyncing(false);
    }
  }

  // --- MEDIA & LOGS FILTERS & CLOUDINARY ACTIONS ---
  async function handleUploadMedia(e: React.FormEvent) {
    e.preventDefault();
    if (mediaFiles.length === 0) {
      showToast("Please choose at least one image file", "error");
      return;
    }
    setMediaUploading(true);
    setSyncing(true);
    try {
      let count = 0;
      for (const file of mediaFiles) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("type", mediaUploadType);
        const res = await adminFetch("/api/cms/media", {
          method: "POST",
          body: fd,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Cloudinary upload failed");
        }
        count++;
      }
      await refreshDb();
      setMediaFiles([]);
      setMediaModalOpen(false);
      showToast(`Uploaded ${count} asset(s) to Cloudinary`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to upload media",
        "error"
      );
    } finally {
      setMediaUploading(false);
      setSyncing(false);
    }
  }

  useEffect(() => {
    if (!firebaseUser) return;
    adminFetch("/api/cms/media", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setCloudinaryStatus(data?.connected ? "connected" : "unconfigured");
      })
      .catch(() => setCloudinaryStatus("unconfigured"));
  }, [firebaseUser]);

  async function handleSyncCloudinary() {
    setSyncing(true);
    try {
      const res = await adminFetch("/api/cms/media?sync=1", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setCloudinaryStatus("unconfigured");
        throw new Error(data.error || "Sync failed");
      }
      setCloudinaryStatus("connected");
      await refreshDb();
      showToast(
        `Synced Cloudinary (${data.cloudName || "connected"}: ${data.cloudCount ?? 0} live)`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Cloudinary sync failed",
        "error"
      );
    } finally {
      setSyncing(false);
    }
  }

  const filteredMedia = db.media.filter((item) => {
    const matchF =
      mediaFilter === "all"
        ? true
        : mediaFilter === "cloudinary"
        ? item.source === "cloudinary"
        : item.type === mediaFilter;
    const matchQ = item.name.toLowerCase().includes(mediaSearch.toLowerCase());
    return matchF && matchQ;
  });

  const filteredLogs = db.logs.filter((l) => {
    const q = logsSearch.toLowerCase();
    return (
      l.admin.toLowerCase().includes(q) ||
      l.entity.toLowerCase().includes(q) ||
      l.action.toLowerCase().includes(q)
    );
  });

  const visitorBars = (() => {
    const now = new Date();
    const bars: {
      monthKey: string;
      label: string;
      uniqueVisitors: number;
      pageViews: number;
      highlight: boolean;
    }[] = [];
    const monthlyMap = new Map(
      (db.visitorAnalytics?.monthly || []).map((m) => [m.monthKey, m])
    );
    for (let offset = 5; offset >= 0; offset--) {
      const d = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleString("en-US", { month: "short" }).toUpperCase();
      const found = monthlyMap.get(key);
      bars.push({
        monthKey: key,
        label,
        uniqueVisitors: found?.uniqueVisitors ?? 0,
        pageViews: found?.pageViews ?? 0,
        highlight: offset === 0,
      });
    }
    return bars;
  })();

  const maxVisitors = Math.max(...visitorBars.map((b) => b.uniqueVisitors), 1);
  const topVisitedPages = Object.entries(db.visitorAnalytics?.pageCounts || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const renderSidebarNav = () => (
    <nav className="p-gutter-md flex flex-col gap-gutter-xs">
      {NAV_GROUPS.map((grp, gIdx) => (
        <div key={grp.group} className="flex flex-col gap-gutter-xs">
          <span
            className={`px-gutter-sm ${
              gIdx === 0 ? "py-gutter-xs" : "pt-gutter-md pb-gutter-xs"
            } font-label text-label-sm text-on-surface-variant uppercase tracking-widest`}
          >
            {grp.group}
          </span>
          {grp.items.map((item) => {
            const isMatch = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchView(item.id)}
                className={`nav-item-btn w-full flex items-center justify-between px-gutter-md py-gutter-sm text-left rounded-none font-label text-label-lg uppercase ${
                  isMatch
                    ? "bg-primary text-on-primary"
                    : "text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                }`}
              >
                <span className="flex items-center gap-gutter-sm">
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </span>
                {item.badge && unreadCount > 0 && (
                  <span
                    className={`px-gutter-xs py-0.5 font-label text-label-sm rounded-full tabular-nums ${
                      isMatch ? "bg-on-primary text-primary" : "bg-primary text-on-primary"
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ))}
    </nav>
  );

  if (authChecking) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-gutter-md">
        <div className="w-full max-w-md bg-surface-container border border-border p-gutter-xl flex flex-col gap-gutter-md">
          <span className="font-label text-label-sm text-primary uppercase tracking-widest">
            FIREBASE AUTHENTICATION
          </span>
          <h1 className="font-display text-headline-lg text-on-surface uppercase">
            FLUXIFY<span className="text-primary">DEV</span> CMS
          </h1>
          <div className="flex items-center gap-gutter-sm text-on-surface-variant font-label text-label-sm uppercase">
            <span className="material-symbols-outlined animate-spin-loader" aria-hidden="true">
              sync
            </span>
            <span>VERIFYING SESSION...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return (
      <div className="min-h-screen bg-surface text-on-surface flex items-center justify-center p-gutter-md">
        <div className="w-full max-w-md bg-surface-container border border-border p-gutter-xl flex flex-col gap-gutter-lg">
          <div className="border-b border-border pb-gutter-md">
            <span className="font-label text-label-sm text-primary uppercase tracking-widest">
              RESTRICTED ACCESS • FIREBASE AUTH
            </span>
            <h1 className="font-display text-headline-lg text-on-surface uppercase mt-gutter-xs">
              FLUXIFY<span className="text-primary">DEV</span> CMS
            </h1>
            <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
              Sign in with your Firebase administrator email and password.
            </p>
          </div>
          <form onSubmit={handleFirebaseLogin} className="flex flex-col gap-gutter-md">
            {loginError && (
              <div
                role="alert"
                className="p-gutter-md bg-surface border border-error text-error font-body text-body-md"
              >
                {loginError}
              </div>
            )}
            {resetMessage && (
              <div
                role="status"
                className="p-gutter-md bg-surface border border-primary text-primary font-body text-body-md"
              >
                {resetMessage}
              </div>
            )}
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="cms-login-email"
                className="font-label text-label-sm text-on-surface-variant uppercase"
              >
                Admin Email
              </label>
              <input
                id="cms-login-email"
                type="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="admin@fluxifydev.com"
                className="bg-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md text-on-surface rounded-none focus:border-primary focus:outline-none"
              />
            </div>
            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="cms-login-password"
                className="font-label text-label-sm text-on-surface-variant uppercase"
              >
                Password
              </label>
              <div className="relative flex items-center">
                <input
                  id="cms-login-password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete="current-password"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full bg-surface border border-border px-gutter-md py-gutter-sm pr-12 font-body text-body-md text-on-surface rounded-none focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-0 h-full px-gutter-md text-on-surface-variant hover:text-primary inline-flex items-center justify-center"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    {showPassword ? "visibility_off" : "visibility"}
                  </span>
                </button>
              </div>
            </div>
            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full bg-primary text-on-primary py-gutter-md font-label text-label-lg uppercase rounded-none hover:-translate-y-0.5 transition-transform duration-state-change disabled:opacity-60"
            >
              {loginSubmitting ? "SIGNING IN..." : "SIGN IN TO CMS"}
            </button>
            <div className="flex items-center justify-between pt-gutter-xs">
              <button
                type="button"
                disabled={loginSubmitting}
                onClick={handlePasswordReset}
                className="font-label text-label-sm text-on-surface-variant hover:text-primary uppercase underline"
              >
                Forgot password?
              </button>
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                FLUXIFYDEV-ACC3E
              </span>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-surface text-on-surface">
      {/* DESKTOP PERSISTENT SIDEBAR */}
      <aside
        aria-label="Admin Navigation"
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto bg-surface-container-low border-r border-border justify-between"
      >
        <div className="flex flex-col">
          <div className="h-20 px-gutter-lg flex items-center justify-between border-b border-border min-w-0">
            <Link href="/" className="flex items-center gap-gutter-sm min-w-0">
              <span className="font-display text-subhead-lg uppercase tracking-tight text-on-surface">
                FLUXIFY<span className="text-primary">DEV</span>
              </span>
              <span className="px-gutter-xs py-0.5 bg-primary-container text-on-primary-container font-label text-label-sm uppercase rounded-none shrink-0">
                CMS
              </span>
            </Link>
          </div>
          {renderSidebarNav()}
        </div>

        <div className="p-gutter-md border-t border-border">
          <button
            type="button"
            onClick={handleFirebaseLogout}
            className="w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm text-left rounded-none text-error hover:bg-surface-container font-label text-label-lg uppercase transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              logout
            </span>
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MOBILE NAVIGATION DRAWER */}
      {mobileDrawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Mobile Navigation Drawer"
        >
          <div
            onClick={() => setMobileDrawerOpen(false)}
            className="fixed inset-0 bg-surface opacity-90"
          />
          <div className="relative z-10 w-72 max-w-full min-h-screen bg-surface-container-low border-r border-border flex flex-col justify-between overflow-y-auto">
            <div>
              <div className="h-20 px-gutter-lg flex items-center justify-between border-b border-border">
                <span className="font-display text-subhead-lg uppercase text-on-surface">
                  FLUXIFY<span className="text-primary">DEV</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileDrawerOpen(false)}
                  aria-label="Close navigation drawer"
                  className="inline-flex items-center justify-center w-10 h-10 bg-surface text-on-surface border border-border rounded-none hover:border-primary hover:text-primary"
                >
                  <span className="material-symbols-outlined">close</span>
                </button>
              </div>
              {renderSidebarNav()}
            </div>
            <div className="p-gutter-md border-t border-border">
              <button
                type="button"
                onClick={handleFirebaseLogout}
                className="w-full flex items-center gap-gutter-sm px-gutter-md py-gutter-sm text-left rounded-none text-error hover:bg-surface-container font-label text-label-lg uppercase"
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  logout
                </span>
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MAIN CONTENT COLUMN */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* TOP BAR */}
        <header className="sticky top-0 z-30 h-20 bg-surface border-b border-border px-gutter-md md:px-gutter-xl flex items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open navigation drawer"
              className="lg:hidden inline-flex items-center justify-center w-11 h-11 bg-surface-container text-on-surface border border-border rounded-none hover:border-primary hover:text-primary"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-gutter-sm">
                <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                  FLUXIFYDEV CMS
                </span>
                <span className="text-border">/</span>
                <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                  {activeView.replace("-", " ").toUpperCase()}
                </span>
              </div>
              <h1 className="font-subhead text-subhead-lg text-on-surface uppercase tracking-tight">
                {VIEW_TITLES[activeView]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-gutter-md">
            {syncing && (
              <div className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs bg-surface-container border border-primary text-primary font-label text-label-sm uppercase">
                <span className="material-symbols-outlined animate-spin-loader" aria-hidden="true">
                  sync
                </span>
                <span>SYNCING</span>
              </div>
            )}

            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-sm bg-surface-container text-on-surface border border-border rounded-none font-label text-label-sm uppercase hover:border-primary hover:text-primary transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                open_in_new
              </span>
              <span>LIVE SITE</span>
            </Link>

            <div className="flex items-center gap-gutter-sm pl-gutter-md border-l border-border">
              <div
                aria-hidden="true"
                className="w-9 h-9 bg-surface-container border border-primary text-primary font-label text-label-sm flex items-center justify-center shrink-0"
              >
                {activeAdminInitials || "AD"}
              </div>
              <div className="hidden md:flex flex-col">
                <span className="font-label text-label-sm text-on-surface uppercase">
                  {activeAdminName}
                </span>
                <span className="font-body text-label-sm text-on-surface-variant">
                  {activeAdminRole}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* MAIN WORKSPACE */}
        <main className="flex-1 p-gutter-md md:p-gutter-xl max-w-7xl w-full mx-auto flex flex-col gap-gutter-xl">
          {/* 1. OVERVIEW */}
          {activeView === "overview" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    SYSTEM TELEMETRY
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    STUDIO SNAPSHOT
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <button
                    type="button"
                    disabled={firestoreStatus === "syncing"}
                    onClick={() => syncToFirestore("push-all", false)}
                    className="inline-flex items-center gap-gutter-xs bg-surface-container text-on-surface border border-border px-gutter-md py-gutter-sm rounded-none font-label text-label-sm uppercase hover:border-primary hover:text-primary transition-colors duration-state-change disabled:opacity-60"
                  >
                    <span
                      className={`material-symbols-outlined ${
                        firestoreStatus === "syncing" ? "animate-spin-loader" : ""
                      } ${firestoreStatus === "synced" ? "text-primary" : ""}`}
                      aria-hidden="true"
                    >
                      {firestoreStatus === "synced" ? "cloud_done" : "cloud_upload"}
                    </span>
                    <span>
                      {firestoreStatus === "syncing"
                        ? "SYNCING..."
                        : firestoreStatus === "synced"
                          ? "FIRESTORE SYNCED"
                          : "SYNC FIRESTORE"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchView("website-content")}
                    className="inline-flex items-center gap-gutter-xs bg-surface-container text-on-surface border border-border px-gutter-md py-gutter-sm rounded-none font-label text-label-sm uppercase hover:border-primary hover:text-primary transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      edit
                    </span>
                    <span>EDIT HERO</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      switchView("projects");
                      openProjectModal();
                    }}
                    className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-md py-gutter-sm rounded-none font-label text-label-sm uppercase hover:-translate-y-0.5 transition-transform duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      add
                    </span>
                    <span>NEW PROJECT</span>
                  </button>
                </div>
              </div>

              {/* 6 KPI Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-gutter-sm xl:gap-gutter-md">
                <div className="bg-surface-container border border-border p-gutter-md 2xl:p-gutter-lg flex flex-col justify-between gap-gutter-md min-w-0">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Total Projects
                    </span>
                    <span className="material-symbols-outlined text-on-surface-variant shrink-0" aria-hidden="true">
                      work
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-gutter-sm min-w-0">
                    <span className="font-numeral text-numeral-xl-mobile lg:text-headline-lg 2xl:text-numeral-xl text-on-surface tabular-nums">
                      {String(db.projects.length).padStart(2, "0")}
                    </span>
                    <span className="font-label text-label-sm text-primary uppercase shrink-0">LIVE</span>
                  </div>
                </div>

                <div className="bg-surface-container border border-border p-gutter-md 2xl:p-gutter-lg flex flex-col justify-between gap-gutter-md min-w-0">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Total Services
                    </span>
                    <span className="material-symbols-outlined text-on-surface-variant shrink-0" aria-hidden="true">
                      design_services
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-gutter-sm min-w-0">
                    <span className="font-numeral text-numeral-xl-mobile lg:text-headline-lg 2xl:text-numeral-xl text-on-surface tabular-nums">
                      {String(db.services.length).padStart(2, "0")}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase shrink-0">
                      ACTIVE
                    </span>
                  </div>
                </div>

                <div className="bg-surface-container border border-border p-gutter-md 2xl:p-gutter-lg flex flex-col justify-between gap-gutter-md min-w-0">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Team Members
                    </span>
                    <span className="material-symbols-outlined text-on-surface-variant shrink-0" aria-hidden="true">
                      group
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-gutter-sm min-w-0">
                    <span className="font-numeral text-numeral-xl-mobile lg:text-headline-lg 2xl:text-numeral-xl text-on-surface tabular-nums">
                      {String(db.team.length).padStart(2, "0")}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase shrink-0">
                      KERALA
                    </span>
                  </div>
                </div>

                <div className="bg-surface-container border border-border p-gutter-md 2xl:p-gutter-lg flex flex-col justify-between gap-gutter-md min-w-0">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Total Messages
                    </span>
                    <span className="material-symbols-outlined text-on-surface-variant shrink-0" aria-hidden="true">
                      mail
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-gutter-sm min-w-0">
                    <span className="font-numeral text-numeral-xl-mobile lg:text-headline-lg 2xl:text-numeral-xl text-on-surface tabular-nums">
                      {String(db.messages.length).padStart(2, "0")}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase shrink-0">
                      30D
                    </span>
                  </div>
                </div>

                <div className="bg-surface-container border border-primary p-gutter-md 2xl:p-gutter-lg flex flex-col justify-between gap-gutter-md min-w-0">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-primary uppercase">
                      Unread Messages
                    </span>
                    <span className="material-symbols-outlined text-primary shrink-0" aria-hidden="true">
                      mark_email_unread
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-gutter-sm min-w-0">
                    <span className="font-numeral text-numeral-xl-mobile lg:text-headline-lg 2xl:text-numeral-xl text-primary tabular-nums">
                      {String(unreadCount).padStart(2, "0")}
                    </span>
                    <button
                      type="button"
                      onClick={() => switchView("messages")}
                      className="font-label text-label-sm text-primary uppercase underline shrink-0"
                    >
                      OPEN
                    </button>
                  </div>
                </div>

                <div className="bg-surface-container border border-border p-gutter-md 2xl:p-gutter-lg flex flex-col justify-between gap-gutter-md min-w-0">
                  <div className="flex items-start justify-between gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Published Sections
                    </span>
                    <span className="material-symbols-outlined text-on-surface-variant shrink-0" aria-hidden="true">
                      verified
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-gutter-sm min-w-0">
                    <span className="font-numeral text-numeral-xl-mobile lg:text-headline-lg 2xl:text-numeral-xl text-on-surface tabular-nums">
                      08
                    </span>
                    <span className="font-label text-label-sm text-primary uppercase shrink-0">100%</span>
                  </div>
                </div>
              </div>

              {/* Site Analytics */}
              <div className="bg-surface-container border border-border p-gutter-lg flex flex-col gap-gutter-lg">
                <div className="flex flex-wrap items-center justify-between gap-gutter-md border-b border-border pb-gutter-md">
                  <div>
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      SITE ANALYTICS
                    </span>
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                      MONTHLY VISITORS
                    </h3>
                  </div>
                  <div className="flex items-center gap-gutter-md">
                    <div className="text-right">
                      <span className="font-numeral text-headline-md text-primary tabular-nums block leading-none">
                        {db.visitorAnalytics?.totalUniqueVisitors ?? 0} VISITED
                      </span>
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tabular-nums">
                        {db.visitorAnalytics?.totalPageViews ?? 0} TOTAL VIEWS
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => refreshDb()}
                      title="Refresh visitor analytics"
                      className="w-8 h-8 bg-surface border border-border text-on-surface-variant hover:border-primary hover:text-primary inline-flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-body-md">refresh</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-6 gap-gutter-md items-end h-48 pt-gutter-md border-b border-border pb-gutter-sm">
                  {visitorBars.map((bar) => {
                    const pct =
                      bar.uniqueVisitors === 0
                        ? 6
                        : Math.max(14, Math.round((bar.uniqueVisitors / maxVisitors) * 96));
                    return (
                      <div
                        key={bar.monthKey}
                        title={`${bar.label}: ${bar.uniqueVisitors} unique visitor(s), ${bar.pageViews} page view(s)`}
                        className="flex flex-col items-center gap-gutter-xs h-full justify-end"
                      >
                        <span
                          className={`font-label text-label-sm tabular-nums ${
                            bar.highlight ? "text-primary" : "text-on-surface-variant"
                          }`}
                        >
                          {bar.uniqueVisitors}
                        </span>
                        <div
                          className={`w-full ${
                            bar.highlight && bar.uniqueVisitors > 0
                              ? "bg-primary"
                              : bar.uniqueVisitors > 0
                              ? "bg-surface-container-high border border-primary"
                              : "bg-surface-container-high border border-border opacity-50"
                          }`}
                          style={{ height: `${pct}%` }}
                        />
                        <span
                          className={`font-label text-label-sm uppercase ${
                            bar.highlight ? "text-primary" : "text-on-surface-variant"
                          }`}
                        >
                          {bar.label}
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-gutter-sm font-label text-label-sm uppercase">
                  <span className="text-on-surface-variant">
                    {topVisitedPages.length > 0 ? "TOP PAGES:" : "WAITING FOR PUBLIC VISITS"}
                  </span>
                  <div className="flex flex-wrap items-center gap-gutter-md">
                    {topVisitedPages.map(([pagePath, views]) => (
                      <span key={pagePath} className="text-on-surface tabular-nums">
                        <span className="text-primary">{pagePath}</span> ({views})
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Priority Inbox + Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
                <div className="lg:col-span-7 bg-surface-container border border-border">
                  <div className="p-gutter-lg border-b border-border flex items-center justify-between">
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                      PRIORITY INBOX
                    </h3>
                    <button
                      type="button"
                      onClick={() => switchView("messages")}
                      className="font-label text-label-sm text-primary uppercase hover:underline"
                    >
                      VIEW ALL MESSAGES
                    </button>
                  </div>
                  <div className="divide-y divide-border">
                    {db.messages.length === 0 ? (
                      <div className="p-gutter-xl text-center font-body text-body-md text-on-surface-variant">
                        No client messages yet. New enquiries from Contact or Start a Project will appear here.
                      </div>
                    ) : (
                      db.messages.slice(0, 3).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => {
                            setSelectedMsgId(m.id);
                            switchView("messages");
                          }}
                          className="w-full text-left admin-row p-gutter-lg flex items-center justify-between gap-gutter-md hover:bg-surface-container-high"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-gutter-sm">
                              <span
                                className={`px-gutter-xs py-0.5 font-label text-label-sm uppercase ${
                                  m.status === "New"
                                    ? "bg-primary-container text-on-primary-container"
                                    : "bg-surface-container-high border border-border text-on-surface"
                                }`}
                              >
                                {m.status}
                              </span>
                              <span className="font-subhead text-body-lg text-on-surface">
                                {m.name} — {m.company}
                              </span>
                            </div>
                            <p className="font-body text-body-md text-on-surface-variant truncate mt-gutter-xs">
                              {m.body}
                            </p>
                          </div>
                          <span className="font-label text-label-sm text-on-surface-variant shrink-0 tabular-nums">
                            {m.date}
                          </span>
                        </button>
                      ))
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-surface-container border border-border">
                  <div className="p-gutter-lg border-b border-border flex items-center justify-between">
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                      RECENT ACTIVITY
                    </h3>
                    <button
                      type="button"
                      onClick={() => switchView("activity-logs")}
                      className="font-label text-label-sm text-primary uppercase hover:underline"
                    >
                      AUDIT LOG
                    </button>
                  </div>
                  <div className="divide-y divide-border">
                    {db.logs.slice(0, 3).map((l) => (
                      <div
                        key={l.id}
                        className="p-gutter-md flex items-start justify-between gap-gutter-sm"
                      >
                        <div>
                          <p className="font-body text-body-md text-on-surface">
                            <span className="text-primary">{l.action}</span> — {l.entity}
                          </p>
                          <span className="font-label text-label-sm text-on-surface-variant uppercase">
                            {l.admin} · {l.time}
                          </span>
                        </div>
                        <span className="material-symbols-outlined text-primary" aria-hidden="true">
                          check_circle
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 2. WEBSITE CONTENT */}
          {activeView === "website-content" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    PUBLIC SITE CMS
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    WEBSITE CONTENT
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={() => saveWebsiteContent("Draft")}
                    className="inline-flex items-center gap-gutter-xs bg-surface-container text-on-surface border border-border px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase hover:border-primary hover:text-primary transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      save
                    </span>
                    <span>SAVE DRAFT</span>
                  </button>
                  <Link
                    href="/"
                    target="_blank"
                    className="inline-flex items-center gap-gutter-xs bg-surface-container text-on-surface border border-border px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase hover:border-primary hover:text-primary transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      visibility
                    </span>
                    <span>PREVIEW</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => saveWebsiteContent("Published")}
                    className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase hover:-translate-y-0.5 transition-transform duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      rocket_launch
                    </span>
                    <span>PUBLISH LIVE</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-gutter-xs border-b border-border pb-gutter-md">
                {(
                  [
                    { id: "hero", label: "Hero" },
                    { id: "services-intro", label: "Services" },
                    { id: "why-us", label: "Why Choose Us" },
                    { id: "process", label: "Process" },
                    { id: "values", label: "Our Values" },
                    { id: "footer", label: "Footer" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setContentTab(t.id)}
                    className={`px-gutter-md py-gutter-sm font-label text-label-sm uppercase rounded-none ${
                      contentTab === t.id
                        ? "bg-primary text-on-primary"
                        : "bg-surface-container text-on-surface-variant border border-border hover:text-on-surface"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <form className="bg-surface-container border border-border p-gutter-xl flex flex-col gap-gutter-lg">
                {contentTab === "hero" && (
                  <div className="flex flex-col gap-gutter-lg">
                    <div className="flex items-center justify-between">
                      <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                        HERO SECTION COPY
                      </h3>
                      <span className="px-gutter-sm py-0.5 bg-primary-container text-on-primary-container font-label text-label-sm uppercase">
                        {contentDraft.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                          Eyebrow
                        </span>
                        <input
                          type="text"
                          value={contentDraft.heroEyebrow}
                          onChange={(e) =>
                            setContentDraft({ ...contentDraft, heroEyebrow: e.target.value })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:ring-0 focus:border-primary rounded-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                          Launch Badge
                        </span>
                        <input
                          type="text"
                          value={contentDraft.heroBadge}
                          onChange={(e) =>
                            setContentDraft({ ...contentDraft, heroBadge: e.target.value })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:ring-0 focus:border-primary rounded-none"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase">
                          Line 1
                        </span>
                        <input
                          type="text"
                          value={contentDraft.heroHeadlineLine1}
                          onChange={(e) =>
                            setContentDraft({
                              ...contentDraft,
                              heroHeadlineLine1: e.target.value,
                            })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-sm font-headline text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-primary uppercase">
                          Line 2 (Kinetic)
                        </span>
                        <input
                          type="text"
                          value={contentDraft.heroHeadlineLine2}
                          onChange={(e) =>
                            setContentDraft({
                              ...contentDraft,
                              heroHeadlineLine2: e.target.value,
                            })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-sm font-headline text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase">
                          Line 3
                        </span>
                        <input
                          type="text"
                          value={contentDraft.heroHeadlineLine3}
                          onChange={(e) =>
                            setContentDraft({
                              ...contentDraft,
                              heroHeadlineLine3: e.target.value,
                            })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-sm font-headline text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase">
                          Line 4
                        </span>
                        <input
                          type="text"
                          value={contentDraft.heroHeadlineLine4}
                          onChange={(e) =>
                            setContentDraft({
                              ...contentDraft,
                              heroHeadlineLine4: e.target.value,
                            })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-sm py-gutter-sm font-headline text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                      </label>
                    </div>
                    {heroError && (
                      <span className="font-label text-label-sm text-error">
                        Hero headline cannot be empty.
                      </span>
                    )}
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                        Hero Description *
                      </span>
                      <textarea
                        rows={3}
                        value={contentDraft.heroDescription}
                        onChange={(e) =>
                          setContentDraft({ ...contentDraft, heroDescription: e.target.value })
                        }
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:ring-0 focus:border-primary rounded-none"
                      />
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                          Primary CTA Text *
                        </span>
                        <input
                          type="text"
                          value={contentDraft.heroPrimaryCta}
                          onChange={(e) =>
                            setContentDraft({ ...contentDraft, heroPrimaryCta: e.target.value })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-md font-label text-label-lg uppercase focus:ring-0 focus:border-primary rounded-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                          Secondary CTA Text
                        </span>
                        <input
                          type="text"
                          value={contentDraft.heroSecondaryCta}
                          onChange={(e) =>
                            setContentDraft({
                              ...contentDraft,
                              heroSecondaryCta: e.target.value,
                            })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-md font-label text-label-lg uppercase focus:ring-0 focus:border-primary rounded-none"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {contentTab === "services-intro" && (
                  <div className="flex flex-col gap-gutter-lg">
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                      SERVICES SECTION INTRO
                    </h3>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                        Section Heading
                      </span>
                      <input
                        type="text"
                        value={contentDraft.servicesHeading}
                        onChange={(e) =>
                          setContentDraft({ ...contentDraft, servicesHeading: e.target.value })
                        }
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:ring-0 focus:border-primary rounded-none"
                      />
                    </label>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                        Section Summary
                      </span>
                      <textarea
                        rows={3}
                        value={contentDraft.servicesSummary}
                        onChange={(e) =>
                          setContentDraft({ ...contentDraft, servicesSummary: e.target.value })
                        }
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:ring-0 focus:border-primary rounded-none"
                      />
                    </label>
                  </div>
                )}

                {contentTab === "why-us" && (
                  <div className="flex flex-col gap-gutter-lg">
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                      WHY CHOOSE US
                    </h3>
                    {contentDraft.whyUsItems.map((item, idx) => (
                      <div
                        key={item.number}
                        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md p-gutter-md bg-surface border border-border"
                      >
                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-primary uppercase">
                            {item.number} / Title
                          </span>
                          <input
                            type="text"
                            value={item.title}
                            onChange={(e) => {
                              const next = [...contentDraft.whyUsItems];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setContentDraft({ ...contentDraft, whyUsItems: next });
                            }}
                            className="w-full bg-surface-container text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                          />
                        </label>
                        <label className="flex flex-col gap-gutter-xs">
                          <span className="font-label text-label-sm text-on-surface-variant uppercase">
                            Description
                          </span>
                          <input
                            type="text"
                            value={item.description}
                            onChange={(e) => {
                              const next = [...contentDraft.whyUsItems];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setContentDraft({ ...contentDraft, whyUsItems: next });
                            }}
                            className="w-full bg-surface-container text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                )}

                {contentTab === "process" && (
                  <div className="flex flex-col gap-gutter-lg">
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                      4-STEP PROCESS
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
                      {contentDraft.processSteps.map((step, idx) => (
                        <div
                          key={step.number}
                          className="flex flex-col gap-gutter-xs p-gutter-md bg-surface border border-border"
                        >
                          <span className="font-label text-label-sm text-primary uppercase">
                            {step.number} / {step.title}
                          </span>
                          <input
                            type="text"
                            value={step.description}
                            onChange={(e) => {
                              const next = [...contentDraft.processSteps];
                              next[idx] = { ...next[idx], description: e.target.value };
                              setContentDraft({ ...contentDraft, processSteps: next });
                            }}
                            className="w-full bg-surface-container text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:ring-0 focus:border-primary rounded-none"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {contentTab === "values" && (
                  <div className="flex flex-col gap-gutter-lg">
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                      OUR VALUES
                    </h3>
                    {contentDraft.valuesItems.map((val, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md p-gutter-md bg-surface border border-border"
                      >
                        <input
                          type="text"
                          value={val.title}
                          onChange={(e) => {
                            const next = [...contentDraft.valuesItems];
                            next[idx] = { ...next[idx], title: e.target.value };
                            setContentDraft({ ...contentDraft, valuesItems: next });
                          }}
                          className="w-full bg-surface-container text-on-surface border border-border px-gutter-sm py-gutter-xs font-headline text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                        <input
                          type="text"
                          value={val.description}
                          onChange={(e) => {
                            const next = [...contentDraft.valuesItems];
                            next[idx] = { ...next[idx], description: e.target.value };
                            setContentDraft({ ...contentDraft, valuesItems: next });
                          }}
                          className="w-full bg-surface-container text-on-surface border border-border px-gutter-sm py-gutter-xs font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {contentTab === "footer" && (
                  <div className="flex flex-col gap-gutter-lg">
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                      FOOTER CONFIGURATION
                    </h3>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                        Closing Tagline
                      </span>
                      <input
                        type="text"
                        value={contentDraft.footerClosingHeadline}
                        onChange={(e) =>
                          setContentDraft({
                            ...contentDraft,
                            footerClosingHeadline: e.target.value,
                          })
                        }
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:ring-0 focus:border-primary rounded-none"
                      />
                    </label>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase tracking-widest">
                        Copyright Notice
                      </span>
                      <input
                        type="text"
                        value={contentDraft.footerCopyright}
                        onChange={(e) =>
                          setContentDraft({
                            ...contentDraft,
                            footerCopyright: e.target.value,
                          })
                        }
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-md font-body text-body-md focus:ring-0 focus:border-primary rounded-none"
                      />
                    </label>
                  </div>
                )}
              </form>
            </section>
          )}

          {/* 3. SERVICES MANAGEMENT */}
          {activeView === "services" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    DYNAMIC OFFERINGS
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    SERVICES MANAGEMENT
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setServiceFormState({ open: true, service: null })}
                  className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    add
                  </span>
                  <span>ADD NEW SERVICE</span>
                </button>
              </div>

              <div className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-md">
                <div className="relative flex-1 max-w-md">
                  <span
                    className="material-symbols-outlined absolute left-gutter-md top-1/2 -translate-y-1/2 text-on-surface-variant"
                    aria-hidden="true"
                  >
                    search
                  </span>
                  <input
                    type="search"
                    value={svcSearch}
                    onChange={(e) => setSvcSearch(e.target.value)}
                    placeholder="Search services by name, slug, or description..."
                    className="w-full bg-surface-container text-on-surface border border-border pl-11 pr-gutter-md py-gutter-sm font-body text-body-md placeholder:text-secondary-typography focus:border-primary focus:ring-0 rounded-none"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-gutter-xs" role="group">
                  {(["all", "Published", "Draft", "Unpublished"] as const).map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSvcFilter(f)}
                      className={`px-gutter-md py-gutter-xs font-label text-label-sm uppercase ${
                        svcFilter === f
                          ? "bg-primary text-on-primary"
                          : "bg-surface-container text-on-surface-variant border border-border"
                      }`}
                    >
                      {f === "all" ? "ALL" : f.toUpperCase()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-surface-container border border-border overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[860px]">
                  <thead>
                    <tr className="border-b border-border font-label text-label-sm text-secondary-typography uppercase">
                      <th className="p-gutter-md">No.</th>
                      <th className="p-gutter-md">Service</th>
                      <th className="p-gutter-md">Slug / URL</th>
                      <th className="p-gutter-md">Short Description</th>
                      <th className="p-gutter-md">Status</th>
                      <th className="p-gutter-md">Updated</th>
                      <th className="p-gutter-md text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredServices.map((s) => {
                      const st = s.status || (s.isPublished ? "Published" : "Unpublished");
                      const isPub = st === "Published";
                      const badgeCls = isPub
                        ? "bg-primary-container text-on-primary-container"
                        : st === "Draft"
                        ? "bg-surface text-primary border border-primary"
                        : "bg-surface text-on-surface-variant border border-border";

                      return (
                        <tr key={s.id} className="admin-row hover:bg-surface-container-high">
                          <td className="p-gutter-md font-numeral text-headline-md text-primary tabular-nums">
                            {s.serviceNumber || "01"}
                          </td>
                          <td className="p-gutter-md">
                            <div className="flex items-center gap-gutter-sm">
                              <img
                                src={s.heroImage || "/images/project_marketplace_choice.png"}
                                alt={s.name}
                                className="w-12 h-10 object-cover border border-border shrink-0"
                              />
                              <div>
                                <div className="font-headline text-subhead-md text-on-surface uppercase">
                                  {s.name}
                                </div>
                                <div className="font-label text-label-sm text-secondary-typography uppercase">
                                  {s.category || "Service"}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="p-gutter-md font-label text-label-sm text-on-surface-variant">
                            /services/{s.slug}
                          </td>
                          <td className="p-gutter-md font-body text-body-md text-on-surface-variant max-w-xs truncate">
                            {s.shortDescription}
                          </td>
                          <td className="p-gutter-md">
                            <span
                              className={`px-gutter-xs py-0.5 font-label text-label-sm uppercase ${badgeCls}`}
                            >
                              {st}
                            </span>
                          </td>
                          <td className="p-gutter-md font-label text-label-sm text-secondary-typography tabular-nums whitespace-nowrap">
                            {s.updatedAt}
                          </td>
                          <td className="p-gutter-md">
                            <div className="flex items-center justify-end gap-gutter-xs flex-wrap">
                              <button
                                type="button"
                                onClick={() =>
                                  setServiceFormState({ open: true, service: s })
                                }
                                className="px-gutter-sm py-1 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary font-label text-label-sm uppercase"
                              >
                                EDIT
                              </button>
                              <button
                                type="button"
                                onClick={() => setSpeState({ open: true, service: s })}
                                className="px-gutter-sm py-1 bg-surface-container-high border border-border text-primary hover:border-primary font-label text-label-sm uppercase"
                              >
                                PAGE EDITOR
                              </button>
                              <Link
                                href={`/services/${encodeURIComponent(s.slug)}?preview=1`}
                                target="_blank"
                                title="Preview Page"
                                className="w-8 h-8 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary inline-flex items-center justify-center"
                              >
                                <span className="material-symbols-outlined text-body-lg">
                                  visibility
                                </span>
                              </Link>
                              <button
                                type="button"
                                onClick={() => toggleServicePublish(s)}
                                title={isPub ? "Unpublish" : "Publish"}
                                className={`w-8 h-8 bg-surface border border-border ${
                                  isPub ? "text-primary" : "text-on-surface-variant"
                                } hover:border-primary inline-flex items-center justify-center`}
                              >
                                <span className="material-symbols-outlined text-body-lg">
                                  {isPub ? "unpublished" : "publish"}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => duplicateService(s)}
                                title="Duplicate Service"
                                className="w-8 h-8 bg-surface border border-border text-on-surface-variant hover:border-primary hover:text-primary inline-flex items-center justify-center"
                              >
                                <span className="material-symbols-outlined text-body-lg">
                                  content_copy
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setConfirmState({
                                    message: `Delete service "${s.name}"? This will remove it from the public website.`,
                                    onConfirm: async () => {
                                      await adminFetch(
                                        `/api/cms/services/${encodeURIComponent(s.id)}`,
                                        { method: "DELETE" }
                                      );
                                      await refreshDb();
                                      showToast(`Deleted "${s.name}"`);
                                    },
                                  })
                                }
                                title="Delete Service"
                                className="w-8 h-8 bg-surface border border-border text-error hover:border-error inline-flex items-center justify-center"
                              >
                                <span className="material-symbols-outlined text-body-lg">
                                  delete
                                </span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filteredServices.length === 0 && (
                  <div className="p-gutter-2xl text-center flex flex-col items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-headline-lg text-on-surface-variant"
                      aria-hidden="true"
                    >
                      design_services
                    </span>
                    <p className="font-headline text-subhead-md text-on-surface uppercase">
                      No matching services found
                    </p>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Adjust your search query or create a new service.
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 4. PROJECTS MANAGEMENT */}
          {activeView === "projects" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    PORTFOLIO CMS
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    PROJECTS MANAGEMENT
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openProjectModal()}
                  className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase hover:-translate-y-0.5 transition-transform duration-state-change"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    add
                  </span>
                  <span>ADD PROJECT</span>
                </button>
              </div>

              <div className="flex flex-col md:flex-row gap-gutter-md items-stretch md:items-center justify-between bg-surface-container border border-border p-gutter-md">
                <div className="flex items-center gap-gutter-sm flex-1 border-b md:border-b-0 border-border pb-gutter-sm md:pb-0">
                  <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">
                    search
                  </span>
                  <input
                    type="search"
                    value={projSearch}
                    onChange={(e) => setProjSearch(e.target.value)}
                    placeholder="Search projects by title, category, or tech..."
                    className="w-full bg-transparent border-0 text-on-surface placeholder-on-surface-variant font-body text-body-md focus:ring-0 p-0"
                  />
                </div>
                <select
                  value={projStatusFilter}
                  onChange={(e) => setProjStatusFilter(e.target.value)}
                  aria-label="Filter projects by status"
                  className="bg-surface text-on-surface border border-border px-gutter-md py-gutter-xs font-label text-label-sm uppercase rounded-none focus:border-primary focus:ring-0"
                >
                  <option value="all">ALL STATUS</option>
                  <option value="Published">PUBLISHED</option>
                  <option value="Draft">DRAFT</option>
                </select>
              </div>

              <div className="bg-surface-container border border-border overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-container-low">
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Order
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Project
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Category
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Tech Stack
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Featured
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Status
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredProjects.map((p) => (
                      <tr key={p.id} className="admin-row hover:bg-surface-container-high">
                        <td className="p-gutter-md font-numeral text-subhead-lg text-on-surface-variant tabular-nums">
                          {String(p.order).padStart(2, "0")}
                        </td>
                        <td className="p-gutter-md">
                          <div className="flex items-center gap-gutter-md">
                            <img
                              src={p.thumb}
                              alt={p.title}
                              className="w-14 h-10 object-cover border border-border rounded-none shrink-0"
                            />
                            <div>
                              <div className="font-subhead text-body-md text-on-surface font-semibold">
                                {p.title}
                              </div>
                              <div className="font-label text-label-sm text-secondary-typography">
                                {p.url}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-gutter-md font-body text-body-md text-on-surface-variant">
                          {p.category}
                        </td>
                        <td className="p-gutter-md font-label text-label-sm text-on-surface">
                          {p.tech}
                        </td>
                        <td className="p-gutter-md">
                          <span
                            className={`px-gutter-xs py-0.5 font-label text-label-sm uppercase ${
                              p.featured
                                ? "bg-primary-container text-on-primary-container"
                                : "bg-surface border border-border text-secondary-typography"
                            }`}
                          >
                            {p.featured ? "FEATURED" : "STANDARD"}
                          </span>
                        </td>
                        <td className="p-gutter-md">
                          <button
                            type="button"
                            onClick={async () => {
                              await adminFetch(`/api/cms/projects/${p.id}`, {
                                method: "PATCH",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({
                                  status: p.status === "Published" ? "Draft" : "Published",
                                }),
                              });
                              await refreshDb();
                              showToast(`Updated status for ${p.title}`);
                            }}
                            className={`px-gutter-xs py-0.5 font-label text-label-sm uppercase ${
                              p.status === "Published"
                                ? "bg-primary text-on-primary"
                                : "bg-surface border border-border text-on-surface-variant"
                            }`}
                          >
                            {p.status}
                          </button>
                        </td>
                        <td className="p-gutter-md text-right">
                          <div className="inline-flex items-center justify-end gap-gutter-xs">
                            <button
                              type="button"
                              onClick={() => openProjectModal(p)}
                              className="px-gutter-sm py-1 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary font-label text-label-sm uppercase"
                            >
                              EDIT
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setConfirmState({
                                  message: `Delete project "${p.title}"?`,
                                  onConfirm: async () => {
                                    await adminFetch(`/api/cms/projects/${p.id}`, {
                                      method: "DELETE",
                                    });
                                    await refreshDb();
                                    showToast(`Deleted ${p.title}`);
                                  },
                                })
                              }
                              aria-label={`Delete ${p.title}`}
                              className="inline-flex items-center justify-center w-8 h-8 bg-surface border border-border text-error hover:border-error rounded-none"
                            >
                              <span className="material-symbols-outlined text-body-lg">delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredProjects.length === 0 && (
                  <div className="p-gutter-2xl text-center flex flex-col items-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-headline-lg text-on-surface-variant"
                      aria-hidden="true"
                    >
                      folder_off
                    </span>
                    <p className="font-headline text-subhead-md text-on-surface uppercase">
                      No matching projects found
                    </p>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Adjust your search query or clear the status filter.
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 5. TECHNOLOGIES */}
          {activeView === "technologies" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    TECH STACK
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    TECHNOLOGY MANAGEMENT
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openCollectionModal("technologies")}
                  className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    add
                  </span>
                  <span>ADD TECHNOLOGY</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
                {db.technologies.map((t) => {
                  const fontType =
                    t.fontType ||
                    (t.row === 2
                      ? t.order === 5 || t.id === 5
                        ? "display"
                        : t.accent
                        ? "display"
                        : "headline"
                      : t.accent
                      ? "display"
                      : "headline");
                  return (
                    <div
                      key={t.id}
                      className="bg-surface-container border border-border p-gutter-lg flex items-center justify-between gap-gutter-md"
                    >
                      <div className="flex items-center gap-gutter-md min-w-0">
                        <span
                          className={`w-10 h-10 bg-surface border border-border flex items-center justify-center text-primary shrink-0 text-subhead-md ${
                            fontType === "headline" ? "font-headline" : "font-display"
                          }`}
                        >
                          Aa
                        </span>
                        <div className="min-w-0">
                          <div className="font-headline text-subhead-md text-on-surface uppercase truncate">
                            {t.name}
                          </div>
                          <div className="font-label text-label-sm text-secondary-typography uppercase truncate">
                            {t.category} • {fontType === "headline" ? "Space Grotesk" : "Archivo Black"}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-gutter-xs shrink-0">
                        <button
                          type="button"
                          onClick={() => openCollectionModal("technologies", t)}
                          className="px-gutter-sm py-1 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary font-label text-label-sm uppercase"
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteCollectionItem("technologies", t.id, t.name)}
                          aria-label={`Remove ${t.name}`}
                          className="w-8 h-8 bg-surface border border-border text-on-surface-variant hover:text-error hover:border-error inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-lg">close</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 6. TEAM */}
          {activeView === "team" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    STUDIO LEADERSHIP
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    TEAM MANAGEMENT
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openCollectionModal("team")}
                  className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    person_add
                  </span>
                  <span>ADD MEMBER</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                {db.team.map((m) => (
                  <div
                    key={m.id}
                    className="bg-surface-container border border-border p-gutter-lg flex gap-gutter-lg items-start"
                  >
                    <img
                      src={m.photo}
                      alt={m.name}
                      className="w-20 h-20 object-cover border border-border rounded-none shrink-0"
                    />
                    <div className="flex-1 min-w-0 flex flex-col gap-gutter-xs">
                      <div className="flex items-start justify-between gap-gutter-sm">
                        <div>
                          <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                            {m.name}
                          </h3>
                          <span className="font-label text-label-sm text-primary uppercase">
                            {m.role}
                          </span>
                        </div>
                        <div className="flex items-center gap-gutter-xs shrink-0">
                          <button
                            type="button"
                            onClick={() => openCollectionModal("team", m)}
                            className="px-gutter-sm py-1 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary font-label text-label-sm uppercase"
                          >
                            EDIT
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                message: `Remove team member "${m.name}"?`,
                                onConfirm: () => deleteCollectionItem("team", m.id, m.name),
                              })
                            }
                            aria-label={`Delete ${m.name}`}
                            className="w-8 h-8 bg-surface border border-border text-error hover:border-error inline-flex items-center justify-center"
                          >
                            <span className="material-symbols-outlined text-body-lg">delete</span>
                          </button>
                        </div>
                      </div>
                      <p className="font-body text-body-md text-on-surface-variant">{m.bio}</p>
                      <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-xs">
                        {(m.links || []).map((lnk, lIdx) => (
                          <span
                            key={`${lnk.label}-${lIdx}`}
                            className="px-gutter-xs py-0.5 bg-surface border border-border font-label text-label-sm text-secondary-typography uppercase"
                          >
                            {lnk.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 7. FAQS */}
          {activeView === "faqs" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    KNOWLEDGE BASE
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    FAQ MANAGEMENT
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openCollectionModal("faqs")}
                  className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    add
                  </span>
                  <span>NEW FAQ</span>
                </button>
              </div>
              <div className="bg-surface-container border border-border divide-y divide-border">
                {db.faqs.map((f, idx) => (
                  <div
                    key={f.id}
                    className="p-gutter-lg flex items-start justify-between gap-gutter-md"
                  >
                    <div>
                      <span className="font-label text-label-sm text-primary uppercase">
                        FAQ 0{idx + 1}
                      </span>
                      <h3 className="font-subhead text-subhead-md text-on-surface mt-gutter-xs">
                        {f.q}
                      </h3>
                      <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
                        {f.a}
                      </p>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => openCollectionModal("faqs", f)}
                        className="px-gutter-sm py-1 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary font-label text-label-sm uppercase"
                      >
                        EDIT
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmState({
                            message: "Delete this FAQ?",
                            onConfirm: () => deleteCollectionItem("faqs", f.id, "FAQ"),
                          })
                        }
                        aria-label="Delete FAQ"
                        className="w-8 h-8 bg-surface border border-border text-error hover:border-error inline-flex items-center justify-center"
                      >
                        <span className="material-symbols-outlined text-body-lg">delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 8. MESSAGES INBOX */}
          {activeView === "messages" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    CLIENT INQUIRIES
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    CONTACT MESSAGES
                  </h2>
                </div>
                <div className="flex flex-wrap gap-gutter-xs">
                  {(["all", "New", "Read", "In Progress", "Replied", "Closed"] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setMsgFilter(st)}
                        className={`px-gutter-md py-gutter-xs font-label text-label-sm uppercase ${
                          msgFilter === st
                            ? "bg-primary text-on-primary"
                            : "bg-surface-container text-on-surface-variant border border-border"
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="flex items-center gap-gutter-sm bg-surface-container border border-border p-gutter-md">
                <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">
                  search
                </span>
                <input
                  type="search"
                  value={msgSearch}
                  onChange={(e) => setMsgSearch(e.target.value)}
                  placeholder="Search messages by client name, email, or keyword..."
                  className="w-full bg-transparent border-0 text-on-surface placeholder-on-surface-variant font-body text-body-md focus:ring-0 p-0"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg">
                {filteredMessages.length > 0 ? (
                  <div className="lg:col-span-7 bg-surface-container border border-border divide-y divide-border">
                    {filteredMessages.map((m) => {
                      const isSel = activeMessage?.id === m.id;
                      const badgeCls =
                        m.status === "New"
                          ? "bg-primary text-on-primary"
                          : "bg-surface border border-border text-on-surface-variant";
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSelectedMsgId(m.id)}
                          className={`w-full text-left p-gutter-lg flex flex-col gap-gutter-xs transition-colors duration-state-change ${
                            isSel
                              ? "bg-surface-container-high border-l-2 border-primary"
                              : "hover:bg-surface-container-high"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-gutter-sm">
                            <div className="flex items-center gap-gutter-sm">
                              <span
                                className={`px-gutter-xs py-0.5 font-label text-label-sm uppercase ${badgeCls}`}
                              >
                                {m.status}
                              </span>
                              <span className="font-subhead text-body-lg text-on-surface font-semibold">
                                {m.name}
                              </span>
                            </div>
                            <span className="font-label text-label-sm text-secondary-typography tabular-nums">
                              {m.date}
                            </span>
                          </div>
                          <span className="font-label text-label-sm text-primary uppercase">
                            {m.company}
                          </span>
                          <p className="font-body text-body-md text-on-surface-variant truncate">
                            {m.body}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="lg:col-span-7 bg-surface-container border border-border p-gutter-2xl text-center flex flex-col items-center justify-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-headline-lg text-on-surface-variant"
                      aria-hidden="true"
                    >
                      inbox
                    </span>
                    <p className="font-headline text-subhead-md text-on-surface uppercase">
                      No messages match this filter
                    </p>
                  </div>
                )}

                {activeMessage ? (
                  <div className="lg:col-span-5 bg-surface-container border border-border p-gutter-lg flex flex-col gap-gutter-lg">
                    <div className="flex items-start justify-between border-b border-border pb-gutter-md gap-gutter-md">
                      <div>
                        <span className="font-label text-label-sm text-primary uppercase">
                          {activeMessage.company}
                        </span>
                        <h3 className="font-headline text-subhead-lg text-on-surface uppercase mt-gutter-xs">
                          {activeMessage.name}
                        </h3>
                        <p className="font-body text-body-md text-on-surface-variant">
                          {activeMessage.email} · {activeMessage.phone}
                        </p>
                      </div>
                      <select
                        value={activeMessage.status}
                        onChange={(e) =>
                          updateMessageStatus(
                            activeMessage.id,
                            e.target.value as MessageStatus
                          )
                        }
                        aria-label="Change message status"
                        className="bg-surface text-on-surface border border-border px-gutter-sm py-gutter-xs font-label text-label-sm uppercase rounded-none focus:border-primary focus:ring-0"
                      >
                        {(["New", "Read", "In Progress", "Replied", "Closed"] as const).map(
                          (s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          )
                        )}
                      </select>
                    </div>

                    <p className="font-body text-body-lg text-on-surface">
                      {activeMessage.body}
                    </p>

                    {activeMessage.replies && activeMessage.replies.length > 0 && (
                      <div className="flex flex-col gap-gutter-xs border-t border-border pt-gutter-md">
                        <span className="font-label text-label-sm text-primary uppercase">
                          SENT REPLIES
                        </span>
                        {activeMessage.replies.map((r, i) => (
                          <div
                            key={i}
                            className="p-gutter-sm bg-surface border border-border text-body-md"
                          >
                            <p className="text-on-surface">{r.text}</p>
                            <span className="font-label text-label-sm text-secondary-typography">
                              {r.by} · {r.sentAt}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}

                    <form
                      onSubmit={handleSendReply}
                      className="flex flex-col gap-gutter-sm border-t border-border pt-gutter-md"
                    >
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        QUICK REPLY
                      </span>
                      <textarea
                        rows={3}
                        required
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={`Write a response to ${activeMessage.name}...`}
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      />
                      <button
                        type="submit"
                        className="self-end px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-sm uppercase rounded-none"
                      >
                        SEND REPLY
                      </button>
                    </form>
                  </div>
                ) : (
                  <div className="lg:col-span-5 bg-surface-container border border-border p-gutter-2xl text-center flex flex-col items-center justify-center gap-gutter-sm">
                    <span
                      className="material-symbols-outlined text-headline-lg text-on-surface-variant"
                      aria-hidden="true"
                    >
                      mark_email_read
                    </span>
                    <p className="font-headline text-subhead-md text-on-surface uppercase">
                      No message selected
                    </p>
                    <p className="font-body text-body-md text-on-surface-variant">
                      Client inquiries submitted on Contact or Start a Project will appear here.
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* 9. TESTIMONIALS */}
          {activeView === "testimonials" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    SOCIAL PROOF
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    TESTIMONIALS
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => openCollectionModal("testimonials")}
                  className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    add
                  </span>
                  <span>ADD TESTIMONIAL</span>
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
                {db.testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="bg-surface-container border border-border p-gutter-lg flex flex-col justify-between gap-gutter-md"
                  >
                    <p className="font-body text-body-lg text-on-surface">
                      &ldquo;{t.quote}&rdquo;
                    </p>
                    <div className="flex items-center justify-between border-t border-border pt-gutter-md gap-gutter-sm">
                      <div>
                        <div className="font-headline text-subhead-md text-on-surface uppercase">
                          {t.client}
                        </div>
                        <div className="font-label text-label-sm text-primary uppercase">
                          {t.company}
                        </div>
                      </div>
                      <div className="flex items-center gap-gutter-xs">
                        <span
                          className={`px-gutter-xs py-0.5 font-label text-label-sm uppercase ${
                            t.published
                              ? "bg-primary-container text-on-primary-container"
                              : "bg-surface border border-border text-on-surface-variant"
                          }`}
                        >
                          {t.published ? "PUBLISHED" : "HIDDEN"}
                        </span>
                        <button
                          type="button"
                          onClick={() => openCollectionModal("testimonials", t)}
                          className="px-gutter-sm py-1 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary font-label text-label-sm uppercase"
                        >
                          EDIT
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmState({
                              message: `Delete testimonial from "${t.client}"?`,
                              onConfirm: () =>
                                deleteCollectionItem("testimonials", t.id, t.client),
                            })
                          }
                          aria-label={`Delete testimonial from ${t.client}`}
                          className="w-8 h-8 bg-surface border border-border text-error hover:border-error inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-lg">delete</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 10. MEDIA LIBRARY */}
          {activeView === "media-library" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <div className="flex items-center gap-gutter-sm">
                    <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                      ASSET MANAGER
                    </span>
                    <span
                      className={`px-gutter-xs py-0.5 font-label text-label-sm uppercase ${
                        cloudinaryStatus === "unconfigured"
                          ? "bg-surface-container text-error border border-error"
                          : "bg-primary-container text-on-primary-container"
                      }`}
                    >
                      {cloudinaryStatus === "unconfigured"
                        ? "CLOUDINARY ENV MISSING"
                        : "CLOUDINARY CONNECTED"}
                    </span>
                  </div>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    MEDIA LIBRARY
                  </h2>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <button
                    type="button"
                    onClick={handleSyncCloudinary}
                    className="inline-flex items-center gap-gutter-xs bg-surface-container text-on-surface border border-border px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase hover:border-primary hover:text-primary transition-colors duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      cloud_sync
                    </span>
                    <span>SYNC CLOUDINARY</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setMediaModalOpen(true)}
                    className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase hover:-translate-y-0.5 transition-transform duration-state-change"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      add_photo_alternate
                    </span>
                    <span>ADD MEDIA</span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-gutter-md bg-surface-container border border-border p-gutter-md">
                <div className="flex items-center gap-gutter-sm flex-1">
                  <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">
                    search
                  </span>
                  <input
                    type="search"
                    value={mediaSearch}
                    onChange={(e) => setMediaSearch(e.target.value)}
                    placeholder="Search assets by filename..."
                    className="w-full bg-transparent border-0 text-on-surface placeholder-on-surface-variant font-body text-body-md focus:ring-0 p-0"
                  />
                </div>
                <div className="flex flex-wrap gap-gutter-xs">
                  {(
                    [
                      { id: "all", label: `All (${db.media.length})` },
                      {
                        id: "project",
                        label: `Projects (${db.media.filter((m) => m.type === "project").length})`,
                      },
                      {
                        id: "team",
                        label: `Team (${db.media.filter((m) => m.type === "team").length})`,
                      },
                      {
                        id: "general",
                        label: `General (${db.media.filter((m) => m.type === "general").length})`,
                      },
                      {
                        id: "cloudinary",
                        label: `Cloudinary (${db.media.filter((m) => m.source === "cloudinary").length})`,
                      },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.id}
                      type="button"
                      onClick={() => setMediaFilter(btn.id)}
                      className={`px-gutter-md py-gutter-xs font-label text-label-sm uppercase ${
                        mediaFilter === btn.id
                          ? "bg-primary text-on-primary"
                          : "bg-surface text-on-surface-variant border border-border"
                      }`}
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredMedia.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-gutter-md">
                  {filteredMedia.map((item) => (
                    <div
                      key={item.id}
                      className="bg-surface-container border border-border flex flex-col"
                    >
                      <div className="relative">
                        <img
                          src={item.path}
                          alt={item.name}
                          className="w-full h-36 object-cover border-b border-border"
                        />
                        {item.source === "cloudinary" && (
                          <span className="absolute top-2 left-2 px-1.5 py-0.5 bg-primary text-on-primary font-label text-label-sm uppercase">
                            CLOUD
                          </span>
                        )}
                      </div>
                      <div className="p-gutter-sm flex flex-col gap-gutter-xs flex-1 justify-between">
                        <div>
                          <span className="font-label text-label-sm text-on-surface truncate block">
                            {item.name}
                          </span>
                          <div className="flex items-center justify-between mt-1">
                            <span className="font-label text-label-sm text-secondary-typography uppercase">
                              {item.size}
                            </span>
                            <span className="font-label text-label-sm text-primary uppercase">
                              {item.type}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-gutter-xs pt-gutter-xs border-t border-border">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await navigator.clipboard.writeText(item.path);
                                showToast(`Copied URL for ${item.name}`);
                              } catch {
                                showToast(item.path);
                              }
                            }}
                            className="flex-1 px-gutter-xs py-1 bg-surface border border-border text-on-surface hover:border-primary hover:text-primary font-label text-label-sm uppercase"
                          >
                            COPY URL
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmState({
                                message: `Delete "${item.name}"${
                                  item.publicId ? " from Cloudinary and Media Library" : ""
                                }?`,
                                onConfirm: async () => {
                                  setSyncing(true);
                                  try {
                                    const res = await adminFetch(
                                      `/api/cms/media?id=${encodeURIComponent(item.id)}`,
                                      { method: "DELETE" }
                                    );
                                    if (!res.ok) throw new Error();
                                    await refreshDb();
                                    showToast(`Deleted ${item.name}`);
                                  } catch {
                                    showToast("Failed to delete media", "error");
                                  } finally {
                                    setSyncing(false);
                                  }
                                },
                              })
                            }
                            aria-label={`Delete ${item.name}`}
                            className="w-7 h-7 bg-surface border border-border text-error hover:border-error inline-flex items-center justify-center shrink-0"
                          >
                            <span className="material-symbols-outlined text-body-md">
                              delete
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-surface-container border border-border p-gutter-2xl text-center flex flex-col items-center gap-gutter-sm">
                  <span
                    className="material-symbols-outlined text-headline-lg text-on-surface-variant"
                    aria-hidden="true"
                  >
                    image_not_supported
                  </span>
                  <p className="font-headline text-subhead-md text-on-surface uppercase">
                    No media assets found
                  </p>
                  <button
                    type="button"
                    onClick={() => setMediaModalOpen(true)}
                    className="mt-gutter-sm inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm font-label text-label-sm uppercase"
                  >
                    <span className="material-symbols-outlined text-body-md">
                      add_photo_alternate
                    </span>
                    <span>ADD MEDIA</span>
                  </button>
                </div>
              )}
            </section>
          )}

          {/* 11. WEBSITE SETTINGS */}
          {activeView === "website-settings" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    GLOBAL CONFIG
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    WEBSITE SETTINGS
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={saveWebsiteSettings}
                  className="inline-flex items-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase"
                >
                  <span className="material-symbols-outlined" aria-hidden="true">
                    save
                  </span>
                  <span>SAVE SETTINGS</span>
                </button>
              </div>

              <form className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
                <div className="bg-surface-container border border-border p-gutter-lg flex flex-col gap-gutter-md">
                  <h3 className="font-headline text-subhead-lg text-on-surface uppercase border-b border-border pb-gutter-sm">
                    BRAND &amp; SEO
                  </h3>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Website Title *
                    </span>
                    <input
                      type="text"
                      value={settingsDraft.siteTitle}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, siteTitle: e.target.value })
                      }
                      className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Logo Wordmark
                    </span>
                    <input
                      type="text"
                      value={settingsDraft.wordmark}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, wordmark: e.target.value })
                      }
                      className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-display text-subhead-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Meta Description
                    </span>
                    <textarea
                      rows={3}
                      value={settingsDraft.metaDescription}
                      onChange={(e) =>
                        setSettingsDraft({
                          ...settingsDraft,
                          metaDescription: e.target.value,
                        })
                      }
                      className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                </div>

                <div className="bg-surface-container border border-border p-gutter-lg flex flex-col gap-gutter-md">
                  <h3 className="font-headline text-subhead-lg text-on-surface uppercase border-b border-border pb-gutter-sm">
                    CONTACT &amp; HOURS
                  </h3>
                  <div className="flex flex-col gap-gutter-md">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        Contact Email
                      </span>
                      <input
                        type="email"
                        value={settingsDraft.contactEmail}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            contactEmail: e.target.value,
                          })
                        }
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      />
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase">
                          Phone Number
                        </span>
                        <input
                          type="text"
                          value={settingsDraft.phone}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              phone: e.target.value,
                            })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                      </label>
                      <label className="flex flex-col gap-gutter-xs">
                        <span className="font-label text-label-sm text-on-surface-variant uppercase">
                          WhatsApp Number
                        </span>
                        <input
                          type="text"
                          value={settingsDraft.whatsapp}
                          onChange={(e) =>
                            setSettingsDraft({
                              ...settingsDraft,
                              whatsapp: e.target.value,
                            })
                          }
                          className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                      </label>
                    </div>
                  </div>
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Studio Address
                    </span>
                    <input
                      type="text"
                      value={settingsDraft.address}
                      onChange={(e) =>
                        setSettingsDraft({ ...settingsDraft, address: e.target.value })
                      }
                      className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-md">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        Business Hours (Mon–Fri)
                      </span>
                      <input
                        type="text"
                        value={settingsDraft.businessHoursWeekday}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            businessHoursWeekday: e.target.value,
                          })
                        }
                        placeholder="9:00 AM – 6:00 PM"
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      />
                    </label>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        Business Hours (Saturday)
                      </span>
                      <input
                        type="text"
                        value={settingsDraft.businessHoursSaturday}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            businessHoursSaturday: e.target.value,
                          })
                        }
                        placeholder="10:00 AM – 4:00 PM"
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      />
                    </label>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        Business Hours (Sunday)
                      </span>
                      <input
                        type="text"
                        value={settingsDraft.businessHoursSunday}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            businessHoursSunday: e.target.value,
                          })
                        }
                        placeholder="Closed"
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      />
                    </label>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        Instagram URL
                      </span>
                      <input
                        type="url"
                        value={settingsDraft.instagramUrl}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            instagramUrl: e.target.value,
                          })
                        }
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      />
                    </label>
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        LinkedIn URL
                      </span>
                      <input
                        type="url"
                        value={settingsDraft.linkedinUrl}
                        onChange={(e) =>
                          setSettingsDraft({
                            ...settingsDraft,
                            linkedinUrl: e.target.value,
                          })
                        }
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      />
                    </label>
                  </div>
                </div>
              </form>
            </section>
          )}

          {/* 12. ADMINS */}
          {activeView === "admins" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    SIGNED-IN IDENTITY
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    ADMINS
                  </h2>
                </div>
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  ACTIVE SESSION: {firebaseUser?.email}
                </span>
              </div>

              <div className="bg-surface-container border border-primary p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-border pb-gutter-md">
                  <div>
                    <span className="font-label text-label-sm text-primary uppercase tracking-widest block">
                      YOUR PROFILE ({firebaseUser?.email})
                    </span>
                    <h3 className="font-headline text-subhead-lg text-on-surface uppercase mt-gutter-xs">
                      {activeAdminName}
                    </h3>
                  </div>
                  <span className="px-gutter-sm py-0.5 bg-primary text-on-primary font-label text-label-sm uppercase">
                    ONLY YOU CAN EDIT YOUR NAME
                  </span>
                </div>

                <form
                  onSubmit={handleSaveMyAdminName}
                  className="flex flex-col sm:flex-row sm:items-end gap-gutter-md"
                >
                  <label className="flex-1 flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Display Name (Shown in Top-Right Corner &amp; Activity Logs)
                    </span>
                    <input
                      type="text"
                      required
                      value={myAdminNameDraft}
                      onChange={(e) => setMyAdminNameDraft(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    />
                  </label>
                  <button
                    type="submit"
                    disabled={savingAdminName}
                    className="inline-flex items-center justify-center gap-gutter-xs bg-primary text-on-primary px-gutter-lg py-gutter-sm rounded-none font-label text-label-lg uppercase disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined" aria-hidden="true">
                      save
                    </span>
                    <span>{savingAdminName ? "SAVING..." : "SAVE NAME"}</span>
                  </button>
                </form>
              </div>

              <div className="bg-surface-container border border-border overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-container-low">
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Name
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Email
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Role
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase text-right">
                        Access
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {(matchedAdminRecord
                      ? db.admins
                      : [
                          {
                            id: 0,
                            name: activeAdminName,
                            email: firebaseUser?.email || "",
                            role: "ADMIN",
                            permissions: "Full CMS Access",
                            twoFactor: true,
                            lastActive: "Just now",
                          },
                          ...db.admins,
                        ]
                    ).map((a) => {
                      const isCurrentUser =
                        Boolean(firebaseUser?.email) &&
                        a.email.toLowerCase() === firebaseUser!.email!.toLowerCase();
                      return (
                        <tr key={`${a.id}-${a.email}`} className="hover:bg-surface-container-high">
                          <td className="p-gutter-md font-body text-body-md text-on-surface font-medium">
                            {isCurrentUser ? activeAdminName : a.name}
                          </td>
                          <td className="p-gutter-md font-body text-body-md text-on-surface-variant">
                            {a.email}
                          </td>
                          <td className="p-gutter-md">
                            <span
                              className={`px-gutter-sm py-0.5 font-label text-label-sm uppercase ${
                                isCurrentUser
                                  ? "bg-primary text-on-primary"
                                  : "bg-surface border border-border text-on-surface-variant"
                              }`}
                            >
                              {a.role}
                            </span>
                          </td>
                          <td className="p-gutter-md text-right font-label text-label-sm uppercase">
                            {isCurrentUser ? (
                              <span className="text-primary">YOU • EDITABLE ABOVE</span>
                            ) : (
                              <span className="text-on-surface-variant">LOCKED</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 13. ACTIVITY LOGS */}
          {activeView === "activity-logs" && (
            <section className="flex flex-col gap-gutter-xl">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-md border-b border-border pb-gutter-lg">
                <div>
                  <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                    AUDIT TRAIL
                  </span>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase mt-gutter-xs">
                    ACTIVITY LOGS
                  </h2>
                </div>
                <div className="flex items-center gap-gutter-sm bg-surface-container border border-border px-gutter-md py-gutter-xs">
                  <span className="material-symbols-outlined text-on-surface-variant" aria-hidden="true">
                    search
                  </span>
                  <input
                    type="search"
                    value={logsSearch}
                    onChange={(e) => setLogsSearch(e.target.value)}
                    placeholder="Filter audit trail..."
                    className="bg-transparent border-0 text-on-surface placeholder-on-surface-variant font-body text-body-md focus:ring-0 p-0"
                  />
                </div>
              </div>

              <div className="bg-surface-container border border-border overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-surface-container-low">
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Timestamp (IST)
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Admin
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Action
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        Entity
                      </th>
                      <th className="p-gutter-md font-label text-label-sm text-on-surface-variant uppercase">
                        IP Address
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredLogs.map((l) => (
                      <tr key={l.id} className="admin-row hover:bg-surface-container-high">
                        <td className="p-gutter-md font-label text-label-sm text-on-surface-variant tabular-nums">
                          {l.time}
                        </td>
                        <td className="p-gutter-md font-body text-body-md text-on-surface">
                          {l.admin}
                        </td>
                        <td className="p-gutter-md">
                          <span className="px-gutter-xs py-0.5 bg-surface border border-border font-label text-label-sm text-primary uppercase">
                            {l.action}
                          </span>
                        </td>
                        <td className="p-gutter-md font-body text-body-md text-on-surface-variant">
                          {l.entity}
                        </td>
                        <td className="p-gutter-md font-label text-label-sm text-secondary-typography tabular-nums">
                          {l.ip}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* CONFIRMATION MODAL */}
      {confirmState && (
        <div
          className="fixed inset-0 z-50 bg-surface bg-opacity-80 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-surface-container border border-border p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-start gap-gutter-md">
              <span className="material-symbols-outlined text-error text-headline-md" aria-hidden="true">
                warning
              </span>
              <div>
                <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                  CONFIRM DELETION
                </h3>
                <p className="font-body text-body-md text-on-surface-variant mt-gutter-xs">
                  {confirmState.message}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-gutter-sm border-t border-border pt-gutter-md">
              <button
                type="button"
                onClick={() => setConfirmState(null)}
                className="px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-border font-label text-label-sm uppercase rounded-none hover:border-primary"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmState.onConfirm;
                  setConfirmState(null);
                  await fn();
                }}
                className="px-gutter-lg py-gutter-sm bg-error text-on-error font-label text-label-sm uppercase rounded-none"
              >
                DELETE ITEM
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ADD / EDIT PROJECT MODAL */}
      {projModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-surface bg-opacity-80 flex items-center justify-center p-gutter-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xl bg-surface-container border border-border p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between border-b border-border pb-gutter-md">
              <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                {editingProjId ? `EDIT PROJECT // ${projTitle}` : "ADD NEW PROJECT"}
              </h3>
              <button
                type="button"
                onClick={() => setProjModalOpen(false)}
                aria-label="Close modal"
                className="text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleAddProject} className="flex flex-col gap-gutter-md" noValidate>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Order
                  </span>
                  <input
                    type="number"
                    min={1}
                    value={projOrder}
                    onChange={(e) => setProjOrder(Number(e.target.value) || 1)}
                    className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs sm:col-span-3">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Project Title *
                  </span>
                  <input
                    type="text"
                    value={projTitle}
                    onChange={(e) => setProjTitle(e.target.value)}
                    placeholder="e.g. Cine Boopae"
                    className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Category *
                  </span>
                  <input
                    type="text"
                    value={projCat}
                    onChange={(e) => setProjCat(e.target.value)}
                    placeholder="e.g. Entertainment Web App"
                    className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                </label>
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Technology Stack
                  </span>
                  <input
                    type="text"
                    value={projTech}
                    onChange={(e) => setProjTech(e.target.value)}
                    placeholder="Next.js, Tailwind CSS"
                    className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                </label>
              </div>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Description
                </span>
                <textarea
                  rows={2}
                  value={projDescription}
                  onChange={(e) => setProjDescription(e.target.value)}
                  placeholder="Short editorial case study summary..."
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Live URL
                  </span>
                  <input
                    type="url"
                    value={projUrl}
                    onChange={(e) => setProjUrl(e.target.value)}
                    placeholder="https://cineboopae.com"
                    className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                </label>
                <div className="sm:col-span-2">
                  <ImagePickerField
                    label="Thumbnail Image"
                    value={projThumb}
                    onChange={setProjThumb}
                    mediaItems={db.media}
                    uploadType="project"
                    onMediaChanged={refreshDb}
                    onNotify={showToast}
                    compact
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <label className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-sm text-on-surface-variant uppercase">
                    Publication Status
                  </span>
                  <select
                    value={projStatus}
                    onChange={(e) =>
                      setProjStatus(e.target.value as "Published" | "Draft")
                    }
                    className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-label text-label-sm uppercase focus:border-primary focus:ring-0 rounded-none"
                  >
                    <option value="Published">Published</option>
                    <option value="Draft">Draft</option>
                  </select>
                </label>
                <label className="flex items-center gap-gutter-sm pt-gutter-lg cursor-pointer">
                  <input
                    type="checkbox"
                    checked={projFeatured}
                    onChange={(e) => setProjFeatured(e.target.checked)}
                    className="bg-surface border-border text-primary focus:ring-0 rounded-none"
                  />
                  <span className="font-label text-label-sm text-on-surface uppercase">
                    Featured on Homepage
                  </span>
                </label>
              </div>
              {projError && (
                <p className="font-label text-label-sm text-error">
                  Project title and category are required.
                </p>
              )}
              <div className="flex justify-end gap-gutter-sm border-t border-border pt-gutter-md">
                <button
                  type="button"
                  onClick={() => setProjModalOpen(false)}
                  className="px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-border font-label text-label-sm uppercase rounded-none"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-sm uppercase rounded-none"
                >
                  SAVE PROJECT
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* COLLECTION ADD / EDIT MODAL */}
      {quickModal && (
        <div
          className="fixed inset-0 z-50 bg-surface bg-opacity-80 flex items-center justify-center p-gutter-md overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-surface-container border border-border p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between border-b border-border pb-gutter-md">
              <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                {editingCollectionId !== null ? "EDIT" : "ADD"} {quickModal.toUpperCase()}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setQuickModal(null);
                  setEditingCollectionId(null);
                }}
                className="text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
            <form onSubmit={handleQuickCreate} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  {quickModal === "technologies"
                    ? "Technology Name *"
                    : quickModal === "team"
                    ? "Full Name *"
                    : quickModal === "faqs"
                    ? "Question *"
                    : "Client Name *"}
                </span>
                <input
                  type="text"
                  required
                  value={qField1}
                  onChange={(e) => setQField1(e.target.value)}
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  {quickModal === "technologies"
                    ? "Category"
                    : quickModal === "team"
                    ? "Role"
                    : quickModal === "faqs"
                    ? "Answer *"
                    : "Company"}
                </span>
                {quickModal === "faqs" ? (
                  <textarea
                    rows={4}
                    required
                    value={qField2}
                    onChange={(e) => setQField2(e.target.value)}
                    className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                ) : (
                  <input
                    type="text"
                    value={qField2}
                    onChange={(e) => setQField2(e.target.value)}
                    className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                  />
                )}
              </label>

              {quickModal !== "faqs" && (
                <div className="flex flex-col gap-gutter-xs">
                  {quickModal === "technologies" ? (
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        Font Type (Used in Tech Marquee)
                      </span>
                      <select
                        value={qField3 === "headline" ? "headline" : "display"}
                        onChange={(e) => setQField3(e.target.value)}
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      >
                        <option value="display">Archivo Black (Display Font)</option>
                        <option value="headline">Space Grotesk (Headline Font)</option>
                      </select>
                    </label>
                  ) : (
                    <label className="flex flex-col gap-gutter-xs">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        {quickModal === "team" ? "Bio" : "Client Quote"}
                      </span>
                      <textarea
                        rows={3}
                        value={qField3}
                        onChange={(e) => setQField3(e.target.value)}
                        className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                      />
                    </label>
                  )}
                </div>
              )}

              {quickModal === "technologies" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md items-center">
                  <label className="flex flex-col gap-gutter-xs">
                    <span className="font-label text-label-sm text-on-surface-variant uppercase">
                      Marquee Row
                    </span>
                    <select
                      value={qSelect}
                      onChange={(e) => setQSelect(e.target.value)}
                      className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                    >
                      <option value="1">Row 1 (Left)</option>
                      <option value="2">Row 2 (Right)</option>
                    </select>
                  </label>
                  <label className="flex items-center gap-gutter-sm pt-gutter-md cursor-pointer">
                    <input
                      type="checkbox"
                      checked={qBool}
                      onChange={(e) => setQBool(e.target.checked)}
                      className="bg-surface border-border text-primary focus:ring-0 rounded-none"
                    />
                    <span className="font-label text-label-sm text-on-surface uppercase">
                      Electric Lime Accent
                    </span>
                  </label>
                </div>
              )}

              {quickModal === "team" && (
                <div className="flex flex-col gap-gutter-md">
                  <ImagePickerField
                    label="Portrait Photo"
                    value={qField4}
                    onChange={setQField4}
                    mediaItems={db.media}
                    uploadType="team"
                    onMediaChanged={refreshDb}
                    onNotify={showToast}
                    compact
                  />

                  <div className="flex flex-col gap-gutter-sm border-t border-border pt-gutter-md">
                    <div className="flex items-center justify-between">
                      <span className="font-label text-label-sm text-on-surface-variant uppercase">
                        Social Links (Shown Below Member Card)
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQTeamLinks((prev) => [...prev, { label: "", href: "" }])
                        }
                        className="px-gutter-sm py-1 bg-surface border border-border text-primary hover:border-primary font-label text-label-sm uppercase"
                      >
                        + ADD SOCIAL
                      </button>
                    </div>
                    {qTeamLinks.map((lnk, lIdx) => (
                      <div key={lIdx} className="grid grid-cols-12 gap-gutter-sm items-center">
                        <input
                          type="text"
                          value={lnk.label}
                          onChange={(e) =>
                            setQTeamLinks((prev) =>
                              prev.map((item, idx) =>
                                idx === lIdx ? { ...item, label: e.target.value } : item
                              )
                            )
                          }
                          placeholder="Label (e.g. GITHUB)"
                          className="col-span-5 bg-surface text-on-surface border border-border px-gutter-sm py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                        <input
                          type="text"
                          value={lnk.href}
                          onChange={(e) =>
                            setQTeamLinks((prev) =>
                              prev.map((item, idx) =>
                                idx === lIdx ? { ...item, href: e.target.value } : item
                              )
                            )
                          }
                          placeholder="https://..."
                          className="col-span-6 bg-surface text-on-surface border border-border px-gutter-sm py-gutter-sm font-body text-body-md focus:border-primary focus:ring-0 rounded-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setQTeamLinks((prev) => prev.filter((_, idx) => idx !== lIdx))
                          }
                          aria-label="Remove social link"
                          className="col-span-1 h-10 bg-surface border border-border text-error hover:border-error inline-flex items-center justify-center"
                        >
                          <span className="material-symbols-outlined text-body-md">close</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {quickModal === "testimonials" && (
                <label className="flex items-center gap-gutter-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={qBool}
                    onChange={(e) => setQBool(e.target.checked)}
                    className="bg-surface border-border text-primary focus:ring-0 rounded-none"
                  />
                  <span className="font-label text-label-sm text-on-surface uppercase">
                    Published on Website
                  </span>
                </label>
              )}

              <div className="flex justify-end gap-gutter-sm border-t border-border pt-gutter-md">
                <button
                  type="button"
                  onClick={() => {
                    setQuickModal(null);
                    setEditingCollectionId(null);
                  }}
                  className="px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-border font-label text-label-sm uppercase rounded-none"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  className="px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-sm uppercase rounded-none"
                >
                  {editingCollectionId !== null ? "SAVE CHANGES" : "SAVE"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD MEDIA (CLOUDINARY UPLOAD) MODAL */}
      {mediaModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-surface bg-opacity-80 flex items-center justify-center p-gutter-md"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg bg-surface-container border border-border p-gutter-xl flex flex-col gap-gutter-lg">
            <div className="flex items-center justify-between border-b border-border pb-gutter-md">
              <div>
                <span className="font-label text-label-sm text-primary uppercase tracking-widest">
                  CLOUDINARY UPLOAD
                </span>
                <h3 className="font-headline text-subhead-lg text-on-surface uppercase">
                  ADD MEDIA ASSET
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setMediaModalOpen(false);
                  setMediaFiles([]);
                }}
                aria-label="Close media modal"
                className="text-on-surface-variant hover:text-primary"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>

            <form onSubmit={handleUploadMedia} className="flex flex-col gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-on-surface-variant uppercase">
                  Asset Category
                </span>
                <select
                  value={mediaUploadType}
                  onChange={(e) =>
                    setMediaUploadType(
                      e.target.value as "project" | "team" | "general"
                    )
                  }
                  className="w-full bg-surface text-on-surface border border-border px-gutter-md py-gutter-sm font-label text-label-sm uppercase focus:border-primary focus:ring-0 rounded-none"
                >
                  <option value="project">Project Showcase</option>
                  <option value="team">Team Portrait</option>
                  <option value="general">General / Service Asset</option>
                </select>
              </label>

              <label className="flex flex-col items-center justify-center gap-gutter-sm p-gutter-xl border border-dashed border-border bg-surface hover:border-primary cursor-pointer transition-colors">
                <span className="material-symbols-outlined text-headline-lg text-primary">
                  cloud_upload
                </span>
                <span className="font-label text-label-sm text-on-surface uppercase text-center">
                  {mediaFiles.length > 0
                    ? `${mediaFiles.length} FILE(S) SELECTED`
                    : "CLICK TO SELECT IMAGE FILE(S)"}
                </span>
                <span className="font-body text-body-md text-on-surface-variant text-center">
                  PNG, JPG, WEBP, SVG — uploaded directly to Cloudinary
                </span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) =>
                    setMediaFiles(e.target.files ? Array.from(e.target.files) : [])
                  }
                  className="sr-only"
                />
              </label>

              {mediaFiles.length > 0 && (
                <div className="bg-surface border border-border divide-y divide-border max-h-36 overflow-y-auto">
                  {mediaFiles.map((f, i) => (
                    <div
                      key={`${f.name}-${i}`}
                      className="px-gutter-md py-gutter-xs flex items-center justify-between gap-gutter-sm"
                    >
                      <span className="font-label text-label-sm text-on-surface truncate">
                        {f.name}
                      </span>
                      <span className="font-label text-label-sm text-secondary-typography shrink-0">
                        {Math.max(1, Math.round(f.size / 1024))} KB
                      </span>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex justify-end gap-gutter-sm border-t border-border pt-gutter-md">
                <button
                  type="button"
                  onClick={() => {
                    setMediaModalOpen(false);
                    setMediaFiles([]);
                  }}
                  className="px-gutter-lg py-gutter-sm bg-surface text-on-surface border border-border font-label text-label-sm uppercase rounded-none"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={mediaUploading || mediaFiles.length === 0}
                  className="inline-flex items-center gap-gutter-xs px-gutter-lg py-gutter-sm bg-primary text-on-primary font-label text-label-sm uppercase rounded-none disabled:opacity-50"
                >
                  <span className="material-symbols-outlined text-body-md">
                    upload
                  </span>
                  <span>
                    {mediaUploading ? "UPLOADING..." : "UPLOAD TO CLOUDINARY"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SERVICE ADD/EDIT MODAL */}
      <ServiceFormModal
        open={serviceFormState.open}
        service={serviceFormState.service}
        allServices={db.services}
        mediaItems={db.media}
        onMediaChanged={refreshDb}
        onClose={() => setServiceFormState({ open: false, service: null })}
        onNotify={showToast}
        onSaved={async (saved, openPreviewAfter) => {
          await refreshDb();
          if (!openPreviewAfter) {
            setServiceFormState({ open: false, service: null });
          } else {
            window.open(
              `/services/${encodeURIComponent(saved.slug)}?preview=1`,
              "_blank",
              "noopener"
            );
          }
          showToast(`${saved.name} saved as ${saved.status}`);
        }}
      />

      {/* 3-PANEL VISUAL SERVICE PAGE EDITOR MODAL */}
      <ServicePageEditorModal
        open={speState.open}
        service={speState.service}
        mediaItems={db.media}
        onMediaChanged={refreshDb}
        onClose={() => setSpeState({ open: false, service: null })}
        onNotify={showToast}
        onSaved={async (updated, openPreviewAfter) => {
          await refreshDb();
          if (!openPreviewAfter) {
            setSpeState({ open: false, service: null });
          } else {
            window.open(
              `/services/${encodeURIComponent(updated.slug)}?preview=1`,
              "_blank",
              "noopener"
            );
          }
          showToast(
            updated.isPublished
              ? `${updated.name} published`
              : `${updated.name} page updated`
          );
        }}
      />

      {/* TOASTS */}
      <div
        className="fixed bottom-gutter-lg right-gutter-lg z-50 flex flex-col gap-gutter-sm max-w-sm w-full pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const isErr = t.type === "error";
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center justify-between gap-gutter-md p-gutter-md border ${
                isErr
                  ? "bg-surface-container border-error text-error"
                  : "bg-surface-container border-primary text-on-surface"
              }`}
            >
              <div className="flex items-center gap-gutter-sm">
                <span
                  className={`material-symbols-outlined ${
                    isErr ? "text-error" : "text-primary"
                  }`}
                >
                  {isErr ? "error" : "check_circle"}
                </span>
                <span className="font-label text-label-sm uppercase">{t.message}</span>
              </div>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                className="text-on-surface-variant hover:text-on-surface"
                aria-label="Dismiss notification"
              >
                <span className="material-symbols-outlined">close</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
