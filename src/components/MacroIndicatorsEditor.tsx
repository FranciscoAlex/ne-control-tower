import React, { useState, useEffect } from 'react';
import {
  Box, Typography, Stack, Paper, Button, TextField, IconButton,
  Alert, CircularProgress, Chip, Grid, MenuItem, Autocomplete,
} from '@mui/material';
import { Plus, Trash2, Check, RefreshCw, ExternalLink } from 'lucide-react';

const API_BASE = `${import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1'}/investor-content`;

// ─── Types ──────────────────────────────────────────────────────────────────
interface MacroIndicator {
  id: string;
  label: string;
  value: string;
  unit: string;
  change: string;
  trend: 'up' | 'down' | 'neutral';
  period: string;
  iconKey: string;
  accentColor: string;
  active: boolean;
}

interface MacroData {
  eyebrow: string;
  title: string;
  subtitle: string;
  source: string;
  updatedAt?: string;
  indicators: MacroIndicator[];
}

// Suggested icon keys. The user can also type any custom key here — the
// public site renders a matching icon when the key is known, falling back to
// a generic icon otherwise. Keep these values in sync with the ICONS map in
// nefrontend/src/components/MacroIndicators.tsx.
const ICON_OPTIONS = [
  { value: 'pib', label: 'PIB / Crescimento' },
  { value: 'inflacao', label: 'Inflação' },
  { value: 'juro', label: 'Taxa de Juro' },
  { value: 'cambio', label: 'Câmbio' },
  { value: 'divida', label: 'Dívida Pública' },
  { value: 'reservas', label: 'Reservas' },
  { value: 'emprego', label: 'Emprego / População' },
  { value: 'comercio', label: 'Comércio / Importação' },
  { value: 'petroleo', label: 'Petróleo' },
  { value: 'bolsa', label: 'Bolsa / Mercado' },
  { value: 'preco', label: 'Preços / Pagamentos' },
  { value: 'default', label: 'Genérico' },
];

const ICON_LABELS: Record<string, string> = Object.fromEntries(ICON_OPTIONS.map(o => [o.value, o.label]));
const ICON_VALUES = ICON_OPTIONS.map(o => o.value);

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

const TREND_OPTIONS = [
  { value: 'up', label: '▲ Subida' },
  { value: 'down', label: '▼ Descida' },
  { value: 'neutral', label: '■ Estável' },
];

const DEFAULTS: MacroData = {
  eyebrow: 'ECONOMIA',
  title: 'Indicadores Macroeconómicos',
  subtitle: 'Principais indicadores macroeconómicos de Angola relevantes para o contexto de investimento.',
  source: 'Fonte: BNA / INE',
  indicators: [
    { id: 'pib', label: 'Produto Interno Bruto (PIB)', value: '4,1', unit: '%', change: '+0.7 p.p.', trend: 'up', period: '2024', iconKey: 'pib', accentColor: '#164993', active: true },
    { id: 'inflacao', label: 'Taxa de Inflação', value: '22,3', unit: '%', change: '-1.4 p.p.', trend: 'down', period: '2024', iconKey: 'inflacao', accentColor: '#e63c2e', active: true },
    { id: 'juro', label: 'Taxa de Juro (BNA)', value: '19,50', unit: '%', change: '0.00 p.p.', trend: 'neutral', period: '2024', iconKey: 'juro', accentColor: '#6366f1', active: true },
    { id: 'cambio', label: 'Taxa de Câmbio (USD/AOA)', value: '828,45', unit: 'AOA', change: '+0.45%', trend: 'up', period: '2024', iconKey: 'cambio', accentColor: '#10b981', active: true },
  ],
};

const slugify = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `ind-${Date.now()}`;

