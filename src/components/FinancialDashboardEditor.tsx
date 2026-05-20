import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Stack, Paper, Button, TextField, IconButton,
  Divider, Alert, CircularProgress, Tooltip, Chip, Grid,
} from '@mui/material';
import { Plus, Trash2, Check, RefreshCw, ExternalLink } from 'lucide-react';

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'}/investor-content`;

// ─── Types ────────────────────────────────────────────────────────────────────

interface KpiCard {
  label: string;
  value: string;
  suffix: string;
  growth: string;
  isNegativeGood: boolean;
  color: string;
}

interface ChartRow {
  year: string;
  premiums: number;
  claims: number;
  profit: number;
}

interface SegmentRow {
  name: string;
  value: number;
  color: string;
}

interface DashboardButton {
  label: string;
  url: string;
  bgColor: string;
  textColor: string;
}

interface DashboardData {
  headerTitle: string;
  headerDescription: string;
  powerBiUrl: string;
  powerBiLabel: string;
  powerBiButtonColor: string;
  powerBiButtonTextColor: string;
  chartTitle: string;
  kpis: KpiCard[];
  chartData: ChartRow[];
  segments: SegmentRow[];
  marketShareNote: string;
  buttons: DashboardButton[];
}

const DEFAULTS: DashboardData = {
  headerTitle: 'Performance Financeira Interactiva',
  headerDescription: 'Acompanhe semanalmente a evolução dos principais indicadores de performance (KPIs) e rácios estratégicos da ENSA Seguros.',
  powerBiUrl: '',
  powerBiLabel: 'Análise PowerBI Full',
  powerBiButtonColor: '#f2c811',
  powerBiButtonTextColor: '#000000',
  chartTitle: 'Evolução de Prémios e Sinistralidade',
  kpis: [
    { label: 'Prémios Brutos Emitidos', value: '473,1 mM', suffix: 'AOA', growth: '+12.5%', isNegativeGood: false, color: '#164993' },
    { label: 'Lucro Líquido do Exercício', value: '18,4 mM', suffix: 'AOA', growth: '+8.2%', isNegativeGood: false, color: '#10b981' },
    { label: 'Rácio Combinado', value: '94.2%', suffix: '', growth: '-2.1%', isNegativeGood: true, color: '#e63c2e' },
    { label: 'Rácio de Solvência', value: '185%', suffix: '', growth: '+5.4%', isNegativeGood: false, color: '#6366f1' },
  ],
  chartData: [
    { year: '2019', premiums: 210, claims: 145, profit: 12 },
    { year: '2020', premiums: 245, claims: 160, profit: 14 },
    { year: '2021', premiums: 278, claims: 185, profit: 15 },
    { year: '2022', premiums: 312, claims: 198, profit: 17 },
    { year: '2023', premiums: 379, claims: 235, profit: 18 },
    { year: '2024', premiums: 473, claims: 282, profit: 21 },
  ],
  segments: [
    { name: 'Não-Vida', value: 72, color: '#164993' },
    { name: 'Vida', value: 28, color: '#e63c2e' },
  ],
  marketShareNote: 'Liderança consolidada com 37% de quota de mercado GERAL em Angola.',
  buttons: [],
};

