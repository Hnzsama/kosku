import { Crop, ZoomIn } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface ImageCropperDialogProps {
    files: File[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onComplete: (croppedFiles: File[]) => void;
}

const TARGET_WIDTH = 1200;
const TARGET_HEIGHT = 800;
const VIEWPORT_WIDTH = 450;
const VIEWPORT_HEIGHT = 300; // 3:2 aspect ratio

export function ImageCropperDialog({
    files,
    open,
    onOpenChange,
    onComplete,
}: ImageCropperDialogProps) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [croppedResults, setCroppedResults] = useState<File[]>([]);
    const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null);
    const [zoom, setZoom] = useState(1);
    const [offset, setOffset] = useState({ x: 0, y: 0 });
    const [dragging, setDragging] = useState(false);
    const dragStart = useRef({ x: 0, y: 0 });
    const canvasRef = useRef<HTMLCanvasElement | null>(null);

    const currentFile = files[currentIndex] ?? null;

    useEffect(() => {
        if (!open) {
            setCurrentIndex(0);
            setCroppedResults([]);
            setImageObj(null);
            return;
        }
        setCurrentIndex(0);
        setCroppedResults([]);
    }, [open, files]);

    useEffect(() => {
        if (!open || !currentFile) {
            return;
        }
        const url = URL.createObjectURL(currentFile);
        const img = new Image();
        img.onload = () => {
            setImageObj(img);
            setZoom(1);
            setOffset({ x: 0, y: 0 });
        };
        img.src = url;
        return () => URL.revokeObjectURL(url);
    }, [open, currentFile]);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !imageObj) {
            return;
        }
        const ctx = canvas.getContext('2d');
        if (!ctx) {
            return;
        }

        ctx.clearRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);

        const baseScale = Math.max(
            VIEWPORT_WIDTH / imageObj.width,
            VIEWPORT_HEIGHT / imageObj.height,
        );
        const scale = baseScale * zoom;
        const drawW = imageObj.width * scale;
        const drawH = imageObj.height * scale;

        const maxOffsetX = Math.max(0, (drawW - VIEWPORT_WIDTH) / 2);
        const maxOffsetY = Math.max(0, (drawH - VIEWPORT_HEIGHT) / 2);
        const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, offset.x));
        const clampedY = Math.max(-maxOffsetY, Math.min(maxOffsetY, offset.y));

        const x = (VIEWPORT_WIDTH - drawW) / 2 + clampedX;
        const y = (VIEWPORT_HEIGHT - drawH) / 2 + clampedY;

        ctx.drawImage(imageObj, x, y, drawW, drawH);
    }, [imageObj, zoom, offset]);

    const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
        setDragging(true);
        dragStart.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
        if (!dragging || !imageObj) {
            return;
        }
        const baseScale = Math.max(
            VIEWPORT_WIDTH / imageObj.width,
            VIEWPORT_HEIGHT / imageObj.height,
        );
        const scale = baseScale * zoom;
        const drawW = imageObj.width * scale;
        const drawH = imageObj.height * scale;
        const maxOffsetX = Math.max(0, (drawW - VIEWPORT_WIDTH) / 2);
        const maxOffsetY = Math.max(0, (drawH - VIEWPORT_HEIGHT) / 2);

        const nextX = Math.max(
            -maxOffsetX,
            Math.min(maxOffsetX, e.clientX - dragStart.current.x),
        );
        const nextY = Math.max(
            -maxOffsetY,
            Math.min(maxOffsetY, e.clientY - dragStart.current.y),
        );
        setOffset({ x: nextX, y: nextY });
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
        setDragging(false);
        e.currentTarget.releasePointerCapture(e.pointerId);
    };

    const handleApplyCrop = () => {
        if (!imageObj || !currentFile) {
            return;
        }

        const outCanvas = document.createElement('canvas');
        outCanvas.width = TARGET_WIDTH;
        outCanvas.height = TARGET_HEIGHT;
        const ctx = outCanvas.getContext('2d');
        if (!ctx) {
            return;
        }

        const baseScale = Math.max(
            VIEWPORT_WIDTH / imageObj.width,
            VIEWPORT_HEIGHT / imageObj.height,
        );
        const scale = baseScale * zoom;
        const drawW = imageObj.width * scale;
        const drawH = imageObj.height * scale;
        const maxOffsetX = Math.max(0, (drawW - VIEWPORT_WIDTH) / 2);
        const maxOffsetY = Math.max(0, (drawH - VIEWPORT_HEIGHT) / 2);
        const clampedX = Math.max(-maxOffsetX, Math.min(maxOffsetX, offset.x));
        const clampedY = Math.max(-maxOffsetY, Math.min(maxOffsetY, offset.y));

        const ratio = TARGET_WIDTH / VIEWPORT_WIDTH;
        const x = ((VIEWPORT_WIDTH - drawW) / 2 + clampedX) * ratio;
        const y = ((VIEWPORT_HEIGHT - drawH) / 2 + clampedY) * ratio;

        ctx.drawImage(imageObj, x, y, drawW * ratio, drawH * ratio);

        outCanvas.toBlob(
            (blob) => {
                if (!blob) {
                    return;
                }
                const baseName = currentFile.name.replace(/\.[^.]+$/, '');
                const webpFile = new File([blob], `${baseName}.webp`, {
                    type: 'image/webp',
                });
                const nextResults = [...croppedResults, webpFile];

                if (currentIndex + 1 < files.length) {
                    setCroppedResults(nextResults);
                    setCurrentIndex(currentIndex + 1);
                } else {
                    onComplete(nextResults);
                    onOpenChange(false);
                }
            },
            'image/webp',
            0.9,
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Crop className="size-4 text-primary" />
                        Crop & Standarisasi Foto (1200×800 WebP)
                    </DialogTitle>
                    <DialogDescription>
                        Foto {currentIndex + 1} dari {files.length} · Geser gambar untuk memposisikan area 3:2.
                    </DialogDescription>
                </DialogHeader>

                <div className="flex flex-col items-center gap-4">
                    <div className="overflow-hidden rounded-lg border bg-muted">
                        <canvas
                            ref={canvasRef}
                            width={VIEWPORT_WIDTH}
                            height={VIEWPORT_HEIGHT}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            className="h-auto w-full max-w-[450px] cursor-grab touch-none active:cursor-grabbing"
                        />
                    </div>

                    <div className="flex w-full items-center gap-3">
                        <ZoomIn className="size-4 shrink-0 text-muted-foreground" />
                        <input
                            type="range"
                            min={1}
                            max={3}
                            step={0.05}
                            value={zoom}
                            onChange={(e) => setZoom(Number(e.target.value))}
                            className="h-2 w-full cursor-pointer accent-primary"
                        />
                        <span className="w-12 text-right font-mono text-xs text-muted-foreground">
                            {zoom.toFixed(1)}x
                        </span>
                    </div>
                </div>

                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                    >
                        Batal
                    </Button>
                    <Button type="button" onClick={handleApplyCrop}>
                        {currentIndex + 1 < files.length
                            ? 'Lanjut Foto Berikutnya'
                            : 'Simpan & Upload'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
