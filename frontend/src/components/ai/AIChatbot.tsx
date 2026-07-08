import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MessageSquare,
  X,
  Send,
  Bot,
  User,
  Sparkles,
  Bell,
  Package,
  Minimize2,
  Maximize2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Trash2,
  Paperclip,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAI } from '@/contexts/AIContext';
import { cn } from '@/lib/utils';

export const AIChatbot: React.FC = () => {
  const {
    chatMessages,
    notifications,
    isChatOpen,
    isProcessing,
    toggleChat,
    sendChatMessage,
    executeChatAction,
    clearChat,
    agents,
    activeAgent,
    selectAgent,
    submitVendorPriceForm,
  } = useAI();
  
  const [input, setInput] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [useVoice, setUseVoice] = useState(false);
  const [pendingImage, setPendingImage] = useState<{ base64: string; preview: string } | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  const unreadCount = notifications.filter(n => !n.read).length;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    if (isChatOpen) {
      inputRef.current?.focus();
    }
  }, [isChatOpen]);

  // Handle Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }
  }, []);

  // Handle TTS for new messages
  useEffect(() => {
    if (useVoice && chatMessages.length > 0) {
      const lastMessage = chatMessages[chatMessages.length - 1];
      if (lastMessage.role === 'assistant') {
        const utterance = new SpeechSynthesisUtterance(lastMessage.content);
        window.speechSynthesis.speak(utterance);
      }
    }
  }, [chatMessages, useVoice]);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      recognitionRef.current?.start();
      setIsListening(true);
    }
  };

  const resizeImage = (dataUrl: string, maxWidth = 1024): Promise<string> =>
    new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = dataUrl;
    });

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const raw = ev.target?.result as string;
      const resized = await resizeImage(raw);
      setPendingImage({ base64: resized, preview: resized });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSend = () => {
    if ((!input.trim() && !pendingImage) || isProcessing) return;
    const message = input.trim() || 'I have uploaded a purchase order image. Please extract the details and prepare a sales order for confirmation.';
    sendChatMessage(message, pendingImage?.base64);
    setInput('');
    setPendingImage(null);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Quick actions follow the selected agent's signature questions
  const quickActions = activeAgent
    ? activeAgent.sample_questions.map((q) => ({ label: q, message: q }))
    : [
        { label: 'Check Stock', message: 'Check inventory stock levels' },
        { label: 'Order Materials', message: 'I need to order raw materials' },
        { label: 'Sales Overview', message: 'Show me sales overview' },
        { label: 'Employee Status', message: 'Show employee workforce status' },
      ];

  return (
    <>
      {/* Chat Button */}
      <AnimatePresence>
        {!isChatOpen && (
          <motion.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            className="fixed bottom-6 right-6 z-50"
          >
            <Button
              onClick={toggleChat}
              className="h-14 w-14 rounded-full bg-primary hover:bg-primary/90 shadow-lg shadow-primary/30 relative"
            >
              <Bot className="h-6 w-6" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 h-5 w-5 bg-destructive rounded-full text-xs flex items-center justify-center text-destructive-foreground">
                  {unreadCount}
                </span>
              )}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Chat Window */}
      <AnimatePresence>
        {isChatOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            className={cn(
              "fixed z-50 bg-card border border-border rounded-2xl shadow-2xl overflow-hidden flex flex-col",
              isExpanded 
                ? "bottom-4 right-4 left-4 top-4 md:left-auto md:w-[600px] md:h-[80vh]" 
                : "bottom-6 right-6 w-[400px] max-w-[calc(100vw-1.5rem)] h-[600px] max-h-[calc(100vh-3rem)]"
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 bg-primary/10 border-b border-border">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 shrink-0 rounded-full bg-primary/20 flex items-center justify-center">
                  <Sparkles className="h-5 w-5 text-primary" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-foreground truncate">{activeAgent?.name || 'AI Assistant'}</h3>
                  <p className="text-xs text-muted-foreground truncate">{activeAgent?.outcome || 'Always here to help'}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setUseVoice(!useVoice)}
                  className={cn("h-8 w-8", useVoice ? "text-primary" : "text-muted-foreground")}
                  title="Toggle voice"
                >
                  {useVoice ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={clearChat}
                  className="h-8 w-8 text-muted-foreground hover:text-destructive"
                  title="Clear conversation"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsExpanded(!isExpanded)}
                  className="h-8 w-8"
                >
                  {isExpanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleChat}
                  className="h-8 w-8"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* AI Team switcher */}
            {agents.length > 0 && (
              <div className="flex gap-1.5 px-3 py-2 border-b border-border overflow-x-auto scrollbar-hide shrink-0">
                {agents.map((agent) => (
                  <button
                    key={agent.slug}
                    onClick={() => selectAgent(agent.slug)}
                    title={agent.outcome}
                    className={cn(
                      "shrink-0 text-xs px-2.5 py-1 rounded-full border transition-colors whitespace-nowrap",
                      activeAgent?.slug === agent.slug
                        ? "bg-primary text-primary-foreground border-primary"
                        : "bg-secondary/50 text-muted-foreground border-border hover:text-foreground hover:bg-secondary"
                    )}
                  >
                    {agent.name.replace(/^AI /, '')}
                  </button>
                ))}
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {chatMessages.map((message) => (
                <motion.div
                  key={message.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex gap-3",
                    message.role === 'user' ? "flex-row-reverse" : ""
                  )}
                >
                  <div className={cn(
                    "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
                    message.role === 'user' ? "bg-primary" : "bg-secondary"
                  )}>
                    {message.role === 'user' ? (
                      <User className="h-4 w-4 text-primary-foreground" />
                    ) : (
                      <Bot className="h-4 w-4 text-foreground" />
                    )}
                  </div>
                  <div className={cn(
                    "max-w-[80%] rounded-2xl px-4 py-2",
                    message.role === 'user' 
                      ? "bg-primary text-primary-foreground" 
                      : "bg-secondary text-foreground"
                  )}>
                    {message.imageUrl && (
                    <img
                      src={message.imageUrl}
                      alt="Uploaded PO"
                      className="mb-2 rounded-lg max-h-40 w-full object-contain bg-black/10"
                    />
                  )}
                  <div className="text-sm whitespace-pre-wrap leading-relaxed">
                      {message.content.split('\n').map((line, i) => {
                        // Render bullet lines
                        const isBullet = /^(\s*[-*•]\s)/.test(line);
                        const stripped = isBullet ? line.replace(/^\s*[-*•]\s/, '') : line;
                        // Inline bold: split by **
                        const parts = stripped.split(/\*\*(.*?)\*\*/g);
                        const rendered = parts.map((part, j) =>
                          j % 2 === 1 ? <strong key={j} className="font-semibold">{part}</strong> : part
                        );
                        return (
                          <div key={i} className={isBullet ? "flex gap-1.5 mt-0.5" : (line === '' ? 'mt-1' : '')}>
                            {isBullet && <span className="text-primary mt-0.5 shrink-0">•</span>}
                            <span>{rendered}</span>
                          </div>
                        );
                      })}
                    </div>
                    
                    {/* Action Buttons */}
                    {message.actions && message.actions.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {message.actions.map((action, idx) => (
                          <Button
                            key={idx}
                            size="sm"
                            variant="outline"
                            onClick={() => executeChatAction(action.action, action.data)}
                            className="text-xs h-7 bg-background/50 hover:bg-background"
                          >
                            {action.label}
                          </Button>
                        ))}
                      </div>
                    )}

                    {/* Inline vendor + coupon price form */}
                    {message.form?.kind === "vendor_price" && (
                      <VendorPriceForm form={message.form} onSubmit={submitVendorPriceForm} />
                    )}
                  </div>
                </motion.div>
              ))}
              
              {isProcessing && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex gap-3"
                >
                  <div className="h-8 w-8 rounded-full bg-secondary flex items-center justify-center">
                    <Bot className="h-4 w-4 text-foreground" />
                  </div>
                  <div className="bg-secondary rounded-2xl px-4 py-3">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                      <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                      <span className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                    </div>
                  </div>
                </motion.div>
              )}
              
              <div ref={messagesEndRef} />
            </div>

            {/* Quick Actions */}
            {chatMessages.length <= 2 && (
              <div className="px-4 pb-2">
                <div className="flex flex-wrap gap-2">
                  {quickActions.map((action, idx) => (
                    <Button
                      key={idx}
                      variant="outline"
                      size="sm"
                      onClick={() => sendChatMessage(action.message)}
                      className="text-xs"
                    >
                      {action.label}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            {/* Input */}
            <div className="p-4 border-t border-border bg-background/50">
              {/* Image preview strip */}
              {pendingImage && (
                <div className="mb-2 flex items-center gap-2">
                  <div className="relative inline-block">
                    <img
                      src={pendingImage.preview}
                      alt="PO preview"
                      className="h-16 w-16 rounded-lg object-cover border border-border"
                    />
                    <button
                      type="button"
                      onClick={() => setPendingImage(null)}
                      className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center leading-none"
                    >
                      ×
                    </button>
                  </div>
                  <span className="text-xs text-muted-foreground">Purchase order image ready to send</span>
                </div>
              )}
              <div className="flex gap-2">
                {/* Hidden file input */}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  aria-label="Upload purchase order image"
                  className="hidden"
                  onChange={handleImageSelect}
                />
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder={pendingImage ? 'Add a note or just hit send…' : 'Ask me anything…'}
                  className="flex-1 bg-secondary/50 border border-border rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                  disabled={isProcessing}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => fileInputRef.current?.click()}
                  className={cn(
                    "rounded-xl",
                    pendingImage ? "text-primary bg-primary/10" : "text-muted-foreground hover:bg-secondary"
                  )}
                  disabled={isProcessing}
                  title="Upload purchase order image"
                >
                  <Paperclip className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={toggleListening}
                  className={cn(
                    "rounded-xl",
                    isListening ? "text-destructive animate-pulse bg-destructive/10" : "text-muted-foreground hover:bg-secondary"
                  )}
                  disabled={isProcessing}
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </Button>
                <Button
                  onClick={handleSend}
                  disabled={(!input.trim() && !pendingImage) || isProcessing}
                  className="rounded-xl"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

// Inline "add vendor & coupon price" form shown when procurement has no price
// on file. Submitting saves the price and places the order in one deterministic
// step (no LLM), then appends the PO template to the chat.
const VendorPriceForm: React.FC<{
  form: { item: string; unit?: string; quantity: number };
  onSubmit: (p: { vendor_name: string; item: string; unit_price: number; quantity: number; lead_time_days?: number }) => Promise<void>;
}> = ({ form, onSubmit }) => {
  const [vendor, setVendor] = useState("");
  const [price, setPrice] = useState("");
  const [lead, setLead] = useState("7");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async () => {
    if (!vendor.trim() || !(parseFloat(price) > 0)) return;
    setBusy(true);
    await onSubmit({
      vendor_name: vendor.trim(),
      item: form.item,
      unit_price: parseFloat(price),
      quantity: form.quantity,
      lead_time_days: parseInt(lead) || 7,
    });
    setBusy(false);
    setDone(true);
  };

  if (done) return null;

  return (
    <div className="mt-3 rounded-xl border border-border bg-background/60 p-3 space-y-2">
      <p className="text-xs font-semibold text-foreground">
        Add vendor &amp; coupon price for {form.item}
      </p>
      <input
        className="w-full h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
        placeholder="Vendor name"
        value={vendor}
        onChange={(e) => setVendor(e.target.value)}
      />
      <div className="flex gap-2">
        <input
          type="number" min="0" step="0.01"
          className="flex-1 h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
          placeholder={`Coupon price / ${form.unit || "unit"}`}
          value={price}
          onChange={(e) => setPrice(e.target.value)}
        />
        <input
          type="number" min="1"
          className="w-20 h-8 rounded-md border border-border bg-background px-2 text-xs text-foreground"
          placeholder="Lead days"
          value={lead}
          onChange={(e) => setLead(e.target.value)}
        />
      </div>
      <Button
        size="sm"
        className="w-full h-8 text-xs bg-primary hover:bg-primary/90 text-white"
        disabled={busy || !vendor.trim() || !(parseFloat(price) > 0)}
        onClick={submit}
      >
        {busy ? "Placing order…" : `Save price & order ${form.quantity} ${form.unit || ""}`.trim()}
      </Button>
    </div>
  );
};
