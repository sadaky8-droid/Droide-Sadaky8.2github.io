import React, { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Play, Square, Sparkles, Image as ImageIcon, Music, Code2, Video, Cpu, CircuitBoard, CarFront, Settings2, Copy, Check, Wand2, Link2, UploadCloud, Pause, Layers3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";

/**
 * GeneraLab — App web generativa multiformato
 * ------------------------------------------------------------
 * Características principales:
 * - Modo unificado para generar: Texto, Imágenes, Música, Código, Video,
 *   Interfaces (UI), Diagramas electrónicos, Simuladores digitales, Diagramas automotrices y Simuladores automotrices.
 * - UI moderna con shadcn/ui, Tailwind, Framer Motion.
 * - Modo "Mock" para probar sin backend: genera resultados sintéticos instantáneos.
 * - Preparado para conectar APIs reales vía /api/generate?modality=...
 * - Visores por tipo de salida y exportación puntual.
 *
 * Integración de modelos (ideas):
 * - Texto/Código/UI: OpenAI, Anthropic, Mistral, etc. (chat/completions + function calling)
 * - Imágenes: Stability, OpenAI image, Midjourney (a través de intermediario), SDXL, Flux, etc.
 * - Música: Suno, Udio, MusicGen, Riffusion.
 * - Video: Runway, Pika, Luma, OpenAI Video.
 * - Circuitos/Sim: usar generadores a partir de descripciones (p.ej. verilog/vhdl) y render SVG; simulación simple incluida.
 * - Automotriz: plantillas de sistemas (carga, arranque, inyección) + tablas de pines OBD-II (solo demo).
 *
 * Nota: Este componente es front-end puro. Los endpoints /api/* deben
 * ser implementados por separado (Node/Next/Deno/etc). El modo Mock te
 * permite evaluar el flujo end-to-end sin backend.
 */

const MODES = [
  { key: "text", label: "Texto", icon: Sparkles },
  { key: "image", label: "Imágenes", icon: ImageIcon },
  { key: "music", label: "Música", icon: Music },
  { key: "code", label: "Código", icon: Code2 },
  { key: "video", label: "Video", icon: Video },
  { key: "ui", label: "Interfaces", icon: Layers3 },
  { key: "circuits", label: "Diagramas electrónicos", icon: CircuitBoard },
  { key: "sim_digital", label: "Sim. digitales", icon: Cpu },
  { key: "auto_diagram", label: "Diag. automotrices", icon: CarFront },
  { key: "auto_sim", label: "Sim. automotrices", icon: CarFront },
];

const prettyBytes = (n) => {
  if (!Number.isFinite(n)) return "-";
  const u = ["B", "KB", "MB", "GB"]; let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(1)} ${u[i]}`;
};

function useClipboard(timeout = 1200) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(null);
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), timeout);
    } catch (e) {
      console.error("Clipboard error", e);
    }
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  return { copied, copy };
}

async function callAPI({ modality, prompt, settings, file }) {
  const form = new FormData();
  form.append("prompt", prompt || "");
  form.append("settings", JSON.stringify(settings || {}));
  if (file) form.append("file", file);
  const res = await fetch(`/api/generate?modality=${modality}`, { method: "POST", body: form });
  if (!res.ok) throw new Error(`API ${modality} fallo ${res.status}`);
  return res.json();
}

function mockGenerate({ modality, prompt, settings }) {
  // Resultados sintéticos por modalidad
  switch (modality) {
    case "text":
      return { type: "text", text: `\n# Respuesta creativa\n\nPrompt: ${prompt}\n\n- Idea 1...\n- Idea 2...\n- Conclusión.` };
    case "image":
      return { type: "image", url: `https://picsum.photos/seed/${encodeURIComponent(prompt||"gen")}/1024/576` };
    case "music":
      return { type: "audio", url: `https://www2.cs.uic.edu/~i101/SoundFiles/BabyElephantWalk60.wav`, format: "wav" };
    case "code":
      return { type: "code", language: settings.language || "python", code: `# ${prompt}\nprint("Hola GeneraLab!")` };
    case "video":
      return { type: "video", url: `https://samplelib.com/lib/preview/mp4/sample-5s.mp4`, format: "mp4" };
    case "ui":
      return { type: "html", html: `<!doctype html><html><head><meta charset='utf-8'><style>body{font-family:system-ui;padding:16px}button{padding:10px 16px;border-radius:12px;border:1px solid #ddd}</style></head><body><h1>UI generada</h1><p>${prompt||""}</p><button>Acción</button></body></html>` };
    case "circuits":
      return { type: "circuit", svg: `<svg width='520' height='200' xmlns='http://www.w3.org/2000/svg'><rect x='10' y='10' width='200' height='120' rx='12' fill='#fafafa' stroke='#222'/><text x='20' y='40' font-family='monospace' font-size='14'>AND Gate</text><circle cx='260' cy='70' r='20' fill='none' stroke='#222'/><path d='M210 70 L240 70' stroke='#222'/><path d='M260 90 L310 90' stroke='#222'/></svg>` };
    case "sim_digital":
      return { type: "sim", sim: { clockHz: 1, nodes: [{ id:"a", type:"input" },{ id:"b", type:"input" },{ id:"and1", type:"and", a:"a", b:"b"},{ id:"out", type:"output", from:"and1"}] } };
    case "auto_diagram":
      return { type: "auto_diagram", svg: `<svg width='720' height='300' xmlns='http://www.w3.org/2000/svg'><rect x='20' y='20' width='200' height='120' rx='16' fill='#eef7ff' stroke='#1e40af'/><text x='30' y='50' font-family='sans-serif' font-size='14'>Batería 12V</text><rect x='280' y='20' width='200' height='120' rx='16' fill='#fff7ed' stroke='#9a3412'/><text x='290' y='50' font-family='sans-serif' font-size='14'>ECU Motor</text><path d='M220 80 L280 80' stroke='#111' marker-end='url(#arrow)'/><defs><marker id='arrow' markerWidth='10' markerHeight='10' refX='5' refY='3' orient='auto' markerUnits='strokeWidth'><path d='M0,0 L0,6 L9,3 z' fill='#111' /></marker></defs></svg>` };
    case "auto_sim":
      return { type: "auto_sim", sim: { system: "arranque", params: { bateria:12.4, temp:22 }, states:[{t:0, starter:false, rpm:0},{t:1, starter:true, rpm:120},{t:2, starter:true, rpm:340},{t:3, starter:false, rpm:900}] } };
    default:
      return { type: "text", text: "Modalidad no soportada (mock)" };
  }
}

