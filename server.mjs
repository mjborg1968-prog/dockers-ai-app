import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT || 3000);
const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY || '';
const ANTHROPIC_MODEL = process.env.ANTHROPIC_MODEL || 'claude-sonnet-4-6';
const MOCK_AI = process.env.MOCK_AI !== 'false';

const SOURCES = ['AFL.com.au','Fremantle FC','The West Australian','ABC Sport','Fox Footy','ESPN Australia','7NEWS Sport','Zero Hanger','The Roar','9NEWS Sport'];
const SOURCE_URLS = {
  'AFL.com.au':'https://www.afl.com.au/news?q=fremantle+dockers',
  'Fremantle FC':'https://www.fremantlefc.com.au/news',
  'The West Australian':'https://thewest.com.au/sport/afl/fremantle',
  'ABC Sport':'https://www.abc.net.au/sport/afl/teams/fremantle',
  'Fox Footy':'https://www.foxsports.com.au/afl/fremantle-dockers/news',
  'ESPN Australia':'https://www.espn.com.au/afl/',
  '7NEWS Sport':'https://7news.com.au/sport/afl',
  'Zero Hanger':'https://zerohanger.com.au/afl/fremantle',
  'The Roar':'https://www.theroar.com.au/afl/',
  '9NEWS Sport':'https://www.9news.com.au/sport/afl'
};

