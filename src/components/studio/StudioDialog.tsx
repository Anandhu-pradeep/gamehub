"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Gamepad2,
  Lock,
  Plus,
  Trash2,
  Pencil,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogOut,
  ExternalLink,
  Star,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { GAME_CATEGORIES, Game, GameCategory } from "@/data/games";

const TERMS_DECLARATION =
  "I confirm that I have the right to submit this game to GameHub. I take responsibility for the game's content, functionality, intellectual property rights, third-party assets and external services. I understand that GameHub may remove the game if it violates platform policies or applicable laws.";

interface StudioDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  games: Game[];
  onCatalogueChanged: (games: Game[]) => void;
}

interface FormState {
  title: string;
  gameUrl: string;
  thumbnailUrl: string;
  authorName: string;
  description: string;
  category: GameCategory;
  tags: string;
  multiplayerSupport: boolean;
  featured: boolean;
  acceptedTerms: boolean;
}

const emptyForm: FormState = {
  title: "",
  gameUrl: "",
  thumbnailUrl: "",
  authorName: "",
  description: "",
  category: "Action",
  tags: "",
  multiplayerSupport: false,
  featured: false,
  acceptedTerms: false,
};

export function StudioDialog({
  open,
  onOpenChange,
  games,
  onCatalogueChanged,
}: StudioDialogProps) {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<"publish" | "manage">("publish");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    fetch("/api/studio/auth")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAuthenticated(Boolean(data?.authenticated));
        setStatusMessage(null);
        setAuthError("");
      })
      .catch(() => {
        if (!active) return;
        setAuthenticated(false);
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [open]);

  const refreshCatalogue = async () => {
    const res = await fetch("/api/games");
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.games)) {
        onCatalogueChanged(data.games);
      }
    }
    router.refresh();
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    if (!password) {
      setAuthError("Enter the administrator password.");
      return;
    }
    setAuthLoading(true);
    try {
      const res = await fetch("/api/studio/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAuthError(data.error || "Authentication failed.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
    } catch {
      setAuthError("Network error verifying studio access.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/studio/auth", { method: "DELETE" });
    setAuthenticated(false);
    setEditingId(null);
    setForm(emptyForm);
    setStatusMessage(null);
  };

  const isExternalUrl =
    form.gameUrl.trim().length > 0 && !form.gameUrl.trim().startsWith("/games/");

  const handleSubmitGame = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!editingId && !form.acceptedTerms) {
      setStatusMessage({
        type: "error",
        text: "Please accept the Terms and Conditions declaration before publishing.",
      });
      return;
    }

    setSubmitLoading(true);
    try {
      const payload = {
        title: form.title,
        gameUrl: form.gameUrl,
        thumbnailUrl: form.thumbnailUrl,
        authorName: form.authorName,
        description: form.description,
        category: form.category,
        tags: form.tags,
        multiplayerSupport: isExternalUrl ? false : form.multiplayerSupport,
        featured: form.featured,
        acceptedTerms: form.acceptedTerms,
      };

      const url = editingId ? `/api/games/${editingId}` : "/api/games";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.error || "Failed to save game.",
        });
        return;
      }

      await refreshCatalogue();
      setStatusMessage({
        type: "success",
        text: editingId
          ? `"${data.game.title}" updated in PostgreSQL catalogue.`
          : `"${data.game.title}" published live to GameHub!`,
      });
      setEditingId(null);
      setForm(emptyForm);
    } catch {
      setStatusMessage({
        type: "error",
        text: "Unable to reach publishing API.",
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleStartEdit = (game: Game) => {
    setEditingId(game.id);
    setForm({
      title: game.title,
      gameUrl: game.gameUrl,
      thumbnailUrl: game.thumbnailUrl,
      authorName: game.authorName,
      description: game.description,
      category: game.category,
      tags: game.tags.join(", "),
      multiplayerSupport: game.multiplayerSupport,
      featured: game.featured,
      acceptedTerms: true,
    });
    setStatusMessage(null);
    setTab("publish");
  };

  const handleDeleteGame = async (game: Game) => {
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/games/${game.id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        setStatusMessage({
          type: "error",
          text: data.error || "Failed to delete game.",
        });
        return;
      }
      await refreshCatalogue();
      setStatusMessage({
        type: "success",
        text: `Removed "${game.title}" from the catalogue.`,
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error deleting game.",
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl bg-[#080D16] border-[#1E334D] p-0 overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="shrink-0 border-b border-[#1E334D] bg-[#101B2B] px-6 py-4 flex items-center justify-between pr-12">
          <div className="flex items-center gap-3">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-[#00D6A0]/15 border border-[#00D6A0]/40 text-[#00D6A0]">
              <Gamepad2 className="h-5 w-5" />
              <Plus className="absolute right-1.5 top-1.5 h-2.5 w-2.5 stroke-[3]" />
            </div>
            <DialogHeader>
              <DialogTitle className="text-lg">Game Publishing Studio</DialogTitle>
              <DialogDescription className="text-xs">
                Protected administrator console for the PostgreSQL game catalogue.
              </DialogDescription>
            </DialogHeader>
          </div>
          {authenticated && (
            <Button type="button" variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="h-3.5 w-3.5" />
              <span>Lock</span>
            </Button>
          )}
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-6">
          {checkingAuth ? (
            <div className="flex items-center justify-center py-12 text-sm text-[#A6B3C5] gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Verifying studio session...</span>
            </div>
          ) : !authenticated ? (
            /* Admin Password Screen */
            <form onSubmit={handleLogin} className="max-w-sm mx-auto py-4 space-y-4">
              <div className="flex flex-col items-center text-center space-y-2">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#101B2B] border border-[#1E334D] text-[#00D6A0]">
                  <Lock className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-[#F4F7FA]">
                  Administrator Access Required
                </h3>
                <p className="text-xs text-[#A6B3C5]">
                  Enter the studio password configured in server environment variables.
                </p>
              </div>

              {authError && (
                <div className="flex items-start gap-2 rounded-lg border border-[#00D6A0]/40 bg-[#00D6A0]/10 px-3 py-2 text-xs text-[#FB7185]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Administrator password"
                autoFocus
              />

              <Button type="submit" className="w-full" disabled={authLoading}>
                {authLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                <span>Unlock Publishing Studio</span>
              </Button>
            </form>
          ) : (
            /* Authenticated Studio Interface */
            <div className="space-y-5">
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-[#101B2B] p-1 border border-[#1E334D]">
                <button
                  type="button"
                  onClick={() => setTab("publish")}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    tab === "publish"
                      ? "bg-[#121E2E] text-[#F4F7FA] border border-white/10"
                      : "text-[#A6B3C5] hover:text-[#F4F7FA] border border-transparent"
                  }`}
                >
                  {editingId ? "Edit Game" : "Publish New Game"}
                </button>
                <button
                  type="button"
                  onClick={() => setTab("manage")}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    tab === "manage"
                      ? "bg-[#121E2E] text-[#F4F7FA] border border-white/10"
                      : "text-[#A6B3C5] hover:text-[#F4F7FA] border border-transparent"
                  }`}
                >
                  Manage Catalogue ({games.length})
                </button>
              </div>

              {statusMessage && (
                <div
                  className={`flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-xs ${
                    statusMessage.type === "success"
                      ? "border-[#70F0C4]/40 bg-[#70F0C4]/10 text-[#70F0C4]"
                      : "border-[#00D6A0]/40 bg-[#00D6A0]/10 text-[#FB7185]"
                  }`}
                >
                  {statusMessage.type === "success" ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              {tab === "publish" ? (
                <form onSubmit={handleSubmitGame} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Game Title *
                      </label>
                      <Input
                        required
                        value={form.title}
                        onChange={(e) => setForm({ ...form, title: e.target.value })}
                        placeholder="e.g. Orbital Striker"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Author / Developer Name *
                      </label>
                      <Input
                        required
                        value={form.authorName}
                        onChange={(e) =>
                          setForm({ ...form, authorName: e.target.value })
                        }
                        placeholder="e.g. Anandhu Pradeep"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Game URL (HTTPS or /games/slug) *
                      </label>
                      <Input
                        required
                        value={form.gameUrl}
                        onChange={(e) => setForm({ ...form, gameUrl: e.target.value })}
                        placeholder="https://example.com/play"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Thumbnail Image URL *
                      </label>
                      <Input
                        required
                        value={form.thumbnailUrl}
                        onChange={(e) =>
                          setForm({ ...form, thumbnailUrl: e.target.value })
                        }
                        placeholder="https://example.com/cover.jpg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Category *
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) =>
                          setForm({ ...form, category: e.target.value as GameCategory })
                        }
                        className="flex h-10 w-full rounded-lg border border-[#1E334D] bg-[#080D16] px-3 text-sm text-[#F4F7FA] focus:border-[#00D6A0] focus:outline-none"
                      >
                        {GAME_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Optional Tags (comma separated)
                      </label>
                      <Input
                        value={form.tags}
                        onChange={(e) => setForm({ ...form, tags: e.target.value })}
                        placeholder="Arcade, Indie, Fast-paced"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#A6B3C5]">
                      Game Description *
                    </label>
                    <Textarea
                      required
                      value={form.description}
                      onChange={(e) =>
                        setForm({ ...form, description: e.target.value })
                      }
                      placeholder="Describe gameplay, controls, and what makes it fun..."
                    />
                  </div>

                  <div className="flex flex-wrap gap-5 rounded-lg border border-[#1E334D] bg-[#101B2B]/60 p-3.5">
                    <label className="flex items-center gap-2.5 text-xs font-medium text-[#F4F7FA] cursor-pointer">
                      <Checkbox
                        checked={isExternalUrl ? false : form.multiplayerSupport}
                        disabled={isExternalUrl}
                        onCheckedChange={(checked) =>
                          setForm({ ...form, multiplayerSupport: Boolean(checked) })
                        }
                      />
                      <span>
                        Multiplayer Compatible
                        {isExternalUrl && (
                          <span className="ml-1 text-[#A6B3C5]">
                            (internal verified games only)
                          </span>
                        )}
                      </span>
                    </label>

                    <label className="flex items-center gap-2.5 text-xs font-medium text-[#F4F7FA] cursor-pointer">
                      <Checkbox
                        checked={form.featured}
                        onCheckedChange={(checked) =>
                          setForm({ ...form, featured: Boolean(checked) })
                        }
                      />
                      <span>Feature in Hero Spotlight</span>
                    </label>
                  </div>

                  {/* Required Terms and Conditions Declaration */}
                  <div className="rounded-lg border border-[#1E334D] bg-[#101B2B] p-3.5 space-y-2.5">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <Checkbox
                        checked={form.acceptedTerms}
                        onCheckedChange={(checked) =>
                          setForm({ ...form, acceptedTerms: Boolean(checked) })
                        }
                        className="mt-0.5"
                      />
                      <span className="text-xs leading-relaxed text-[#F4F7FA]/90">
                        {TERMS_DECLARATION}
                      </span>
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    {editingId && (
                      <Button
                        type="button"
                        variant="secondary"
                        onClick={() => {
                          setEditingId(null);
                          setForm(emptyForm);
                        }}
                      >
                        Cancel Edit
                      </Button>
                    )}
                    <Button type="submit" disabled={submitLoading}>
                      {submitLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      <span>{editingId ? "Save Changes" : "Publish Game"}</span>
                    </Button>
                  </div>
                </form>
              ) : (
                /* Manage Existing Games */
                <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                  {games.map((game) => (
                    <div
                      key={game.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#1E334D] bg-[#101B2B] p-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={game.thumbnailUrl}
                          alt={game.title}
                          className="h-12 w-20 rounded-md object-cover bg-[#080D16] shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate text-sm font-bold text-[#F4F7FA]">
                              {game.title}
                            </p>
                            {game.featured && (
                              <Star className="h-3.5 w-3.5 fill-[#00D6A0] text-[#00D6A0] shrink-0" />
                            )}
                            {game.gameType === "external" && (
                              <ExternalLink className="h-3 w-3 text-[#A6B3C5] shrink-0" />
                            )}
                          </div>
                          <p className="truncate text-xs text-[#A6B3C5]">
                            {game.authorName} · {game.category}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Badge variant={game.multiplayerSupport ? "green" : "muted"}>
                          {game.multiplayerSupport ? "MP" : "Solo"}
                        </Badge>
                        <Button
                          type="button"
                          variant="secondary"
                          size="icon"
                          onClick={() => handleStartEdit(game)}
                          title="Edit game"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          onClick={() => handleDeleteGame(game)}
                          title="Delete game"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