function useGenerator() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);

  const generate = async ({ modality, prompt, settings, file, mock=false }) => {
    setLoading(true); setError(null); setResult(null);
    try {
      const data = mock
        ? await new Promise(r => setTimeout(() => r(mockGenerate({ modality, prompt, settings, file })), 400))
        : await callAPI({ modality, prompt, settings, file });
      setResult(data);
    } catch (e) {
      setError(e.message || String(e));
    } finally {
      setLoading(false);
    }
  };

  return { loading, error, result, generate, setResult };
}

function Section({ title, icon: Icon, children, right }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        {Icon && <Icon className="h-5 w-5" />}
        <h3 className="text-lg font-semibold">{title}</h3>
      </div>
      <div className="grow">{children}</div>
      {right}
    </div>
  );
}

function FilePicker({ onFile }) {
  const [file, setFile] = useState(null);
  return (
    <div className="flex items-center gap-3">
      <Input type="file" onChange={(e) => { const f = e.target.files?.[0]; setFile(f); onFile?.(f); }} />
      {file && <span className="text-xs text-muted-foreground">{file.name} • {prettyBytes(file.size)}</span>}
    </div>
  );
}

function SettingsRow({ label, children, hint }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-3 py-2">
      <Label className="text-sm text-muted-foreground">{label}</Label>
      <div className="md:col-span-2 flex items-center gap-3">{children}{hint && <span className="text-xs text-muted-foreground">{hint}</span>}</div>
    </div>
  );
}