// ─── KPI Card Editor ──────────────────────────────────────────────────────────
function KpiEditor({ kpis, onChange }: { kpis: KpiCard[]; onChange: (k: KpiCard[]) => void }) {
  const update = (idx: number, patch: Partial<KpiCard>) =>
    onChange(kpis.map((k, i) => (i === idx ? { ...k, ...patch } : k)));
  const remove = (idx: number) => onChange(kpis.filter((_, i) => i !== idx));
  const add = () => onChange([...kpis, { label: '', value: '', suffix: '', growth: '', isNegativeGood: false, color: '#164993' }]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Indicadores KPI ({kpis.length})</Typography>
        <Button size="small" startIcon={<Plus size={14} />} onClick={add} variant="outlined" sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Adicionar KPI
        </Button>
      </Stack>
      <Stack spacing={2}>
        {kpis.map((kpi, idx) => (
          <Paper key={idx} elevation={0} sx={{ p: 2.5, borderRadius: 3, border: `2px solid ${kpi.color}22`, bgcolor: '#fafafa' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Chip label={`KPI ${idx + 1}`} size="small" sx={{ bgcolor: kpi.color, color: 'white', fontWeight: 800, fontSize: '0.65rem' }} />
              <IconButton size="small" color="error" onClick={() => remove(idx)}>
                <Trash2 size={15} />
              </IconButton>
            </Stack>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Etiqueta" value={kpi.label} onChange={e => update(idx, { label: e.target.value })} size="small" fullWidth />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Valor" value={kpi.value} onChange={e => update(idx, { value: e.target.value })} size="small" fullWidth placeholder="473,1 mM" />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Sufixo" value={kpi.suffix} onChange={e => update(idx, { suffix: e.target.value })} size="small" fullWidth placeholder="AOA" />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Variação" value={kpi.growth} onChange={e => update(idx, { growth: e.target.value })} size="small" fullWidth placeholder="+12.5%" />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Cor (hex)" value={kpi.color} onChange={e => update(idx, { color: e.target.value })} size="small" fullWidth
                  InputProps={{ startAdornment: <Box sx={{ width: 14, height: 14, borderRadius: '3px', bgcolor: kpi.color, mr: 1, flexShrink: 0 }} /> }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Stack direction="row" alignItems="center" spacing={1}>
                  <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569' }}>Negativo é bom? (ex: Rácio Combinado)</Typography>
                  <Button size="small" variant={kpi.isNegativeGood ? 'contained' : 'outlined'} onClick={() => update(idx, { isNegativeGood: !kpi.isNegativeGood })}
                    sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, fontSize: '0.7rem', minWidth: 60 }}>
                    {kpi.isNegativeGood ? 'Sim' : 'Não'}
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </Paper>
        ))}
      </Stack>
    </Box>
  );
}

// ─── Chart Data Editor ────────────────────────────────────────────────────────
function ChartEditor({ rows, onChange }: { rows: ChartRow[]; onChange: (r: ChartRow[]) => void }) {
  const update = (idx: number, patch: Partial<ChartRow>) =>
    onChange(rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  const remove = (idx: number) => onChange(rows.filter((_, i) => i !== idx));
  const add = () => onChange([...rows, { year: String(new Date().getFullYear()), premiums: 0, claims: 0, profit: 0 }]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Dados do Gráfico — Prémios & Sinistros</Typography>
        <Button size="small" startIcon={<Plus size={14} />} onClick={add} variant="outlined" sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Adicionar Ano
        </Button>
      </Stack>
      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', overflow: 'hidden' }}>
        {/* Header Row */}
        <Box sx={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr 1fr 40px', gap: 0, bgcolor: '#164993', color: 'white', px: 2, py: 1.5 }}>
          {['Ano', 'Prémios (mM)', 'Sinistros (mM)', 'Lucro (mM)', ''].map((h, i) => (
            <Typography key={i} variant="caption" sx={{ fontWeight: 800, fontSize: '0.7rem' }}>{h}</Typography>
          ))}
        </Box>
        {rows.map((row, idx) => (
          <Box key={idx} sx={{ display: 'grid', gridTemplateColumns: '80px 1fr 1fr 1fr 40px', gap: 1, px: 2, py: 1, bgcolor: idx % 2 === 0 ? 'white' : '#f8fafc', alignItems: 'center', borderTop: '1px solid #f1f5f9' }}>
            <TextField value={row.year} onChange={e => update(idx, { year: e.target.value })} size="small" sx={{ '& .MuiInputBase-root': { fontSize: '0.8rem' } }} />
            <TextField type="number" value={row.premiums} onChange={e => update(idx, { premiums: Number(e.target.value) })} size="small" />
            <TextField type="number" value={row.claims} onChange={e => update(idx, { claims: Number(e.target.value) })} size="small" />
            <TextField type="number" value={row.profit} onChange={e => update(idx, { profit: Number(e.target.value) })} size="small" />
            <Tooltip title="Remover"><IconButton size="small" color="error" onClick={() => remove(idx)}><Trash2 size={14} /></IconButton></Tooltip>
          </Box>
        ))}
      </Paper>
    </Box>
  );
}

// ─── Segment Editor ───────────────────────────────────────────────────────────
function SegmentEditor({ segments, onChange }: { segments: SegmentRow[]; onChange: (s: SegmentRow[]) => void }) {
  const update = (idx: number, patch: Partial<SegmentRow>) =>
    onChange(segments.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  const remove = (idx: number) => onChange(segments.filter((_, i) => i !== idx));
  const add = () => onChange([...segments, { name: '', value: 0, color: '#6366f1' }]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Mix de Negócio — Segmentos</Typography>
        <Button size="small" startIcon={<Plus size={14} />} onClick={add} variant="outlined" sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Adicionar Segmento
        </Button>
      </Stack>
      <Stack spacing={1.5}>
        {segments.map((seg, idx) => (
          <Stack key={idx} direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ width: 14, height: 14, borderRadius: '50%', bgcolor: seg.color, flexShrink: 0 }} />
            <TextField label="Nome" value={seg.name} onChange={e => update(idx, { name: e.target.value })} size="small" sx={{ flex: 2 }} />
            <TextField label="%" type="number" value={seg.value} onChange={e => update(idx, { value: Number(e.target.value) })} size="small" sx={{ width: 90 }} inputProps={{ min: 0, max: 100 }} />
            <TextField label="Cor" value={seg.color} onChange={e => update(idx, { color: e.target.value })} size="small" sx={{ width: 110 }} />
            <IconButton size="small" color="error" onClick={() => remove(idx)}><Trash2 size={14} /></IconButton>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

// ─── Button Editor ────────────────────────────────────────────────────────────
function ButtonEditor({ buttons, onChange }: { buttons: DashboardButton[]; onChange: (b: DashboardButton[]) => void }) {
  const update = (idx: number, patch: Partial<DashboardButton>) =>
    onChange(buttons.map((b, i) => (i === idx ? { ...b, ...patch } : b)));
  const remove = (idx: number) => onChange(buttons.filter((_, i) => i !== idx));
  const add = () => onChange([...buttons, { label: 'Novo Botão', url: '', bgColor: '#164993', textColor: '#ffffff' }]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Box>
          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Botões de Acção ({buttons.length})</Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8' }}>Botões adicionais exibidos ao lado do botão PowerBI no cabeçalho.</Typography>
        </Box>
        <Button size="small" startIcon={<Plus size={14} />} onClick={add} variant="outlined" sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Adicionar Botão
        </Button>
      </Stack>
      {buttons.length === 0 && (
        <Box sx={{ py: 3, textAlign: 'center', border: '2px dashed #e2e8f0', borderRadius: 3 }}>
          <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>
            Nenhum botão adicional. Clique "Adicionar Botão" para criar um.
          </Typography>
        </Box>
      )}
      <Stack spacing={2}>
        {buttons.map((btn, idx) => (
          <Paper key={idx} elevation={0} sx={{ p: 2.5, borderRadius: 3, border: `2px solid ${btn.bgColor}33`, bgcolor: '#fafafa' }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <Box sx={{
                  px: 2, py: 0.5, borderRadius: 2,
                  bgcolor: btn.bgColor, color: btn.textColor,
                  fontSize: '0.75rem', fontWeight: 800
                }}>
                  {btn.label || 'Pré-visualização'}
                </Box>
              </Stack>
              <IconButton size="small" color="error" onClick={() => remove(idx)}>
                <Trash2 size={15} />
              </IconButton>
            </Stack>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Texto do Botão" value={btn.label} onChange={e => update(idx, { label: e.target.value })} size="small" fullWidth placeholder="Ver Relatório" />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="URL de Destino" value={btn.url} onChange={e => update(idx, { url: e.target.value })} size="small" fullWidth placeholder="https://..." />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  label="Cor de Fundo"
                  value={btn.bgColor}
                  onChange={e => update(idx, { bgColor: e.target.value })}
                  size="small"
                  fullWidth
                  placeholder="#164993"
                  InputProps={{ startAdornment: <Box sx={{ width: 14, height: 14, borderRadius: '3px', bgcolor: btn.bgColor, mr: 1, flexShrink: 0 }} /> }}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField
                  label="Cor do Texto"
                  value={btn.textColor}
                  onChange={e => update(idx, { textColor: e.target.value })}
                  size="small"
                  fullWidth
                  placeholder="#ffffff"
                  InputProps={{ startAdornment: <Box sx={{ width: 14, height: 14, borderRadius: '3px', bgcolor: btn.textColor, border: '1px solid #e2e8f0', mr: 1, flexShrink: 0 }} /> }}
                />
              </Grid>
            </Grid>
          </Paper>
        ))}
      </Stack>
    </Box>
  );
}

// ─── Section Card wrapper ─────────────────────────────────────────────────────
interface SectionCardProps {
  title: string;
  description?: string;
  sectionKey: string;
  saving: string | null;
  saved: string | null;
  onSave: () => void;
  children: React.ReactNode;
}
function SectionCard({ title, description, sectionKey, saving, saved, onSave, children }: SectionCardProps) {
  const isSaving = saving === sectionKey;
  const isSaved = saved === sectionKey;
  return (
    <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 3, overflow: 'hidden' }}>
      {/* Section header */}
      <Box sx={{ px: 3, pt: 2.5, pb: 0.5 }}>
        <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{title}</Typography>
        {description && (
          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 1.5 }}>{description}</Typography>
        )}
      </Box>
      {/* Content */}
      <Box sx={{ px: 3, pb: 2.5, pt: description ? 0 : 2 }}>
        {children}
      </Box>
      {/* Footer with save button */}
      <Box sx={{ px: 3, py: 2, bgcolor: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>
        {isSaved && (
          <Chip
            icon={<Check size={13} />}
            label="Guardado!"
            size="small"
            sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: '0.72rem' }}
          />
        )}
        <Button
          variant="contained"
          size="small"
          startIcon={isSaving ? <CircularProgress size={13} color="inherit" /> : <Check size={14} />}
          disabled={isSaving}
          onClick={onSave}
          sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 2.5 }}
        >
          {isSaving ? 'A guardar…' : 'Guardar secção'}
        </Button>
      </Box>
    </Paper>
  );
}

// ─── Main Editor ──────────────────────────────────────────────────────────────
export default function FinancialDashboardEditor() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Per-section local states
  const [headerTitle, setHeaderTitle] = useState(DEFAULTS.headerTitle);
  const [headerDescription, setHeaderDescription] = useState(DEFAULTS.headerDescription);
  const [powerBiUrl, setPowerBiUrl] = useState(DEFAULTS.powerBiUrl);
  const [powerBiLabel, setPowerBiLabel] = useState(DEFAULTS.powerBiLabel);
  const [powerBiButtonColor, setPowerBiButtonColor] = useState(DEFAULTS.powerBiButtonColor);
  const [powerBiButtonTextColor, setPowerBiButtonTextColor] = useState(DEFAULTS.powerBiButtonTextColor);
  const [chartTitle, setChartTitle] = useState(DEFAULTS.chartTitle);
  const [kpis, setKpis] = useState<KpiCard[]>(DEFAULTS.kpis);
  const [chartData, setChartData] = useState<ChartRow[]>(DEFAULTS.chartData);
  const [segments, setSegments] = useState<SegmentRow[]>(DEFAULTS.segments);
  const [marketShareNote, setMarketShareNote] = useState(DEFAULTS.marketShareNote);
  const [buttons, setButtons] = useState<DashboardButton[]>(DEFAULTS.buttons);

  // Per-section save feedback
  const [savingSection, setSavingSection] = useState<string | null>(null);
  const [savedSection, setSavedSection] = useState<string | null>(null);

  // Always-current reference of the full saved data so any section can merge before PUT
  const latestRef = React.useRef<DashboardData>(DEFAULTS);

  const applyLoaded = (json: Partial<DashboardData>) => {
    const d = { ...DEFAULTS, ...json };
    latestRef.current = d;
    setHeaderTitle(d.headerTitle);
    setHeaderDescription(d.headerDescription);
    setPowerBiUrl(d.powerBiUrl);
    setPowerBiLabel(d.powerBiLabel);
    setPowerBiButtonColor(d.powerBiButtonColor);
    setPowerBiButtonTextColor(d.powerBiButtonTextColor || '#000000');
    setChartTitle(d.chartTitle || 'Evolução de Prémios e Sinistralidade');
    setKpis(d.kpis);
    setChartData(d.chartData);
    setSegments(d.segments);
    setMarketShareNote(d.marketShareNote);
    setButtons(d.buttons);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/financial-dashboard`);
      if (res.ok) applyLoaded(await res.json());
    } catch {
      // use defaults silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const saveSection = async (key: string, patch: Partial<DashboardData>) => {
    setSavingSection(key);
    try {
      const body: DashboardData = { ...latestRef.current, ...patch };
      const res = await fetch(`${API_BASE}/financial-dashboard`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      applyLoaded(await res.json());
      setSavedSection(key);
      setTimeout(() => setSavedSection(s => (s === key ? null : s)), 2500);
    } catch {
      setErrorMsg(`Erro ao guardar a secção "${key}". Verifique o servidor.`);
    } finally {
      setSavingSection(null);
    }
  };

  if (loading) return <Stack alignItems="center" sx={{ py: 10 }}><CircularProgress /></Stack>;

  return (
    <Box sx={{ pb: 8 }}>
      {/* Top bar */}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} sx={{ mb: 3, gap: 2 }}>
        <Typography variant="body2" sx={{ color: '#64748b' }}>
          Edite os indicadores, gráficos e segmentos exibidos em{' '}
          <Box component="a" href="/dashboard-financeiro" target="_blank" sx={{ color: '#164993', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
            /dashboard-financeiro <ExternalLink size={12} />
          </Box>
        </Typography>
        <Button variant="outlined" startIcon={<RefreshCw size={15} />} onClick={load} sx={{ borderRadius: 3, textTransform: 'none', fontWeight: 700, alignSelf: { xs: 'flex-start', sm: 'auto' } }}>
          Recarregar tudo
        </Button>
      </Stack>

      {errorMsg && <Alert severity="error" onClose={() => setErrorMsg(null)} sx={{ mb: 3, borderRadius: 3 }}>{errorMsg}</Alert>}

      {/* Section 1: Header */}
      <SectionCard
        title="Cabeçalho da Página"
        description="Título, descrição e URL do PowerBI exibidos no topo da página."
        sectionKey="header"
        saving={savingSection}
        saved={savedSection}
        onSave={() => saveSection('header', { headerTitle, headerDescription, powerBiUrl, powerBiLabel, powerBiButtonColor, powerBiButtonTextColor })}
      >
        <Stack spacing={2}>
          <TextField label="Título Principal" value={headerTitle} onChange={e => setHeaderTitle(e.target.value)} size="small" fullWidth />
          <TextField label="Descrição" value={headerDescription} onChange={e => setHeaderDescription(e.target.value)} size="small" fullWidth multiline minRows={2} />
          <TextField
            label="URL do PowerBI"
            value={powerBiUrl}
            onChange={e => setPowerBiUrl(e.target.value)}
            size="small"
            fullWidth
            placeholder="https://app.powerbi.com/view?r=..."
            helperText="Colar o URL de incorporação do relatório PowerBI"
          />
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <TextField
              label="Texto do Botão PowerBI"
              value={powerBiLabel}
              onChange={e => setPowerBiLabel(e.target.value)}
              size="small"
              fullWidth
              placeholder="Análise PowerBI Full"
            />
            <TextField
              label="Cor do Botão PowerBI"
              value={powerBiButtonColor}
              onChange={e => setPowerBiButtonColor(e.target.value)}
              size="small"
              fullWidth
              placeholder="#f2c811"
              InputProps={{ startAdornment: <Box sx={{ width: 14, height: 14, borderRadius: '3px', bgcolor: powerBiButtonColor, border: '1px solid #e2e8f0', mr: 1, flexShrink: 0 }} /> }}
            />
            <TextField
              label="Cor do Texto do Botão"
              value={powerBiButtonTextColor}
              onChange={e => setPowerBiButtonTextColor(e.target.value)}
              size="small"
              fullWidth
              placeholder="#000000"
              InputProps={{ startAdornment: <Box sx={{ width: 14, height: 14, borderRadius: '3px', bgcolor: powerBiButtonTextColor, border: '1px solid #e2e8f0', mr: 1, flexShrink: 0 }} /> }}
            />
          </Stack>
        </Stack>
      </SectionCard>

      {/* Section 2: KPIs */}
      <SectionCard
        title="Indicadores KPI"
        description="Cards de métricas exibidos no topo do dashboard."
        sectionKey="kpis"
        saving={savingSection}
        saved={savedSection}
        onSave={() => saveSection('kpis', { kpis })}
      >
        <KpiEditor kpis={kpis} onChange={setKpis} />
      </SectionCard>

      {/* Section 3: Chart data */}
      <SectionCard
        title="Dados do Gráfico"
        description="Séries anuais de prémios, sinistros e lucro usadas no gráfico de barras."
        sectionKey="chart"
        saving={savingSection}
        saved={savedSection}
        onSave={() => saveSection('chart', { chartData, chartTitle })}
      >
        <Stack spacing={3}>
          <TextField 
            label="Título do Gráfico" 
            value={chartTitle} 
            onChange={e => setChartTitle(e.target.value)} 
            size="small" 
            fullWidth 
            placeholder="Evolução de Prémios e Sinistralidade"
          />
          <ChartEditor rows={chartData} onChange={setChartData} />
        </Stack>
      </SectionCard>

      {/* Section 4: Business mix */}
      <SectionCard
        title="Mix de Negócio"
        description="Segmentos do gráfico de rosca e nota de quota de mercado."
        sectionKey="segments"
        saving={savingSection}
        saved={savedSection}
        onSave={() => saveSection('segments', { segments, marketShareNote })}
      >
        <SegmentEditor segments={segments} onChange={setSegments} />
        <Divider sx={{ my: 3 }} />
        <TextField
          label="Nota de Quota de Mercado"
          value={marketShareNote}
          onChange={e => setMarketShareNote(e.target.value)}
          size="small"
          fullWidth
          placeholder="Liderança consolidada com 37% de quota de mercado GERAL em Angola."
        />
      </SectionCard>

      {/* Section 5: Extra action buttons */}
      <SectionCard
        title="Botões de Acção"
        description="Botões adicionais exibidos ao lado do botão PowerBI no cabeçalho."
        sectionKey="buttons"
        saving={savingSection}
        saved={savedSection}
        onSave={() => saveSection('buttons', { buttons })}
      >
        <ButtonEditor buttons={buttons} onChange={setButtons} />
      </SectionCard>
    </Box>
  );
}
