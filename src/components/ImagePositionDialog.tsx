import { useEffect, useRef, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Slider,
  Stack,
  Typography,
} from '@mui/material';
import { Save, X, RotateCcw, Move } from 'lucide-react';

interface ImagePositionDialogProps {
  open: boolean;
  src: string | null;
  /** current CSS object-position, e.g. "50% 30%" */
  initialPosition?: string;
  saving?: boolean;
  onClose: () => void;
  /** called with the chosen object-position string, e.g. "50% 30%" */
  onSave: (position: string) => void;
  /** dialog title (defaults to the team-photo wording) */
  title?: string;
  /** preview frame aspect ratio, mirrors the public render (e.g. "16 / 9") */
  aspectRatio?: string;
  /** label of the confirm button */
  saveLabel?: string;
}

function parsePosition(pos?: string): { x: number; y: number } {
  if (!pos) return { x: 50, y: 50 };
  const parts = pos.trim().split(/\s+/);
  const x = parseFloat(parts[0]);
  const y = parseFloat(parts[1] ?? parts[0]);
  return {
    x: Number.isFinite(x) ? Math.min(100, Math.max(0, x)) : 50,
    y: Number.isFinite(y) ? Math.min(100, Math.max(0, y)) : 50,
  };
}

const clamp = (v: number) => Math.min(100, Math.max(0, v));

/**
 * Lets an admin choose which part of a team photo stays visible inside the
 * frontend card frame (which crops with object-fit: cover). The user drags the
 * image — or uses the sliders — to set the focal point (CSS object-position).
 * The card's aspect ratio here mirrors the public "Foto de Equipa" card.
 */
export default function ImagePositionDialog({
  open,
  src,
  initialPosition,
  saving = false,
  onClose,
  onSave,
  title = 'Ajustar Fotografia de Equipa',
  aspectRatio = '520 / 380',
  saveLabel = 'Guardar Foto',
}: ImagePositionDialogProps) {
  const [pos, setPos] = useState(() => parsePosition(initialPosition));
  const frameRef = useRef<HTMLDivElement | null>(null);
  const drag = useRef<{ startX: number; startY: number; baseX: number; baseY: number } | null>(null);

  // reset to the incoming value whenever a new image/dialog opens
  useEffect(() => {
    if (open) setPos(parsePosition(initialPosition));
  }, [open, initialPosition, src]);

  const handlePointerDown = (e: React.PointerEvent) => {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    drag.current = { startX: e.clientX, startY: e.clientY, baseX: pos.x, baseY: pos.y };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drag.current || !frameRef.current) return;
    const rect = frameRef.current.getBoundingClientRect();
    const dx = e.clientX - drag.current.startX;
    const dy = e.clientY - drag.current.startY;
    // dragging the image right should reveal its left side -> object-position x decreases
    setPos({
      x: clamp(drag.current.baseX - (dx / rect.width) * 100),
      y: clamp(drag.current.baseY - (dy / rect.height) * 100),
    });
  };

  const endDrag = () => {
    drag.current = null;
  };

  const positionValue = `${Math.round(pos.x)}% ${Math.round(pos.y)}%`;

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth
      PaperProps={{ sx: { borderRadius: 4 } }}>
      <DialogTitle sx={{ fontWeight: 800, pr: 6 }}>
        {title}
        <IconButton
          onClick={onClose}
          disabled={saving}
          sx={{ position: 'absolute', right: 12, top: 12 }}
          size="small"
        >
          <X size={18} />
        </IconButton>
      </DialogTitle>

      <DialogContent>
        <Stack spacing={2}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ color: '#64748b' }}>
            <Move size={16} />
            <Typography variant="caption" sx={{ fontWeight: 600 }}>
              Arraste a imagem para escolher a parte visível. É assim que aparecerá no site.
            </Typography>
          </Stack>

          {/* Preview frame — same proportions as the public team-photo card */}
          <Box
            ref={frameRef}
            onPointerDown={src ? handlePointerDown : undefined}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            sx={{
              position: 'relative',
              width: '100%',
              aspectRatio,
              borderRadius: 3,
              overflow: 'hidden',
              bgcolor: '#0f172a',
              cursor: src ? 'grab' : 'default',
              touchAction: 'none',
              userSelect: 'none',
              '&:active': { cursor: src ? 'grabbing' : 'default' },
              boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.08)',
            }}
          >
            {src && (
              <Box
                component="img"
                src={src}
                alt="Pré-visualização"
                draggable={false}
                sx={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  objectPosition: positionValue,
                  display: 'block',
                  pointerEvents: 'none',
                }}
              />
            )}
            {/* rule-of-thirds guide overlay */}
            <Box
              aria-hidden
              sx={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                backgroundImage:
                  'linear-gradient(rgba(255,255,255,0.25) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.25) 1px, transparent 1px)',
                backgroundSize: '33.33% 33.33%',
                opacity: 0.5,
              }}
            />
          </Box>

          {/* Fine controls */}
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569' }}>
              Horizontal
            </Typography>
            <Slider
              size="small"
              value={pos.x}
              min={0}
              max={100}
              onChange={(_, v) => setPos(p => ({ ...p, x: v as number }))}
            />
            <Typography variant="caption" sx={{ fontWeight: 700, color: '#475569' }}>
              Vertical
            </Typography>
            <Slider
              size="small"
              value={pos.y}
              min={0}
              max={100}
              onChange={(_, v) => setPos(p => ({ ...p, y: v as number }))}
            />
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, pb: 2.5, gap: 1 }}>
        <Button
          onClick={() => setPos({ x: 50, y: 50 })}
          disabled={saving}
          startIcon={<RotateCcw size={14} />}
          sx={{ textTransform: 'none', fontWeight: 700, color: '#64748b', mr: 'auto' }}
        >
          Centrar
        </Button>
        <Button onClick={onClose} disabled={saving} sx={{ textTransform: 'none', fontWeight: 700 }}>
          Cancelar
        </Button>
        <Button
          variant="contained"
          disableElevation
          disabled={saving || !src}
          startIcon={saving ? <CircularProgress size={14} color="inherit" /> : <Save size={14} />}
          onClick={() => onSave(positionValue)}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
        >
          {saving ? 'A guardar…' : saveLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