// ─── Indicator Editor ─────────────────────────────────────────────────────────
function IndicatorEditor({ items, onChange }: { items: MacroIndicator[]; onChange: (i: MacroIndicator[]) => void }) {
  const update = (idx: number, patch: Partial<MacroIndicator>) =>
    onChange(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  const remove = (idx: number) => onChange(items.filter((_, i) => i !== idx));
  const add = () => onChange([
    ...items,
    { id: `ind-${Date.now()}`, label: '', value: '', unit: '', change: '', trend: 'neutral', period: '', iconKey: 'default', accentColor: '#164993', active: true },
  ]);

  return (
    <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>Indicadores ({items.length})</Typography>
        <Button size="small" startIcon={<Plus size={14} />} onClick={add} variant="outlined" sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700 }}>
          Adicionar Indicador
        </Button>
      </Stack>
      <Stack spacing={2}>
        {items.map((it, idx) => (
          <Paper key={idx} elevation={0} sx={{ p: 2.5, borderRadius: 3, border: `2px solid ${it.accentColor}22`, bgcolor: it.active === false ? '#f1f5f9' : '#fafafa', opacity: it.active === false ? 0.7 : 1 }}>
            <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
              <Chip label={`#${idx + 1}`} size="small" sx={{ bgcolor: it.accentColor, color: 'white', fontWeight: 800, fontSize: '0.65rem' }} />
              <Stack direction="row" spacing={1} alignItems="center">
                <Button
                  size="small"
                  variant={it.active === false ? 'outlined' : 'contained'}
                  color={it.active === false ? 'inherit' : 'success'}
                  onClick={() => update(idx, { active: it.active === false })}
                  sx={{ borderRadius: 2, textTransform: 'none', fontWeight: 700, fontSize: '0.7rem', minWidth: 70 }}
                >
                  {it.active === false ? 'Inactivo' : 'Activo'}
                </Button>
                <IconButton size="small" color="error" onClick={() => remove(idx)}>
                  <Trash2 size={15} />
                </IconButton>
              </Stack>
            </Stack>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <TextField label="Etiqueta" value={it.label} onChange={e => update(idx, { label: e.target.value, id: it.id || slugify(e.target.value) })} size="small" fullWidth placeholder="Produto Interno Bruto (PIB)" />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Valor" value={it.value} onChange={e => update(idx, { value: e.target.value })} size="small" fullWidth placeholder="4,1" />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Unidade" value={it.unit} onChange={e => update(idx, { unit: e.target.value })} size="small" fullWidth placeholder="%" />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Variação" value={it.change} onChange={e => update(idx, { change: e.target.value })} size="small" fullWidth placeholder="+0.7 p.p." />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField select label="Tendência" value={it.trend} onChange={e => update(idx, { trend: e.target.value as MacroIndicator['trend'] })} size="small" fullWidth>
                  {TREND_OPTIONS.map(o => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
                </TextField>
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Período" value={it.period} onChange={e => update(idx, { period: e.target.value })} size="small" fullWidth placeholder="2024" />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <Autocomplete
                  freeSolo
                  fullWidth
                  size="small"
                  options={ICON_VALUES}
                  inputValue={it.iconKey ?? ''}
                  onInputChange={(_, v) => update(idx, { iconKey: v })}
                  filterOptions={(opts, state) => {
                    const q = state.inputValue.trim().toLowerCase();
                    if (!q) return opts;
                    return opts.filter(v => v.toLowerCase().includes(q) || (ICON_LABELS[v] || '').toLowerCase().includes(q));
                  }}
                  renderOption={(props, val) => (
                    <Box component="li" {...props} sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
                      <span>{ICON_LABELS[val] || val}</span>
                      <Box component="code" sx={{ fontSize: '0.68rem', color: '#94a3b8' }}>{val}</Box>
                    </Box>
                  )}
                  renderInput={(params) => (
                    <TextField {...params} label="Ícone" placeholder="Escolha ou escreva…" />
                  )}
                />
              </Grid>
              <Grid size={{ xs: 6, sm: 3 }}>
                <TextField label="Cor" value={it.accentColor} onChange={e => update(idx, { accentColor: e.target.value })} size="small" fullWidth placeholder="#164993"
                  InputProps={{
                    startAdornment: (
                      <Box
                        component="input"
                        type="color"
                        value={HEX_RE.test(it.accentColor) ? it.accentColor : '#164993'}
                        onChange={e => update(idx, { accentColor: (e.target as HTMLInputElement).value })}
                        title="Escolher cor"
                        sx={{
                          width: 22, height: 22, p: 0, mr: 1, flexShrink: 0, cursor: 'pointer',
                          border: '1px solid #e2e8f0', borderRadius: '4px', background: 'none',
                          '&::-webkit-color-swatch-wrapper': { p: 0 },
                          '&::-webkit-color-swatch': { border: 'none', borderRadius: '3px' },
                          '&::-moz-color-swatch': { border: 'none', borderRadius: '3px' },
                        }}
                      />
                    ),
                  }}
                />
              </Grid>
            </Grid>
          </Paper>
        ))}
        {items.length === 0 && (
          <Box sx={{ py: 3, textAlign: 'center', border: '2px dashed #e2e8f0', borderRadius: 3 }}>
            <Typography variant="caption" sx={{ color: '#94a3b8', fontWeight: 600 }}>
              Nenhum indicador. Clique "Adicionar Indicador" para criar um.
            </Typography>
          </Box>
        )}
      </Stack>
    </Box>
  );
}

// ─── Main Editor ──────────────────────────────────────────────────────────────
export default function MacroIndicatorsEditor() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [eyebrow, setEyebrow] = useState(DEFAULTS.eyebrow);
  const [title, setTitle] = useState(DEFAULTS.title);
  const [subtitle, setSubtitle] = useState(DEFAULTS.subtitle);
  const [source, setSource] = useState(DEFAULTS.source);
  const [indicators, setIndicators] = useState<MacroIndicator[]>(DEFAULTS.indicators);
  const [updatedAt, setUpdatedAt] = useState<string | undefined>(undefined);

  const applyLoaded = (json: Partial<MacroData>) => {
    const d = { ...DEFAULTS, ...json };
    setEyebrow(d.eyebrow ?? '');
    setTitle(d.title);
    setSubtitle(d.subtitle ?? '');
    setSource(d.source ?? '');
    setIndicators((d.indicators ?? []).map(it => ({ ...it, active: it.active !== false })));
    setUpdatedAt(d.updatedAt);
  };

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/macroeconomic-indicators`);
      if (res.ok) applyLoaded(await res.json());
    } catch {
      // use defaults silently
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const save = async () => {
    setSaving(true);
    setErrorMsg(null);
    try {
      const body: MacroData = { eyebrow, title, subtitle, source, indicators };
      const res = await fetch(`${API_BASE}/macroeconomic-indicators`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error();
      applyLoaded(await res.json());
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      setErrorMsg('Erro ao guardar os indicadores macroeconómicos. Verifique o servidor.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Stack alignItems="center" sx={{ py: 10 }}><CircularProgress /></Stack>;

  return (
    <Box sx={{ pb: 8 }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} sx={{ mb: 3, gap: 2 }}>
        <Typography variant="body2" sx={{ color: '#64748b' }}>
          Edite a secção de indicadores macroeconómicos exibida na{' '}
          <Box component="a" href="/" target="_blank" sx={{ color: '#164993', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
            página inicial <ExternalLink size={12} />
          </Box>
          {updatedAt && <Box component="span" sx={{ ml: 1, color: '#94a3b8' }}>· Actualizado: {updatedAt}</Box>}
        </Typography>
        <Button variant="outlined" startIcon={<RefreshCw size={15} />} onClick={load} sx={{ borderRadius: 3, textTransform: 'none', fontWeight: 700, alignSelf: { xs: 'flex-start', sm: 'auto' } }}>
          Recarregar
        </Button>
      </Stack>

      {errorMsg && <Alert severity="error" onClose={() => setErrorMsg(null)} sx={{ mb: 3, borderRadius: 3 }}>{errorMsg}</Alert>}

      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ px: 3, pt: 2.5, pb: 0.5 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Cabeçalho da Secção</Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 1.5 }}>Título e descrição exibidos acima dos cartões de indicadores.</Typography>
        </Box>
        <Box sx={{ px: 3, pb: 2.5 }}>
          <Stack spacing={2}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField label="Sobre-título (eyebrow)" value={eyebrow} onChange={e => setEyebrow(e.target.value)} size="small" fullWidth placeholder="ECONOMIA" />
              <TextField label="Título" value={title} onChange={e => setTitle(e.target.value)} size="small" fullWidth placeholder="Indicadores Macroeconómicos" />
            </Stack>
            <TextField label="Subtítulo / Descrição" value={subtitle} onChange={e => setSubtitle(e.target.value)} size="small" fullWidth multiline minRows={2} />
            <TextField label="Fonte" value={source} onChange={e => setSource(e.target.value)} size="small" fullWidth placeholder="Fonte: BNA / INE" />
          </Stack>
        </Box>
      </Paper>

      <Paper elevation={0} sx={{ borderRadius: 3, border: '1px solid #e2e8f0', mb: 3, overflow: 'hidden' }}>
        <Box sx={{ px: 3, pt: 2.5, pb: 0.5 }}>
          <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>Indicadores</Typography>
          <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 1.5 }}>Adicione, edite ou remova indicadores. Novos indicadores aparecem automaticamente na página inicial.</Typography>
        </Box>
        <Box sx={{ px: 3, pb: 2.5 }}>
          <IndicatorEditor items={indicators} onChange={setIndicators} />
        </Box>
      </Paper>

      <Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 2 }}>
        {saved && (
          <Chip icon={<Check size={13} />} label="Guardado!" size="small" sx={{ bgcolor: '#dcfce7', color: '#15803d', fontWeight: 700, fontSize: '0.72rem' }} />
        )}
        <Button
          variant="contained"
          startIcon={saving ? <CircularProgress size={14} color="inherit" /> : <Check size={16} />}
          disabled={saving}
          onClick={save}
          sx={{ borderRadius: 2.5, textTransform: 'none', fontWeight: 700, px: 3 }}
        >
          {saving ? 'A guardar…' : 'Guardar alterações'}
        </Button>
      </Box>
    </Box>
  );
}