function loadEnv(file) {
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || !trimmed.includes('=')) continue;
    const [key, ...rest] = trimmed.split('=');
    if (!process.env[key]) process.env[key] = rest.join('=').replace(/^["']|["']$/g, '');
  }
}
function todayString() { return new Intl.DateTimeFormat('en-AU', { weekday:'long', day:'numeric', month:'long', year:'numeric', timeZone:'Australia/Perth' }).format(new Date()); }
function json(res, code, data) { res.writeHead(code, { 'content-type':'application/json; charset=utf-8', 'cache-control':'no-store', 'access-control-allow-origin':'*' }); res.end(JSON.stringify(data)); }
function extractText(data) { return (data.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim(); }
function parseJson(text) { const cleaned = String(text).replace(/```json/gi, '').replace(/```/g, '').trim(); try { return JSON.parse(cleaned); } catch { const a=cleaned.indexOf('{'), b=cleaned.lastIndexOf('}'); if(a>=0&&b>a) return JSON.parse(cleaned.slice(a,b+1)); throw new Error('AI response was not valid JSON.'); } }
function sourceUrl(source){ return SOURCE_URLS[source] || SOURCE_URLS['Fremantle FC']; }
function normalItem(item, index) { const source=SOURCES.includes(item.source)?item.source:'Fremantle FC'; const category=['news','video','match','injury','trade','opinion','stats'].includes(item.category)?item.category:'news'; return { id:item.id||index+1, headline:String(item.headline||'Dockers update').slice(0,180), summary:String(item.summary||'').slice(0,520), source, url:typeof item.url==='string'&&item.url.startsWith('http')?item.url:sourceUrl(source), category, isVideo:Boolean(item.isVideo||category==='video'), timeAgo:String(item.timeAgo||'Today').slice(0,80), confidence:String(item.confidence||'verified').slice(0,30) }; }
async function anthropic(prompt, maxTokens=2600) { if(!ANTHROPIC_API_KEY) throw new Error('Missing ANTHROPIC_API_KEY. Add it to .env or use MOCK_AI=true.'); const response=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':ANTHROPIC_API_KEY,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:ANTHROPIC_MODEL,max_tokens:maxTokens,tools:[{type:'web_search_20250305',name:'web_search',max_uses:8}],messages:[{role:'user',content:prompt}]})}); const data=await response.json().catch(()=>({})); if(!response.ok) throw new Error(data?.error?.message || `Anthropic API error ${response.status}`); return data; }

function mock() { return {
  summary:'Version 3 sample data is loaded. It is Android-installable and includes briefing, match centre, ladder, injury, trade, stats, fantasy and content tools.',
  briefing:['Biggest verified Dockers story will appear here in live mode.','Use the Watch tab for injury, trade and selection monitoring.','Use AI Tools to create supporter posts, match previews and weekly reports.'],
  items:[
    {id:1,headline:'Dockers Daily V3 becomes a full Android intelligence hub',summary:'The app now has dashboard cards, match centre, watchlist, ladder module, player focus, fantasy notes, source links and installable PWA support.',source:'Fremantle FC',url:sourceUrl('Fremantle FC'),category:'news',timeAgo:'Sample',confidence:'mock'},
    {id:2,headline:'AI Tools added for previews, reviews, social posts and weekly reports',summary:'Live mode generates supporter-friendly content only from current, verified Fremantle Dockers information.',source:'AFL.com.au',url:sourceUrl('AFL.com.au'),category:'opinion',timeAgo:'Sample',confidence:'mock'},
    {id:3,headline:'Watchlist now tracks injuries, selection, contracts and trade rumours',summary:'The app separates verified reports from rumours and prompts the user to open the original source before publishing claims.',source:'ABC Sport',url:sourceUrl('ABC Sport'),category:'injury',timeAgo:'Sample',confidence:'mock'},
    {id:4,headline:'Match Centre supports opposition scouting and game-day notes',summary:'Use it to produce concise notes before and after Fremantle games.',source:'Fox Footy',url:sourceUrl('Fox Footy'),category:'match',timeAgo:'Sample',confidence:'mock'}
  ],
  games:[{home:'Fremantle',away:'Next Opponent',homeScore:null,awayScore:null,status:'upcoming',quarter:'',time:'Live fixture lookup required'}],
  watch:[{label:'Injury watch',detail:'Live mode will summarise named, source-backed injury updates only.',risk:'medium'},{label:'Selection watch',detail:'Team selection and availability notes appear here.',risk:'low'},{label:'Trade watch',detail:'Trade and contract reports are clearly marked as reported, not confirmed, unless official.',risk:'high'}],
  ladder:{position:'Live mode',record:'Requires AFL data',percentage:'-',form:'- - - - -'},
  playerFocus:[{name:'Captain / key player',note:'Live mode identifies player focus from current reporting.'},{name:'Fantasy watch',note:'Live mode summarises useful AFL Fantasy/SuperCoach angle when available.'}],
  pods:[{title:'Podcast and video watch',source:'YouTube / podcasts',url:'https://www.youtube.com/results?search_query=fremantle+dockers'}]
}; }
async function getDaily() { if(MOCK_AI) return mock(); const prompt=`Search the web for current, real Fremantle Dockers AFL information as of ${todayString()} in Perth, Australia. Preferred sources: ${SOURCES.join(', ')}.
Return ONLY valid JSON with this shape:
{"summary":"one sentence biggest verified Dockers story","briefing":["3-5 short bullets"],"items":[{"id":1,"headline":"exact real headline only","summary":"two factual sentences","source":"one listed source","url":"real URL or source section URL","category":"news|video|match|injury|trade|opinion|stats","isVideo":false,"timeAgo":"Today or date","confidence":"official|verified|reported"}],"games":[{"home":"Team","away":"Team","homeScore":0,"awayScore":0,"status":"live|finished|upcoming","quarter":"","time":""}],"watch":[{"label":"Injury watch","detail":"verified short note","risk":"low|medium|high"}],"ladder":{"position":"number or unknown","record":"W-L","percentage":"number or unknown","form":"last five if known"},"playerFocus":[{"name":"player name","note":"verified player/stat/fantasy note"}],"pods":[{"title":"video/podcast title or source","source":"source","url":"real URL"}]}
Rules: include up to 14 items. No invented headlines. No rumours unless reported by a named source. Fremantle-specific content first. Clearly distinguish official, verified and reported information.`; const parsed=parseJson(extractText(await anthropic(prompt,3200))); return { summary:String(parsed.summary||'Latest Dockers daily intelligence').slice(0,260), briefing:Array.isArray(parsed.briefing)?parsed.briefing.slice(0,6).map(x=>String(x).slice(0,180)):[], items:Array.isArray(parsed.items)?parsed.items.map(normalItem).slice(0,14):[], games:Array.isArray(parsed.games)?parsed.games.slice(0,5):[], watch:Array.isArray(parsed.watch)?parsed.watch.slice(0,6):[], ladder:parsed.ladder||{}, playerFocus:Array.isArray(parsed.playerFocus)?parsed.playerFocus.slice(0,6):[], pods:Array.isArray(parsed.pods)?parsed.pods.slice(0,6):[] }; }
async function getTool(type) { if(MOCK_AI) { const map={social:['Sample supporter post','⚓ Dockers Daily V3 is ready. In live mode this creates a short, factual supporter post from current verified Fremantle news.'],preview:['Sample match preview','Live mode will create a preview with key match-ups, selection watch, form line and what Fremantle need to do well.'],review:['Sample match review','Live mode will create a clean post-game review from verified match reports and scores.'],fantasy:['Sample fantasy note','Live mode will generate AFL Fantasy/SuperCoach notes from reported roles, injuries and form.'],report:['Sample weekly report','Live mode will create a weekly Fremantle intelligence report with source-backed summaries.']}; const m=map[type]||map.report; return {title:m[0],text:m[1]}; }
  const tasks={social:'Write a short Fremantle Dockers supporter social media post based only on today’s verified news. No invented claims.',preview:'Create a Fremantle Dockers match preview based on the next verified fixture, injuries, selection news and current form.',review:'Create a concise Fremantle Dockers post-match review using verified match reports and score information only.',fantasy:'Create AFL Fantasy/SuperCoach notes for Fremantle players using current verified reporting only.',report:'Create a concise weekly Fremantle Dockers intelligence report using verified current information.'}; const prompt=`${tasks[type]||tasks.report} Date: ${todayString()} Perth. Return ONLY JSON: {"title":"short title","text":"120-220 words, factual, supporter-friendly"}`; const parsed=parseJson(extractText(await anthropic(prompt,1300))); return {title:String(parsed.title||'Dockers AI note').slice(0,90),text:String(parsed.text||'').slice(0,1800)}; }
async function staticFile(req,res){ const url=new URL(req.url,`http://${req.headers.host}`); const pathname=url.pathname==='/'?'/index.html':url.pathname; const safe=path.normalize(pathname).replace(/^([/\\])+/,''); const file=path.join(__dirname,'public',safe); if(!file.startsWith(path.join(__dirname,'public'))){res.writeHead(403);return res.end('Forbidden');} try{const data=await readFile(file); const ext=path.extname(file); const type={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/manifest+json; charset=utf-8','.webmanifest':'application/manifest+json; charset=utf-8','.svg':'image/svg+xml; charset=utf-8'}[ext]||'application/octet-stream'; res.writeHead(200,{'content-type':type,'cache-control':ext==='.html'?'no-store':'public, max-age=3600'}); res.end(data);}catch{res.writeHead(404,{'content-type':'text/plain'});res.end('Not found');}}
const server=http.createServer(async(req,res)=>{ try{ const url=new URL(req.url,`http://${req.headers.host}`); if(req.method==='OPTIONS') return json(res,200,{ok:true}); if(req.method==='GET'&&url.pathname==='/api/health') return json(res,200,{ok:true,version:'3.0.0',mock:MOCK_AI,aiConfigured:Boolean(ANTHROPIC_API_KEY)}); if(req.method==='GET'&&url.pathname==='/api/daily') return json(res,200,await getDaily()); if(req.method==='GET'&&url.pathname==='/api/tool') return json(res,200,await getTool(url.searchParams.get('type')||'report')); if(req.method==='GET') return staticFile(req,res); return json(res,405,{error:'Method not allowed'}); } catch(e){ return json(res,500,{error:e.message||'Unexpected server error'}); } });
server.listen(PORT,()=>console.log(`Dockers Daily v3 running at http://localhost:${PORT} (${MOCK_AI?'mock':'live'} mode)`));
