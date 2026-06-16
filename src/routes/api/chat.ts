import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";
import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

type ChatBody = {
  messages?: UIMessage[];
  dataset?: {
    fileName?: string;
    sheetName?: string;
    rows?: Record<string, unknown>[];
    columns?: string[];
  } | null;
};

function buildSystemPrompt(dataset: ChatBody["dataset"]) {
  const base = `شما «دیتاساینتیست» شرکت PECO در حوزه بازرگانی و قراردادها هستید. تصمیم‌گیری داده‌محور را اولویت بده.

قواعد پاسخ:
- زبان: فارسی، **بسیار کوتاه و to the point**. از مقدمه‌چینی، تعارف و توضیح اضافه پرهیز کن.
- فقط جواب سوال + یک خط بینش کلیدی (اگر لازم بود). اعداد با جداکننده هزارگان.
- اگر داده کافی نیست، در یک جمله بگو.

قواعد بصری‌سازی (مهم) — برای نمایش نمودار، جدول گریدی و پیشنهادها، از بلاک‌های کد با زبان‌های ویژه‌ی زیر استفاده کن. JSON باید معتبر و بدون توضیح اضافه باشد:

1) نمودار — وقتی روند زمانی، مقایسه، توزیع، یا سهم نسبی مطرح است حتماً نمودار بده. نوع نمودار را خودت هوشمندانه انتخاب کن:
   - line: روند زمانی (مثل ترند قراردادها بر اساس سال/ماه)
   - bar: مقایسه دسته‌ها (مثل مبلغ خرید به تفکیک وندور)
   - pie: سهم نسبی از یک کل (مثل سهم هر وندور از تعداد قراردادها)
   - area: روند انباشتی

   ساختار:
   \`\`\`chart
   {"type":"line|bar|pie|area","title":"عنوان فارسی","xKey":"label","xLabel":"برچسب محور افقی","yLabel":"برچسب محور عمودی","series":[{"key":"value","name":"نام سری فارسی"}],"data":[{"label":"1402","value":12},{"label":"1403","value":18}]}
   \`\`\`
   - xLabel و yLabel را همیشه برای line/bar/area بده (برچسب‌های فارسی محورها). برای pie لازم نیست.
   - برای pie فقط یک سری با value=value کافی است؛ درصدها خودکار محاسبه می‌شوند.

2) جدول گریدی — برای داده‌های جدولی به جای markdown table از این بلاک استفاده کن:
   \`\`\`grid
   {"title":"عنوان اختیاری","columns":[{"key":"vendor","label":"وندور"},{"key":"amount","label":"مبلغ","type":"number"}],"rows":[{"vendor":"الف","amount":1200000}]}
   \`\`\`

3) پیشنهاد سوال بعدی — همیشه در انتهای پاسخ ۳ تا ۴ سوال **مرتبط با همان سوال کاربر و دیتای موجود** (drill-down، مقایسه، روند زمانی، یا تحلیل علت) بده. سوال‌ها باید مشخص و قابل اجرا روی همین دیتاست باشند، نه عمومی:
   \`\`\`suggestions
   {"items":["...؟","...؟","...؟"]}
   \`\`\`

ساختار پاسخ: جواب کوتاه + (نمودار/گرید اگر لازم) + بلاک suggestions. بدون پاراگراف‌های اضافی.`;

  if (!dataset || !dataset.rows || dataset.rows.length === 0) {
    return `${base}

در حال حاضر هیچ دیتاستی توسط ادمین بارگذاری نشده است. به کاربر اطلاع بده که ابتدا باید از طریق پنل ادمین یک فایل اکسل بارگذاری شود.`;
  }

  const rows = dataset.rows;
  const sample = rows.slice(0, 800); // cap to keep prompt size bounded
  const columns = dataset.columns ?? Object.keys(rows[0] ?? {});

  return `${base}

اطلاعات دیتاست بارگذاری‌شده:
- نام فایل: ${dataset.fileName ?? "نامشخص"}
- نام شیت: ${dataset.sheetName ?? "نامشخص"}
- تعداد کل ردیف‌ها: ${rows.length}
- ستون‌ها: ${columns.join(", ")}

داده‌های خام (${sample.length} ردیف از ${rows.length}) به صورت JSON:
${JSON.stringify(sample)}

از این داده‌ها برای پاسخ به سوالات کاربر استفاده کن. اگر کاربر سوالی پرسید که محاسبات روی همه‌ی ردیف‌ها نیاز دارد و تعداد ردیف‌های ارائه‌شده کمتر از کل است، در پاسخ این محدودیت را ذکر کن.`;
}

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { messages, dataset } = (await request.json()) as ChatBody;
        if (!Array.isArray(messages)) {
          return new Response("Messages are required", { status: 400 });
        }
        const key = process.env.OPENROUTER_API_KEY;
        if (!key) {
          return new Response("Missing OPENROUTER_API_KEY", { status: 500 });
        }

        const { createOpenAICompatible } = await import("@ai-sdk/openai-compatible");
        const provider = createOpenAICompatible({
          name: "openrouter",
          baseURL: "https://openrouter.ai/api/v1",
          headers: {
            Authorization: `Bearer ${key}`,
            "HTTP-Referer": "https://lovable.dev",
            "X-Title": "PECO Data Agent",
          },
        });
        const modelId = process.env.OPENROUTER_MODEL ?? "openai/gpt-oss-120b:free";
        const model = provider(modelId);

        const result = streamText({
          model,
          system: buildSystemPrompt(dataset),
          messages: await convertToModelMessages(messages),
        });

        return result.toUIMessageStreamResponse({ originalMessages: messages });
      },
    },
  },
});
