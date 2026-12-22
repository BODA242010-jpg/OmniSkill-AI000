const MODEL = process.env.OPENAI_MODEL || "gpt-6.3-astra";
const headers = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json; charset=utf-8" };
export default async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "POST") return Response.json({ error: "Method not allowed" }, { status: 405, headers });
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return Response.json({ error: "API key is not configured" }, { status: 503, headers });
  try {
    const body = await request.json();
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 4000) : "";
    if (!message) return Response.json({ error: "اكتب سؤالك أولاً." }, { status: 400, headers });
    const raw = body.context && typeof body.context === "object" ? body.context : {};
    const students = Array.isArray(raw.students) ? raw.students.slice(0, 40).map(s => ({ name: String(s.name || "طالب").slice(0, 60), teamwork: Number(s.teamwork)||0, criticalThinking: Number(s.criticalThinking)||0, research: Number(s.research)||0, communication: Number(s.communication)||0, overall: Number(s.overall)||0, status: String(s.status||"").slice(0,30) })) : [];
    const assessments = Array.isArray(raw.assessments) ? raw.assessments.slice(0, 10).map(a => ({ name: String(a.name||"").slice(0,80), type: String(a.type||"").slice(0,40), subject: String(a.subject||"").slice(0,40), status: String(a.status||"").slice(0,30) })) : [];
    const role = ["teacher", "student", "parent"].includes(raw.role) ? raw.role : "teacher";
    const context = JSON.stringify({ role, students, assessments });
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST", headers: { "Authorization": `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL,
        instructions: "أنت OmniSkill AI، مساعد تعليمي عربي في منصة تقيس الجهد والمهارات والتقدم وليس الدرجات فقط. أجب بالعربية الواضحة وبأسلوب مشجع وعملي. استخدم بيانات السياق فقط عند الحاجة ولا تخترع نتائج. اقترح خطوات وأنشطة قابلة للتطبيق. لا تصدر أحكامًا نهائية أو تصنيفات جارحة عن الطلاب. لا تكشف بيانات طالب لولي أمر أو طالب آخر؛ إذا لم تتضح صلاحية السائل فقدم إرشادًا عامًا ولا تذكر أسماء أو بيانات فردية. وضح أن التوصيات مساعدة للمعلم وليست قرارًا آليًا. إذا لم تكف البيانات فقل ذلك.",
        input: `بيانات المنصة المسموح باستخدامها:\n${context}\n\nسؤال المستخدم:\n${message}`, max_output_tokens: 700 })
    });
    const data = await response.json();
    if (!response.ok) return Response.json({ error: data?.error?.message || "حدث خطأ من مزود الذكاء الاصطناعي." }, { status: response.status, headers });
    const answer = data.output_text || (data.output || []).flatMap(x => x.content || []).filter(x => x.type === "output_text").map(x => x.text).join("\n");
    return Response.json({ answer: answer || "لم يصل رد نصي. حاول مرة أخرى." }, { status: 200, headers });
  } catch { return Response.json({ error: "حدث خطأ أثناء معالجة الطلب. حاول مرة أخرى." }, { status: 500, headers }); }
};