function ResultViewer({ result }) {
  const { copied, copy } = useClipboard();
  if (!result) return null;

  switch (result.type) {
    case "text":
      return (
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle>Salida de texto</CardTitle></CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap text-sm leading-relaxed">{result.text}</pre>
          </CardContent>
        </Card>
      );
    case "image":
      return (
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle>Imagen generada</CardTitle></CardHeader>
          <CardContent>
            <img src={result.url} alt="Generada" className="rounded-2xl w-full object-contain" />
            {result.meta && <p className="text-xs text-muted-foreground mt-2">{JSON.stringify(result.meta)}</p>}
          </CardContent>
        </Card>
      );
    case "audio":
      return (
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle>Pista generada</CardTitle></CardHeader>
          <CardContent>
            <audio controls src={result.url} className="w-full" />
          </CardContent>
        </Card>
      );
    case "video":
      return (
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle>Video generado</CardTitle></CardHeader>
          <CardContent>
            <video controls src={result.url} className="w-full rounded-2xl" />
          </CardContent>
        </Card>
      );
    case "code":
      return (
        <Card className="mt-4">
          <CardHeader className="pb-2 flex flex-row items-center justify-between">
            <CardTitle>Código generado ({result.language})</CardTitle>
            <Button variant="outline" size="sm" onClick={() => copy(result.code)}>
              {copied ? <Check className="h-4 w-4"/> : <Copy className="h-4 w-4"/>}
            </Button>
          </CardHeader>
          <CardContent>
            <pre className="text-xs overflow-auto p-3 bg-muted/40 rounded-xl"><code>{result.code}</code></pre>
          </CardContent>
        </Card>
      );
    case "html":
      return (
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle>UI generada (sandbox)</CardTitle></CardHeader>
          <CardContent>
            <iframe title="ui-gen" className="w-full h-[420px] rounded-2xl border" srcDoc={result.html}></iframe>
          </CardContent>
        </Card>
      );
    case "circuit":
      return (
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle>Diagrama electrónico</CardTitle></CardHeader>
          <CardContent>
            <div className="w-full overflow-auto" dangerouslySetInnerHTML={{ __html: result.svg }} />
          </CardContent>
        </Card>
      );
    case "sim":
      return <DigitalSimViewer sim={result.sim} />;
    case "auto_diagram":
      return (
        <Card className="mt-4">
          <CardHeader className="pb-2"><CardTitle>Diagrama automotriz</CardTitle></CardHeader>
          <CardContent>
            <div className="w-full overflow-auto" dangerouslySetInnerHTML={{ __html: result.svg }} />
          </CardContent>
        </Card>
      );
    case "auto_sim":
      return <AutoSimViewer sim={result.sim} />;
    default:
      return null;
  }
}

function DigitalSimViewer({ sim }) {
  const [tick, setTick] = useState(0);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setTick(t => t + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  return (
    <Card className="mt-4">
      <CardHeader className="pb-2 flex items-center justify-between">
        <CardTitle>Simulador digital (demo)</CardTitle>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => setRunning(r => !r)}>{running ? <><Pause className="h-4 w-4 mr-1"/>Pausar</> : <><Play className="h-4 w-4 mr-1"/>Iniciar</>}</Button>
          <Button variant="outline" size="sm" onClick={() => setTick(0)}><Square className="h-4 w-4 mr-1"/>Reset</Button>
        </div>
      </CardHeader>
      <CardContent>
        <pre className="text-xs bg-muted/40 rounded-xl p-3 overflow-auto">{JSON.stringify({ tick, sim }, null, 2)}</pre>
      </CardContent>
    </Card>
  );
}

function AutoSimViewer({ sim }) {
  return (
    <Card className="mt-4">
      <CardHeader className="pb-2"><CardTitle>Simulador automotriz (demo)</CardTitle></CardHeader>
      <CardContent>
        <div className="text-sm text-muted-foreground">Sistema: {sim.system}</div>
        <pre className="text-xs bg-muted/40 rounded-xl p-3 overflow-auto mt-2">{JSON.stringify(sim, null, 2)}</pre>
      </CardContent>
    </Card>
  );
}

