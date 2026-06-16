import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import { useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import {
  ChartBlock,
  GridBlock,
  SuggestionsBlock,
  parseAssistantText,
} from "@/components/chat-blocks";
import { loadDataset, type Dataset } from "@/lib/dataset-store";
import { BarChart3, FileSpreadsheet } from "lucide-react";

const SUGGESTIONS = [
  "ترند تعداد قراردادها به تفکیک سال را روی نمودار لاین نشان بده",
  "سهم هر وندور از کل قراردادها را روی پای چارت بده",
  "۵ وندور برتر بر اساس مجموع مبلغ خرید را به صورت گرید بده",
  "میانگین مبلغ سفارشات ماه گذشته چقدر بوده؟",
];

export function ChatWindow() {
  const [dataset, setDataset] = useState<Dataset | null>(null);
  const datasetRef = useRef<Dataset | null>(null);

  useEffect(() => {
    const sync = () => {
      const d = loadDataset();
      setDataset(d);
      datasetRef.current = d;
    };
    sync();
    window.addEventListener("dataset-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("dataset-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: {
            messages,
            dataset: datasetRef.current,
            ...(body ?? {}),
          },
        }),
      }),
    [],
  );

  const { messages, sendMessage, status, error } = useChat({
    transport,
  });

  const handleSubmit = async (msg: { text: string }) => {
    if (!msg.text.trim()) return;
    await sendMessage({ text: msg.text.trim() });
  };

  const isLoading = status === "submitted" || status === "streaming";

  return (
    <div className="flex h-full flex-col">
      <Conversation className="flex-1">
        <ConversationContent>
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<BarChart3 className="size-10 text-primary" />}
              title="آماده تحلیل دیتاست شما هستم"
              description={
                dataset
                  ? `دیتاست «${dataset.fileName}» با ${dataset.rows.length.toLocaleString("fa-IR")} ردیف بارگذاری شده. سوال خود را بپرسید.`
                  : "هنوز دیتاستی بارگذاری نشده. از پنل ادمین فایل اکسل را آپلود کنید."
              }
            >
              {dataset && (
                <div className="mt-4 grid w-full max-w-xl gap-2 sm:grid-cols-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => sendMessage({ text: s })}
                      className="rounded-lg border bg-card px-3 py-2.5 text-right text-sm text-card-foreground transition-colors hover:border-primary hover:bg-accent/40"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </ConversationEmptyState>
          ) : (
            messages.map((m) => {
              const text = m.parts
                .map((p) => (p.type === "text" ? p.text : ""))
                .join("");
              if (m.role === "assistant") {
                const segs = parseAssistantText(text || "");
                return (
                  <Message key={m.id} from={m.role}>
                    <div className="w-full space-y-1">
                      {segs.map((seg, i) => {
                        if (seg.kind === "text") {
                          if (!seg.text.trim()) return null;
                          return (
                            <div
                              key={i}
                              className="prose prose-sm max-w-none rtl:text-right [&_table]:my-3 [&_table]:border [&_th]:border [&_th]:bg-muted [&_th]:px-2 [&_th]:py-1 [&_td]:border [&_td]:px-2 [&_td]:py-1"
                            >
                              <ReactMarkdown>{seg.text}</ReactMarkdown>
                            </div>
                          );
                        }
                        if (seg.kind === "chart")
                          return <ChartBlock key={i} spec={seg.spec} />;
                        if (seg.kind === "grid")
                          return <GridBlock key={i} spec={seg.spec} />;
                        return (
                          <SuggestionsBlock
                            key={i}
                            items={seg.items}
                            onPick={(s) => sendMessage({ text: s })}
                          />
                        );
                      })}
                      {!text && <span className="text-muted-foreground">...</span>}
                    </div>
                  </Message>
                );
              }
              return (
                <Message key={m.id} from={m.role}>
                  <MessageContent>{text}</MessageContent>
                </Message>
              );
            })
          )}
          {status === "submitted" && (
            <div className="px-2 py-1">
              <Shimmer>در حال تحلیل...</Shimmer>
            </div>
          )}
          {error && (
            <div className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              خطا در دریافت پاسخ: {error.message}
            </div>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t bg-card/50 px-4 py-3">
        {dataset ? (
          <div className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
            <FileSpreadsheet className="size-3.5" />
            <span>
              {dataset.fileName} — {dataset.rows.length.toLocaleString("fa-IR")} ردیف
            </span>
          </div>
        ) : (
          <div className="mb-2 rounded-md border border-dashed bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            هیچ دیتاستی فعال نیست. برای بارگذاری اکسل به پنل ادمین مراجعه کنید.
          </div>
        )}
        <PromptInput onSubmit={handleSubmit}>
          <PromptInputTextarea
            placeholder="سوال خود را در مورد دیتاست بپرسید..."
            disabled={isLoading}
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit status={status} disabled={isLoading} />
          </PromptInputFooter>
        </PromptInput>
      </div>
    </div>
  );
}
