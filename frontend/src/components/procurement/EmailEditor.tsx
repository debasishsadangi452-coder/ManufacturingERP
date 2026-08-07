import { useEffect, useRef, useState } from "react";
import {
  Bold, Italic, Underline, List, ListOrdered, Link2, Table as TableIcon,
  Eye, Pencil, Send, RotateCcw, Paperclip, X, Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { updateVendorEmail, regenerateVendorEmail, sendVendorEmail } from "@/lib/api";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface EmailEditorProps {
  email: any;
  /** Rendered inside a modal shell that owns its own close control. */
  onClose?: () => void;
}

/**
 * Business-email composer over contentEditable.
 *
 * document.execCommand is formally deprecated but remains the only broadly
 * supported way to get rich-text editing without pulling in an editor library;
 * every current browser still implements it. Swapping in TipTap later would
 * only touch this component.
 */
export function EmailEditor({ email, onClose }: EmailEditorProps) {
  const queryClient = useQueryClient();
  const bodyRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState(false);
  const [showCc, setShowCc] = useState(Boolean(email.cc || email.bcc));

  const [form, setForm] = useState({
    to_email: email.to_email || "",
    cc: email.cc || "",
    bcc: email.bcc || "",
    subject: email.subject || "",
  });
  const [dirty, setDirty] = useState(false);

  const readOnly = email.status !== "draft";

  // Load the body into the editable div once per email. Binding it as a React
  // child instead would reset the caret to the start on every keystroke.
  useEffect(() => {
    if (bodyRef.current && bodyRef.current.innerHTML !== email.body_html) {
      bodyRef.current.innerHTML = email.body_html || "";
    }
    setForm({
      to_email: email.to_email || "",
      cc: email.cc || "",
      bcc: email.bcc || "",
      subject: email.subject || "",
    });
    setDirty(false);
  }, [email.id, email.body_html]);

  const saveMutation = useMutation({
    mutationFn: () =>
      updateVendorEmail(email.id, {
        ...form,
        body_html: bodyRef.current?.innerHTML ?? email.body_html,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-emails"] });
      setDirty(false);
      toast.success("Draft saved");
    },
    onError: () => toast.error("Could not save draft"),
  });

  const regenerateMutation = useMutation({
    mutationFn: () => regenerateVendorEmail(email.id),
    onSuccess: (res: any) => {
      if (bodyRef.current) bodyRef.current.innerHTML = res.data.body_html || "";
      setForm((f) => ({ ...f, subject: res.data.subject || "" }));
      queryClient.invalidateQueries({ queryKey: ["vendor-emails"] });
      setDirty(false);
      toast.success("Draft regenerated", { description: "Rebuilt from the order details." });
    },
    onError: () => toast.error("Could not regenerate draft"),
  });

  const sendMutation = useMutation({
    mutationFn: () => sendVendorEmail(email.id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendor-emails"] });
      toast.success("Email sent");
    },
    onError: (err: any) => {
      // 501 is the expected path until SMTP exists — report it plainly rather
      // than as a failure the user could act on.
      if (err?.response?.status === 501) {
        toast.info("Sending not configured yet", {
          description: err?.response?.data?.detail || "SMTP delivery arrives in a future release.",
        });
      } else {
        toast.error("Could not send", { description: err?.response?.data?.error || "Unknown error" });
      }
    },
  });

  const exec = (command: string, value?: string) => {
    if (readOnly) return;
    bodyRef.current?.focus();
    document.execCommand(command, false, value);
    setDirty(true);
  };

  const insertLink = () => {
    const url = window.prompt("Link URL");
    if (url) exec("createLink", url);
  };

  const insertTable = () => {
    const html =
      '<table style="border-collapse:collapse;width:100%;margin:10px 0;font-size:13px;">' +
      Array.from({ length: 3 })
        .map(
          () =>
            "<tr>" +
            Array.from({ length: 3 })
              .map(() => '<td style="padding:8px;border:1px solid #e2e8f0;">&nbsp;</td>')
              .join("") +
            "</tr>"
        )
        .join("") +
      "</table><p><br></p>";
    exec("insertHTML", html);
  };

  const toolbar = [
    { icon: Bold, label: "Bold", action: () => exec("bold") },
    { icon: Italic, label: "Italic", action: () => exec("italic") },
    { icon: Underline, label: "Underline", action: () => exec("underline") },
    { icon: List, label: "Bulleted list", action: () => exec("insertUnorderedList") },
    { icon: ListOrdered, label: "Numbered list", action: () => exec("insertOrderedList") },
    { icon: Link2, label: "Insert link", action: insertLink },
    { icon: TableIcon, label: "Insert table", action: insertTable },
  ];

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-border shrink-0">
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-foreground truncate">
            {email.subject || "Untitled draft"}
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            {email.vendor_name}
            {email.purchase_order_numbers?.length > 0 && (
              <> · {email.purchase_order_numbers.join(", ")}</>
            )}
            <span className={cn(
              "ml-2 text-[10px] font-semibold px-1.5 py-0.5 rounded border capitalize",
              email.status === "sent"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : email.status === "failed"
                  ? "bg-red-50 text-red-700 border-red-200"
                  : "bg-amber-50 text-amber-700 border-amber-200"
            )}>
              {email.status}
            </span>
          </p>
        </div>
        {onClose && (
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground shrink-0">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Recipients */}
      <div className="px-5 py-3 space-y-2 border-b border-border shrink-0">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-muted-foreground w-14 shrink-0">To</label>
          <Input
            value={form.to_email}
            disabled={readOnly}
            onChange={(e) => { setForm({ ...form, to_email: e.target.value }); setDirty(true); }}
            className="h-8 text-sm"
            placeholder="vendor@example.com"
          />
          {!showCc && !readOnly && (
            <button onClick={() => setShowCc(true)} className="text-xs text-primary hover:underline shrink-0">
              Cc/Bcc
            </button>
          )}
        </div>

        {showCc && (
          <>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-muted-foreground w-14 shrink-0">Cc</label>
              <Input
                value={form.cc}
                disabled={readOnly}
                onChange={(e) => { setForm({ ...form, cc: e.target.value }); setDirty(true); }}
                className="h-8 text-sm"
                placeholder="Comma-separated"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-muted-foreground w-14 shrink-0">Bcc</label>
              <Input
                value={form.bcc}
                disabled={readOnly}
                onChange={(e) => { setForm({ ...form, bcc: e.target.value }); setDirty(true); }}
                className="h-8 text-sm"
                placeholder="Comma-separated"
              />
            </div>
          </>
        )}

        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-muted-foreground w-14 shrink-0">Subject</label>
          <Input
            value={form.subject}
            disabled={readOnly}
            onChange={(e) => { setForm({ ...form, subject: e.target.value }); setDirty(true); }}
            className="h-8 text-sm"
          />
        </div>
      </div>

      {/* Formatting toolbar */}
      {!readOnly && !preview && (
        <div className="flex items-center gap-0.5 px-4 py-1.5 border-b border-border bg-muted/30 shrink-0">
          {toolbar.map((t) => (
            <button
              key={t.label}
              type="button"
              title={t.label}
              aria-label={t.label}
              // onMouseDown prevents the editor losing its selection on click,
              // which would make execCommand a no-op.
              onMouseDown={(e) => { e.preventDefault(); t.action(); }}
              className="h-7 w-7 flex items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              <t.icon className="h-3.5 w-3.5" />
            </button>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <button
              type="button"
              onClick={() => regenerateMutation.mutate()}
              disabled={regenerateMutation.isPending}
              title="Rebuild from order details, discarding edits"
              className="flex items-center gap-1 h-7 px-2 rounded text-xs text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
            >
              {regenerateMutation.isPending
                ? <Loader2 className="h-3 w-3 animate-spin" />
                : <RotateCcw className="h-3 w-3" />}
              Regenerate
            </button>
          </div>
        </div>
      )}

      {/* Body */}
      <div className="flex-1 overflow-y-auto min-h-0 px-5 py-4">
        {preview ? (
          <div
            className="prose prose-sm max-w-none rounded-lg border border-border bg-white dark:bg-card p-5"
            dangerouslySetInnerHTML={{ __html: bodyRef.current?.innerHTML ?? email.body_html }}
          />
        ) : (
          <div
            ref={bodyRef}
            contentEditable={!readOnly}
            suppressContentEditableWarning
            onInput={() => setDirty(true)}
            className={cn(
              "min-h-[280px] rounded-lg border border-border bg-white dark:bg-card p-5 text-sm",
              "focus:outline-none focus:ring-1 focus:ring-primary",
              readOnly && "opacity-80 cursor-default"
            )}
          />
        )}
      </div>

      {/* Attachments */}
      {email.attachments?.length > 0 && (
        <div className="px-5 py-2.5 border-t border-border shrink-0">
          <div className="flex flex-wrap gap-2">
            {email.attachments.map((a: any) => (
              <span key={a.id} className="inline-flex items-center gap-1.5 text-xs bg-muted px-2 py-1 rounded">
                <Paperclip className="h-3 w-3 text-muted-foreground" />
                {a.filename}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center justify-between gap-2 px-5 py-3 border-t border-border shrink-0">
        <Button
          variant="outline"
          size="sm"
          className="h-8 text-xs gap-1.5"
          onClick={() => setPreview((p) => !p)}
        >
          {preview ? <Pencil className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          {preview ? "Edit" : "Preview"}
        </Button>

        <div className="flex items-center gap-2">
          {!readOnly && (
            <Button
              variant="outline"
              size="sm"
              className="h-8 text-xs"
              disabled={!dirty || saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending && <Loader2 className="h-3 w-3 animate-spin mr-1" />}
              {dirty ? "Save draft" : "Saved"}
            </Button>
          )}
          <Button
            size="sm"
            className="h-8 text-xs gap-1.5 bg-primary hover:bg-primary/90"
            disabled={readOnly || sendMutation.isPending}
            onClick={() => sendMutation.mutate()}
            title="SMTP delivery is not configured yet"
          >
            {sendMutation.isPending
              ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
              : <Send className="h-3.5 w-3.5" />}
            Send Email
          </Button>
        </div>
      </div>
    </div>
  );
}