export default function GeneraLab() {
  const [modality, setModality] = useState("text");
  const [prompt, setPrompt] = useState("");
  const [mock, setMock] = useState(true);
  const [file, setFile] = useState(null);

  const [settings, setSettings] = useState({
    // generics
    temperature: 0.7,
    maxTokens: 800,
    // image
    imgSize: "1024x1024",
    imgSteps: 28,
    // music
    musicDuration: 12,
    musicBpm: 110,
    // video
    videoDuration: 4,
    videoAspect: "16:9",
    // code
    language: "python",
    // ui
    uiFramework: "html",
    // circuits
    circuitFormat: "svg",
    // automotive
    autoSystem: "arranque",
  });

  const { loading, error, result, generate } = useGenerator();

  const iconMap = useMemo(() => MODES.reduce((acc, m) => (acc[m.key] = m.icon, acc), {}), []);
  const ActiveIcon = iconMap[modality] || Sparkles;

  const onGenerate = () => {
    generate({ modality, prompt, settings, file, mock });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-white p-4 md:p-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="p-2 rounded-2xl bg-black text-white">
              <Wand2 className="h-6 w-6" />
            </motion.div>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">GeneraLab</h1>
              <p className="text-sm text-muted-foreground">App web generativa multiformato</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <Switch id="mock" checked={mock} onCheckedChange={setMock} />
              <Label htmlFor="mock" className="text-sm">Modo Mock</Label>
            </div>
            <Button onClick={onGenerate} disabled={loading}>
              {loading ? <><Sparkles className="h-4 w-4 mr-2 animate-pulse"/>Generando…</> : <><Sparkles className="h-4 w-4 mr-2"/>Generar</>}
            </Button>
          </div>
        </header>

        <Card className="mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2"><ActiveIcon className="h-5 w-5"/>{MODES.find(m => m.key===modality)?.label}</CardTitle>
            <CardDescription>Escribe un prompt y ajusta parámetros por modalidad. Puedes adjuntar archivos de referencia.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-4">
                <Textarea rows={6} placeholder="Describe lo que quieres generar…" value={prompt} onChange={(e)=>setPrompt(e.target.value)} />
                <div className="flex items-center justify-between">
                  <FilePicker onFile={setFile} />
                  <div className="text-xs text-muted-foreground">Tokens máx: {settings.maxTokens} • Temp: {settings.temperature}</div>
                </div>
              </div>
              <div>
                <Tabs value={modality} onValueChange={setModality} className="w-full">
                  <TabsList className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-1">
                    {MODES.map(m => (
                      <TabsTrigger key={m.key} value={m.key} className="justify-start"><m.icon className="h-4 w-4 mr-2"/>{m.label}</TabsTrigger>
                    ))}
                  </TabsList>
                  {MODES.map(m => (
                    <TabsContent key={m.key} value={m.key}>
                      <ModalitySettings mode={m.key} settings={settings} setSettings={setSettings} />
                    </TabsContent>
                  ))}
                </Tabs>
              </div>
            </div>
            {error && <div className="mt-4 text-sm text-red-600">{String(error)}</div>}
          </CardContent>
          <CardFooter>
            <div className="text-xs text-muted-foreground">Consejo: activa Mock para probar el flujo. Desactívalo para usar tu backend /api/generate.</div>
          </CardFooter>
        </Card>

        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
              <ResultViewer result={result} />
            </motion.div>
          )}
        </AnimatePresence>

        <Card className="mt-6">
          <CardHeader className="pb-2">
            <CardTitle>Integración de backend (guía rápida)</CardTitle>
            <CardDescription>Estructura típica del endpoint /api/generate</CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="text-xs bg-muted/40 rounded-xl p-4 overflow-auto"><code>{`// Ejemplo en Next.js API Route (app/api/generate/route.ts)
import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const modality = searchParams.get('modality');
  const form = await req.formData();
  const prompt = String(form.get('prompt') || '');
  const settings = JSON.parse(String(form.get('settings') || '{}'));
  const file = form.get('file'); // si aplica

  try {
    switch (modality) {
      case 'text': {
        // Llama a tu LLM favorito
        // const out = await openai.chat.completions.create({...})
        return NextResponse.json({ type: 'text', text: '…' });
      }
      case 'image': {
        // const out = await stability.textToImage({...})
        return NextResponse.json({ type: 'image', url: 'https://…' });
      }
      case 'music': {
        // const out = await suno/udio/etc
        return NextResponse.json({ type: 'audio', url: 'https://…', format: 'wav' });
      }
      case 'code': {
        return NextResponse.json({ type: 'code', language: settings.language, code: '// …' });
      }
      case 'video': {
        return NextResponse.json({ type: 'video', url: 'https://…', format: 'mp4' });
      }
      case 'ui': {
        return NextResponse.json({ type: 'html', html: '<!doctype html>…' });
      }
      case 'circuits': {
        // Genera SVG a partir de netlist/verilog
        return NextResponse.json({ type: 'circuit', svg: '<svg>…</svg>' });
      }
      case 'sim_digital': {
        return NextResponse.json({ type: 'sim', sim: {/* JSON del esquema/sim */} });
      }
      case 'auto_diagram': {
        return NextResponse.json({ type: 'auto_diagram', svg: '<svg>…</svg>' });
      }
      case 'auto_sim': {
        return NextResponse.json({ type: 'auto_sim', sim: {/* datos */} });
      }
    }
  } catch (e) {
    return new NextResponse(String(e), { status: 500 });
  }
  return new NextResponse('Modalidad no soportada', { status: 400 });
}
`}</code></pre>
          </CardContent>
        </Card>

        <footer className="py-10 text-center text-xs text-muted-foreground">
          Construido con ❤️ usando React, Tailwind y shadcn/ui. 
        </footer>
      </div>
    </div>
  );
}

