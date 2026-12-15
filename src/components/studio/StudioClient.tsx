"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Plus,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  LogOut,
  ExternalLink,
  Star,
  Image as ImageIcon,
} from "lucide-react";
import { GAME_CATEGORIES, Game, GameCategory, GameType } from "@/data/games";
import { PageShell } from "@/components/layout/PageShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";

const TERMS_DECLARATION =
  "I confirm that I have the right to submit this game to GameHub. I take responsibility for the game's content, functionality, intellectual property rights, third-party assets and external services. I understand that GameHub may remove the game if it violates platform policies or applicable laws.";

interface FormState {
  title: string;
  gameUrl: string;
  thumbnailUrl: string;
  authorName: string;
  description: string;
  category: GameCategory;
  tags: string;
  gameType: GameType;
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
  gameType: "external",
  multiplayerSupport: false,
  featured: false,
  acceptedTerms: false,
};

export function StudioClient({ initialGames }: { initialGames: Game[] }) {
  const router = useRouter();
  const [games, setGames] = useState<Game[]>(initialGames);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [password, setPassword] = useState("");
  const [authError, setAuthError] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/studio/auth")
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        setAuthenticated(Boolean(data?.authenticated));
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
  }, []);

  const refreshCatalogue = async () => {
    const res = await fetch("/api/games");
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.games)) {
        setGames(data.games);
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
        setAuthError(data.error || "Incorrect studio password.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
    } catch {
      setAuthError("Unable to verify studio password.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/studio/auth", { method: "DELETE" });
    setAuthenticated(false);
    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmitGame = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!editingId && !form.acceptedTerms) {
      setStatusMessage({
        type: "error",
        text: "Accept the Terms and Conditions declaration before publishing.",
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
        multiplayerSupport:
          form.gameType === "external" ? false : form.multiplayerSupport,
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
          text: data.error || "Failed to publish game.",
        });
        return;
      }

      await refreshCatalogue();
      setStatusMessage({
        type: "success",
        text: editingId
          ? `"${data.game.title}" updated in PostgreSQL.`
          : `"${data.game.title}" published live to GAMEHUB.`,
      });
      setEditingId(null);
      setForm(emptyForm);
      setShowForm(false);
    } catch {
      setStatusMessage({
        type: "error",
        text: "Network error communicating with publishing API.",
      });
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (game: Game) => {
    setEditingId(game.id);
    setForm({
      title: game.title,
      gameUrl: game.gameUrl,
      thumbnailUrl: game.thumbnailUrl,
      authorName: game.authorName,
      description: game.description,
      category: game.category,
      tags: game.tags.join(", "),
      gameType: game.gameType,
      multiplayerSupport: game.multiplayerSupport,
      featured: game.featured,
      acceptedTerms: true,
    });
    setStatusMessage(null);
    setShowForm(true);
  };

  const handleDelete = async (game: Game) => {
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
    <PageShell games={games}>
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {checkingAuth ? (
          <div className="flex items-center justify-center py-24 text-sm text-[#A6B3C5] gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#00D6A0]" />
            <span>Checking studio session...</span>
          </div>
        ) : !authenticated ? (
          /* Centered Password Screen */
          <div className="mx-auto max-w-md py-12">
            <div className="rounded-[22px] border border-white/12 bg-[#101B2B]/90 p-8 shadow-2xl shadow-black/60 backdrop-blur-xl space-y-6">
              <div className="flex flex-col items-center text-center space-y-2.5">
                <div className="flex h-12 w-12 items-center justify-center rounded-[14px] border border-[#00D6A0]/35 bg-[#00D6A0]/12 text-[#00D6A0]">
                  <Lock className="h-5 w-5" />
                </div>
                <h1 className="font-heading text-2xl font-bold text-[#F4F7FA]">
                  Publishing Studio
                </h1>
                <p className="text-xs text-[#A6B3C5]">
                  Enter the administrator password to manage the GameHub catalogue.
                </p>
              </div>

              {authError && (
                <div className="flex items-start gap-2 rounded-[12px] border border-[#FB7185]/40 bg-[#FB7185]/12 px-3.5 py-2.5 text-xs text-[#FB7185]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Administrator password"
                  autoFocus
                />
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={authLoading}
                >
                  {authLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4" />
                  )}
                  <span>Enter Studio</span>
                </Button>
              </form>
            </div>
          </div>
        ) : (
          /* Authenticated Publishing Studio */
          <div className="space-y-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="font-heading text-2xl sm:text-3xl font-extrabold tracking-tight text-[#F4F7FA]">
                  Game Publishing Studio
                </h1>
                <p className="text-sm text-[#A6B3C5]">
                  Publish internal or external HTTPS games directly to PostgreSQL.
                </p>
              </div>

              <div className="flex items-center gap-2.5">
                {!showForm && (
                  <Button
                    onClick={() => {
                      setEditingId(null);
                      setForm(emptyForm);
                      setStatusMessage(null);
                      setShowForm(true);
                    }}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Add New Game</span>
                  </Button>
                )}
                <Button variant="secondary" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  <span>Lock Studio</span>
                </Button>
              </div>
            </div>

            {statusMessage && (
              <div
                className={`flex items-start gap-2.5 rounded-[14px] border px-4 py-3 text-xs sm:text-sm ${
                  statusMessage.type === "success"
                    ? "border-[#00D6A0]/40 bg-[#00D6A0]/12 text-[#00D6A0]"
                    : "border-[#FB7185]/40 bg-[#FB7185]/12 text-[#FB7185]"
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

            {showForm ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <form
                  onSubmit={handleSubmitGame}
                  className="lg:col-span-2 rounded-[20px] border border-white/10 bg-[#101B2B]/90 p-6 space-y-4 backdrop-blur-md"
                >
                  <h2 className="font-heading text-lg font-bold text-[#F4F7FA]">
                    {editingId ? "Edit Published Game" : "Add New Game"}
                  </h2>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                        Developer / Author Name *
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

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Game Type *
                      </label>
                      <select
                        value={form.gameType}
                        onChange={(e) =>
                          setForm({ ...form, gameType: e.target.value as GameType })
                        }
                        className="flex h-11 w-full rounded-[12px] border border-white/12 bg-[#080D16]/85 px-3 text-sm text-[#F4F7FA] focus:border-[#00D6A0] focus:outline-none"
                      >
                        <option value="external">External (HTTPS URL)</option>
                        <option value="internal">Internal (/games/slug)</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        Category *
                      </label>
                      <select
                        value={form.category}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            category: e.target.value as GameCategory,
                          })
                        }
                        className="flex h-11 w-full rounded-[12px] border border-white/12 bg-[#080D16]/85 px-3 text-sm text-[#F4F7FA] focus:border-[#00D6A0] focus:outline-none"
                      >
                        {GAME_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-[#A6B3C5]">
                        {form.gameType === "external"
                          ? "External Game URL (HTTPS) *"
                          : "Internal Route (/games/slug) *"}
                      </label>
                      <Input
                        required
                        value={form.gameUrl}
                        onChange={(e) => setForm({ ...form, gameUrl: e.target.value })}
                        placeholder={
                          form.gameType === "external"
                            ? "https://example.com/play"
                            : "/games/my-game"
                        }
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

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-[#A6B3C5]">
                      Tags (comma separated)
                    </label>
                    <Input
                      value={form.tags}
                      onChange={(e) => setForm({ ...form, tags: e.target.value })}
                      placeholder="Indie, Arcade, Tactical"
                    />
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
                      placeholder="Describe gameplay, controls, and features..."
                    />
                  </div>

                  <div className="flex flex-wrap gap-5 rounded-[14px] border border-white/10 bg-[#0D1523] p-3.5">
                    <label className="flex items-center gap-2.5 text-xs font-medium text-[#F4F7FA] cursor-pointer">
                      <Checkbox
                        checked={
                          form.gameType === "external"
                            ? false
                            : form.multiplayerSupport
                        }
                        disabled={form.gameType === "external"}
                        onCheckedChange={(checked) =>
                          setForm({
                            ...form,
                            multiplayerSupport: Boolean(checked),
                          })
                        }
                      />
                      <span>
                        Multiplayer Compatible{" "}
                        {form.gameType === "external" && "(Internal verified only)"}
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

                  <div className="rounded-[14px] border border-white/10 bg-[#0D1523] p-4">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <Checkbox
                        checked={form.acceptedTerms}
                        onCheckedChange={(checked) =>
                          setForm({ ...form, acceptedTerms: Boolean(checked) })
                        }
                        className="mt-0.5"
                      />
                      <span className="text-xs leading-relaxed text-[#A6B3C5]">
                        {TERMS_DECLARATION}
                      </span>
                    </label>
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        setShowForm(false);
                        setEditingId(null);
                        setForm(emptyForm);
                      }}
                    >
                      Cancel
                    </Button>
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

                {/* Live Thumbnail Preview Card */}
                <div className="rounded-[20px] border border-white/10 bg-[#101B2B]/90 p-5 space-y-4 h-fit">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                    Live Card Preview
                  </p>
                  <div className="overflow-hidden rounded-[16px] border border-white/10 bg-[#0D1523]">
                    <div className="aspect-video w-full bg-[#080D16] flex items-center justify-center overflow-hidden">
                      {form.thumbnailUrl.trim() ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={form.thumbnailUrl}
                          alt="Thumbnail preview"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-[#718096]">
                          <ImageIcon className="h-6 w-6" />
                          <span className="text-[11px]">Thumbnail preview</span>
                        </div>
                      )}
                    </div>
                    <div className="p-4 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <Badge variant="violet">{form.category}</Badge>
                        {form.gameType === "external" && (
                          <Badge variant="muted">External</Badge>
                        )}
                      </div>
                      <p className="font-heading text-sm font-bold text-[#F4F7FA] truncate pt-1">
                        {form.title || "Game Title"}
                      </p>
                      <p className="text-xs text-[#A6B3C5]">
                        by {form.authorName || "Developer Name"}
                      </p>
                      <p className="text-xs text-[#718096] line-clamp-2 pt-1">
                        {form.description || "Short description appears here."}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              /* Published Games List */
              <div className="space-y-3">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[#A6B3C5]">
                  Published Games ({games.length})
                </h2>

                {games.length === 0 ? (
                  <div className="rounded-[18px] border border-dashed border-white/12 bg-[#101B2B]/50 p-10 text-center text-xs text-[#A6B3C5]">
                    No games published yet. Click &ldquo;Add New Game&rdquo; to publish your first title.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {games.map((game) => (
                      <div
                        key={game.id}
                        className="flex items-center justify-between gap-3 rounded-[16px] border border-white/10 bg-[#101B2B]/90 p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={game.thumbnailUrl}
                            alt={game.title}
                            className="h-14 w-24 rounded-[10px] object-cover bg-[#080D16] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="truncate font-heading text-sm font-bold text-[#F4F7FA]">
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
                          <Button
                            type="button"
                            variant="secondary"
                            size="icon"
                            onClick={() => handleEdit(game)}
                            title="Edit game"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            onClick={() => handleDelete(game)}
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
        )}
      </main>
    </PageShell>
  );
}
