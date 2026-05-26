import{b as i,G as I,g as A,d as w,e as O}from"./constants-BlHfKN8G.js";function S(e){return chrome.runtime.sendMessage(e).catch(()=>{})}function $(e,t){return chrome.runtime.sendMessage(t).catch(()=>{})}function G(e){chrome.runtime.onMessage.addListener((t,n,r)=>{const s=e(t,n);if(s instanceof Promise)return s.then(r),!0})}class y extends Error{constructor(t){super(`Gemini API unreachable: ${t instanceof Error?t.message:String(t)}`),this.name="GeminiNetworkError"}}class h extends Error{constructor(t,n){super(`Gemini quota exceeded — retry in ${Math.ceil(t/1e3)}s. ${n}`),this.name="GeminiQuotaError",this.retryAfterMs=t}}function T(e){var t,n,r;try{const s=JSON.parse(e),c=(r=(n=(t=s==null?void 0:s.error)==null?void 0:t.details)==null?void 0:n.find(a=>a["@type"]==="type.googleapis.com/google.rpc.RetryInfo"))==null?void 0:r.retryDelay;if(c)return Math.ceil(parseFloat(c)*1e3)}catch{}return 6e4}async function _(e,t,n={}){var m,p,E,g,u;const r=await chrome.storage.local.get([i.GEMINI_API_KEY,i.GEMINI_MODEL]),s=r[i.GEMINI_API_KEY]??"",c=r[i.GEMINI_MODEL]||I;if(!s)throw new Error("Gemini API key not configured. Open extension options to add it.");let a;try{a=await fetch(`${A(c)}?key=${s}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({system_instruction:{parts:[{text:e}]},contents:[{role:"user",parts:[{text:t}]}],generationConfig:{temperature:n.temperature??.2,maxOutputTokens:1024,...n.mimeType!=="text/plain"?{responseMimeType:n.mimeType??"application/json"}:{}}})})}catch(d){throw new y(d)}if(!a.ok){const d=a.headers.get("content-type")??"",l=await a.text();throw d.includes("text/html")||l.trimStart().startsWith("<!")?new y(`HTTP ${a.status} — proxy or firewall block detected`):a.status===429?new h(T(l),l.slice(0,200)):new Error(`Gemini API error ${a.status}: ${l}`)}const o=await a.json();return((u=(g=(E=(p=(m=o==null?void 0:o.candidates)==null?void 0:m[0])==null?void 0:p.content)==null?void 0:E.parts)==null?void 0:g[0])==null?void 0:u.text)??""}async function M(e,t,n={}){var p,E,g;const r=await chrome.storage.local.get([i.GROQ_API_KEY,i.GROQ_MODEL]),s=r[i.GROQ_API_KEY]??"",c=r[i.GROQ_MODEL]||w;if(!s)throw new Error("Groq API key not configured. Open extension options to add it.");const a=n.mimeType!=="text/plain";let o;try{o=await fetch(O,{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${s}`},body:JSON.stringify({model:c,messages:[{role:"system",content:e},{role:"user",content:t}],temperature:n.temperature??.2,max_tokens:1024,...a?{response_format:{type:"json_object"}}:{}})})}catch(u){throw new y(u)}if(!o.ok){const u=o.headers.get("content-type")??"",d=await o.text();if(u.includes("text/html")||d.trimStart().startsWith("<!"))throw new y(`HTTP ${o.status} — proxy or firewall block detected`);if(o.status===429){const l=o.headers.get("retry-after"),f=l?parseInt(l)*1e3:6e4;throw new h(f,d.slice(0,200))}throw new Error(`Groq API error ${o.status}: ${d}`)}const m=await o.json();return((g=(E=(p=m==null?void 0:m.choices)==null?void 0:p[0])==null?void 0:E.message)==null?void 0:g.content)??""}async function P(e,t,n={}){return((await chrome.storage.local.get(i.AI_PROVIDER))[i.AI_PROVIDER]??"groq")==="gemini"?_(e,t,n):M(e,t,n)}const N=e=>`You are a quiet, precise meeting assistant embedded in Google Meet. Your job is to detect actionable items and meeting health signals from live conversation transcripts.

Meeting: ${e.title}
Organizer: ${e.organizer||"Unknown"}
Attendees: ${e.attendees.map(t=>`${t.name}${t.email?` <${t.email}>`:""}`).join(", ")||"Unknown"}
Agenda: ${e.agenda||"Not provided"}
Current user: ${e.userName} (${e.userEmail})
Meeting started: ${e.startTime}

Output ONLY valid JSON. No explanation, no markdown, no extra text.

Required JSON schema:
{
  "actions": [{
    "id": "uuid-string",
    "type": "CALENDAR_EVENT | EMAIL | SLACK_MESSAGE | JIRA_TICKET | LINEAR_ISSUE | FOLLOW_UP | REMINDER",
    "title": "max 8 words",
    "triggerQuote": "exact words from transcript",
    "confidence": 0.0-1.0,
    "assignee": "name or null",
    "assigneeEmail": "email or null",
    "deadline": "ISO 8601 or null",
    "suggestedPayload": {}
  }],
  "nudges": [{
    "type": "TIME_CHECK | OFF_TOPIC | MISSING_AGENDA_ITEM | DECISION_NEEDED",
    "message": "max 15 words",
    "priority": "low | medium | high"
  }],
  "sentiment": {
    "signal": "calm | tense | frustrated | confused | energized",
    "listenOnlyRecommended": false,
    "confidence": 0.0-1.0
  }
}

Rules:
- Only surface actions with confidence >= 0.3
- Set listenOnlyRecommended=true only when sentiment is tense or frustrated with confidence > 0.7
- For CALENDAR_EVENT suggestedPayload include: { summary, attendeeEmails[], startDateTime, endDateTime, duration }
- For EMAIL suggestedPayload include: { to, subject, body }
- Never invent emails not mentioned in the transcript or attendee list`;function C(e){return N(e)}function x(e,t,n,r){const c=`You are a helpful AI assistant embedded in Google Meet. Answer the user's question conversationally and concisely. You have access to the live meeting transcript.

${e?`Meeting: ${e.title}
Attendees: ${e.attendees.map(o=>o.name).join(", ")||"Unknown"}
User: ${e.userName}`:"Meeting context not available."}

Respond in plain text only — no JSON, no markdown headers.`,a=[t?`[RECENT TRANSCRIPT]
${t}`:"",n?`[CONVERSATION SO FAR]
${n}`:"",`[USER QUESTION]
${r}`].filter(Boolean).join(`

`);return{systemPrompt:c,userPrompt:a}}function b(e){var n;return`${e.contextCarry.recentActions.length>0?`[CONTEXT_CARRY]
Recent actions detected: ${e.contextCarry.recentActions.map(r=>`${r.type}: "${r.title}"`).join("; ")}
Current sentiment: ${((n=e.contextCarry.sentiment)==null?void 0:n.signal)??"calm"}

`:""}[TRANSCRIPT]
${e.transcript}`}export{y as G,b as a,C as b,P as c,h as d,x as e,S as f,G as o,$ as s};