function ModalitySettings({ mode, settings, setSettings }) {
  // Helpers
  const row = (label, child, hint) => (
    <SettingsRow label={label} hint={hint}>{child}</SettingsRow>
  );
  const set = (k, v) => setSettings(prev => ({ ...prev, [k]: v }));

  // Globales
  const globalControls = (
    <>
      {row('Temperatura', (
        <Slider value={[settings.temperature]} max={1} step={0.05} onValueChange={(v)=>set('temperature', v[0])} />
      ), 'Creatividad (0-1)')}
      {row('Tokens máx.', (
        <Input type="number" min={1} max={8192} value={settings.maxTokens} onChange={(e)=>set('maxTokens', Number(e.target.value))} />
      ))}
    </>
  );

  if (mode === 'text' || mode === 'code' || mode === 'ui') {
    return (
      <div className="space-y-2">
        {globalControls}
        {mode === 'code' && row('Lenguaje', (
          <select className="w-full rounded-md border p-2" value={settings.language} onChange={(e)=>set('language', e.target.value)}>
            {['python','javascript','typescript','c','cpp','java','go','rust'].map(l => <option key={l} value={l}>{l}</option>)}
          </select>
        ))}
        {mode === 'ui' && row('Framework', (
          <select className="w-full rounded-md border p-2" value={settings.uiFramework} onChange={(e)=>set('uiFramework', e.target.value)}>
            {['html','react','vue','svelte'].map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        ), 'Salida se previsualiza en sandbox')}
      </div>
    );
  }

  if (mode === 'image') {
    return (
      <div className="space-y-2">
        {row('Tamaño', (
          <select className="w-full rounded-md border p-2" value={settings.imgSize} onChange={(e)=>set('imgSize', e.target.value)}>
            {['512x512','768x768','1024x1024','1024x576','1440x768'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        ))}
        {row('Steps', (
          <Slider value={[settings.imgSteps]} min={1} max={100} onValueChange={(v)=>set('imgSteps', v[0])} />
        ))}
        {globalControls}
      </div>
    );
  }

  if (mode === 'music') {
    return (
      <div className="space-y-2">
        {row('Duración (s)', (<Input type="number" min={2} max={120} value={settings.musicDuration} onChange={(e)=>set('musicDuration', Number(e.target.value))}/>))}
        {row('BPM', (<Input type="number" min={40} max={220} value={settings.musicBpm} onChange={(e)=>set('musicBpm', Number(e.target.value))}/>))}
        {globalControls}
      </div>
    );
  }

  if (mode === 'video') {
    return (
      <div className="space-y-2">
        {row('Duración (s)', (<Input type="number" min={1} max={20} value={settings.videoDuration} onChange={(e)=>set('videoDuration', Number(e.target.value))}/>))}
        {row('Aspecto', (
          <select className="w-full rounded-md border p-2" value={settings.videoAspect} onChange={(e)=>set('videoAspect', e.target.value)}>
            {['16:9','9:16','1:1','4:3','21:9'].map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        ))}
        {globalControls}
      </div>
    );
  }

  if (mode === 'circuits') {
    return (
      <div className="space-y-2">
        {row('Formato', (
          <select className="w-full rounded-md border p-2" value={settings.circuitFormat} onChange={(e)=>set('circuitFormat', e.target.value)}>
            {['svg','json','png'].map(f => <option key={f} value={f}>{f}</option>)}
          </select>
        ))}
        {globalControls}
      </div>
    );
  }

  if (mode === 'sim_digital') {
    return (
      <div className="space-y-2">
        {row('Reloj (Hz)', (<Input type="number" min={1} max={1000} value={settings.clockHz||1} onChange={(e)=>set('clockHz', Number(e.target.value))}/>))}
        {globalControls}
      </div>
    );
  }

  if (mode === 'auto_diagram' || mode === 'auto_sim') {
    return (
      <div className="space-y-2">
        {row('Sistema', (
          <select className="w-full rounded-md border p-2" value={settings.autoSystem} onChange={(e)=>set('autoSystem', e.target.value)}>
            {['arranque','carga','inyeccion','iluminacion','climatizacion'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        ))}
        {globalControls}
      </div>
    );
  }

  return <div className="text-sm text-muted-foreground">Sin ajustes.</div>;
}
